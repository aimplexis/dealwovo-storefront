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
const departmentIcons=["headphones","home","kitchen","beauty","fashion","toys","wellness","sports","pets","office","travel","essentials"] as const;
const iconPaths:Record<(typeof departmentIcons)[number],string>={headphones:"M3 14v-2a9 9 0 0 1 18 0v2M3 14h4v7H5a2 2 0 0 1-2-2zM21 14h-4v7h2a2 2 0 0 0 2-2z",home:"M3 10l9-7 9 7v11H3zM9 21v-7h6v7",kitchen:"M4 10h16v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 10h20M8 7h8M12 4v3",beauty:"M8 7h8v4H8zM9 11h6l2 10H7zM12 3v4M10 3h4",fashion:"M9 4l3 3 3-3 6 4-3 5-3-2v10H9V11l-3 2-3-5z",toys:"M7 7h10a4 4 0 0 1 4 4l1 5a3 3 0 0 1-5 2l-3-3h-4l-3 3a3 3 0 0 1-5-2l1-5a4 4 0 0 1 4-4zM7 10v5M4.5 12.5h5M16 11h.01M19 14h.01",wellness:"M12 21S2 15 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 7-10 13-10 13z",sports:"M3 9v6M6 6v12M6 12h12M18 6v12M21 9v6",pets:"M12 12c-3 0-7 4-7 7 0 4 5 2 7 1 2 1 7 3 7-1 0-3-4-7-7-7zM4 8a2 3 0 1 0 4 0 2 3 0 1 0-4 0M9 5a2 3 0 1 0 4 0 2 3 0 1 0-4 0M15 5a2 3 0 1 0 4 0 2 3 0 1 0-4 0M19 10a2 3 0 1 0 4 0 2 3 0 1 0-4 0",office:"M5 3h14v18H5zM8 3v18M11 8h5M11 12h5M11 16h5",travel:"M8 5V3h8v2M5 5h14v16H5zM9 8v9M15 8v9M8 21v1M16 21v1",essentials:"M3 8h18l-2 13H5zM8 8a4 4 0 0 1 8 0"};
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
   <div className="dw-commerce-grid">{departments.map((d,i)=><Link className="dw-commerce-department" key={d.key} href={"/shop?category="+encodeURIComponent(d.key)+"#verified-offers"}><span className="dw-commerce-symbol" aria-hidden="true">{departmentIcons[i]&&<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[departmentIcons[i]]}/></svg>}</span><strong>{d.name}</strong><span className="dw-commerce-arrow" aria-hidden="true">↗</span></Link>)}</div>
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
