import {pageMetadata} from "../src/lib/marketing/seo-readiness";
import Link from "next/link";
import Image from "next/image";
import ShopCatalog from "./shop/ShopCatalog";
import PersonalDiscovery from "../src/components/PersonalDiscovery";
import RecentDiscovery from "../src/components/RecentDiscovery";
import {getPublicOfferResult,getReviewedPriceChanges} from "../src/lib/catalog/public";
import {departments} from "../src/lib/catalog/category-suggestions";
import "./shop/shop.css";
import "./home-commerce.css";
export const dynamic="force-dynamic";
export const metadata=pageMetadata("/");
const budgets=[["25","Under $25"],["50","Under $50"],["100","Under $100"],["150plus","$150 & up"]];
const collections=[
 {title:"Gifts & occasions",copy:"Find something meaningful.",href:"/gifts",image:"https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=950&q=80",alt:"Wrapped gifts"},
 {title:"Everyday living",copy:"Practical ideas for your routine.",href:"/essentials",image:"https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=950&q=80",alt:"Contemporary kitchen"},
 {title:"Technology & trends",copy:"Discover clever upgrades.",href:"/trending",image:"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=950&q=80",alt:"Laptop on a desk"}
];
export default async function Home(){
 const {offers,available}=await getPublicOfferResult(24);
 const {changes,available:priceHistoryAvailable}=offers.length?await getReviewedPriceChanges(offers.map(o=>o.id)):{changes:[],available:false};
 const initialNow=Date.now();
 return <main className="dw-wow-shop dw2-home dw-home-21">
  <section className="wrap dw21-search" aria-label="Search products and deals">
   <form action="/shop#verified-offers" method="get" className="dw-revenue-search"><label htmlFor="home-commerce-query">Search products, categories and retailers</label><div><input id="home-commerce-query" name="q" type="search" maxLength={100} placeholder="What are you shopping for?"/><button type="submit">Search <span aria-hidden="true">↗</span></button></div></form>
  </section>
  <section className="wrap dw21-hero" aria-labelledby="dw21-title">
   <div className="dw21-hero-copy"><span className="dw2-eyebrow">DISCOVER MORE. SAVE SMARTER.</span><h1 id="dw21-title">Great finds.<br/><em>Extraordinary value.</em></h1><p>Discover useful products for everyday life and special occasions. Find what fits your needs and budget.</p><Link className="dw21-primary" href="/shop#verified-offers">Explore products ↗</Link></div>
   <Link className="dw21-hero-image" href="/essentials" aria-label="Explore everyday living"><Image src="https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1400&q=85" alt="Bright contemporary home and kitchen inspiration" fill priority sizes="(max-width: 720px) 94vw, 55vw" quality={75}/><span>Everyday living ↗</span></Link>
  </section>
  <section className="wrap dw-commerce-departments dw21-section" aria-labelledby="commerce-department-title">
   <header><div><span className="dw2-eyebrow">FIND WHAT YOU NEED</span><h2 id="commerce-department-title">Shop by department.</h2></div><Link href="/shop#verified-offers">Shop all products ↗</Link></header>
   <div className="dw-commerce-grid">{departments.map((d,i)=><Link className="dw-commerce-department" key={d.key} href={"/shop?category="+encodeURIComponent(d.key)+"#verified-offers"}><span className="dw-commerce-symbol" aria-hidden="true">{["◉","⌂","◫","✧","◇","♧","♡","◎","♢","▤","▣","✳"][i]}</span><strong>{d.name}</strong><span className="dw-commerce-arrow" aria-hidden="true">↗</span></Link>)}</div>
  </section>
  <section className="wrap dw21-section dw21-deals" aria-labelledby="dw21-deals-title"><div><span className="dw2-eyebrow">THE SAVINGS EDIT</span><h2 id="dw21-deals-title">Today's Deals</h2><p>Explore reviewed promotions and recorded price reductions when available.</p></div><Link className="dw21-primary" href="/deals">Explore deals ↗</Link></section>
  <div className="dw-commerce-light dw21-catalog">
   <ShopCatalog offers={offers} configured={available} changes={changes} priceHistoryAvailable={priceHistoryAvailable} initialNow={initialNow} placement="home"/>
   <div className="wrap dw-home-more"><Link className="dw21-primary" href="/shop#catalog-search">Search the full catalog ↗</Link></div>
  </div>
  <section className="wrap dw21-section" aria-labelledby="dw21-budget"><h2 id="dw21-budget">Shop by budget.</h2><div className="dw21-budget-grid">{budgets.map(([v,n])=><Link key={v} href={"/shop?budget="+v+"#verified-offers"}><strong>{n}</strong><span aria-hidden="true">↗</span></Link>)}</div><p className="dw21-note">Recorded product prices before shipping and tax.</p></section>
  <section className="wrap dw21-section" id="discover" aria-labelledby="dw21-collections"><h2 id="dw21-collections">Featured collections.</h2><div className="dw21-collection-grid">{collections.map(c=><Link key={c.href} href={c.href} className="dw21-collection"><div className="dw21-collection-image"><Image src={c.image} alt={c.alt} fill sizes="(max-width: 720px) 90vw, 33vw" quality={75}/></div><div><strong>{c.title} ↗</strong><p>{c.copy}</p></div></Link>)}</div><p className="dw21-note">Editorial imagery illustrates shopping interests, not live product listings.</p></section>
  <section className="wrap dw21-section dw21-help" aria-labelledby="dw21-help"><div><h2 id="dw21-help">Need help choosing?</h2><p>Find products that fit your needs and budget.</p></div><Link className="dw21-primary" href="/assistant">Find my match ↗</Link><nav aria-label="Shopping resources"><Link href="/guides">Buying guides</Link><Link href="/solutions">Everyday solutions</Link><Link href="/lifestyle">Lifestyle ideas</Link><Link href="/trust">Shopping standards</Link></nav></section>
  <section className="wrap dw21-section dw21-tools" aria-label="Optional shopping tools"><details><summary>Personalize your discovery</summary><PersonalDiscovery/></details><details><summary>Recently viewed products and privacy controls</summary><RecentDiscovery/></details><Link href="/newsletter">Weekly inspiration ↗</Link></section>
 </main>;
}
