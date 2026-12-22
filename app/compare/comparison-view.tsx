"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {SaveProduct} from "../../src/components/WishlistProvider";
import {useEffect,useMemo,useState} from "react";
import {currentComparison,comparePrices,selectedValueEvidence,comparisonHref,comparisonDifferencePrice,comparisonPrice as price} from "../../src/lib/catalog/comparison";
import type {AssistantOffer} from "../../src/lib/catalog/shopping-assistant";
export default function ComparisonView({ids,invalid,offers,available}:{ids:string[];invalid:boolean;offers:AssistantOffer[];available:boolean}){
 const router=useRouter();
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const update=()=>setNow(Date.now());const i=window.setInterval(update,30000);const refresh=()=>{update();if(ids.length)router.refresh();};window.addEventListener("focus",refresh);return()=>{window.clearInterval(i);window.removeEventListener("focus",refresh);};},[router,ids.length]);
 const current=useMemo(()=>currentComparison(offers,ids,now),[offers,ids,now]),summary=comparePrices(current),valueEvidence=selectedValueEvidence(current,now);
 return <main className="dw-compare-page"><section className="dw-compare-hero"><div className="wrap"><h1>Compare offers</h1><p>Compare up to four reviewed offers, side by side. See what matters before visiting the retailer.</p><Link className="dw-compare-action" href="/shop#verified-offers">Browse products ↗</Link></div></section><section className="wrap dw-compare-body">
 {invalid?<p role="alert" className="dw-compare-notice">This comparison link is invalid. Select up to four distinct offers from the Shop or Shopping Assistant.</p>:!available?<p role="alert" className="dw-compare-notice">The catalog is unavailable. Reload later; no stale comparison is displayed.</p>:!ids.length?<div className="dw-compare-notice"><h2>Select offers to compare</h2><p>Choose the Compare offer checkbox on product cards in the Shop or Shopping Assistant. You can compare two to four offers in one view.</p><Link href="/assistant">Find products with the Shopping Assistant ↗</Link></div>:<>
 <p role="status">{current.length} of {ids.length} selected offers are currently eligible. {current.length<ids.length?"Some selected offers are no longer available or have expired; they are omitted.":""}</p>
 {current.length===1&&<p className="dw-compare-notice">Only one offer is eligible. Choose another offer to compare.</p>}
 {summary&&<div className="dw-compare-summary"><strong>Recorded USD price range: {price(summary.min,"USD")} – {price(summary.max,"USD")}</strong><span>Difference between the selected recorded prices: {comparisonDifferencePrice(summary.difference)}. These share a catalog product record; verify variant, condition, shipping and final price independently. This is not a discount or guaranteed saving.</span></div>}
 {current.length>0&&<div className="dw-compare-scroll" tabIndex={0} role="region" aria-label="Offer comparison table, scroll horizontally on narrow screens"><table className="dw-compare-table"><caption>Selected retailer offers — recorded information, not live inventory</caption><thead><tr><th scope="col">Compare</th>{current.map(o=><th scope="col" key={o.id}><Link href={"/product/"+o.product.slug}><div className="dw-compare-image">{o.product.image_url?<img src={o.product.image_url} alt={o.product.title} loading="lazy" referrerPolicy="no-referrer"/>:<span aria-hidden="true">✳</span>}</div><span>{o.product.title}</span></Link></th>)}</tr></thead><tbody>
 <tr><th scope="row">Recorded price</th>{current.map(o=><td key={o.id}><strong>{price(o.price_cents,o.currency)}</strong></td>)}</tr>
 {summary&&<tr><th scope="row">Difference from lowest selected recorded price</th>{valueEvidence.map(e=><td key={e.id}>{e.recordedDifferenceCents===0?"Lowest selected recorded price":e.recordedDifferenceCents!==null?price(e.recordedDifferenceCents,"USD")+" higher":"Not comparable"}</td>)}</tr>}
 <tr><th scope="row">Delivered cost, warranty and return terms</th>{current.map(o=><td key={o.id}>Not independently verified; check retailer.</td>)}</tr>
 <tr><th scope="row">Buying considerations</th>{valueEvidence.map(e=><td key={e.id}><ul>{e.checks.map(check=><li key={check}>{check}</li>)}</ul></td>)}</tr>
 <tr><th scope="row">Retailer</th>{current.map(o=><td key={o.id}>{o.merchant.name}</td>)}</tr>
 <tr><th scope="row">Category</th>{current.map(o=><td key={o.id}>{o.product.category.name}</td>)}</tr>
 <tr><th scope="row">Description</th>{current.map(o=><td key={o.id}>{o.product.description||"No description supplied"}</td>)}</tr>
 <tr><th scope="row">Reviewed (UTC)</th>{current.map(o=><td key={o.id}>{o.verified_at.slice(0,10)}</td>)}</tr>
 <tr><th scope="row">Offer review expires (UTC)</th>{current.map(o=><td key={o.id}>{new Date(o.expires_at).toISOString().slice(0,16).replace("T"," ")}</td>)}</tr>
 <tr><th scope="row">Explore</th>{current.map(o=><td key={o.id}><a href={"/out/"+o.id+"?placement=compare"} rel="sponsored nofollow noreferrer" className="dw-compare-action">Visit retailer ↗</a><SaveProduct id={o.product.id} title={o.product.title}/><Link className="dw-compare-remove" href={comparisonHref(ids.filter(id=>id!==o.id))}>Remove offer</Link></td>)}</tr></tbody></table></div>}
 </>}
 <p className="dw-compare-legal">Overall value and quality cannot be ranked with the available evidence. We compare recorded catalog information, not independently tested performance, ratings, shipping or live availability. Final prices, terms and stock are at the retailer. Some links may earn Dealwovo a commission. <Link href="/affiliate-disclosure">Affiliate disclosure</Link>. Separate Amazon editorial links are excluded. Comparison selections are in the page URL; no account or saved shopping profile is required.</p></section></main>;
}
