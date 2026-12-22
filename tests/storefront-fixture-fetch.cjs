// Test-only PostgREST transport. Loaded by NODE_OPTIONS in isolated CI, never by the application.
const originalFetch=globalThis.fetch;
const now=Date.now(), iso=n=>new Date(n).toISOString();
const product={id:"00000000-0000-4000-8000-000000000101",slug:"fixture-headphones",title:"Fixture headphones",description:"Synthetic browser acceptance product, not a commercial listing.",image_url:null,category:{slug:"electronics",name:"Electronics"}};
const offers=[{id:"00000000-0000-4000-8000-000000000102",price_cents:2999,currency:"USD",verified_at:iso(now-3600000),expires_at:iso(now+86400000),product,merchant:{id:"00000000-0000-4000-8000-000000000103",name:"Fixture retailer A"}},{id:"00000000-0000-4000-8000-000000000104",price_cents:3999,currency:"USD",verified_at:iso(now-3600000),expires_at:iso(now+86400000),product,merchant:{id:"00000000-0000-4000-8000-000000000105",name:"Fixture retailer B"}}];
const changes=[{offerId:offers[0].id,currentCents:2999,currentVerifiedAt:offers[0].verified_at,previousCents:3999,previousVerifiedAt:iso(now-86400000)}];
globalThis.fetch=async function(input,init){
 const url=new URL(typeof input==="string"?input:input instanceof URL?input.href:input.url);
 if(url.hostname!=="fixture.invalid")return originalFetch(input,init);
 const route=url.pathname.replace("/rest/v1/","");
 const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json"}});
 // Isolated admin authentication transport. Only synthetic users exist on fixture.invalid.
 const roles=["owner","editor","visitor"];
 const uid=role=>"00000000-0000-4000-8000-000000000"+({owner:"201",editor:"202",visitor:"203"}[role]);
 const user=role=>({id:uid(role),aud:"authenticated",role:"authenticated",email:role+"@fixture.invalid",app_metadata:{provider:"email"},user_metadata:{},created_at:iso(now)});
 const jwt=role=>[Buffer.from(JSON.stringify({alg:"HS256",typ:"JWT"})).toString("base64url"),Buffer.from(JSON.stringify({sub:uid(role),role:"authenticated",aud:"authenticated",exp:Math.floor(now/1000)+3600})).toString("base64url"),"fixture"].join(".");
 const headers=new Headers(init?.headers??(input instanceof Request?input.headers:undefined));
 const token=headers.get("Authorization")?.replace(/^Bearer /i,"");
 const role=roles.find(r=>jwt(r)===token);
 if(url.pathname==="/auth/v1/token"&&url.searchParams.get("grant_type")==="password"){
  const body=JSON.parse(typeof init?.body==="string"?init.body:input instanceof Request?await input.clone().text():"{}");
  const selected=roles.find(r=>body.email===r+"@fixture.invalid"&&body.password==="fixture-only-password");
  return selected?reply({access_token:jwt(selected),token_type:"bearer",expires_in:3600,expires_at:Math.floor(now/1000)+3600,refresh_token:"fixture-refresh-"+selected,user:user(selected)}):reply({msg:"Invalid credentials"},400);
 }
 if(url.pathname==="/auth/v1/user")return role?reply(user(role)):reply({msg:"Unauthorized"},401);
 if(url.pathname==="/auth/v1/logout")return new Response(null,{status:204});
 if(route==="catalog_admins")return role==="owner"||role==="editor"?reply({role}):reply(null);
 // Financial report fixtures are private synthetic ledger evidence: latest revision and corrected receipt.
 const monthDate=offset=>{const d=new Date(now);return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-offset,1)).toISOString().slice(0,10);};
 const entry=(id,offset,ref,revision,status,commission_cents)=>({id:String(id),source_id:"fixture-source",transaction_ref:ref,transaction_on:monthDate(offset),revision,status,commission_cents,currency:"USD"});
 const ledger=[entry(1,0,"current",1,"pending",10000),entry(2,0,"current",2,"paid",12500),entry(3,0,"pending",1,"pending",2500),entry(4,1,"prior",1,"paid",15000),entry(5,2,"older",1,"paid",10000)];
 const receipts=[{id:"1",expense_on:monthDate(0),amount_cents:5000,commerce_expense_reviews:[{amount_cents:3500}]},{id:"2",expense_on:monthDate(1),amount_cents:5000,commerce_expense_reviews:[]},{id:"3",expense_on:monthDate(2),amount_cents:2500,commerce_expense_reviews:[]}];
 if(["marketing_commission_entries","commerce_expenses"].includes(route)){
  if(role!=="owner")return reply({message:"Owner required"},403);
  const rows=route==="marketing_commission_entries"?ledger:receipts;
  return new Response(JSON.stringify(rows),{status:200,headers:{"Content-Type":"application/json","Content-Range":"0-"+(rows.length-1)+"/"+rows.length}});
 }
 if(route==="rpc/monthly_finance_scale")return reply({code:"PGRST202",message:"Not installed in candidate fixture"},404);
 if(route==="catalog_feed_sources"&&role==="owner")return reply([]);
 if(["rpc/marketing_revenue_report","rpc/profitability_report"].includes(route)){
  if(role!=="owner")return reply({message:"Owner required"},403);
  const days=Number(url.searchParams.get("p_days")??90),today=iso(now).slice(0,10);
  if(route==="rpc/profitability_report")return reply({days,approvedCents:"0",paidCents:"37500",expenseCents:"11000",recordedContribution:"26500",unallocatedProductCosts:"11000",transactions:4,expenseCount:3,groups:[]});
  return reply({today,days,page:1,pageSize:25,matching:4,authorizedSources:0,revisionCount:5,sourceCount:0,totals:{transactions:4,pending:1,approved:0,paid:3,reversed:0,pendingCents:"2500",approvedCents:"0",paidCents:"37500"},sources:[],items:[]});
 }
 if(route==="rpc/revenue_launch_metrics")return role==="owner"?reply({inspectedAt:iso(now),authorizedSources:0,eligibleProducts:0,eligibleOffers:0,paidCents:"0"}):reply({message:"Owner required"},403);
 if(route==="rpc/catalog_discovery_report")return role==="owner"?reply({authorizedSources:0,eligibleCandidates:0}):reply({message:"Owner required"},403);
 if(route==="rpc/catalog_quality_report")return role==="owner"?reply({totals:{eligible:0,expired:0,blocked:0,expiring:0}}):reply({message:"Owner required"},403);
 if(route==="growth_supervisor_control")return role==="owner"?reply({mode:"observe",updated_at:iso(now)}):reply({message:"Owner required"},403);
 if(route==="growth_supervisor_tasks")return role==="owner"?reply([{id:"fixture-task",task_key:"source_access",lane:"sourcing",priority:1,status:"blocked",detail:"Synthetic owner handoff.",attempts:0,retry_at:null,updated_at:iso(now)}]):reply({message:"Owner required"},403);
 if(route==="catalog_categories"&&!role)return reply([{slug:"electronics",name:"Electronics"}]);
 if(["catalog_categories","catalog_merchants","catalog_admin_events"].includes(route))return reply([]);
 if(role&&["catalog_products","catalog_offers"].includes(route)){
  const offset=Number(url.searchParams.get("offset")??0),limit=Number(url.searchParams.get("limit")??50);
  const rows=Array.from({length:51},(_,i)=>({id:"synthetic-admin-"+i,title:"Fixture catalog product "+(i+1),slug:"fixture-admin-"+i,description:"Synthetic only",image_url:null,status:"draft",category_id:"fixture-category",product_id:"fixture-product",merchant_id:"fixture-merchant",product:{title:"Fixture catalog offer "+(i+1)},affiliate_url:"https://retailer.example.com/fixture",price_cents:100,currency:"USD",verified_at:null,expires_at:null}));
  const page=rows.slice(offset,offset+limit);
  return new Response(JSON.stringify(page),{headers:{"Content-Type":"application/json","Content-Range":offset+"-"+(offset+page.length-1)+"/"+rows.length}});
 }

 if(route==="rpc/current_daily_deal")return reply({day:iso(now).slice(0,10),validUntil:iso(now+86400000),offer:offers[0]});
 if(route==="rpc/reviewed_price_changes")return reply(changes);
 if(route==="rpc/search_public_catalog")return reply({offers,hasMore:false});
 if(route==="catalog_products"){
  if(url.searchParams.get("slug")==="eq."+product.slug)return reply(product);
  if(url.searchParams.get("id")?.includes(product.id))return reply([{...product,offers:offers.map(({product:_,...offer})=>offer)}]);
  return reply([]);
 }
 if(route==="catalog_offers"){
  if(headers.get("Prefer")?.includes("count=exact")){
   const fixtureRows=[...Array.from({length:500},(_,i)=>({...offers[0],id:"00000000-0000-4000-8000-"+String(i+1000).padStart(12,"0"),product:{...product,id:"fixture-other-"+i,title:"Fixture kitchen organizer",description:"Synthetic only",slug:"fixture-other-"+i}})),...offers.map((o,i)=>({...o,id:"00000000-0000-4000-8000-"+String(i+2000).padStart(12,"0")}))];
   const cursor=url.searchParams.get("id")?.replace(/^gt\./,""),rows=fixtureRows.filter(o=>!cursor||o.id>cursor);
   const page=rows.slice(0,Number(url.searchParams.get("limit")??500));
   return new Response(JSON.stringify(page),{headers:{"Content-Type":"application/json","Content-Range":"0-"+(page.length-1)+"/"+rows.length}});
  }
  if(url.searchParams.has("id")&&url.searchParams.get("select")==="affiliate_url")return reply(null);
  return reply(offers);
 }
 return reply({message:"Unsupported fixture request"},400);
};
