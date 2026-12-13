import {editorialTopics,prepareEditorialDraft} from "./editorial-discovery";
import {rankConsumerDemand,type ResearchOpportunity,type DemandObservation} from "./consumer-demand";
import {competitiveOpportunities,type CompetitiveObservation} from "./competitive-intelligence";
export type CampaignPlanInput={day:string;mode:string;eligibleOffers:number|null;authorizedSources:number|null;recentTopics:readonly string[];opportunities?:readonly ResearchOpportunity[]|null;demandEvidence?:readonly DemandObservation[]|null;competitiveEvidence?:readonly CompetitiveObservation[]|null};
const channels=["social","website","newsletter"] as const;
export function planMarketingCampaign(input:CampaignPlanInput){
 const {day,mode,eligibleOffers,authorizedSources,recentTopics}=input;
 const date=Date.parse(day+"T00:00:00Z");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==day||!["observe","internal"].includes(mode)||!Array.isArray(recentTopics)||recentTopics.length>100)return null;
 const known=(n:number|null)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
 const productStatus=!known(eligibleOffers)||!known(authorizedSources)?"evidence_unavailable":eligibleOffers===0||authorizedSources===0?"partner_or_catalog_required":"existing_product_workflow_review";
 const evergreen=editorialTopics.filter(t=>t.key!=="seasonal"&&!recentTopics.includes(t.key));
 if(!evergreen.length)return {day,productStatus,topic:null,drafts:[],state:"rotation_exhausted" as const,modelCalls:0,publicationAllowed:false as const};
 const ranked=rankConsumerDemand(input.opportunities??null,input.demandEvidence??null,day);
 const selected=ranked?.find(r=>evergreen.some(t=>t.key===r.topic));
 const competitive=competitiveOpportunities(input.competitiveEvidence??null,day)?.find(r=>evergreen.some(t=>t.key===r.topic)&&(!selected||r.topic===selected.topic));
 const rotation=((Math.floor(date/86400000)%evergreen.length)+evergreen.length)%evergreen.length;
 const topic=evergreen.find(t=>t.key===(selected?.topic??competitive?.topic))??evergreen[rotation];
 const selection=selected?"reviewed_demand":competitive?"reviewed_competitive_hypothesis":ranked===null?"research_unavailable":"evergreen_fallback";
 const drafts=mode==="internal"?channels.map(channel=>prepareEditorialDraft(topic.key,channel)).filter(d=>d!==null):[];
 return {day,productStatus,topic:topic.key,selection,demandBasis:selected??null,competitiveBasis:competitive??null,objective:"Qualified visits to original shopping guidance",destination:topic.href,taskKey:"editorial:"+day+":"+topic.key,drafts,state:mode==="internal"?"private_drafts" as const:"plan_only" as const,modelCalls:0,publicationAllowed:false as const,reviewRequired:true as const,measurement:"Measure qualified visits and seller referrals only after approved distribution and attribution."};
}

/** Exact recorded editorial labels only; legacy themes are not equivalent to topic IDs. */
export function recentEditorialTopics(rows:unknown,total:unknown):string[]|null{
 if(!Array.isArray(rows)||!Number.isSafeInteger(total)||total!==rows.length||rows.length>100)return null;
 const keys=new Set<string>();
 for(const row of rows){
  if(!row||typeof row.campaign_name!=="string"||!["draft","reviewed","archived"].includes(row.status))return null;
  const topic=editorialTopics.find(t=>t.label===row.campaign_name);
  if(topic)keys.add(topic.key);
 }
 return [...keys].sort();
}
