import {pageMetadata} from "../../src/lib/marketing/seo-readiness";
import {getAssistantOffers} from "../../src/lib/catalog/public";
import {assistantInitialRequest} from "../../src/lib/catalog/shopping-assistant";
import ShoppingAssistant from "./shopping-assistant";
import "./assistant.css";
export const dynamic="force-dynamic";
export const metadata=pageMetadata("/assistant");
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const [result,params]=await Promise.all([getAssistantOffers(),searchParams]);
 return <ShoppingAssistant preciseEnabled={process.env.DEALWOVO_PRECISE_BUDGET_ENABLED==="true"} initialRequest={assistantInitialRequest(params)} offers={result.offers} available={result.available}/>;
}
