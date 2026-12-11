import {guides,guidePath} from "./shopping-guides";
import {rankConsumerDemand,type ResearchOpportunity,type DemandObservation} from "./consumer-demand";
const topicGuides:Record<string,readonly string[]>={unexpected:["small-desk-organization-guide"],easier:["kitchen-organization-buying-guide","coffee-station-buying-guide","small-desk-organization-guide"],discover:["wireless-headphone-buying-guide","usb-c-charger-buying-guide"],luxuries:["coffee-station-buying-guide"],guides:[],moments:["thoughtful-gifts-under-25"],weekend:["travel-toiletry-bag-buying-guide"],seasonal:["holiday-shopping-budget-guide"]};
export function relatedShoppingGuides(slug:string){
 const current=guides.find(g=>g.slug===slug);if(!current)return [];
 const groups=Object.values(topicGuides).filter(group=>group.includes(slug));
 return guides.filter(g=>g.slug!==slug).sort((a,b)=>{
 const score=(g:typeof guides[number])=>Number(groups.some(group=>group.includes(g.slug)))*2+Number(g.category===current.category);
 return score(b)-score(a)||a.slug.localeCompare(b.slug);
 }).slice(0,3);
}
export function organicAcquisitionPlan(opportunities:readonly ResearchOpportunity[]|null,evidence:readonly DemandObservation[]|null,today:string){
 const ranked=rankConsumerDemand(opportunities,evidence,today);
 return guides.map(g=>{
 const basis=ranked?.find(r=>topicGuides[r.topic]?.includes(g.slug))??null;
 return {slug:g.slug,title:g.title,destination:guidePath(g.slug),shoppingDestination:g.href,searchIntent:g.title,related:relatedShoppingGuides(g.slug).map(x=>guidePath(x.slug)),basis,selection:basis?"reviewed_department_demand":ranked===null?"research_unavailable":"editorial_hypothesis",indexingAllowed:false as const,reviewRequired:true as const,measurement:"After authorized launch, measure organic landing visits, guide-to-shop clicks and qualifying seller referrals."};
 }).sort((a,b)=>(b.basis?.rating??-1)-(a.basis?.rating??-1)||a.slug.localeCompare(b.slug));
}

/** Shared campaign-to-search handoff; no external execution or publication authority. */
export function acquisitionHandoffs(topic:string,productStatus:string,mode:string){
 if(!["observe","internal"].includes(mode)||!Object.prototype.hasOwnProperty.call(topicGuides,topic))return [];
 const selected=guides.filter(g=>topicGuides[topic].includes(g.slug));
 const rows=[{key:"research",title:"Review market evidence",href:"/admin/discovery/opportunities",detail:"Confirm dated demand judgments before treating the topic as a commercial opportunity."},
 {key:"seo",title:"Prepare search visibility",href:"/admin/marketing/seo",detail:"Review existing guide metadata and intent. Indexing remains held."},
 ...selected.map(g=>({key:"guide:"+g.slug,title:g.title,href:guidePath(g.slug),detail:"Review this existing guide and its shopping destination before distribution."})),
 {key:"content",title:"Prepare original content",href:"/admin/marketing/lab",detail:"Review copy and creative for the selected campaign."},
 {key:"social",title:"Review distribution readiness",href:"/admin/marketing/social",detail:"Prepare approved assets and destinations; no automatic posting."},
 {key:"products",title:"Product campaign eligibility",href:productStatus==="existing_product_workflow_review"?"/admin/marketing/products":"/admin/imports/connect",detail:productStatus==="existing_product_workflow_review"?"Review eligible product campaign packs and source rights.":"Product campaigns held until authorized catalog evidence is available."},
 {key:"measurement",title:"Review acquisition evidence",href:"/admin/marketing/revenue/attribution",detail:"Use actual approved attribution; no traffic or conversion is inferred."}];
 return rows.map(r=>({...r,publicationAllowed:false as const}));
}
