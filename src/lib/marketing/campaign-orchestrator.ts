import {editorialTopics,prepareEditorialDraft} from "./editorial-discovery";
export type CampaignPlanInput={day:string;mode:string;eligibleOffers:number|null;authorizedSources:number|null;recentTopics:readonly string[]};
const channels=["social","website","newsletter"] as const;
export function planMarketingCampaign(input:CampaignPlanInput){
 const {day,mode,eligibleOffers,authorizedSources,recentTopics}=input;
 const date=Date.parse(day+"T00:00:00Z");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==day||!["observe","internal"].includes(mode)||!Array.isArray(recentTopics)||recentTopics.length>100)return null;
 const known=(n:number|null)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
 const productStatus=!known(eligibleOffers)||!known(authorizedSources)?"evidence_unavailable":eligibleOffers===0||authorizedSources===0?"partner_or_catalog_required":"existing_product_workflow_review";
 const evergreen=editorialTopics.filter(t=>t.key!=="seasonal"&&!recentTopics.includes(t.key));
 if(!evergreen.length)return {day,productStatus,topic:null,drafts:[],state:"rotation_exhausted" as const,modelCalls:0,publicationAllowed:false as const};
 const topic=evergreen[Math.floor(date/86400000)%evergreen.length+evergreen.length>=0?((Math.floor(date/86400000)%evergreen.length)+evergreen.length)%evergreen.length:0];
 const drafts=mode==="internal"?channels.map(channel=>prepareEditorialDraft(topic.key,channel)).filter(d=>d!==null):[];
 return {day,productStatus,topic:topic.key,objective:"Qualified visits to original shopping guidance",destination:topic.href,taskKey:"editorial:"+day+":"+topic.key,drafts,state:mode==="internal"?"private_drafts" as const:"plan_only" as const,modelCalls:0,publicationAllowed:false as const,reviewRequired:true as const,measurement:"Measure qualified visits and seller referrals only after approved distribution and attribution."};
}
