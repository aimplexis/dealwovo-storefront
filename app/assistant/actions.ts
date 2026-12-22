"use server";
import {publicSupabase} from "../../src/lib/supabase/public";
import {planShopping,type Request,type AssistantOffer} from "../../src/lib/catalog/shopping-assistant";
import {scanAssistantInventory} from "../../src/lib/catalog/assistant-inventory";
export async function searchAssistant(request:Request){
 if(!request||typeof request.need!=="string"||typeof request.category!=="string"||typeof request.maxBudget!=="string"||!["self","gift"].includes(request.purpose))return null;
 const plan=planShopping(request);if(!plan.ok)return null;
 const db=publicSupabase();if(!db)return null;
 const now=new Date().toISOString();
 try{
  return await scanAssistantInventory(async(after,size)=>{
   let q=db.from("catalog_offers").select("id,price_cents,currency,verified_at,expires_at,product:catalog_products!inner(id,slug,title,description,image_url,category:catalog_categories!inner(slug,name)),merchant:catalog_merchants!inner(name)",{count:"exact"}).eq("status","approved").lte("verified_at",now).gt("expires_at",now).order("id").limit(size);
   if(plan.category!=="all")q=q.eq("product.category.slug",plan.category);
   if(plan.maxCents!==null){q=q.eq("currency","USD").gt("price_cents",0);q=plan.exclusive?q.lt("price_cents",plan.maxCents):q.lte("price_cents",plan.maxCents);}
   if(after)q=q.gt("id",after);
   const r=await q;
   return {data:r.data as unknown as AssistantOffer[]|null,count:r.count,error:r.error};
  },plan,Date.parse(now));
 }catch{return null;}
}
