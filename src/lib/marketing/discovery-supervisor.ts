import {taskWorkflow} from "./growth-overseer";
// Read-only workforce coordination. No task here authorizes execution or publication.
export type DiscoverySnapshot={authorizedSources:number|null;eligibleCandidates:number|null;eligibleOffers:number|null;attentionOffers:number|null;researchOpportunities:number|null;reviewedDemand:number|null;evidenceRecords:number|null};
export type Handoff={key:string;role:string;priority:number;status:"blocked"|"review"|"available";detail:string;href:string;execution:"human_only"};
const count=(n:number|null)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0?n:null;
export function discoveryHandoffs(s:DiscoverySnapshot):Handoff[]{
 const sources=count(s.authorizedSources),candidates=count(s.eligibleCandidates),offers=count(s.eligibleOffers),attention=count(s.attentionOffers),opportunities=count(s.researchOpportunities),demand=count(s.reviewedDemand),evidence=count(s.evidenceRecords);
 const rows:Handoff[]=[];
 const add=(key:string,role:string,priority:number,status:Handoff["status"],detail:string,href:string)=>rows.push({key,role,priority,status,detail,href,execution:"human_only"});
 add("quality","Product Quality",attention===null||attention>0?1:4,attention===null?"blocked":"review",attention===null?"Offer quality data unavailable. No health conclusion.":attention>0?attention+" stored offers require attention. Review these before promotion; independent safety and rights checks remain mandatory.":"No expired, blocked or expiring offers reported. Product-level quality worksheet remains temporary and advisory; no safety conclusion.","/admin/quality");
 add("sourcing","Product Discovery",2,sources===null||candidates===null||sources===0?"blocked":"review",sources===null||candidates===null?"Candidate or source report unavailable.":sources===0?"No recorded authorized sources. Owner authorization is required before sourcing.":candidates===0?"Authorized sources recorded; stage a permitted feed when available.":candidates+" eligible staged candidates reported. Review exact product identity and permissions.","/admin/discovery");
 add("evaluation","Product Evaluation",3,candidates===null||evidence===null||candidates===0?"blocked":"review",candidates===null||evidence===null?"Candidate or evidence count unavailable.":candidates===0?"No eligible staged candidates to evaluate.":evidence+" historical evidence records across all candidates. This count does not establish current or complete assessments; review each eligible candidate.","/admin/discovery");
 const trendKnown=opportunities!==null&&demand!==null&&demand<=opportunities;
 add("research","Trend Intelligence",4,!trendKnown?"blocked":"review",!trendKnown?"Research coverage unavailable.":demand+" of "+opportunities+" loaded opportunity hypotheses have a reviewed current US demand observation. This is not measured trend growth; collect or refresh comparable evidence.","/admin/discovery/opportunities");
 add("editorial","Editorial Content",5,"available","Evergreen private drafts can be prepared manually without eligible offers. No automatic transfer, approval or publication.","/admin/marketing/lab");
 add("campaign","Product Campaign",6,offers===null||offers===0?"blocked":"review",offers===null?"Offer count unavailable.":offers===0?"No database-eligible offers reported. Product campaigns remain dependent on authorized source-linked offers.":offers+" database-eligible offers reported; campaign-specific source and review gates still apply.","/admin/marketing/products");
 return rows.sort((a,b)=>a.priority-b.priority||a.key.localeCompare(b.key));
}

/** Choose the commercial bottleneck before suggesting optional preparation. No execution authority. */
export function commercePriority(s:DiscoverySnapshot):{key:string;title:string;reason:string;href:string}{
 const sources=count(s.authorizedSources),candidates=count(s.eligibleCandidates),offers=count(s.eligibleOffers),attention=count(s.attentionOffers);
 if([sources,candidates,offers,attention].some(v=>v===null))return {key:"evidence",title:"Restore commercial evidence",reason:"One or more critical reports are unavailable. Do not infer readiness or zero inventory.",href:"/admin/launch/overseer"};
 if(attention!>0)return {key:"quality",title:"Review catalog exceptions",reason:"Expired, blocked or expiring offers require review before promotion.",href:"/admin/quality"};
 if(sources===0)return {key:"authorization",title:"Obtain authorized seller access",reason:"No authorized source is recorded. Internal drafting cannot substitute for genuine purchasing opportunities.",href:taskWorkflow("source_access","sourcing")!};
 if(offers===0&&candidates===0)return {key:"intake",title:"Stage authorized products",reason:"A source is recorded but no eligible staged candidates or offers are reported. Use the existing import studio to stage a permitted feed.",href:taskWorkflow("catalog_pilot","sourcing")!};
 if(offers===0)return {key:"evaluation",title:"Review staged products",reason:"Candidates exist but no database-eligible offers are reported. Verify rights, safety and seller destinations.",href:"/admin/discovery"};
 return {key:"conversion",title:"Verify shopping and referral readiness",reason:"Eligible offers are reported. Verify distinct products, seller destinations, release approvals and actual referral evidence before scaling campaigns.",href:"/admin/marketing/revenue/attribution"};
}
