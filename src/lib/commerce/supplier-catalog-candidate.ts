import {assessSellerConnection} from "./seller-connection";
export type SupplierAgreement={id:string;supplier_id:string;agreement_reference:string;effective_at:string;expires_at:string;approved_host:string;commission_kind:string;commission_value:number;listing_rights:boolean;referral_rights:boolean;seller_checkout:boolean;seller_fulfillment:boolean;seller_returns:boolean};
export type SupplierOffer={id:string;supplier_id:string;agreement_id:string;sku:string;title:string;purchase_url:string;price_cents:number;shipping_cents:number|null;currency:string;available:boolean;safety_verified:boolean;observed_at:string;agreement_current:boolean};
export type SupplierReview={supplier_id:string;decision:string;reviewed_at:string;asset_light_confirmed:boolean};
export function supplierCatalogCandidate(offer:SupplierOffer,agreement:SupplierAgreement|undefined,seller:{id:string;legal_name:string}|undefined,review:SupplierReview|undefined,now:number){
 const hold=(reason:string)=>({eligible:false as const,reason});
 if(!agreement||!seller||offer.agreement_id!==agreement.id||offer.supplier_id!==agreement.supplier_id||seller.id!==agreement.supplier_id)return hold("identity_unverified");
 const effective=Date.parse(agreement.effective_at);
 if(offer.agreement_current!==true||!Number.isFinite(effective)||effective>now)return hold("agreement_held");
 const reviewed=Date.parse(review?.reviewed_at??"");
 if(!review||review.supplier_id!==seller.id||review.decision!=="qualified"||review.asset_light_confirmed!==true||!Number.isFinite(reviewed)||reviewed>now||now-reviewed>90*86400000)return hold("qualification_required");
 if(typeof offer.title!=="string"||!offer.title.trim()||offer.title.length>180)return hold("invalid_title");
 if(!["percentage","fixed"].includes(agreement.commission_kind))return hold("compensation_unverified");
 const result=assessSellerConnection({mode:"supplier_referral",sellerId:seller.id,sellerName:seller.legal_name,sku:offer.sku,approved:true,listingRights:agreement.listing_rights,referralRights:agreement.referral_rights,sellerManagedCheckout:agreement.seller_checkout,sellerManagedFulfillment:agreement.seller_fulfillment,sellerManagedReturns:agreement.seller_returns,safetyVerified:offer.safety_verified,approvedHosts:[agreement.approved_host],purchaseUrl:offer.purchase_url,priceCents:offer.price_cents,shippingCents:offer.shipping_cents,currency:offer.currency,available:offer.available,observedAt:offer.observed_at,authorizationExpiresAt:agreement.expires_at,agreementReference:agreement.agreement_reference,compensation:agreement.commission_kind==="percentage"?{kind:"percentage",basisPoints:agreement.commission_value}:{kind:"fixed",cents:agreement.commission_value}},now);
 if(!result.eligible)return result;
 return {...result,offerId:offer.id,title:offer.title,sku:offer.sku,catalogStatus:"private_candidate" as const,missingCatalogEvidence:["Canonical product identity and category","Original description and authorized imagery","Seller terms and referral attribution review","Independent catalog publication approval"]};
}
