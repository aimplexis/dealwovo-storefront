// Deterministic, explainable catalog matching. No generative model, user tracking or external queries.
export type AssistantOffer={id:string;price_cents:number|null;currency:string;verified_at:string;expires_at:string;product:{id:string;slug:string;title:string;description:string;image_url:string|null;category:{slug:string;name:string}};merchant:{name:string}};
export type Request={need:string;category:string;maxBudget:string;purpose:"self"|"gift"};
export type Plan={ok:true;words:string[];category:string;maxCents:number|null;exclusive:boolean;purpose:Request["purpose"]}|{ok:false;message:string};
const money=(v:string)=>{if(!/^\d{1,6}(?:\.\d{1,2})?$/.test(v))return null;const [w,f=""]=v.split(".");const n=Number(w)*100+Number(f.padEnd(2,"0"));return n>0&&n<=100000000?n:null;};
const normalize=(v:string)=>v.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const words=(v:string)=>normalize(v).match(/[a-z0-9]+/g)??[];
const stop=new Set(["i","im","am","looking","for","a","an","the","some","need","want","find","me","please","show","would","like","to","buy","shop","shopping","something","gift","gifts","present","my","under","with"]);
const token=(v:string)=>/^[a-z]+(?:boxes|watches|brushes|dishes)$/.test(v)||/^(boxes|watches|brushes|dishes)$/.test(v)?v.slice(0,-2):v.length>4&&v.endsWith("ies")?v.slice(0,-3)+"y":v.length>3&&v.endsWith("s")&&!v.endsWith("ss")&&!v.endsWith("us")&&!v.endsWith("is")?v.slice(0,-1):v;
// Deliberately small, auditable equivalents; never infer a feature, brand, condition or compatibility.
const equivalents=[
 ["sofa","couch"],["television","tv"],["cell phone","mobile phone","cellphone"],
 ["flash drive","thumb drive","usb stick"],["garbage can","trash can"],
 ["backpack","rucksack"]
].map(group=>group.map(phrase=>words(phrase).map(token)));
const hasPhrase=(hay:readonly string[],needle:readonly string[])=>hay.some((_,i)=>needle.every((w,j)=>hay[i+j]===w));
function searchUnits(query:readonly string[]){
 const units:{exact:string[];alternatives:string[][]}[]=[];
 for(let i=0;i<query.length;){
  let match:{exact:string[];alternatives:string[][]}|undefined;
  for(const group of equivalents)for(const phrase of group){
   if(phrase.every((w,j)=>query[i+j]===w)&&(!match||phrase.length>match.exact.length))match={exact:phrase,alternatives:group.filter(p=>p!==phrase)};
  }
  const unit=match??{exact:[query[i]],alternatives:[]};units.push(unit);i+=unit.exact.length;
 }
 return units;
}
export function planShopping(r:Request):Plan{
 if(r.need.length>240||r.maxBudget.length>10||!(r.category==="all"||/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.category)&&r.category.length<=150))return {ok:false,message:"Check the product description, category and budget."};
 let need=normalize(r.need).replace(/\b(?:i'm|i’m)\b/g,"im");
 let maxCents:number|null=null,exclusive=false;
 if(r.maxBudget.trim()){maxCents=money(r.maxBudget.trim());if(maxCents===null)return {ok:false,message:"Enter a positive USD budget, with up to two decimal places."};}
 // Only recognize explicit USD upper limits. Do not interpret ranges, lower bounds, negation or other currencies.
 if(/\b(?:not|without|except|exclude|avoid|between|over|above|at least|more than|minimum|starting at)\b|[€£¥]|\b(?:eur|gbp|cad|aud)\b/.test(need))return {ok:false,message:"This assistant supports product keywords and a maximum USD budget. For exclusions, ranges or other currencies, refine your search."};
 if(/\d,\d/.test(need))return {ok:false,message:"Enter your USD budget without commas, such as 1000."};
 let invalid=false;
 need=need.replace(/\b(under|less than|up to|at most|maximum|max|budget(?: of)?)\s*\$?\s*(\d+(?:\.\d{1,2})?)(?![\d.])(?:\s*(?:usd|dollars))?/g,(_m:string,kind:string,value:string)=>{
  const n=money(value);if(n===null){invalid=true;return "";}const strict=kind==="under"||kind==="less than";
  if(maxCents===null||n<maxCents){maxCents=n;exclusive=strict;}else if(n===maxCents&&strict)exclusive=true;return " ";
 });
 if(invalid||/[$]|\b(?:usd|dollars|under|less than|up to|at most|budget|maximum|max)\b/.test(need))return {ok:false,message:"Use a clear upper limit, such as under $50, or enter your budget in the field."};
 const terms=[...new Set(words(need).filter(w=>!stop.has(w)).map(token))];
 if(terms.length>12)return {ok:false,message:"Use a few product keywords so we can match them reliably."};
 if(!terms.length&&r.category==="all"&&maxCents===null)return {ok:false,message:"Tell us a product, choose a category, or enter a maximum budget."};
 return {ok:true,words:terms,category:r.category,maxCents,exclusive,purpose:r.purpose};
}
export function recommendOffers(offers:readonly AssistantOffer[],plan:Extract<Plan,{ok:true}>,now=Date.now()){
 if(!Number.isFinite(now))return [];
 const units=searchUnits(plan.words);
 const result=offers.flatMap(o=>{
  const verified=Date.parse(o.verified_at),expires=Date.parse(o.expires_at);
  if(!Number.isFinite(verified)||!Number.isFinite(expires)||verified>now||expires<=now)return [];
  if(plan.category!=="all"&&o.product.category.slug!==plan.category)return [];
  const price=o.price_cents,validPrice=o.currency==="USD"&&typeof price==="number"&&Number.isSafeInteger(price)&&price>0;
  if(plan.maxCents!==null&&(!validPrice||(plan.exclusive?price!>=plan.maxCents:price!>plan.maxCents)))return [];
  const fields=[{label:"title",terms:words(o.product.title).map(token),weight:5},{label:"category",terms:words(o.product.category.name).map(token),weight:3},{label:"description",terms:words(o.product.description).map(token),weight:1}];
  const evidence:string[]=[];let score=0,substitutions=0;
  for(const unit of units){
   const exact=fields.find(f=>hasPhrase(f.terms,unit.exact));
   if(exact){score+=exact.weight*unit.exact.length;evidence.push(`${unit.exact.join(" ")} — ${exact.label}`);continue;}
   // Preserve the original direct-token search when a recognized phrase spans fields.
   const direct=unit.exact.map(w=>fields.find(f=>f.terms.includes(w)));
   if(direct.every(f=>f!==undefined)){direct.forEach((f,i)=>{score+=f!.weight;evidence.push(`${unit.exact[i]} — ${f!.label}`);});continue;}
   const alternative=fields.flatMap(f=>unit.alternatives.filter(a=>hasPhrase(f.terms,a)).map(a=>({field:f,phrase:a}))).sort((a,b)=>b.field.weight-a.field.weight)[0];
   if(!alternative)return [];
   substitutions++;score+=alternative.field.weight*unit.exact.length;evidence.push(`${unit.exact.join(" ")} → ${alternative.phrase.join(" ")} — ${alternative.field.label} (recognized equivalent)`);
  }
  const reasons:string[]=[];
  if(evidence.length)reasons.push(...evidence.map(e=>"Match: "+e));
  if(plan.category!=="all")reasons.push("In your chosen category");
  if(plan.maxCents!==null)reasons.push("Within your recorded USD budget");
  if(!reasons.length)reasons.push("Recently reviewed catalog offer");
  return [{offer:o,score,reasons,substitutions}];
 }).sort((a,b)=>a.substitutions-b.substitutions||b.score-a.score||Date.parse(b.offer.verified_at)-Date.parse(a.offer.verified_at)||a.offer.id.localeCompare(b.offer.id));
 // One recommendation per product; alternatives remain available on product detail.
 const groups=new Map<string,typeof result>();
 for(const match of result){
  const key=match.offer.product.id,group=groups.get(key);
  if(group)group.push(match);else groups.set(key,[match]);
 }
 return Array.from(groups.values(),group=>{
  const [r,...rest]=group;
  // Preserve relevance order. Compare only current matching offers for the exact same catalog product.
  const validCents=(o:AssistantOffer)=>o.currency==="USD"&&typeof o.price_cents==="number"&&Number.isSafeInteger(o.price_cents)&&o.price_cents>0?o.price_cents:Infinity;
  const alternatives=rest.filter(a=>a.offer.id!==r.offer.id).map(a=>a.offer).sort((a,b)=>validCents(a)-validCents(b)||Date.parse(b.verified_at)-Date.parse(a.verified_at)||a.id.localeCompare(b.id));
  let comparableCount=0,lowest=Infinity;
  for(const o of [r.offer,...alternatives]){
   if(o.currency==="USD"&&typeof o.price_cents==="number"&&Number.isSafeInteger(o.price_cents)&&o.price_cents>0){
    comparableCount++;lowest=Math.min(lowest,o.price_cents);
   }
  }
  const lowerPriceOffer=validCents(r.offer)<Infinity&&alternatives.length&&validCents(alternatives[0])<validCents(r.offer)?alternatives[0]:null;
  return {...r,alternatives,lowerPriceOffer,lowestRecordedCents:comparableCount>=2?lowest:null,comparableCount};
 });
}

// Only hand off budgets the existing catalog can represent exactly in whole cents.
export function catalogSearchHref(plan:Extract<Plan,{ok:true}>):string|null{
 const q=plan.words.join(" ");
 if(q.length>100)return null;
 let budget="all";
 if(plan.maxCents!==null){
  const exclusiveLimit=plan.maxCents+(plan.exclusive?0:1);
  if(![2500,5000,10000].includes(exclusiveLimit))return null;
  budget=String(exclusiveLimit/100);
 }
 return "/shop?"+new URLSearchParams({q,category:plan.category,budget,sort:"recent"}).toString()+"#verified-offers";
}

/** Preserve the shopper's keywords and supported strict price ceiling when changing tools. */
export function assistantSearchHref(q:string,category:string,budget:string):string|null{
 if(q.length>100||!(category==="all"||/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category)&&category.length<=150)||!["all","25","50","100"].includes(budget))return null;
 const need=q.trim();if(!need&&category==="all"&&budget==="all")return "/assistant";
 return "/assistant?"+new URLSearchParams({q:need,category,budget}).toString()+"#assistant-form";
}
export function assistantInitialRequest(params:Record<string,string|string[]|undefined>):Request{
 const q=typeof params.q==="string"?params.q.trim().slice(0,100):"";
 const category=typeof params.category==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.category)&&params.category.length<=150?params.category:"all";
 const budget=typeof params.budget==="string"&&["25","50","100","150"].includes(params.budget)?params.budget:"";
 // Catalog handoffs preserve strict "under" bounds rather than widening to inclusive maxima.
 const fromSearch=typeof params.q==="string"||typeof params.category==="string";
 return {need:q,category,maxBudget:fromSearch&&budget?String(Number(budget)-0.01):budget,purpose:params.purpose==="gift"?"gift":"self"};
}
