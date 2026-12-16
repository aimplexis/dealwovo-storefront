"use client";
import Link from "next/link";
import {useWishlist} from "./WishlistProvider";
import {usePathname} from "next/navigation";
import {useEffect,useRef,useState} from "react";
const links=[
 {href:"/deals",label:"Today’s Deals"},
 {href:"/shop",label:"Shop All"},
 {href:"/gifts",label:"Gift Finder"}
];
const moreLinks=[{href:"/essentials",label:"Everyday essentials"},{href:"/trending",label:"Tech & trends"},{href:"/assistant",label:"Shopping Assistant"}];
export default function SiteHeader(){
 const pathname=usePathname();const wishlist=useWishlist();
 const [open,setOpen]=useState(false);
 const buttonRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>setOpen(false),[pathname]);
 useEffect(()=>{
  if(!open)return;
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==="Escape"){setOpen(false);buttonRef.current?.focus();}
  };
  window.addEventListener("keydown",onKey);
  return ()=>window.removeEventListener("keydown",onKey);
 },[open]);
 return <>
  <div className="dw2-announcement">Everyday finds &amp; special moments</div>
  <header className="dw2-header" onBlur={event=>{if(open&&!event.currentTarget.contains(event.relatedTarget as Node|null))setOpen(false);}}>
   <div className="dw2-header-inner wrap">
    <Link href="/" className="dw2-logo" aria-label="Dealwovo home">deal<span>wovo</span><b>.</b></Link>
    <nav className="dw2-desktop-nav" aria-label="Main navigation">
     {links.map(link=><Link key={link.href} href={link.href} aria-current={pathname===link.href?"page":undefined}>{link.label}</Link>)}
    </nav>
    <div className="dw2-header-right"><Link href="/wishlist" className="dw2-header-saved" aria-current={pathname==="/wishlist"?"page":undefined} aria-label={"Saved products"+(wishlist.ready?" ("+wishlist.items.length+")":"")}><span aria-hidden="true">♡</span> Saved{wishlist.ready&&wishlist.items.length>0?" ("+wishlist.items.length+")":""}</Link>
     <Link className="dw2-header-cta" href="/assistant">Shopping Assistant <span aria-hidden="true">↗</span></Link>
     <button ref={buttonRef} className="dw2-menu-toggle" type="button" aria-expanded={open} aria-controls="dw2-mobile-nav" aria-label={open?"Close navigation":"Open navigation"} onClick={()=>setOpen(v=>!v)}>
      <span className={open?"dw2-menu-bars is-open":"dw2-menu-bars"} aria-hidden="true"><i/><i/></span><span>{open?"Close":"Menu"}</span>
     </button>
    </div>
   </div>
   <nav className="dw-mobile-shopping" aria-label="Quick shopping navigation"><Link href="/shop#catalog-search" aria-current={pathname==="/shop"?"page":undefined} onClick={()=>setOpen(false)}>Shop &amp; search</Link><Link href="/deals" aria-current={pathname==="/deals"?"page":undefined} onClick={()=>setOpen(false)}>Today’s Deals</Link><Link href="/gifts" aria-current={pathname==="/gifts"?"page":undefined} onClick={()=>setOpen(false)}>Gifts</Link><Link href="/wishlist" aria-current={pathname==="/wishlist"?"page":undefined} onClick={()=>setOpen(false)}>Saved{wishlist.ready&&wishlist.items.length>0?" ("+wishlist.items.length+")":""}</Link></nav>
   <nav id="dw2-mobile-nav" className={open?"dw2-mobile-nav is-open":"dw2-mobile-nav"} aria-label="Mobile navigation" inert={!open}>
    {moreLinks.map(link=><Link key={link.href} href={link.href} aria-current={pathname===link.href?"page":undefined} onClick={()=>setOpen(false)}>{link.label}<span aria-hidden="true">↗</span></Link>)}

   </nav>
  </header>
 </>;
}
