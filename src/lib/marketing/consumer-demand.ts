import {trendSignal} from "./trend-intelligence";
import type {Evidence} from "./opportunity";
export type ResearchOpportunity={id:string;department:string;title:string};
export type DemandObservation=Evidence&{opportunity_id:string};
const departmentTopics:Record<string,string>={"electronics":"discover","technology":"discover","kitchen":"easier","kitchen & dining":"easier","home":"easier","home & living":"easier","beauty":"luxuries","beauty & personal care":"luxuries","travel":"weekend","travel essentials":"weekend","games":"weekend","gifts":"moments","gifts & occasions":"moments"};
export function rankConsumerDemand(opportunities:readonly ResearchOpportunity[]|null,evidence:readonly DemandObservation[]|null,today:string){
 if(!Array.isArray(opportunities)||!Array.isArray(evidence)||opportunities.length>100||evidence.length>10000)return null;
 const ranked:{topic:string;rating:number;opportunityId:string;title:string;observedOn:string;source:string}[]=[];
 const seen=new Set<string>();
 for(const o of opportunities){
  if(!o||typeof o.id!=="string"||typeof o.department!=="string"||typeof o.title!=="string"||seen.has(o.id))continue;
  seen.add(o.id);
  const topic=departmentTopics[o.department.trim().toLowerCase()];
  if(typeof topic!=="string")continue;
  const signal=trendSignal(evidence.filter(e=>e.opportunity_id===o.id),today);
  if(signal.status!=="reviewed"||signal.rating===null||!signal.observation)continue;
  ranked.push({topic,rating:signal.rating,opportunityId:o.id,title:o.title,observedOn:signal.observation.observed_on,source:signal.observation.source_url});
 }
 return ranked.sort((a,b)=>b.rating-a.rating||b.observedOn.localeCompare(a.observedOn)||a.opportunityId.localeCompare(b.opportunityId));
}
