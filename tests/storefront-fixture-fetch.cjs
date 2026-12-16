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
