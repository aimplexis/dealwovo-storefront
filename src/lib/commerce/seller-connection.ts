// Shared eligibility for authorized retailer and supplier referrals.
// Input must come from reviewed server-side records, never shopper-supplied URLs.
export type SellerConnection={
 mode:"affiliate"|"supplier_referral";
 sellerId:string; sellerName:string; sku:string;
 approved:boolean; listingRights:boolean; referralRights:boolean;
 sellerManagedCheckout:boolean; sellerManagedFulfillment:boolean;
 sellerManagedReturns:boolean; safetyVerified:boolean;
 approvedHosts:readonly string[]; purchaseUrl:string;
 priceCents:number; shippingCents:number|null; currency:string;
 available:boolean; observedAt:string; authorizationExpiresAt:string;
 agreementReference:string;
 compensation:{kind:"percentage";basisPoints:number}|{kind:"fixed";cents:number};
};
const clean=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
const amount=(v:unknown,min=0):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=min&&v<=100000000;
export function sellerDestination(raw:string,hosts:readonly string[]):string|null{
 if(!clean(raw,4096)||!Array.isArray(hosts)||hosts.length<1||hosts.length>50)return null;
 try{
  const u=new URL(raw);
  const host=u.hostname;
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!host.includes(".")||host.endsWith(".")||/^[\d.]+$/.test(host)||/\.(local|localhost|internal|test|invalid|example|onion)$/.test(host)||!hosts.some(h=>h===host)||u.pathname==="/")return null;
  return u.toString();
 }catch{return null;}
}
export function assessSellerConnection(o:SellerConnection,now=Date.now()){
 const held=(reason:string)=>({eligible:false as const,reason});
 if(!Number.isFinite(now)||!o||!["affiliate","supplier_referral"].includes(o.mode)||!clean(o.sellerId,160)||!clean(o.sellerName,160)||!clean(o.sku,120))return held("invalid_identity");
 if(o.approved!==true||o.listingRights!==true||o.referralRights!==true||!clean(o.agreementReference,500))return held("authorization_required");
 if(o.sellerManagedCheckout!==true||o.sellerManagedFulfillment!==true||o.sellerManagedReturns!==true||o.safetyVerified!==true)return held("seller_responsibility_unverified");
 const expiry=Date.parse(o.authorizationExpiresAt),observed=Date.parse(o.observedAt);
 if(!Number.isFinite(expiry)||expiry<=now)return held("authorization_expired");
 if(!Number.isFinite(observed)||observed>now||now-observed>86400000)return held("stale_offer");
 if(o.available!==true||o.currency!=="USD"||!amount(o.priceCents,1)||(o.shippingCents!==null&&!amount(o.shippingCents)))return held("offer_unverified");
 const url=sellerDestination(o.purchaseUrl,o.approvedHosts);if(!url)return held("destination_unverified");
 const c=o.compensation;
 if(!c||!(c.kind==="percentage"&&Number.isSafeInteger(c.basisPoints)&&c.basisPoints>0&&c.basisPoints<=10000||c.kind==="fixed"&&amount(c.cents,1)))return held("compensation_unverified");
 // Estimate only; actual commission requires partner transaction evidence.
 const estimatedCommissionCents=c.kind==="percentage"?Math.floor(o.priceCents*c.basisPoints/10000):c.cents;
 return {eligible:true as const,url,sellerName:o.sellerName,priceCents:o.priceCents,deliveredSubtotalCents:o.shippingCents===null?null:o.priceCents+o.shippingCents,estimatedCommissionCents,cta:"Shop at "+o.sellerName,disclosure:"Dealwovo may earn a commission. Purchase, payment, delivery and returns are managed by the seller.",publicationAllowed:false as const};
}
