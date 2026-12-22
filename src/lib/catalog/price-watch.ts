import type {WishlistOffer} from "./wishlist";
export type PriceChange={offerId:string;currentCents:number;currentVerifiedAt:string;previousCents:number;previousVerifiedAt:string};
export function uniquePriceChange(changes:readonly PriceChange[],offerId:string):PriceChange|undefined{
 const matches=changes.filter(c=>c.offerId===offerId);
 return matches.length===1?matches[0]:undefined;
}
export const validTarget=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0&&v<=100000000;
export function parseTarget(text:string){const s=text.trim();if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(s))return null;const [w,f=""]=s.split(".");const n=Number(w)*100+Number(f.padEnd(2,"0"));return validTarget(n)?n:null;}
export function priceWatch(offer:WishlistOffer,change:PriceChange|undefined,target:number|undefined,now:number){
 const verified=Date.parse(offer.verified_at),expiry=Date.parse(offer.expires_at);
 if(!Number.isFinite(now)||!Number.isFinite(verified)||!Number.isFinite(expiry)||verified>now||expiry<=now||offer.currency!=="USD"||!validTarget(offer.price_cents))return {targetMet:false,dropCents:null as number|null};
 const targetMet=validTarget(target)&&offer.price_cents<=target;
 const previous=change?Date.parse(change.previousVerifiedAt):NaN;
 const dropCents=change&&change.offerId===offer.id&&change.currentCents===offer.price_cents&&Date.parse(change.currentVerifiedAt)===verified&&validTarget(change.previousCents)&&Number.isFinite(previous)&&previous<verified&&previous>=now-90*86400000&&change.previousCents>offer.price_cents?change.previousCents-offer.price_cents:null;
 return {targetMet,dropCents};
}

// Historical observations are not retailer list prices or advertised sales.
export function reviewedPriceDrop(offer:WishlistOffer,change:PriceChange|undefined,now:number){
 if(!Number.isFinite(now)||!change)return null;
 const {dropCents}=priceWatch(offer,change,undefined,now);
 if(dropCents===null)return null;
 return {dropCents,previousCents:change.previousCents,previousVerifiedAt:change.previousVerifiedAt,percent:Math.floor(dropCents*100/change.previousCents)};
}

 // Prioritize saved items with current target or same-offer price-change evidence.
 export function savedOpportunityPriority(offers:readonly WishlistOffer[],changes:readonly PriceChange[],target:number|undefined,now:number){
  let priority=0;
  for(const offer of offers){
   const signal=priceWatch(offer,uniquePriceChange(changes,offer.id),target,now);
   priority=Math.max(priority,signal.targetMet?2:signal.dropCents!==null?1:0);
  }
  return priority;
 }
