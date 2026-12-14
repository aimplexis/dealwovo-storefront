const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const fs=require("node:fs/promises");
const path=require("node:path");
const base=process.env.STOREFRONT_TEST_BASE||"http://127.0.0.1:3000";
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
(async()=>{
 const browser=await chromium.launch({headless:true});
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
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
