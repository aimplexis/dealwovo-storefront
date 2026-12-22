// An offer must have exactly one converted candidate for its own product and an authorized source.
export function hasAuthorizedOfferSource(rows:unknown,productId:string):boolean{
 if(!Array.isArray(rows)||rows.length!==1)return false;
 const row=rows[0];
 return !!row&&row.status==="converted"&&row.converted_product_id===productId&&row.batch?.source?.status==="authorized";
}
// datetime-local is explicitly UTC, not the deployment server's local time.
export function parseOfferVerificationExpiry(input:string,now:number):number|null{
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)||!Number.isFinite(now))return null;
 const when=Date.parse(input+":00Z");
 if(!Number.isFinite(when)||new Date(when).toISOString().slice(0,16)!==input||when<now+300000||when>now+30*86400000)return null;
 return when;
}
