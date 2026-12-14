const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {performance}=require("node:perf_hooks");
const base=process.env.STOREFRONT_TEST_BASE||"http://127.0.0.1:3001";
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
(async()=>{
 const browser=await chromium.launch({headless:true});
 const samples=[];
 try{
  for(const width of [375,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
   const page=await context.newPage();
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   const start=performance.now();
   const response=await page.goto(base+"/assistant",{waitUntil:"domcontentloaded"});
   assert.equal(response.status(),200);
   await page.getByText(/500 currently loaded retailer offers/).waitFor();
   const loadMs=performance.now()-start;
   await page.locator("#dw-assistant-need").fill("wireless travel keyboard");
   await page.locator("#dw-assistant-budget").fill("35");
   const matchStart=performance.now();
   await page.getByRole("button",{name:/Find my matches/}).click();
   await page.getByRole("heading",{name:"Fixture wireless travel keyboard",exact:true}).waitFor();
   const matchMs=performance.now()-matchStart;
   assert.equal(await page.locator(".dw-assistant-product").count(),1);
   assert.match(await page.locator(".dw-assistant-product").innerText(),/\$34\.99/);
   await page.locator("#dw-assistant-budget").fill("34");
   await page.getByRole("button",{name:/Find my matches/}).click();
   await page.getByRole("heading",{name:"No exact matches yet."}).waitFor();
   assert.equal(await page.locator(".dw-assistant-product").count(),0);
   await page.goto(base+"/shop",{waitUntil:"domcontentloaded"});
   await page.evaluate(()=>{localStorage.removeItem("dealwovo.discovery.v1");localStorage.removeItem("dealwovo.recent-discovery.v1");localStorage.removeItem("dealwovo.saved-products.v1");});
   await page.reload();
   const personal=page.getByRole("region",{name:"Personalized product discovery"});
   assert.equal(await personal.count(),0);
   await page.evaluate(()=>{localStorage.setItem("dealwovo.discovery.v1",JSON.stringify({interests:["tech"],budget:"50"}));window.dispatchEvent(new Event("dealwovo-discovery-changed"));});
   await personal.getByRole("heading",{name:"Recommended for you."}).waitFor();
   await personal.getByRole("heading",{name:"Fixture headphones",exact:true}).waitFor();
   await personal.getByText(/Lower than an earlier reviewed price/).waitFor();
   await personal.getByText(/Previously recorded \$39\.99 on .* Not a retailer list price or advertised sale\./).waitFor();
   assert.equal(await personal.locator(".dw-merch-card").count(),1);
   assert.match(await personal.locator(".dw-merch-card").innerText(),/\$29\.99/);
   await page.evaluate(()=>{localStorage.setItem("dealwovo.discovery.v1",JSON.stringify({interests:["tech"],budget:"25"}));window.dispatchEvent(new Event("dealwovo-discovery-changed"));});
   await personal.getByText("No current reviewed offers match your personal signals and selected price range.").waitFor();
   await page.evaluate(()=>{localStorage.removeItem("dealwovo.discovery.v1");window.dispatchEvent(new Event("dealwovo-discovery-changed"));});
   await personal.waitFor({state:"detached"});
   assert.deepEqual(errors,[]);
   samples.push({width,loadMs:Math.round(loadMs),matchMs:Math.round(matchMs)});
   await context.close();
  }
  console.log("CONCIERGE_500_PERFORMANCE "+JSON.stringify(samples));
  console.log("PASS 500-offer browser acceptance: late match and strict budget");
  console.log("PASS personalized browser discovery: no signals, explicit preferences, budget and reset at four widths");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
