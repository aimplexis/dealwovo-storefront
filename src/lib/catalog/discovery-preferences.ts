import {matchesShopBudget,type Filters} from "./shop-filters";
import {assistantSearchHref} from "./shopping-assistant";
export const interests=[
 {id:"tech",label:"Technology",href:"/lifestyle#tech",description:"Useful device accessories and technology ideas."},
 {id:"home",label:"Home & living",href:"/lifestyle#home",description:"Comfort and organization for everyday life."},
 {id:"coffee",label:"Coffee & cooking",href:"/lifestyle#coffee",description:"Thoughtful tools for your daily ritual."},
 {id:"care",label:"Personal care",href:"/lifestyle#care",description:"Practical ideas for your routine."},
 {id:"travel",label:"Travel",href:"/lifestyle#travel",description:"Packing and travel convenience."},
 {id:"social",label:"Family & social",href:"/lifestyle#social",description:"Shared activities and meaningful gifts."}
] as const;
export const discoveryBudgets=[["all","Any budget"],["25","Under $25"],["50","Under $50"],["100","Under $100"],["150plus","$150 and up"]] as const;
export type Preferences={interests:string[];budget:string};
export const emptyPreferences=():Preferences=>({interests:[],budget:"all"});
export const preferenceKey="dealwovo.discovery.v1";
export const preferenceChanged="dealwovo:discovery-preferences-changed";
const categories:Record<string,string>={tech:"electronics",home:"home",coffee:"kitchen",care:"beauty",travel:"travel",social:"toys"};
export function readPreferences(raw:string|null):Preferences{
 if(!raw||raw.length>2048)return emptyPreferences();
 try{const v=JSON.parse(raw);if(!v||typeof v!=="object"||Array.isArray(v)||!Array.isArray(v.interests))return emptyPreferences();
 return {interests:interests.filter(i=>v.interests.includes(i.id)).map(i=>i.id),budget:discoveryBudgets.some(([id])=>id===v.budget)?v.budget:"all"};
 }catch{return emptyPreferences();}
}
export function discoveryPaths(p:Preferences){return interests.filter(i=>p.interests.includes(i.id));}

/** Explicitly selected browser preferences become ordinary catalog filter links, never a tracking profile. */
export function preferredShopPaths(p:Preferences){
 const safe=readPreferences(JSON.stringify(p));
 return discoveryPaths(safe).map(i=>({id:i.id,label:i.label,href:"/shop?"+new URLSearchParams({category:categories[i.id],budget:safe.budget}).toString()+"#verified-offers",assistantHref:assistantSearchHref("",categories[i.id],safe.budget)}));
}

/** Stable partition of already eligible, loaded offers. No product is added or excluded. */
export function prioritizePreferredOffers<T extends {price_cents:number|null;currency:string;product:{category:{slug:string}}}>(offers:readonly T[],prefs:Preferences){
 const safe=readPreferences(JSON.stringify(prefs));
 const selected=new Set(safe.interests.map(i=>categories[i]));
 if(!selected.size&&safe.budget==="all")return {offers:[...offers],matched:0};
 const matched:T[]=[],other:T[]=[];
 for(const offer of offers){
  ((selected.size===0||selected.has(offer.product.category.slug))&&matchesShopBudget(offer,safe.budget as Filters["budget"])?matched:other).push(offer);
 }
 return {offers:[...matched,...other],matched:matched.length};
}
