import {parseShopFilters,parsePreciseBudget} from "../../src/lib/catalog/shop-filters";
import AmazonEditorial from "./AmazonEditorial";
import {pageMetadata} from "../../src/lib/marketing/seo-readiness";
import Link from "next/link";
import {getAssistantOffers,searchPublicCatalog,getReviewedPriceChanges} from "../../src/lib/catalog/public";
import {catalogConfigured} from "../../src/lib/supabase/config";
import ShopCatalog from "./ShopCatalog";
import FeaturedFinds from "./FeaturedFinds";
import "./shop.css";
import {departments,suggestDepartment} from "../../src/lib/catalog/category-suggestions";
export const dynamic="force-dynamic";
export const metadata=pageMetadata("/shop");
export default async function ShopPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;const filters=parseShopFilters(params);
 const preciseEnabled=process.env.DEALWOVO_PRECISE_BUDGET_ENABLED==="true";
 const precise=parsePreciseBudget(filters.budget);
 const rawPage=typeof params.page==="string"&&/^\d{1,3}$/.test(params.page)?Number(params.page):1;const page=Math.max(1,Math.min(500,rawPage));
 const retailer=typeof params.retailer==="string"?params.retailer.trim().slice(0,100):"";
 const [{offers,available,hasMore},featured]=await Promise.all([searchPublicCatalog(filters,page,retailer),getAssistantOffers()]);
 const pageHref=(n:number)=>"/shop?"+new URLSearchParams({...filters,retailer,page:String(n)}).toString()+"#verified-offers";
 const focusedSearch=Boolean(filters.q||retailer||filters.category!=="all"||filters.budget!=="all"||page>1);
 const suggested=filters.q?suggestDepartment(filters.q):null;
 const [{changes,available:priceHistoryAvailable},featuredHistory]=await Promise.all([getReviewedPriceChanges(offers.map(o=>o.id)),getReviewedPriceChanges(featured.offers.map(o=>o.id))]);const initialNow=Date.now();
 return <main className="dw-wow-shop dw2-shop">
  <header className="wrap dw-simple-page-title"><h1>{focusedSearch?"Search products":"Shop all products"}</h1></header>
  <section className="wrap dw-revenue-shortcuts" aria-label="Search the full reviewed catalog" id="catalog-search"><form action="/shop#verified-offers" method="get" className="dw-wow-filterbar dw-full-search" key={JSON.stringify([filters,retailer])}><label>Search products<input name="q" type="search" maxLength={100} defaultValue={filters.q} placeholder="Product, category or retailer"/></label><label>Department<select name="category" defaultValue={filters.category}><option value="all">All departments</option>{departments.map(d=><option key={d.key} value={d.key}>{d.name}</option>)}{filters.category!=="all"&&!departments.some(d=>d.key===filters.category)&&<option value={filters.category}>{filters.category}</option>}</select></label><label>Retailer<input name="retailer" maxLength={100} defaultValue={retailer} placeholder="Exact retailer name"/></label><label>Budget<select name="budget" defaultValue={filters.budget}><option value="all">Any budget</option><option value="25">Under $25</option><option value="50">Under $50</option><option value="100">Under $100</option><option value="150plus">$150 &amp; up</option>{precise&&<option value={filters.budget}>{precise.exclusive?"Under":"At or below"} ${(precise.cents/100).toFixed(2)}</option>}{filters.budget==="invalid"&&<option value="invalid">Invalid budget — choose another</option>}</select></label>{preciseEnabled&&<label>Custom maximum (USD)<input name="maxBudget" inputMode="decimal" maxLength={10} pattern="[0-9]{1,7}([.][0-9]{1,2})?" placeholder="Optional, e.g. 75.50" aria-describedby="custom-budget-note"/></label>}<label>Sort<select name="sort" defaultValue={filters.sort}><option value="recent">Recently reviewed</option><option value="price_low">Price: low to high</option><option value="price_high">Price: high to low</option><option value="name">Name: A–Z</option></select></label><button type="submit">Search catalog ↗</button><Link href="/shop#catalog-search">Reset search</Link></form>{preciseEnabled&&<p id="custom-budget-note">A custom maximum overrides the budget shortcut and includes the exact entered price. Prices exclude shipping and taxes.</p>}{filters.budget==="invalid"&&<p role="alert">Enter a valid positive USD budget, up to $1,000,000.</p>}{precise&&!preciseEnabled&&<p role="status">Exact-budget catalog search is not available yet. Choose an existing budget shortcut or return to the Shopping Concierge.</p>}{suggested&&filters.category==="all"&&<p className="dw-search-suggestions">Suggested department: <Link href={"/shop?"+new URLSearchParams({...filters,category:suggested.key,retailer,page:"1"}).toString()+"#verified-offers"}>{suggested.name} ↗</Link></p>}<details className="dw-simple-details"><summary>Search ideas</summary><nav className="dw-search-suggestions" aria-label="Explore shopping interests">{["Grocery","Baby supplies","Automotive","Tools","Cleaning supplies","School supplies","Garden","Personal care"].map(q=><Link key={q} href={"/shop?q="+encodeURIComponent(q)+"#verified-offers"}>{q}</Link>)}</nav></details></section>
  <ShopCatalog key={JSON.stringify([filters,retailer,page])} offers={offers} configured={catalogConfigured()&&available} changes={changes} priceHistoryAvailable={priceHistoryAvailable} initialNow={initialNow} initial={filters} serverSearch searchActive={Boolean(filters.q||retailer||filters.category!=="all"||filters.budget!=="all"||page>1)}/>
  {(page>1||hasMore)&&<nav className="wrap dw-catalog-pagination" aria-label="Catalog pages">{page>1&&<Link href={pageHref(page-1)}>← Previous page</Link>}<span>Page {page}</span>{available&&hasMore&&page<500&&<Link href={pageHref(page+1)}>Next page →</Link>}</nav>}
  {!focusedSearch&&featured.available&&featured.offers.length>0&&<section className="wrap dw-simple-featured"><FeaturedFinds offers={featured.offers} available={featured.available} initialNow={initialNow} changes={featuredHistory.changes} priceHistoryAvailable={featuredHistory.available}/></section>}
  <AmazonEditorial/>
  <div className="wrap dw-simple-secondary"><details className="dw-simple-details"><summary>Other ways to shop</summary><nav aria-label="Shopping resources"><Link href="/trending">Tech &amp; trends</Link><Link href="/gifts">Gift Finder</Link><Link href="/essentials">Everyday essentials</Link><Link href="/assistant">Shopping Assistant</Link><Link href="/guides">Buying guides</Link><Link href="/affiliate-disclosure">How affiliate links work</Link></nav></details></div>
 </main>;
}
