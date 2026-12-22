// Bounded owner/editor review pages. Status filtering occurs in the database.
export const importQueueSize=50;
export type ImportQueueStatus="all"|"staged"|"converted"|"rejected";
export function importQueuePage(raw:unknown,status:unknown){
 const page=typeof raw==="string"&&/^[1-9][0-9]{0,5}$/.test(raw)?Math.min(Number(raw),20000):1;
 const selected:ImportQueueStatus=status==="all"||status==="converted"||status==="rejected"?status:"staged";
 const from=(page-1)*importQueueSize;
 return {page,status:selected,from,to:from+importQueueSize-1};
}
export function importQueueHref(page:number,status:ImportQueueStatus){
 return "/admin/imports?"+new URLSearchParams({status,page:String(page)}).toString()+"#queue-navigation";
}
