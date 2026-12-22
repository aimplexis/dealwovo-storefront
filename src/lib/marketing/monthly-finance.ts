// Reporting only: UTC transaction/expense dates, latest ledger revisions, exact cents.
export type MonthTotals={month:string;pending:bigint;approved:bigint;paid:bigint;expenses:bigint;transactions:number;receipts:number;reversed:number};
type RecordRow=Record<string,unknown>;
const zero=BigInt(0);
const row=(v:unknown):v is RecordRow=>!!v&&typeof v==="object"&&!Array.isArray(v);
const cents=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=100000000?BigInt(v):typeof v==="string"&&/^\d{1,9}$/.test(v)&&BigInt(v)<=BigInt(100000000)?BigInt(v):null;
const date=(v:unknown):v is string=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
export function calendarMonths(today:string,count=12){
 if(!date(today)||!Number.isInteger(count)||count<3||count>12)throw new Error("Invalid reporting date or range");
 const d=new Date(today+"T00:00:00Z");
 return Array.from({length:count},(_,i)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-i,1)).toISOString().slice(0,7)).reverse();
}
export const earnings=(m:MonthTotals)=>m.approved+m.paid;
export const contribution=(m:MonthTotals)=>earnings(m)-m.expenses;
export function aggregateMonths(today:string,commissionRows:unknown[],expenseRows:unknown[],count=12):MonthTotals[]|null{
 const months=calendarMonths(today,count);
 const totals=new Map(months.map(month=>[month,{month,pending:zero,approved:zero,paid:zero,expenses:zero,transactions:0,receipts:0,reversed:0}]));
 const latest=new Map<string,{date:string;revision:number;status:string;amount:bigint}>();
 for(const v of commissionRows){
  if(!row(v)||!date(v.transaction_on)||v.transaction_on>today||!totals.has(v.transaction_on.slice(0,7))||typeof v.source_id!=="string"||!v.source_id||typeof v.transaction_ref!=="string"||!v.transaction_ref||typeof v.revision!=="number"||!Number.isSafeInteger(v.revision)||v.revision<1||v.currency!=="USD"||typeof v.status!=="string"||!["pending","approved","paid","reversed"].includes(v.status))return null;
  const amount=cents(v.commission_cents);if(amount===null||(v.status==="reversed"&&amount!==zero))return null;
  const key=JSON.stringify([v.source_id,v.transaction_ref]),prior=latest.get(key);
  if(prior&&(prior.date!==v.transaction_on||prior.revision===v.revision))return null;
  if(!prior||prior.revision<v.revision)latest.set(key,{date:v.transaction_on,revision:v.revision,status:v.status,amount});
 }
 for(const v of latest.values()){
  const m=totals.get(v.date.slice(0,7))!;m.transactions++;
  switch(v.status){case "pending":m.pending+=v.amount;break;case "approved":m.approved+=v.amount;break;case "paid":m.paid+=v.amount;break;case "reversed":m.reversed++;break;}
 }
 const seen=new Set<string>();
 for(const v of expenseRows){
  if(!row(v)||!date(v.expense_on)||v.expense_on>today||!totals.has(v.expense_on.slice(0,7))||typeof v.id!=="string"||!/^\d+$/.test(v.id)||seen.has(v.id)||!Array.isArray(v.commerce_expense_reviews)||v.commerce_expense_reviews.length>1)return null;
  seen.add(v.id);
  const original=cents(v.amount_cents),review=v.commerce_expense_reviews[0];
  if(original===null||original===zero)return null;
  const corrected=review===undefined?original:row(review)?cents(review.amount_cents):null;
  if(corrected===null)return null;
  const m=totals.get(v.expense_on.slice(0,7))!;m.receipts++;m.expenses+=corrected;
 }
 return [...totals.values()];
}
// Compare only completed calendar months; zero baselines have no percentage.
export function monthChange(current:bigint,previous:bigint){
 const difference=current-previous;
 return {difference,percent:previous>zero?((difference*BigInt(1000))/previous):null};
}
export function barPercent(value:bigint,max:bigint){return max>zero?Number(value*BigInt(10000)/max)/100:0;}

const size=500,cap=10000;
type Page={data:unknown[]|null;count:number|null;error:unknown};
// Never display a truncated total. Stable order, exact count and duplicate detection.
export async function completeRows(read:(start:number,end:number)=>PromiseLike<Page>){
 const rows:unknown[]=[];let expected:number|null=null;const seen=new Set<string>();
 for(let start=0;start<cap;start+=size){
  const result=await read(start,start+size-1);
  if(result.error||!Array.isArray(result.data)||typeof result.count!=="number"||!Number.isSafeInteger(result.count)||result.count<0||result.count>cap||(expected!==null&&expected!==result.count))return null;
  expected=result.count;
  if(result.data.length!==Math.min(size,expected-start))return null;
  for(const row of result.data){const id=(row as {id?:unknown})?.id;if(typeof id!=="string"||!id||seen.has(id))return null;seen.add(id);rows.push(row);}
  if(rows.length===expected)return rows;
 }
 return null;
}

// Strict response validation for the single-snapshot server-side aggregation.
export function decodeMonthlyFinance(today:string,value:unknown):MonthTotals[]|null{
 const months=calendarMonths(today);
 if(!Array.isArray(value)||value.length!==months.length)return null;
 const output:MonthTotals[]=[];
 for(let i=0;i<months.length;i++){
  const v=value[i];if(!row(v)||v.month!==months[i])return null;
  const amounts=["pending","approved","paid","expenses"].map(k=>typeof v[k]==="string"&&/^\d{1,30}$/.test(v[k])?BigInt(v[k]):null);
  if(amounts.some(a=>a===null))return null;
  const nums=["transactions","receipts","reversed"].map(k=>typeof v[k]==="number"&&Number.isSafeInteger(v[k])&&v[k]>=0?v[k]:null);
  if(nums.some(n=>n===null)||nums[2]!>nums[0]!)return null;
  output.push({month:months[i],pending:amounts[0]!,approved:amounts[1]!,paid:amounts[2]!,expenses:amounts[3]!,transactions:nums[0]!,receipts:nums[1]!,reversed:nums[2]!});
 }
 return output;
}
