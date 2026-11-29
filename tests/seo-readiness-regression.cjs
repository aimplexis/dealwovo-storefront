const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dw-seo-"));
try{cp.execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--target","ES2022","--module","commonjs","--strict","--skipLibCheck","--outDir",dir,"src/lib/marketing/seo-readiness.ts","src/lib/marketing/organic-acquisition.ts"],{stdio:"inherit"});
const m=require(path.join(dir,"seo-readiness.js"));const paths=Object.keys(m.seoPages);
assert.equal(paths.length,15);for(const p of paths){const v=m.pageMetadata(p);assert.equal(v.alternates.canonical,"https://dealwovo.com"+p);assert.deepEqual(v.robots,{index:false,follow:false});}
assert.ok(m.auditMetadata(paths.map(path=>({path,...m.seoPages[path]}))).every(x=>x.issues.length===0));
assert.ok(m.auditMetadata([{path:"/a",title:"Same",description:"a"},{path:"/b",title:"same",description:"b"}]).every(x=>x.issues.includes("Duplicate title")));
assert.equal(m.productMetadata(null).alternates,undefined);assert.equal(m.productMetadata({slug:"../bad",title:"x",description:"x"}).alternates,undefined);
assert.equal(m.productMetadata({slug:"real-product",title:"x",description:"y"}).alternates.canonical,"https://dealwovo.com/product/real-product");
assert.ok(m.reviewCopy("Best deal $50, 20% off").length>=2);assert.ok(m.reviewCopy("").includes("No copy supplied"));assert.equal(m.reviewCopy("Editorial ideas. Affiliate disclosure.").length,0);
assert.ok(m.reviewCopy("#1 choice").some(x=>x.includes("Ranking")));assert.ok(m.reviewCopy("Top-rated pick").some(x=>x.includes("Ranking")));assert.ok(m.auditMetadata([{path:"/a",title:"First",description:"Same description"},{path:"/b",title:"Second",description:" same  description "}]).every(x=>x.issues.includes("Duplicate description")));

// Root layout applies the brand suffix. Page titles must not repeat it.
for(const route of ["lifestyle","guides","trust","solutions"]){
 const source=fs.readFileSync("app/"+route+"/page.tsx","utf8");
 const title=source.match(/export const metadata=\{title:"([^"]+)"/)?.[1];
 assert.ok(title,"Missing page title: "+route);
 assert.ok(!/\|\s*Dealwovo\s*$/i.test(title),"Duplicated brand suffix: "+route);
}
const {organicAcquisitionPlan,relatedShoppingGuides}=require(path.join(dir,"organic-acquisition.js"));
const {guides}=require(path.join(dir,"shopping-guides.js"));
const day="2026-11-28";
const ops=[{id:"fixture",department:"Electronics",title:"Synthetic research fixture"}];
const evidence=[{id:1,opportunity_id:"fixture",dimension:"demand",observed_on:day,rating:90,source_url:"https://example.com/research",note:"Synthetic research observation, not actual demand.",geography:"United States"}];
const plan=organicAcquisitionPlan(ops,evidence,day);
assert.equal(plan.length,guides.length);assert.ok(plan.slice(0,2).every(g=>g.basis?.rating===90));assert.ok(plan.slice(2).every(g=>g.basis===null));
for(const g of guides){const related=relatedShoppingGuides(g.slug);assert.equal(related.length,3);assert.equal(new Set(related.map(x=>x.slug)).size,3);assert.ok(related.every(x=>x.slug!==g.slug&&guides.includes(x)));}
assert.equal(relatedShoppingGuides("unknown").length,0);
assert.equal(relatedShoppingGuides("wireless-headphone-buying-guide")[0].slug,"usb-c-charger-buying-guide");
assert.ok(organicAcquisitionPlan(null,null,day).every(g=>g.selection==="research_unavailable"));
assert.ok(organicAcquisitionPlan(ops,[{...evidence[0],observed_on:"2026-10-01"}],day).every(g=>g.basis===null));
assert.ok(plan.every(g=>g.indexingAllowed===false&&g.reviewRequired===true));
assert.match(fs.readFileSync("app/guides/[slug]/page.tsx","utf8"),/relatedShoppingGuides\(g.slug\)/);
console.log("PASS organic acquisition: guide relevance, evidence priority, stale fallback and indexing hold");
console.log("PASS SEO readiness: 15 canonical metadata entries, indexing hold, duplicate detection, product guard and copy flags");
}finally{fs.rmSync(dir,{recursive:true,force:true});}
