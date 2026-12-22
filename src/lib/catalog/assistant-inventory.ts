import {recommendOffers,type AssistantOffer,type Plan} from "./shopping-assistant";
export const assistantPageSize=500;
export const assistantInventoryCap=20000;
type Page={data:AssistantOffer[]|null;error:unknown;count:number|null};
// Stable primary-key traversal, exact count and bounded server work. No partial results.
export async function scanAssistantInventory(read:(after:string|null,size:number)=>PromiseLike<Page>,plan:Extract<Plan,{ok:true}>,now=Date.now()){
 const rows:AssistantOffer[]=[];let last:string|null=null,expected:number|null=null;
 for(let i=0;i<=assistantInventoryCap/assistantPageSize;i++){
  const p=await read(last,assistantPageSize);
  if(p.error||!Array.isArray(p.data)||typeof p.count!=="number"||!Number.isSafeInteger(p.count)||p.count<0)return null;
  if(expected===null){expected=p.count;if(expected>assistantInventoryCap)return null;}
  else if(p.count!==expected-rows.length)return null;
  if(p.data.length!==Math.min(assistantPageSize,expected-rows.length))return null;
  for(const offer of p.data){if(typeof offer.id!=="string"||!offer.id||last!==null&&offer.id<=last)return null;last=offer.id;rows.push(offer);}
  if(rows.length===expected){
   const matches=recommendOffers(rows,plan,now);
   return {count:matches.length,offers:matches.slice(0,8).flatMap(m=>[m.offer,...m.alternatives.slice(0,19)])};
  }
 }
 return null;
}
