import {recordNavigation} from "../../../src/lib/marketing/record-navigation";
import {NextResponse} from "next/server";
import {getCurrentOfferDestination} from "../../../src/lib/catalog/public";
export const dynamic="force-dynamic";
export const runtime="nodejs";
/**
 * URL is resolved exclusively from approved, non-expired database offers.
 * No redirect target can be supplied in query parameters.
 * No PII, raw IP addresses, or browser fingerprints are collected.
 */
export async function GET(request:Request,{params}:{params:Promise<{offerId:string}>}){
 const {offerId}=await params;
 const destination=await getCurrentOfferDestination(offerId);
 if(!destination){
  return new Response(`<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offer unavailable | Dealwovo</title><style>body{margin:0;background:#151625;color:#f7f7fa;font:1rem/1.6 system-ui,sans-serif}main{max-width:36rem;margin:8vh auto;padding:24px}a{display:block;color:#fff;background:#7350ce;padding:12px 16px;border-radius:8px;margin:12px 0;text-decoration:underline}a:focus-visible{outline:3px solid white;outline-offset:4px}</style></head><body><main><p>DEALWOVO</p><h1>This retailer offer is unavailable.</h1><p>It may have expired or changed. Explore current reviewed offers or get help finding another product.</p><a href="/shop#verified-offers">Browse current offers</a><a href="/assistant">Get shopping guidance</a><a href="/">Return to Dealwovo</a></main></body></html>`,{status:404,headers:{"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow","Content-Type":"text/html; charset=utf-8","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}});
 }
 // Operational logs show attempted outbound navigation, NOT confirmed sales.
 await recordNavigation(request,offerId);
 const response=NextResponse.redirect(destination,302);
 response.headers.set("Cache-Control","private, no-store, max-age=0");
 response.headers.set("Referrer-Policy","no-referrer");
 response.headers.set("X-Robots-Tag","noindex, nofollow");
 return response;
}
