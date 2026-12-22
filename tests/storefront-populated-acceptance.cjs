const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
const base=process.env.STOREFRONT_TEST_BASE||"http://127.0.0.1:3000";
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 const dir=path.join(process.cwd(),"artifacts","storefront-visual");
 await fs.mkdir(dir,{recursive:true});
 try{
  for(const width of [375,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
   const page=await context.newPage();
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   for(const [route,area] of [["/shop","populated-catalog"],["/product/fixture-headphones","populated-product"],["/deals","populated-deals"]]){
    const response=await page.goto(base+route,{waitUntil:"domcontentloaded"});
    assert.equal(response.status(),200,route);
    await page.locator("main").waitFor();
    await page.getByText("Fixture headphones",{exact:true}).first().waitFor();
    if(area==="populated-product"){
     assert.equal(await page.locator("h1").innerText(),"Fixture headphones");
     assert.equal(await page.locator(".dw-product-main-price").innerText(),"$29.99");
     assert.equal(await page.locator(".dw-product-offer").count(),2);
     assert.match(await page.locator(".dw-product-primary-cta").getAttribute("href"),/^\/out\//);
    }
    if(area==="populated-deals")assert.match(await page.locator("main").innerText(),/Recently reduced prices/);
    await page.evaluate(async()=>{await document.fonts.ready;});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(overflow<=2,area+" overflow at "+width);
    await page.screenshot({path:path.join(dir,width+"-"+area+".png"),fullPage:true,animations:"disabled",timeout:30000});
   }
   await page.goto(base+"/");
   assert.equal(await page.locator(".dw-home-catalog-disclosure").count(),0);
   await page.locator("#verified-offers").getByText("Fixture headphones",{exact:true}).first().waitFor();
   // Actual shopping journey: compare, save, price target, and assistant recommendation.
   await page.goto(base+"/shop");
   const catalog=page.locator("#verified-offers");
   await catalog.getByRole("button",{name:"Save product: Fixture headphones"}).first().click();
   const checks=catalog.locator(".dw-compare-toggle input[type=checkbox]");
   assert.equal(await checks.count(),2);
   await checks.nth(0).check();
   await checks.nth(1).check();
   assert.equal(await catalog.locator(".dw-compare-toggle input:checked").count(),2);
   await catalog.getByRole("link",{name:"Compare 2 offers"}).click();
   await page.waitForURL("**/compare?*");
   await page.getByRole("table").waitFor();
   assert.equal(await page.getByRole("columnheader").count(),3);
   await page.screenshot({path:path.join(dir,width+"-populated-compare.png"),fullPage:true,animations:"disabled"});
   await page.goto(base+"/wishlist");
   await page.locator(".dw-wishlist-offers").waitFor();
   await page.getByLabel("Target price (USD)").fill("35");
   await page.getByRole("button",{name:"Set target"}).click();
   await page.getByText("Recorded price meets your target.",{exact:true}).first().waitFor();
   await page.screenshot({path:path.join(dir,width+"-populated-wishlist.png"),fullPage:true,animations:"disabled"});
   await page.goto(base+"/assistant");
   await page.getByLabel("Describe the product or idea").fill("headphones");
   await page.getByRole("button",{name:"Find my matches"}).click();
   await page.locator(".dw-assistant-product").first().waitFor();
   await page.locator(".dw-assistant-product").getByText("Fixture headphones",{exact:true}).first().waitFor();
   await page.screenshot({path:path.join(dir,width+"-populated-assistant.png"),fullPage:true,animations:"disabled"});
   await page.goto(base+"/gifts");
   await page.locator("#dw2-field-interest").selectOption("tech");
   await page.locator("#dw2-field-budget").selectOption("under50");
   await page.locator(".dw-gift-product-card").first().waitFor();
   await page.screenshot({path:path.join(dir,width+"-populated-gifts.png"),fullPage:true,animations:"disabled"});
   assert.deepEqual(errors,[]);
   await context.close();
  }

  // Owner and editor access use the actual login server action against the isolated transport.
  for(const width of [375,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
   const page=await context.newPage();
   await page.goto(base+"/admin");
   assert.match(page.url(),/\/admin\/login/);
   await page.getByLabel("Email address").fill("owner@fixture.invalid");
   await page.getByLabel("Password").fill("fixture-only-password");
   await page.getByRole("button",{name:"Sign in securely"}).click();
   await page.waitForURL("**/admin");
   await page.getByRole("heading",{name:"Dealwovo Command Center"}).waitFor();
   await page.getByRole("heading",{name:"Obtain authorized seller access"}).waitFor();
   await page.getByRole("heading",{name:"Observe only"}).waitFor();
   await page.getByText("Synthetic owner handoff.").waitFor();
   assert.equal(await page.getByRole("link",{name:"Financial Command Center ↗"}).count(),1);
   assert.equal(await page.getByRole("link",{name:"Review execution controls ↗"}).count(),1);
   assert.equal(await page.locator(".dw2-header").count(),0);
   assert.equal(await page.locator(".dw2-footer").count(),0);
   await page.getByRole("link",{name:"Dealwovo home"}).waitFor();
   const management=page.locator(".dw-owner-management");
   assert.equal(await management.getAttribute("open"),null);
   await management.locator(":scope > summary").click();
   await page.getByRole("button",{name:"Add draft category"}).waitFor();
   const productPager=page.getByRole("navigation",{name:"products pagination"});
   await productPager.getByText(/51 records/).waitFor();
   await productPager.getByRole("link",{name:"Next"}).click();
   await page.waitForURL(/products=2/);
   await page.getByText("Fixture catalog product 51 · draft",{exact:true}).waitFor();
   await page.getByRole("navigation",{name:"offers pagination"}).getByRole("link",{name:"Next"}).click();
   await page.waitForURL(/offers=2/);
   await page.getByText("Fixture catalog offer 51 · draft",{exact:true}).waitFor();
   await page.goto(base+"/admin");
   await page.locator(".dw-owner-management > summary").click();
   await management.locator(":scope > summary").click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo({top:0,left:0,behavior:"instant"});});
   await page.waitForFunction(()=>window.scrollY===0);
   assert.ok(await page.locator(".dw2-skip").evaluate(el=>el.getBoundingClientRect().bottom<=0));
   await page.screenshot({path:path.join(dir,width+"-owner-command-center-viewport.png"),animations:"disabled"});
   await page.screenshot({path:path.join(dir,width+"-owner-command-center.png"),fullPage:true,animations:"disabled"});
   await page.getByRole("link",{name:"Financial Command Center ↗"}).first().click();
   await page.waitForURL("**/admin/marketing/revenue");
   await page.getByRole("heading",{name:"Financial Command Center",exact:true}).waitFor();
   assert.equal(await page.locator(".dw2-header").count(),0);
   assert.equal(await page.locator(".dw2-footer").count(),0);
   const monthly=page.locator(".dw-finance-monthly");
   await monthly.getByText("$125.00",{exact:true}).first().waitFor();
   assert.match(await monthly.innerText(),/\$90\.00/);
   assert.match(await monthly.innerText(),/\$25\.00/);
   assert.match(await monthly.locator(".dw-finance-compare").innerText(),/\+50%/);
   assert.equal(await monthly.locator(".dw-finance-row").count(),12);
   assert.equal(await monthly.locator(".dw-finance-empty").count(),9);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo({top:0,left:0,behavior:"instant"});});
   await page.waitForFunction(()=>window.scrollY===0);
   await page.screenshot({path:path.join(dir,width+"-financial-command-center-viewport.png"),animations:"disabled"});
   await page.screenshot({path:path.join(dir,width+"-financial-command-center.png"),fullPage:true,animations:"disabled"});
   await context.close();
  }
  for(const role of ["editor","visitor"]){
   const context=await browser.newContext();
   const page=await context.newPage();
   await page.goto(base+"/admin/login");
   await page.getByLabel("Email address").fill(role+"@fixture.invalid");
   await page.getByLabel("Password").fill("fixture-only-password");
   await page.getByRole("button",{name:"Sign in securely"}).click();
   if(role==="editor"){
    await page.waitForURL("**/admin");
    await page.getByRole("heading",{name:"Dealwovo Command Center"}).waitFor();
    assert.equal(await page.locator(".dw-owner-workspace").count(),0);
    assert.equal(await page.locator(".dw-owner-management").getAttribute("open"),"");
    await page.goto(base+"/admin/marketing/revenue");
    await page.waitForURL("**/admin/login");
    assert.equal(await page.locator(".dw-finance-monthly").count(),0);
   }else{
    await page.waitForURL("**/admin/login?status=denied");
    await page.getByText("This account is not authorized for Dealwovo administration.").waitFor();
   }
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
