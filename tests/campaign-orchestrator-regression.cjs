const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dw-campaign-plan-"));
try{
 cp.execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--target","ES2022","--module","commonjs","--strict","--skipLibCheck","--outDir",dir,"src/lib/marketing/campaign-orchestrator.ts"],{stdio:"inherit"});
 const {planMarketingCampaign:p}=require(path.join(dir,"campaign-orchestrator.js"));
 const {editorialTopics}=require(path.join(dir,"editorial-discovery.js"));
 const base={day:"2026-11-28",mode:"internal",eligibleOffers:0,authorizedSources:0,recentTopics:[]};
 const first=p(base);
 assert.equal(first.state,"private_drafts");assert.equal(first.productStatus,"partner_or_catalog_required");assert.equal(first.drafts.length,3);assert.equal(first.modelCalls,0);assert.equal(first.publicationAllowed,false);assert.equal(first.reviewRequired,true);
 assert.deepEqual(p(base),first);
 assert.equal(p({...base,mode:"observe"}).drafts.length,0);
 for(const mode of ["paused","publish","unknown"])assert.equal(p({...base,mode}),null);
 for(const day of ["invalid","2026-02-30","2026-11-1","2026-13-01"])assert.equal(p({...base,day}),null);
 for(const n of [null,-1,1.5,NaN,Infinity])assert.equal(p({...base,eligibleOffers:n}).productStatus,"evidence_unavailable");
 assert.equal(p({...base,eligibleOffers:1,authorizedSources:1}).productStatus,"existing_product_workflow_review");
 assert.notEqual(p({...base,recentTopics:[first.topic]}).topic,first.topic);
 assert.equal(p({...base,recentTopics:editorialTopics.map(t=>t.key)}).state,"rotation_exhausted");
 assert.equal(p({...base,recentTopics:Array(101).fill("guides")}),null);
 for(let i=1;i<=28;i++){const r=p({...base,day:"2026-11-"+String(i).padStart(2,"0")});assert.notEqual(r.topic,"seasonal");assert.ok(r.drafts.every(d=>d.status==="draft"&&d.href===r.destination));assert.equal(r.publicationAllowed,false);assert.equal(r.modelCalls,0);}
 console.log("PASS campaign planning: modes, dates, evidence, topic exclusion, private drafts and publication hold");
}finally{fs.rmSync(dir,{recursive:true,force:true});}
