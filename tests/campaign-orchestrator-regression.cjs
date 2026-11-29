const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"dw-campaign-plan-"));
try{
 cp.execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--target","ES2022","--module","commonjs","--strict","--skipLibCheck","--rootDir","src/lib","--outDir",dir,"src/lib/marketing/campaign-orchestrator.ts","src/lib/marketing/campaign-creative.ts"],{stdio:"inherit"});
 const {planMarketingCampaign:p}=require(path.join(dir,"marketing","campaign-orchestrator.js"));
 const {editorialTopics}=require(path.join(dir,"marketing","editorial-discovery.js"));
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
 const ops=[{id:"a",title:"Kitchen organization",department:"Kitchen & Dining"},{id:"b",title:"Device accessories",department:"Electronics"}];
 const observation={id:1,dimension:"demand",observed_on:base.day,rating:80,source_url:"https://example.com/research",note:"Synthetic test evidence with documented limitations.",geography:"United States"};
 const ev=[{...observation,opportunity_id:"a"},{...observation,id:2,rating:95,opportunity_id:"b"}];
 const demand={...base,opportunities:ops,demandEvidence:ev};
 assert.equal(p(demand).topic,"discover");
 assert.equal(p(demand).selection,"reviewed_demand");
 assert.equal(p(demand).demandBasis.opportunityId,"b");
 assert.equal(p({...demand,recentTopics:["discover"]}).topic,"easier");
 assert.equal(p({...demand,mode:"observe"}).drafts.length,0);
 assert.equal(p({...demand,demandEvidence:null}).selection,"research_unavailable");
 assert.equal(p({...demand,demandEvidence:[]}).selection,"evergreen_fallback");
 for(const patch of [{observed_on:"2026-10-01"},{observed_on:"2026-11-29"},{geography:"Canada"},{rating:null},{source_url:"http://example.com"}])assert.equal(p({...demand,demandEvidence:[ev[0],{...ev[1],...patch}]}).topic,"easier");
 assert.equal(p({...demand,demandEvidence:[...ev,{...ev[1],id:3,rating:null}]}).topic,"easier");
 assert.equal(p(demand).publicationAllowed,false);assert.equal(p(demand).modelCalls,0);
 const comp={id:"fixture",topic:"moments",competitorUrl:"https://retailer.com/gifts",query:"gift ideas",observedOn:base.day,geography:"United States",observedFeature:"Fixture observation of retailer gift guidance.",shopperNeed:"Fixture need for practical gift guidance.",proposedImprovement:"Fixture original recipient-based shopping guide.",reviewed:true,gapRating:90};
 assert.equal(p({...base,competitiveEvidence:[comp]}).topic,"moments");
 assert.equal(p({...base,competitiveEvidence:[comp]}).selection,"reviewed_competitive_hypothesis");
 assert.equal(p({...demand,competitiveEvidence:[comp]}).topic,"discover");
 for(const patch of [{reviewed:false},{observedOn:"2026-10-01"},{competitorUrl:"https://dealwovo.com/gifts"},{gapRating:null},{geography:"Canada"}])assert.equal(p({...base,competitiveEvidence:[{...comp,...patch}]}).competitiveBasis,null);
 assert.equal(p({...base,recentTopics:["moments"],competitiveEvidence:[comp]}).competitiveBasis,null);
 const {campaignCreative}=require(path.join(dir,"marketing","campaign-creative.js"));
 const {validCreative}=require(path.join(dir,"marketing","visual-template.js"));
 for(const topic of editorialTopics){const c=campaignCreative(topic.key,"internal");assert.equal(c.destination,topic.href);assert.equal(c.graphics.length,4);assert.equal(c.storyboard.length,3);assert.equal(c.storyboard[0].start,0);assert.equal(c.storyboard[2].end,27);assert.equal(c.publicationAllowed,false);assert.equal(c.modelCalls,0);for(const g of c.graphics){const u=new URL(g.studioHref,"https://dealwovo.com");assert.equal(u.pathname,"/admin/marketing/visual");assert.deepEqual(validCreative(u.searchParams.get("theme"),u.searchParams.get("format"),u.searchParams.get("palette")),g.legacyTemplate);}assert.equal(campaignCreative(topic.key,"observe"),null);assert.equal(campaignCreative(topic.key,"paused"),null);}
 assert.equal(campaignCreative("constructor","internal"),null);
 console.log("PASS campaign creative presets, storyboard and private-mode safeguards");
 console.log("PASS competitive hypothesis routing and evidence safeguards");
 console.log("PASS demand-driven selection, exclusion, stale evidence and safe fallback");
 console.log("PASS campaign planning: modes, dates, evidence, topic exclusion, private drafts and publication hold");
}finally{fs.rmSync(dir,{recursive:true,force:true});}
