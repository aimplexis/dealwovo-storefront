const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dw-attr-"));try{cp.execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--target","ES2022","--module","commonjs","--strict","--skipLibCheck","--outDir",dir,"src/lib/marketing/attribution.ts"],{stdio:"inherit"});const {isDeliberateNavigation:f,placement:p,outboundHref:h,editorialCampaignLink:link,reviewPerformance:review}=require(path.join(dir,"attribution.js"));const headers={"sec-fetch-user":"?1","sec-fetch-mode":"navigate","sec-fetch-dest":"document","sec-fetch-site":"same-origin"};const check=(x)=>f({get:k=>x[k]??null});assert.equal(check(headers),true);for(const x of [{"sec-fetch-user":null},{"sec-fetch-site":"cross-site"},{"sec-fetch-dest":"empty"},{"purpose":"prefetch"},{"sec-purpose":"prefetch"},{"next-router-prefetch":"1"}])assert.equal(check({...headers,...x}),false);assert.equal(check({}),false);assert.equal(p("shop"),"shop");assert.equal(p("https://unknown.example"),"unknown");assert.equal(h("test","product"),"/out/test?placement=product");const topics={unexpected:"/solutions",easier:"/guides/kitchen-organization-buying-guide",discover:"/guides/wireless-headphone-buying-guide",luxuries:"/lifestyle",guides:"/guides",moments:"/gifts",weekend:"/lifestyle",seasonal:"/deals"};
const day="2026-11-28";
for(const [topic,dest] of Object.entries(topics))for(const channel of ["facebook","instagram","pinterest","tiktok","youtube","newsletter"]){
 const r=link(dest,channel,topic,day,"internal"),u=new URL(r.url);
 assert.equal(u.origin,"https://dealwovo.com");assert.equal(u.pathname,dest);assert.equal(u.searchParams.get("utm_source"),channel);assert.equal(u.searchParams.get("utm_medium"),channel==="newsletter"?"email":"organic_social");assert.equal(u.searchParams.get("utm_campaign"),"editorial-"+day+"-"+topic);assert.equal(r.collectionEnabled,false);assert.equal(r.publicationAllowed,false);
 assert.deepEqual(link(dest,channel,topic,day,"internal"),r);
}
for(const dest of ["https://other.example/gifts","//other.example","/gifts?x=1","/gifts#x","/out/test","/admin","/guides"])assert.equal(link(dest,"facebook","moments",day,"internal"),null);
for(const d of ["2026-02-30","invalid","2026-11-1"])assert.equal(link("/gifts","facebook","moments",d,"internal"),null);
for(const c of ["unknown","paid","facebook&x=1"])assert.equal(link("/gifts",c,"moments",day,"internal"),null);
for(const m of ["paused","observe","publish"])assert.equal(link("/gifts","facebook","moments",day,m),null);
assert.equal(link("/gifts","facebook","__proto__",day,"internal"),null);
const report={enabled:true,clicks:25,placements:[{placement:"home",clicks:15},{placement:"assistant",clicks:10}],channels:[{channel:"unknown",positive_transactions:2}]};
assert.equal(review(report).state,"observed");assert.deepEqual(review(report).leaders,["home"]);assert.equal(review(report).positiveTransactions,2);
assert.equal(review({...report,enabled:false}).state,"held");
assert.equal(review({enabled:true,clicks:0,placements:[],channels:[]}).state,"unobserved");
assert.equal(review({...report,clicks:26}).state,"unavailable");
assert.equal(review({...report,placements:[{placement:"shop",clicks:25},{placement:"shop",clicks:0}]}).state,"unavailable");
assert.equal(review({...report,placements:[{placement:"unknown",clicks:25}]}).leaders.length,0);
assert.equal(review({...report,channels:[{channel:"unknown",positive_transactions:-1}]}).state,"unavailable");
assert.deepEqual(review({...report,clicks:20,placements:[{placement:"home",clicks:10},{placement:"shop",clicks:10}]}).leaders,["home","shop"]);
console.log("PASS editorial campaign links: 48 channel/topic combinations, fixed origin, parameter integrity and disabled collection");
console.log("PASS attribution: conservative user navigation signals, prefetch exclusion, allowlisted placements");}finally{fs.rmSync(dir,{recursive:true,force:true});}