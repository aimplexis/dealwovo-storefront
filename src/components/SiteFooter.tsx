import Link from "next/link";
export default function SiteFooter(){
 return <footer className="dw2-footer">
  <div className="wrap dw2-footer-inner">
   <div className="dw2-footer-first">
    <Link href="/" className="dw2-footer-logo">deal<span>wovo</span><b>.</b></Link>
    <p>Reviewed shopping finds and ideas for everyday life.</p>

   </div>
   <div className="dw2-footer-links"><h2>Shop</h2><Link href="/shop">Shop all</Link><Link href="/gifts">Gift Finder</Link><Link href="/trending">Tech & trends</Link><Link href="/essentials">Everyday living</Link><Link href="/deals">Today’s Deals</Link><Link href="/newsletter">Newsletter</Link><Link href="/guides">Shopping guides</Link><Link href="/wishlist">Saved products</Link><Link href="/assistant">Shopping Assistant</Link><Link href="/compare">Compare offers</Link></div>
   <div className="dw2-footer-links"><h2>Dealwovo</h2><Link href="/about">About us</Link><Link href="/trust">Shopping standards</Link><Link href="/contact">Contact</Link><Link href="/partners">Supplier partners</Link><Link href="/affiliate-disclosure">Affiliate disclosure</Link><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms of use</Link></div>

  </div>
  <div className="wrap dw2-footer-bottom"><span>© 2026 Dealwovo.</span><span>PRELAUNCH PREVIEW · NO DIRECT CHECKOUT</span><Link href="#main-content">Back to top ↑</Link></div>
 </footer>;
}
