"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {personalizedOffers} from "../../src/lib/catalog/personalized-discovery";
import {emptyPreferences,preferenceKey,readPreferences} from "../../src/lib/catalog/discovery-preferences";
import {RECENT_KEY,readRecent,type RecentState} from "../../src/lib/catalog/recent-discovery";
import {useWishlist,SaveProduct} from "../../src/components/WishlistProvider";
import type {PriceChange} from "../../src/lib/catalog/price-watch";
import type {AssistantOffer} from "../../src/lib/catalog/shopping-assistant";

export default function PersonalizedFinds({offers,available,initialNow,changes=[],priceHistoryAvailable=false}:{offers:AssistantOffer[];available:boolean;initialNow:number;changes?:PriceChange[];priceHistoryAvailable?:boolean}){
 const [prefs,setPrefs]=useState(emptyPreferences),[recent,setRecent]=useState<RecentState>({enabled:false,items:[]}),[now,setNow]=useState(initialNow),[ready,setReady]=useState(false);
 const wishlist=useWishlist(),router=useRouter();
 useEffect(()=>{
  const load=()=>{const at=Date.now();setNow(at);try{setPrefs(readPreferences(localStorage.getItem(preferenceKey)));setRecent(readRecent(localStorage.getItem(RECENT_KEY),at));}catch{setPrefs(emptyPreferences());setRecent({enabled:false,items:[]});}setReady(true);};
  const focus=()=>{load();router.refresh();};
  load();const id=window.setInterval(load,30000);
  window.addEventListener("storage",load);window.addEventListener("focus",focus);window.addEventListener("dealwovo-discovery-changed",load);
  return()=>{window.clearInterval(id);window.removeEventListener("storage",load);window.removeEventListener("focus",focus);window.removeEventListener("dealwovo-discovery-changed",load);};
 },[router]);
 if(!ready||!wishlist.ready||!available)return null;
 if(!prefs.interests.length&&prefs.budget==="all"&&!recent.items.length&&!wishlist.items.length)return null;
 const rows=personalizedOffers(offers,prefs,recent,wishlist.items,now,5,changes,priceHistoryAvailable);
 return <section className="wrap dw-merch" id="personalized-finds" aria-label="Personalized product discovery"><div className="dw-merch-head"><div><span className="dw2-eyebrow">YOUR DISCOVERY EDIT</span><h2>Recommended for you.</h2></div><p>Based on your saved interests, enabled recent history and saved products in this browser.</p></div>
 {rows.length?<div className="dw-merch-grid">{rows.map(({offer:o,reasons,drop})=><article key={o.product.id} className="dw-merch-card"><Link className="dw-merch-img" href={"/product/"+o.product.slug}>{o.product.image_url?<img src={o.product.image_url} alt={o.product.title} loading="lazy" referrerPolicy="no-referrer"/>:<span aria-hidden="true">✳</span>}</Link><div className="dw-merch-copy"><small>{o.product.category.name} · {o.merchant.name}</small><h3><Link href={"/product/"+o.product.slug}>{o.product.title}</Link></h3><strong>{o.currency==="USD"&&typeof o.price_cents==="number"&&Number.isSafeInteger(o.price_cents)&&o.price_cents>0?new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(o.price_cents/100):"See retailer price"}</strong><small>{reasons.join(" · ")}</small>{drop&&<small>Previously recorded {new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(drop.previousCents/100)} on {drop.previousVerifiedAt.slice(0,10)} UTC. Not a retailer list price or advertised sale.</small>}<div className="dw-merch-actions"><a href={"/out/"+o.id+"?placement=collection"} rel="sponsored nofollow noreferrer">Visit retailer ↗</a><SaveProduct id={o.product.id} title={o.product.title}/></div></div></article>)}</div>:<p>No current reviewed offers match your personal signals and selected price range.</p>}
 <p className="dw-merch-note">Based on up to 100 loaded reviewed offers, not a quality or popularity ranking. Final price, shipping, tax and availability at retailer. Dealwovo may earn a commission. <Link href="/affiliate-disclosure">Affiliate disclosure</Link>. <Link href="/#personal-discovery">Manage interests and price preferences</Link> · <Link href="/#recent-discovery">Manage recent history</Link> · <Link href="/wishlist">Manage saved products</Link>.</p></section>;
}
