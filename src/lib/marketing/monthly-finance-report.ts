import "server-only";
import type {createSupabaseServer} from "../supabase/server";
import {aggregateMonths,calendarMonths,completeRows,decodeMonthlyFinance} from "./monthly-finance";
type Db=NonNullable<Awaited<ReturnType<typeof createSupabaseServer>>>;
export async function readMonthlyFinance(db:Db,today:string){
 const start=calendarMonths(today)[0]+"-01";
 try{
  const aggregate=await db.rpc("monthly_finance_scale",{p_today:today});
  if(!aggregate.error)return decodeMonthlyFinance(today,aggregate.data);
  // Fallback only when the staged RPC is not installed; never hide other errors.
  if(aggregate.error.code!=="PGRST202")return null;
  // Existing owner-RLS ledger and receipt tables. Read only the reporting columns.
  const [commissions,expenses]=await Promise.all([
   completeRows((from,to)=>db.from("marketing_commission_entries").select("id,source_id,transaction_ref,transaction_on,revision,status,commission_cents,currency",{count:"exact"}).gte("transaction_on",start).lte("transaction_on",today).order("id").range(from,to)),
   completeRows((from,to)=>db.from("commerce_expenses").select("id::text,expense_on,amount_cents,commerce_expense_reviews(amount_cents)",{count:"exact"}).gte("expense_on",start).lte("expense_on",today).order("id").order("id",{referencedTable:"commerce_expense_reviews",ascending:false}).limit(1,{referencedTable:"commerce_expense_reviews"}).range(from,to))
  ]);
  return commissions&&expenses?aggregateMonths(today,commissions,expenses):null;
 }catch{return null;}
}
