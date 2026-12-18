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
 if(route==="rpc/revenue_launch_metrics")return role==="owner"?reply({inspectedAt:iso(now),authorizedSources:0,eligibleProducts:0,eligibleOffers:0,paidCents:"0"}):reply({message:"Owner required"},403);
 if(route==="rpc/catalog_discovery_report")return role==="owner"?reply({authorizedSources:0,eligibleCandidates:0}):reply({message:"Owner required"},403);
 if(route==="rpc/catalog_quality_report")return role==="owner"?reply({totals:{eligible:0,expired:0,blocked:0,expiring:0}}):reply({message:"Owner required"},403);
 if(route==="growth_supervisor_control")return role==="owner"?reply({mode:"observe",updated_at:iso(now)}):reply({message:"Owner required"},403);
 if(route==="growth_supervisor_tasks")return role==="owner"?reply([{id:"fixture-task",task_key:"source_access",lane:"sourcing",priority:1,status:"blocked",detail:"Synthetic owner handoff.",attempts:0,retry_at:null,updated_at:iso(now)}]):reply({message:"Owner required"},403);
 if(["catalog_categories","catalog_merchants","catalog_admin_events"].includes(route))return reply([]);
 if(role&&["catalog_products","catalog_offers"].includes(route))return reply([]);

 if(route==="rpc/current_daily_deal")return reply({day:iso(now).slice(0,10),validUntil:iso(now+86400000),offer:offers[0]});
 if(route==="rpc/reviewed_price_changes")return reply(changes);
 if(route==="rpc/search_public_catalog")return reply({offers,hasMore:false});
 if(route==="catalog_products"){
  if(url.searchParams.get("slug")==="eq."+product.slug)return reply(product);
  if(url.searchParams.get("id")?.includes(product.id))return reply([{...product,offers:offers.map(({product:_,...offer})=>offer)}]);
  return reply([]);
 }
 if(route==="catalog_offers"){
  if(url.searchParams.has("id")&&url.searchParams.get("select")==="affiliate_url")return reply(null);
  return reply(offers);
 }
 return reply({message:"Unsupported fixture request"},400);
};
