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
