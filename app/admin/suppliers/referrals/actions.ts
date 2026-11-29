"use server";
import {redirect} from "next/navigation";
import {visualAccess} from "../../marketing/visual/access";
import {sellerDestination} from "../../../../src/lib/commerce/seller-connection";
const page="/admin/suppliers/referrals";
const read=(f:FormData,k:string)=>{const v=f.get(k);return typeof v==="string"?v.trim():"";};
const uuid=(v:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const valid=(v:string,min:number,max:number)=>v.length>=min&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
const timestamp=(v:string)=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v.replace("Z",".000Z");
const integer=(v:string,min:number,max:number)=>/^\d{1,9}$/.test(v)&&Number(v)>=min&&Number(v)<=max;
const fail=()=>redirect(page+"?message=invalid");
export async function saveAgreement(f:FormData){
 const a=await visualAccess();if(!a.ok)redirect("/admin/login");
 const supplier_id=read(f,"supplier_id"),agreement_reference=read(f,"agreement_reference"),effective_at=read(f,"effective_at"),expires_at=read(f,"expires_at"),approved_host=read(f,"approved_host"),commission_kind=read(f,"commission_kind"),value=read(f,"commission_value"),qualifying_terms=read(f,"qualifying_terms");
 if(!uuid(supplier_id)||!valid(agreement_reference,3,500)||!timestamp(effective_at)||!timestamp(expires_at)||Date.parse(expires_at)<=Math.max(Date.now(),Date.parse(effective_at))||!valid(qualifying_terms,3,3000)||!["percentage","fixed"].includes(commission_kind)||!integer(value,1,commission_kind==="percentage"?10000:100000000)||!sellerDestination("https://"+approved_host+"/product",[approved_host])||f.get("confirmed")!=="yes")return fail();
 const rights=["listing_rights","referral_rights","seller_checkout","seller_fulfillment","seller_returns"] as const;
 if(rights.some(k=>f.get(k)!=="yes"))return fail();
 const {data:review,error:reviewError}=await a.db.from("retail_supplier_reviews").select("decision,reviewed_at,asset_light_confirmed").eq("supplier_id",supplier_id).order("reviewed_at",{ascending:false}).order("id",{ascending:false}).limit(1).maybeSingle();
 if(reviewError||!review||review.decision!=="qualified"||review.asset_light_confirmed!==true||!Number.isFinite(Date.parse(review.reviewed_at))||Date.parse(review.reviewed_at)>Date.now()||Date.now()-Date.parse(review.reviewed_at)>90*86400000)return fail();
 const {error}=await a.db.from("supplier_referral_agreements").insert({supplier_id,agreement_reference,effective_at,expires_at,approved_host,commission_kind,commission_value:Number(value),qualifying_terms,listing_rights:true,referral_rights:true,seller_checkout:true,seller_fulfillment:true,seller_returns:true});
 redirect(page+"?message="+(error?"failed":"saved"));
}
export async function saveOffer(f:FormData){
 const a=await visualAccess();if(!a.ok)redirect("/admin/login");
 const agreement_id=read(f,"agreement_id"),sku=read(f,"sku"),title=read(f,"title"),raw=read(f,"purchase_url"),price=read(f,"price_cents"),shipping=read(f,"shipping_cents"),observed_at=read(f,"observed_at"),source_reference=read(f,"source_reference"),availability=read(f,"availability");
 if(!uuid(agreement_id)||!valid(sku,1,120)||!valid(title,3,180)||!valid(source_reference,3,500)||!integer(price,1,100000000)||(shipping!==""&&!integer(shipping,0,100000000))||!timestamp(observed_at)||Date.parse(observed_at)>Date.now()||Date.now()-Date.parse(observed_at)>86400000||!["available","unavailable"].includes(availability)||f.get("confirmed")!=="yes")return fail();
 const {data:g,error:e}=await a.db.from("supplier_referral_agreements").select("*").eq("id",agreement_id).maybeSingle();
 const {data:s,error:se}=await a.db.from("supplier_referral_suspensions").select("agreement_id").eq("agreement_id",agreement_id).maybeSingle();
 if(e||se||!g||s||Date.parse(g.effective_at)>Date.now()||Date.parse(g.expires_at)<=Date.now()||!g.listing_rights||!g.referral_rights||!g.seller_checkout||!g.seller_fulfillment||!g.seller_returns)return fail();
 const purchase_url=sellerDestination(raw,[g.approved_host]);if(!purchase_url)return fail();
 const {error}=await a.db.from("supplier_referral_offers").insert({supplier_id:g.supplier_id,agreement_id,sku,title,purchase_url,price_cents:Number(price),shipping_cents:shipping===""?null:Number(shipping),available:availability==="available",safety_verified:f.get("safety_verified")==="yes",source_reference,observed_at});
 redirect(page+"?message="+(error?"failed":"saved"));
}
export async function suspendAgreement(f:FormData){
 const a=await visualAccess();if(!a.ok)redirect("/admin/login");
 const agreement_id=read(f,"agreement_id"),reason=read(f,"reason");
 if(!uuid(agreement_id)||!valid(reason,3,1000)||f.get("confirmed")!=="yes")return fail();
 const {error}=await a.db.from("supplier_referral_suspensions").insert({agreement_id,reason});
 redirect(page+"?message="+(error?"failed":"suspended"));
}

export async function convertSupplierDraft(f:FormData){
 const a=await visualAccess();if(!a.ok)redirect("/admin/login");
 if(process.env.DEALWOVO_SUPPLIER_DRAFT_CONVERSION_ENABLED!=="true")redirect(page+"?message=conversion-held");
 const p_offer=read(f,"offer_id"),p_category=read(f,"category_id"),p_merchant=read(f,"merchant_id"),p_slug=read(f,"slug");
 if(![p_offer,p_category,p_merchant].every(uuid)||p_slug.length>150||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p_slug)||f.get("confirmed")!=="yes")return fail();
 const {data,error}=await a.db.rpc("convert_supplier_catalog_draft",{p_offer,p_category,p_merchant,p_slug,p_confirm:true});
 redirect(page+"?message="+(!error&&typeof data==="string"&&uuid(data)?"converted":"conversion-failed"));
}
