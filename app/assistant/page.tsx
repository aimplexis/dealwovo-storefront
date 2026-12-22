import {pageMetadata} from "../../src/lib/marketing/seo-readiness";
import {publicSupabase} from "../../src/lib/supabase/public";
import {assistantInitialRequest} from "../../src/lib/catalog/shopping-assistant";
import ShoppingAssistant from "./shopping-assistant";
import "./assistant.css";
export const dynamic="force-dynamic";
export const metadata=pageMetadata("/assistant");
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;
 const db=publicSupabase();
 const result=db?await db.from("catalog_categories").select("slug,name").eq("status","published").order("name"):null;
 return <ShoppingAssistant initialRequest={assistantInitialRequest(params)} categories={result?.data??[]} available={!!result&&!result.error}/>;
}
