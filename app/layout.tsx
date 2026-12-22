import {indexingHold} from "../src/lib/marketing/seo-readiness";
import type {Metadata} from "next";
import "./globals.css";
import "./experience.css";
import "./dealwovo-v2.css";
import "./dealwovo-v2-shop.css";
import "./dealwovo-v2-gifts.css";
import "./dealwovo-v2-product.css";
import "./shop/discovery.css";
import "./compare/compare.css";
import "./wishlist/wishlist.css";
import "./daily-feature.css";
import "./merchandising.css";
import "./newsletter/newsletter.css";
import "./premium-midnight.css";
import {WishlistProvider} from "../src/components/WishlistProvider";
import ExperienceMotion from "./ExperienceMotion";
import SiteHeader from "../src/components/SiteHeader";
import SiteFooter from "../src/components/SiteFooter";
import StorefrontChrome from "../src/components/StorefrontChrome";
export const metadata:Metadata={
 title:{default:"Dealwovo — Discover More. Save Smarter.",template:"%s | Dealwovo"},
 description:"Meet your next favorite find. Explore thoughtful gifts, clever tech and everyday inspiration with Dealwovo.",
 other:{"google":"notranslate"},
 robots:indexingHold
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en-US" translate="no"><head><meta name="impact-site-verification" {...{value:"a75b646a-a741-4b62-bb8d-d1d4acaa8b81"}} /></head><body><WishlistProvider>
  <a className="dw2-skip" href="#main-content">Skip to content</a>
  <StorefrontChrome position="header"><SiteHeader/></StorefrontChrome>
  <div id="main-content" tabIndex={-1}>{children}</div>
  <StorefrontChrome position="footer"><SiteFooter/></StorefrontChrome>
  <ExperienceMotion/>
 </WishlistProvider></body></html>;
}
