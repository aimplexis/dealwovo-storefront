"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {interests,type Interest} from "../../src/lib/marketing/newsletter";
import {emptyPreferences,preferenceKey,readPreferences,preferredShopPaths,type Preferences} from "../../src/lib/catalog/discovery-preferences";
import {useWishlist} from "../../src/components/WishlistProvider";
import {returnShoppingEdit} from "../../src/lib/catalog/return-shopping";
export default function PreviewPreferences(){
 const [choice,setChoice]=useState<Interest>("all"),[prefs,setPrefs]=useState<Preferences>(emptyPreferences);
 const wishlist=useWishlist();
 useEffect(()=>{const load=()=>{try{setPrefs(readPreferences(localStorage.getItem(preferenceKey)));}catch{setPrefs(emptyPreferences());}};load();window.addEventListener("storage",load);window.addEventListener("focus",load);window.addEventListener("dealwovo-discovery-changed",load);return()=>{window.removeEventListener("storage",load);window.removeEventListener("focus",load);window.removeEventListener("dealwovo-discovery-changed",load);};},[]);
 const destination={all:"/shop",gifts:"/gifts",tech:"/shop?category=electronics#verified-offers",essentials:"/shop?category=essentials#verified-offers",holiday:"/deals"}[choice];
 const edit=returnShoppingEdit(prefs,wishlist.items);
 const paths=preferredShopPaths(prefs);
 return <div className="dw-newsletter-preferences"><fieldset><legend>Preview your shopping interests</legend>{interests.map(([v,label])=><label key={v}><input type="radio" name="newsletter-preview" value={v} checked={choice===v} onChange={()=>setChoice(v)}/>{label}</label>)}</fieldset><p role="status">Your preview: {interests.find(([v])=>v===choice)?.[1]}. This selection is not saved.</p><p><Link href={destination}>Explore this shopping interest ↗</Link> · <Link href="/wishlist">Revisit saved products ↗</Link></p>
 {(paths.length>0||edit.savedCount>0||prefs.budget!=="all")&&<section aria-label="Your return shopping edit"><h2>Your personal shopping edit</h2><p>Based on your existing choices in this browser, not an email subscription.</p>{paths.map(p=><p key={p.id}><Link href={p.href}>{p.label} ↗</Link></p>)}<p><Link href={edit.budgetHref}>Explore your preferred price range ↗</Link></p>{edit.savedCount>0&&<p><Link href="/wishlist">{edit.savedCount} saved products · {edit.targetCount} price targets. Check current offers ↗</Link></p>}<p><Link href="/shop#personalized-finds">Explore your current recommendations ↗</Link> · <Link href="/#personal-discovery">Manage preferences ↗</Link></p></section>}
 <button type="button" disabled>Subscriptions coming soon</button></div>;
}
