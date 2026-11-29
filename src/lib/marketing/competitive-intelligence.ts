import {validExternalHttps} from "../catalog/feed-csv";
import {editorialTopics} from "./editorial-discovery";
export type CompetitiveObservation={id:string;topic:string;competitorUrl:string;query:string;observedOn:string;geography:string;observedFeature:string;shopperNeed:string;proposedImprovement:string;reviewed:boolean;gapRating:number|null};
function day(value:string){const n=Date.parse(value+"T00:00:00Z");return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:NaN;}
const clean=(v:unknown,min:number,max:number):v is string=>typeof v==="string"&&v.trim().length>=min&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
export function competitiveOpportunities(rows:readonly CompetitiveObservation[]|null,today:string){
 const now=day(today);
 if(!Array.isArray(rows)||rows.length>100||!Number.isFinite(now))return null;
 const seen=new Set<string>(),out:CompetitiveObservation[]=[];
 for(const r of rows){
  if(!r||!clean(r.id,1,120)||seen.has(r.id))continue;
  seen.add(r.id);
  const age=(now-day(r.observedOn))/86400000;
  if(!Number.isFinite(age)||age<0||age>30||r.reviewed!==true||r.geography!=="United States"||!clean(r.competitorUrl,10,2000)||!validExternalHttps(r.competitorUrl)||!clean(r.query,3,200)||!clean(r.observedFeature,20,1000)||!clean(r.shopperNeed,20,1000)||!clean(r.proposedImprovement,20,1000)||typeof r.gapRating!=="number"||!Number.isInteger(r.gapRating)||r.gapRating<0||r.gapRating>100||!editorialTopics.some(t=>t.key===r.topic&&t.key!=="seasonal"))continue;
  const host=new URL(r.competitorUrl).hostname.toLowerCase().replace(/\.$/,"");
  if(host==="dealwovo.com"||host.endsWith(".dealwovo.com"))continue;
  out.push(r);
 }
 return out.sort((a,b)=>(b.gapRating??0)-(a.gapRating??0)||b.observedOn.localeCompare(a.observedOn)||a.id.localeCompare(b.id)).map(r=>({topic:r.topic,observationId:r.id,source:r.competitorUrl,observedOn:r.observedOn,query:r.query,shopperNeed:r.shopperNeed,proposedImprovement:r.proposedImprovement,rating:r.gapRating!,reviewRequired:true as const,publicationAllowed:false as const,basis:"Reviewed competitor observation and editorial hypothesis; not measured demand or a verified market-wide gap."}));
}
