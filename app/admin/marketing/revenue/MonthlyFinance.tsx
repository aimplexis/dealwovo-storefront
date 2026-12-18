import Link from "next/link";
import {signedCents} from "../../../../src/lib/marketing/profitability";
import {earnings,contribution,monthChange,barPercent,type MonthTotals} from "../../../../src/lib/marketing/monthly-finance";
const money=(v:bigint)=>signedCents(v.toString());
const records=(n:number,singular:string)=>n+" "+singular+(n===1?"":"s");
const label=(m:string)=>new Intl.DateTimeFormat("en-US",{month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(m+"-01T00:00:00Z"));
const pct=(v:bigint|null)=>v===null?"No positive comparison baseline":(v>BigInt(0)?"+":"")+(Number(v)/10).toLocaleString("en-US",{maximumFractionDigits:1})+"%";
export default function MonthlyFinance({months,today}:{months:MonthTotals[]|null;today:string}){
 const latest=months?.at(-1),last=months?.at(-2),prior=months?.at(-3);
 const max=months?.reduce((a,m)=>[a,earnings(m),m.expenses].reduce((x,y)=>x>y?x:y),BigInt(0))??BigInt(0);
 const hasEvidence=months?.some(m=>m.transactions||m.receipts);
 return <section className="dw-finance-monthly" aria-labelledby="monthly-financial-heading">
  <header><div><h2 id="monthly-financial-heading">Monthly financial overview</h2><p>Last 12 calendar months · USD · UTC</p></div><Link href="/admin/marketing/revenue/expenses">Record actual expenses ↗</Link></header>
  {!months||!latest||!last||!prior?<p role="alert" className="dw-admin-warning">Monthly evidence unavailable or incomplete. No partial totals or assumed zero balances are displayed. Review the supporting reports below.</p>:<>
   <h3>{label(latest.month)} · Month to date</h3>
   <div className="dw-finance-kpis">
    {[[ "Reported paid commissions",latest.paid],[ "Approved, unpaid",latest.approved],[ "Pending commissions",latest.pending],[ "Recorded expenses",latest.expenses],[ "Recorded contribution",contribution(latest)]].map(([name,v])=><article key={String(name)}><small>{String(name)}</small><strong>{money(v as bigint)}</strong></article>)}
   </div>
   <p>{records(latest.transactions,"recorded transaction")} · {records(latest.receipts,"recorded expense receipt")} through {today}. Missing records are not zero actual activity.</p>
   <div className="dw-finance-compare"><h3>Month-over-month comparison</h3><p>{label(last.month)} vs {label(prior.month)} · Completed calendar months only</p>
    <div className="dw-finance-kpis">{([{name:"Recorded commissions",current:earnings(last),previous:earnings(prior),available:last.transactions>0&&prior.transactions>0},{name:"Recorded expenses",current:last.expenses,previous:prior.expenses,available:last.receipts>0&&prior.receipts>0},{name:"Recorded contribution",current:contribution(last),previous:contribution(prior),available:last.transactions>0&&prior.transactions>0&&last.receipts>0&&prior.receipts>0}]).map(v=>{const change=monthChange(v.current,v.previous);return <article key={v.name}><small>{v.name}</small><strong>{v.available?money(change.difference):"—"}</strong><small>{v.available?(v.name==="Recorded contribution"?"Change in recorded difference":pct(change.percent)):"Insufficient recorded evidence"}</small></article>;})}</div>
   </div>
   {!hasEvidence&&<p role="status">No commission or expense records in this period. Record genuine evidence to populate the monthly breakdown and comparison.</p>}
   <h3>Monthly breakdown</h3><p>Bars compare recorded commissions (approved plus paid) and recorded costs on the same scale. Pending and reversed entries do not contribute to earnings.</p>
   <div className="dw-finance-legend"><span>Commissions</span><span>Expenses</span></div>
   <div className="dw-finance-history">{[...months].reverse().map(m=>!m.transactions&&!m.receipts?<article className="dw-finance-row dw-finance-empty" key={m.month}><h4>{label(m.month)}{m===latest&&<small>Month to date</small>}</h4><p>No recorded activity</p></article>:<article className="dw-finance-row" key={m.month}>
    <div><h4>{label(m.month)}{m===latest&&<small>Month to date</small>}</h4><small>{records(m.transactions,"transaction")} · {records(m.receipts,"receipt")}</small></div>
    <div className="dw-finance-bars"><div><span>Approved + paid</span><strong>{m.transactions?money(earnings(m)):"—"}</strong><div aria-hidden="true"><i style={{width:barPercent(earnings(m),max)+"%"}}/></div></div><div><span>Expenses</span><strong>{m.receipts?money(m.expenses):"—"}</strong><div aria-hidden="true"><i style={{width:barPercent(m.expenses,max)+"%"}}/></div></div></div>
    <dl><div><dt>Pending</dt><dd>{m.transactions?money(m.pending):"—"}</dd></div><div><dt>Approved unpaid</dt><dd>{m.transactions?money(m.approved):"—"}</dd></div><div><dt>Reported paid</dt><dd>{m.transactions?money(m.paid):"—"}</dd></div><div><dt>Recorded contribution</dt><dd>{m.transactions||m.receipts?money(contribution(m)):"—"}</dd></div></dl>
   </article>)}</div>
   <p>Latest commission status per original transaction date and latest corrected receipt amount per expense date; earlier months can change as statements are revised. This is not bank settlement, audited profit, revenue recognition or a cash-flow statement.</p>
  </>}
 </section>;
}
