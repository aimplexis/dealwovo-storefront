import type {AssistantOffer} from "./shopping-assistant";
import {readPreferences,preferredShopPaths,type Preferences} from "./discovery-preferences";
import {readRecent,type RecentState} from "./recent-discovery";
import {readSaved,type SavedProduct} from "./wishlist";
import {currentOffer} from "./merchandising";
import {priceWatch,type PriceChange} from "./price-watch";
import {featuredPriceSignals} from "./discovery-edit";

/** Local-only recommendation ranking; stored titles are never treated as product evidence. */
export function personalizedOffers(offers:readonly AssistantOffer[],prefs:Preferences,recent:RecentState,saved:readonly SavedProduct[],now:number,limit=5,changes:readonly PriceChange[]=[],historyAvailable=false){
 if(!Number.isFinite(now))return [];
 const safe=readPreferences(JSON.stringify(prefs));
 const history=readRecent(JSON.stringify(recent),now);
 const wishlist=readSaved(JSON.stringify(saved));
 const categories=new Set(preferredShopPaths(safe).map(p=>new URL(p.href,"https://dealwovo.invalid").searchParams.get("category")));
 const active=offers.filter(o=>currentOffer(o,now));
 const recentSlugs=new Set(history.items.map(i=>i.slug));
 const savedById=new Map(wishlist.map(i=>[i.id,i]));
 const relatedCategories=new Set(active.filter(o=>recentSlugs.has(o.product.slug)||savedById.has(o.product.id)).map(o=>o.product.category.slug));
 const drops=featuredPriceSignals(active,changes,historyAvailable,now);
 const everyday=new Set(["home","kitchen","essentials","beauty","wellness"]);
 const scored=active.flatMap(offer=>{
  const price=offer.price_cents;
  const priced=offer.currency==="USD"&&typeof price==="number"&&Number.isSafeInteger(price)&&price>0;
  if(safe.budget!=="all"&&(!priced||(safe.budget==="150plus"?price!<15000:price!>=Number(safe.budget)*100)))return [];
  const item=savedById.get(offer.product.id);
  const target=!!item&&priceWatch(offer,undefined,item.targetCents,now).targetMet;
  const reasons:string[]=[];let score=0;
  if(target){score+=12;reasons.push("Meets your saved price target");}
  if(categories.has(offer.product.category.slug)){score+=5;reasons.push("Matches your selected interests");}
  if(item){score+=3;reasons.push("Saved product");}
  if(recentSlugs.has(offer.product.slug)){score+=2;reasons.push("Recently viewed");}
  if(!item&&!recentSlugs.has(offer.product.slug)&&relatedCategories.has(offer.product.category.slug)){score+=4;reasons.push("Related department to your saved or recently viewed products");}
  if(!score)return [];
  const drop=drops.get(offer.id);
  if(drop){score+=2;reasons.push("Lower than an earlier reviewed price");}
  if(everyday.has(offer.product.category.slug)){score+=1;reasons.push("Everyday essentials department");}
  return [{offer,reasons,score,drop}];
 }).sort((a,b)=>b.score-a.score||Date.parse(b.offer.verified_at)-Date.parse(a.offer.verified_at)||a.offer.id.localeCompare(b.offer.id));
 const seen=new Set<string>();
 return scored.filter(x=>{if(seen.has(x.offer.product.id))return false;seen.add(x.offer.product.id);return true;}).slice(0,Math.max(0,Math.min(5,Math.floor(limit))));
}
