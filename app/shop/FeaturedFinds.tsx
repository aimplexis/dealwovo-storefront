"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {discoveryOffers,featuredPriceSignals} from "../../src/lib/catalog/discovery-edit";
import type {AssistantOffer} from "../../src/lib/catalog/shopping-assistant";
import type {PriceChange} from "../../src/lib/catalog/price-watch";
export default function FeaturedFinds({offers,available,initialNow,changes=[],priceHistoryAvailable=false}:{offers:AssistantOffer[];available:boolean;initialNow:number;changes?:PriceChange[];priceHistoryAvailable?:boolean}){
 const [now,setNow]=useState(initialNow),router=useRouter();
 useEffect(()=>{const tick=()=>setNow(Date.now());tick();const id=window.setInterval(tick,30000);const focus=()=>{tick();router.refresh();};window.addEventListener("focus",focus);return()=>{window.clearInterval(id);window.removeEventListener("focus",focus)};},[router]);
 const rows=available?discoveryOffers(offers,now,5):[];
 const signals=featuredPriceSignals(rows,changes,priceHistoryAvailable,now);
 return <section className="dw-featured-five" aria-labelledby="dw-featured-five-title">
 <header><span className="dw2-eyebrow">THE VERIFIED EDIT</span><h2 id="dw-featured-five-title">Featured products.</h2><p>{rows.length?"Recently reviewed finds across departments.":"Discover products as reviewed offers become available."}</p></header>
 {rows.length?<><div className="dw-featured-five-grid">{rows.map(o=><Link key={o.product.id} className="dw-featured-five-card" href={"/product/"+o.product.slug}><div className="dw-featured-five-picture">{o.product.image_url?<img src={o.product.image_url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/>:<span aria-hidden="true">✳</span>}</div><div className="dw-featured-five-copy"><small>{o.product.category.name}</small><strong>{o.product.title}</strong><span>{o.currency==="USD"&&typeof o.price_cents==="number"&&Number.isSafeInteger(o.price_cents)&&o.price_cents>0?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(o.price_cents/100):"See retailer price"}</span>{signals.has(o.id)&&<small title="Compared with an earlier reviewed price for the same offer; not an advertised sale.">{signals.get(o.id)!.percent>0?signals.get(o.id)!.percent+"% lower than previous reviewed price":"Lower than previous reviewed price"}</small>}<small>{o.merchant.name} · Reviewed offer</small><b>View product ↗</b></div></Link>)}</div><p className="dw-featured-five-note">Selected from up to 100 recently reviewed offers, one per product. Not a sales or popularity ranking. Final price and availability at retailer. <Link href="/affiliate-disclosure">Affiliate disclosure</Link>.</p></>:<div className="dw-featured-five-empty"><span aria-hidden="true">✳</span><strong>{available?"More good finds are on the way.":"Product catalog temporarily unavailable."}</strong><p>{available?"No eligible reviewed products are available for this showcase yet.":"Explore shopping guides while catalog access is restored."}</p><Link href="/guides">Explore buying guides ↗</Link></div>}
 <Link className="dw-featured-five-more" href="#verified-offers">Browse all products ↗</Link>
 </section>;
}
