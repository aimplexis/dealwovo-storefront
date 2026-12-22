const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process"),{performance}=require("node:perf_hooks");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dw-scale-"));
(async()=>{try{
 cp.execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--target","ES2022","--module","commonjs","--strict","--skipLibCheck","--rootDir","src/lib","--outDir",dir,"src/lib/catalog/import-queue.ts","src/lib/catalog/assistant-inventory.ts","src/lib/catalog/shopping-assistant.ts","src/lib/catalog/awin-feed-batches.ts","src/lib/marketing/monthly-finance.ts"],{stdio:"inherit"});
 const {importQueuePage,importQueueHref,importQueueSize}=require(path.join(dir,"catalog/import-queue.js"));
 const {planShopping,recommendOffers}=require(path.join(dir,"catalog/shopping-assistant.js"));
 const {prepareAwinBatches}=require(path.join(dir,"catalog/awin-feed-batches.js"));
 const {parseAwinCSV}=require(path.join(dir,"catalog/awin-feed.js"));
 const {completeRows,aggregateMonths,decodeMonthlyFinance}=require(path.join(dir,"marketing/monthly-finance.js"));
 const {scanAssistantInventory}=require(path.join(dir,"catalog/assistant-inventory.js"));
 const q=planShopping({need:"headphones under $50",category:"all",maxBudget:"",purpose:"self"});
 const now=Date.parse("2026-12-21T12:00:00Z");
 const date="2026-12-21";
 const link="https://www.awin1.com/pclick.php?p=456&a=123&m=789",binding={publisher:"123",advertiser:"789"};
 const header="merchant_product_id,product_name,aw_deep_link,merchant_id,currency,price";
 const makeFeed=n=>header+"\n"+Array.from({length:n},(_,i)=>"fixture-"+i+",Fixture headphones,"+link+",789,USD,19.99").join("\n");
 const offer=(id,product,patch={})=>({id:"offer-"+id,price_cents:1999,currency:"USD",verified_at:"2026-12-20T00:00:00Z",expires_at:"2026-12-22T00:00:00Z",product:{id:"product-"+product,slug:"fixture-"+product,title:"Fixture headphones",description:"Synthetic only",image_url:null,category:{slug:"electronics",name:"Electronics"}},merchant:{name:"Fixture"},...patch});
 assert.equal(importQueueSize,50);
 for(const raw of ["0","-1","1e4","abc",undefined,["2"]])assert.equal(importQueuePage(raw,"unknown").page,1);
 assert.equal(importQueuePage("1","unknown").status,"staged");
 assert.equal(importQueueHref(3,"converted"),"/admin/imports?status=converted&page=3#queue-navigation");
 const ui=fs.readFileSync("app/admin/imports/page.tsx","utf8");
 assert.ok(ui.includes('.eq("status",queue.status)')&&ui.includes('.order("id",{ascending:false}).range(queue.from,queue.to)')&&ui.includes('count:"exact"'));
 for(const n of [20,100,500,1000,5000,10000]){
  const queue=Array.from({length:n},(_,i)=>"fixture-"+i),received=[];
  for(let page=1;page<=Math.ceil(n/importQueueSize);page++){
   const {from,to}=importQueuePage(String(page),"staged");
   received.push(...queue.slice(from,to+1));
  }
  assert.deepEqual(received,queue);assert.equal(new Set(received).size,n);
  const a=performance.now(),matches=recommendOffers([...Array.from({length:n},(_,i)=>offer(i,i)),offer("alt",0,{price_cents:999}),offer("expired",0,{expires_at:"2026-12-21T00:00:00Z"}),offer("budget",0,{price_cents:5000})],q,now),ms=performance.now()-a;
  assert.equal(matches.length,n);const first=matches.find(r=>r.offer.product.id==="product-0");assert.equal(first.alternatives.length,1);assert.equal(first.lowestRecordedCents,999);assert.equal(first.comparableCount,2);
  let batches=0;
  if(n<=5000){const r=prepareAwinBatches(makeFeed(n),binding);batches=r.batches.length;assert.equal(r.products,n);assert.equal(r.batches.flatMap(x=>parseAwinCSV(x,binding)).length,n);}
  console.log("PASS synthetic scale: "+n+" products; "+Math.ceil(n/50)+" review pages; "+(n<=5000?batches+" feed batches":"feed must be split into separate <=5000-row files")+"; matcher "+ms.toFixed(1)+" ms");
 }
 assert.throws(()=>prepareAwinBatches(makeFeed(5001),binding));
 assert.throws(()=>prepareAwinBatches(makeFeed(500).replace("fixture-499,","fixture-0,"),binding));
 const ledger=Array.from({length:10000},(_,i)=>({id:String(i+1),source_id:"fixture-source",transaction_ref:"fixture-"+Math.floor(i/2),transaction_on:date,revision:i%2+1,status:i%2?"paid":"pending",commission_cents:100,currency:"USD"}));
 const rows=await completeRows(async(from,to)=>({data:ledger.slice(from,to+1),count:ledger.length,error:null}));
 assert.equal(rows.length,10000);const months=aggregateMonths(date,rows,[]);assert.equal(months.at(-1).paid,500000n);assert.equal(months.at(-1).pending,0n);assert.equal(months.at(-1).transactions,5000);
 assert.equal(await completeRows(async()=>({data:[],count:10001,error:null})),null);
 const full=Array.from({length:10000},(_,i)=>offer(String(i).padStart(6,"0"),i,{product:{...offer(i,i).product,title:i===9999?"Fixture headphones":"Fixture kitchen organizer"}}));
 let pages=0;const scan=await scanAssistantInventory(async(after,size)=>{const rest=full.filter(o=>after===null||o.id>after);pages++;return {data:rest.slice(0,size),count:rest.length,error:null};},q,now);
 assert.equal(scan.count,1);assert.equal(scan.offers[0].product.id,"product-9999");assert.equal(pages,20);
 assert.equal(await scanAssistantInventory(async()=>({data:[],count:20001,error:null}),q,now),null);
 assert.equal(await scanAssistantInventory(async()=>({data:[],count:10000,error:null}),q,now),null);
 const entries=months.map(m=>({...m,pending:String(m.pending),approved:String(m.approved),paid:String(m.paid),expenses:String(m.expenses)}));
 assert.equal(decodeMonthlyFinance(date,entries).at(-1).paid,500000n);
 entries[11].paid="12345678901234567890";assert.equal(decodeMonthlyFinance(date,entries).at(-1).paid,12345678901234567890n);
 entries[11].paid="-1";assert.equal(decodeMonthlyFinance(date,entries),null);
 console.log("PASS server catalog traversal: last of 10000 identities, 20 pages, incomplete and over-cap fail closed; exact server financial response validation");
 console.log("PASS synthetic financial scale: 10000 ledger revisions, 5000 distinct transactions, exact totals, fail closed above cap");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
