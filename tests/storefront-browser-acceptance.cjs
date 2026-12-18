const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const base="http://127.0.0.1:3000";
const fs=require("node:fs/promises");
const path=require("node:path");
const screenshots=path.join(process.cwd(),"artifacts","storefront-visual");
async function capture(page,width,area){
 await fs.mkdir(screenshots,{recursive:true});
 await page.evaluate(async()=>{await document.fonts.ready;});
 await page.screenshot({path:path.join(screenshots,`${width}-${area}.png`),fullPage:true,animations:"disabled",timeout:30000});
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [375,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
   const page=await context.newPage();
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   for(const route of ["/","/shop","/gifts","/assistant","/compare","/wishlist","/deals"]){
    const response=await page.goto(base+route,{waitUntil:"domcontentloaded"});
    assert.equal(response.status(),200,route);
    await page.locator("main").waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"),"en-US");
    assert.equal(await page.locator("main").count(),1,route+" main landmark");
    assert.equal(await page.locator("main h1").count(),1,route+" primary title");
    const titles={"/shop":"Shop all products","/gifts":"Gift Finder","/assistant":"Shopping Assistant","/compare":"Compare offers","/wishlist":"Saved products","/deals":"Today's Deals"};
    if(titles[route])assert.equal(await page.locator("main h1").innerText(),titles[route]);
    if(route==="/shop"){assert.equal(await page.locator("#catalog-search").count(),1);assert.equal(await page.locator(".dw2-shop-hero").count(),0);}
    if(route==="/assistant")assert.equal(await page.locator(".dw-assistant-art").count(),0);

    const metrics=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,domContentLoadedMs:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd)}));
    console.log(JSON.stringify({width,route,...metrics}));
    assert.ok(metrics.scrollWidth<=metrics.width+2,route+" horizontal overflow at "+width);
    await capture(page,width,route==="/"?"homepage":route.slice(1));
   }
   await page.goto(base+"/");
   const catalogDisclosure=page.locator(".dw-home-catalog-disclosure");
   assert.equal(await catalogDisclosure.count(),1);
   assert.equal(await catalogDisclosure.getAttribute("open"),null);
   await catalogDisclosure.locator("summary").click();
   assert.equal(await catalogDisclosure.locator("input[type=search]").isVisible(),true);
   await catalogDisclosure.locator("summary").click();
   assert.equal(await catalogDisclosure.locator("input[type=search]").isVisible(),false);
   const hero=page.getByRole("region",{name:"Discover Dealwovo shopping categories"});
   assert.equal(await hero.getByRole("link",{name:"Shop by product or budget"}).getAttribute("href"),"/shop#catalog-search");
   assert.equal(await hero.getByRole("link",{name:"Help me choose"}).getAttribute("href"),"/assistant");
   const tabs=hero.getByRole("group",{name:"Choose a discovery category"});
   const featured=hero.locator(".dw-wow-scene-card-front");
   assert.equal(await tabs.getByRole("button",{name:"Tech"}).getAttribute("aria-pressed"),"true");
   assert.equal(await featured.getAttribute("href"),"/trending");
   await tabs.getByRole("button",{name:"Gifts"}).click();
   assert.equal(await tabs.getByRole("button",{name:"Gifts"}).getAttribute("aria-pressed"),"true");
   assert.equal(await featured.getAttribute("href"),"/gifts");
   assert.equal(await featured.locator("img").evaluate(e=>getComputedStyle(e).animationName),"none");
   assert.equal(await hero.getByRole("button",{name:"Reduced motion"}).isDisabled(),true);
   await capture(page,width,"homepage-gift-slide");
   await tabs.getByRole("button",{name:"Living"}).click();
   assert.equal(await featured.getAttribute("href"),"/essentials");
   await tabs.getByRole("button",{name:"Tech"}).click();
   assert.equal(await featured.getAttribute("href"),"/trending");
   const destinations=[
    [hero,"Explore Gifts:","/gifts"],
    [page.getByRole("region",{name:"Today's Deals"}),"Explore deals","/deals"],
    [page.getByRole("region",{name:"Shopping resources"}),"Seasonal budget guide","/guides/holiday-shopping-budget-guide"]
   ];
   for(const [region,name,href] of destinations){
    await region.waitFor();
    assert.equal(await region.count(),1,name+" landmark");
    const link=region.getByRole("link",{name:new RegExp(name)});
    assert.equal(await link.getAttribute("href"),href);
    await link.focus();
    assert.equal(await link.evaluate(e=>document.activeElement===e),true);
   }
   if(width>960){
    assert.equal(await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link").count(),3);
    await capture(page,width,"navigation-desktop");
   }
   const skip=page.getByRole("link",{name:"Skip to content"});
   await skip.focus();assert.equal(await skip.evaluate(e=>document.activeElement===e),true);
   if(width<=960){
    const menu=page.locator(".dw2-menu-toggle");
    await menu.click();assert.equal(await menu.getAttribute("aria-expanded"),"true");
    assert.equal(await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link").count(),3);

    await capture(page,width,"navigation-open");
    await page.keyboard.press("Escape");
    assert.equal(await menu.getAttribute("aria-expanded"),"false");
    assert.equal(await menu.evaluate(e=>document.activeElement===e),true);
   }
   await page.goto(base+"/shop?q=headphones&category=electronics&budget=50");
   assert.equal(await page.getByRole("heading",{name:"Search products",exact:true}).count(),1);
   await capture(page,width,"catalog-search");
   const help=page.getByRole("link",{name:/Get guidance for this search/});
   await help.click();
   await page.waitForURL("**/assistant?*");
   assert.equal(await page.locator("#dw-assistant-need").inputValue(),"headphones");
   assert.equal(await page.locator("#dw-assistant-category").inputValue(),"electronics");
   assert.equal(await page.locator("#dw-assistant-budget").inputValue(),"49.99");
   const unavailable=await page.goto(base+"/out/00000000-0000-4000-8000-000000000001?url=https%3A%2F%2Fexample.com");
   assert.equal(unavailable.status(),404);
   assert.match(unavailable.headers()["cache-control"],/no-store/);
   assert.match(unavailable.headers()["x-robots-tag"],/noindex/);
   assert.equal(await page.getByRole("heading",{name:"This retailer offer is unavailable."}).count(),1);
   await page.getByRole("link",{name:"Browse current offers"}).click();
   await page.waitForURL("**/shop#verified-offers");
   await page.goto(base+"/admin");
   assert.match(page.url(),/\/admin\/login/);
   assert.deepEqual(errors,[],"Unhandled browser errors at "+width);
   await context.close();
  }
  const motionContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"no-preference"});
  const motionPage=await motionContext.newPage();
  await motionPage.goto(base+"/");
  const motionHero=motionPage.getByRole("region",{name:"Discover Dealwovo shopping categories"});
  const play=motionHero.getByRole("button",{name:"Play slides"});
  assert.equal(await play.isEnabled(),true);
  await play.click();
  const pause=motionHero.getByRole("button",{name:"Pause slides"});
  await pause.waitFor();
  await motionPage.locator(".dw-wow-scene-card-front[href='/gifts']").waitFor({timeout:10000});
  await pause.click();
  await play.waitFor();
  await motionHero.getByRole("button",{name:"Living",exact:true}).click();
  assert.equal(await motionHero.locator(".dw-wow-scene-card-front").getAttribute("href"),"/essentials");
  await motionContext.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
