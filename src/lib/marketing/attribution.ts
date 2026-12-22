export const placements=["shop","home","product","gifts","assistant","compare","wishlist","daily","collection","unknown"] as const;
export type Placement=typeof placements[number];
export const channels=["organic_search","pinterest","instagram","facebook","tiktok","youtube","newsletter","creator","paid","other","unknown"] as const;
export function placement(v:unknown):Placement{return placements.find(x=>x===v)??"unknown";}
export function isDeliberateNavigation(h:{get:(name:string)=>string|null}){return h.get("sec-fetch-user")==="?1"&&h.get("sec-fetch-mode")==="navigate"&&h.get("sec-fetch-dest")==="document"&&h.get("sec-fetch-site")==="same-origin"&&!h.get("purpose")&&!h.get("sec-purpose")&&!h.get("next-router-prefetch");}
export function outboundHref(id:string,p:Placement){return "/out/"+id+"?placement="+p;}

 // First-party campaign link preparation only. No cookies, collection, retailer parameters or inferred conversion.
 export function editorialCampaignLink(destination:string,channel:string,topic:string,day:string,mode:string){
 if(mode!=="internal"||!["facebook","instagram","pinterest","tiktok","youtube","newsletter"].includes(channel))return null;
 const allowed:Record<string,string>={unexpected:"/solutions",easier:"/guides/kitchen-organization-buying-guide",discover:"/guides/wireless-headphone-buying-guide",luxuries:"/lifestyle",guides:"/guides",moments:"/gifts",weekend:"/lifestyle",seasonal:"/deals"};
 if(!Object.hasOwn(allowed,topic)||allowed[topic]!==destination)return null;
 const date=Date.parse(day+"T00:00:00Z");if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==day)return null;
 const campaign="editorial-"+day+"-"+topic;
 const u=new URL(destination,"https://dealwovo.com");
 u.searchParams.set("utm_source",channel);u.searchParams.set("utm_medium",channel==="newsletter"?"email":"organic_social");u.searchParams.set("utm_campaign",campaign);
 return {url:u.toString(),campaign,channel,collectionEnabled:false as const,publicationAllowed:false as const};
 }

/** Read-only performance review of the existing owner aggregate. Never infer conversion or modify rankings. */
export function reviewPerformance(report:unknown){
 type State="unavailable"|"held"|"unobserved"|"observed";
 const result=(state:State,leaders:Placement[]=[],positiveTransactions:number|null=null)=>({state,leaders,positiveTransactions});
 if(!report||typeof report!=="object")return result("unavailable");
 const r=report as {enabled?:unknown;clicks?:unknown;placements?:unknown;channels?:unknown};
 const count=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
 if(typeof r.enabled!=="boolean"||!count(r.clicks)||!Array.isArray(r.placements)||!Array.isArray(r.channels))return result("unavailable");
 const seen=new Set<Placement>(),byPlacement:{placement:Placement;clicks:number}[]=[];
 let total=0;
 for(const row of r.placements){
  if(!row||!placements.includes(row.placement)||seen.has(row.placement)||!count(row.clicks))return result("unavailable");
  seen.add(row.placement);total+=row.clicks;byPlacement.push(row);
  if(!Number.isSafeInteger(total))return result("unavailable");
 }
 if(total!==r.clicks)return result("unavailable");
 let positive=0;const seenChannels=new Set<string>();
 for(const row of r.channels){
  if(!row||!channels.includes(row.channel)||seenChannels.has(row.channel)||!count(row.positive_transactions))return result("unavailable");
  seenChannels.add(row.channel);positive+=row.positive_transactions;if(!Number.isSafeInteger(positive))return result("unavailable");
 }
 if(!r.enabled)return result("held",[],positive);
 if(total===0)return result("unobserved",[],positive);
 const known=byPlacement.filter(row=>row.placement!=="unknown"&&row.clicks>0);
 const most=Math.max(0,...known.map(row=>row.clicks));
 return result("observed",known.filter(row=>row.clicks===most).map(row=>row.placement).sort(),positive);
}
