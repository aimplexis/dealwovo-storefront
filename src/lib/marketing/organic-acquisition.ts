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
