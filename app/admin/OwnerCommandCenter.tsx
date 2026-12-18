import Link from "next/link";
import type {createSupabaseServer} from "../../src/lib/supabase/server";
import {commercePriority,type DiscoverySnapshot} from "../../src/lib/marketing/discovery-supervisor";
import {roleLinks,statuses,modes} from "../../src/lib/marketing/growth-overseer";
import {centsLabel,type Metrics} from "../../src/lib/marketing/launch-readiness";

type Db=NonNullable<Awaited<ReturnType<typeof createSupabaseServer>>>;
const count=(v:unknown):number|null=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0?v:null;
const label=(n:number|null)=>n===null?"Unavailable":n.toLocaleString("en-US");
const modeLabels={paused:"Paused",observe:"Observe only",internal:"Approved internal tools"} as const;

export default async function OwnerCommandCenter({db}:{db:Db}){
 const day=new Date().toISOString().slice(0,10);
 // Existing owner-restricted reports and task records only. Page loading never executes a cycle.
 const [metrics,discovery,quality,control,tasks]=await Promise.all([
  db.rpc("revenue_launch_metrics"),
  db.rpc("catalog_discovery_report",{p_page:1,p_filter:"all"}),
  db.rpc("catalog_quality_report",{p_page:1,p_filter:"attention"}),
  db.from("growth_supervisor_control").select("mode,updated_at").eq("singleton",true).single(),
  db.from("growth_supervisor_tasks").select("id,task_key,lane,priority,status,detail,attempts,retry_at,updated_at").eq("task_day",day).order("priority").limit(10)
 ]);
 const m=metrics.error?null:metrics.data as Metrics|null;
 const d=discovery.error?null:discovery.data,q=quality.error?null:quality.data;
 const attention=[count(q?.totals?.expired),count(q?.totals?.blocked),count(q?.totals?.expiring)];
 const snapshot:DiscoverySnapshot={authorizedSources:count(d?.authorizedSources),eligibleCandidates:count(d?.eligibleCandidates),eligibleOffers:count(q?.totals?.eligible),attentionOffers:attention.every(x=>x!==null)?attention.reduce<number>((a,b)=>a+(b??0),0):null,researchOpportunities:null,reviewedDemand:null,evidenceRecords:null};
 const next=commercePriority(snapshot);
 const mode=control.error?null:control.data?.mode;
 const validMode=modes.find(x=>x===mode);
 const queue=tasks.error||!Array.isArray(tasks.data)?null:tasks.data;
 const unresolved=queue?.filter(t=>t.status!=="resolved"&&t.status!=="completed")??[];
 const products=count(m?.eligibleProducts),sources=count(m?.authorizedSources),offers=count(m?.eligibleOffers);
 return <section className="dw-owner-workspace" aria-label="Owner commercial command center">
  <div className="dw-owner-metrics" aria-label="Commercial evidence">
   <article><small>Authorized affiliate sources</small><strong>{label(sources)}</strong><Link href="/admin/imports/connect">Partner authorization ↗</Link></article>
   <article><small>Eligible products</small><strong>{label(products)}</strong><small>First collection: 10–20</small></article>
   <article><small>Current eligible offers</small><strong>{label(offers)}</strong><Link href="/admin/quality">Offer quality ↗</Link></article>
   <article><small>Network-reported paid commissions</small><strong>{m?centsLabel(m.paidCents):"Unavailable"}</strong><Link href="/admin/marketing/revenue">Financial Command Center ↗</Link></article>
  </div>
  {metrics.error||!m?<p role="alert" className="dw-admin-warning">Commercial totals unavailable. No zero balance or launch readiness is inferred.</p>:<p className="dw-owner-evidence">Cash settlement is not verified by this report. Data inspected {m.inspectedAt}.</p>}
  <div className="dw-owner-grid">
   <section className="dw-owner-next"><div className="dw-owner-eyebrow">Recommended next action</div><h2>{next.title}</h2><p>{next.reason}</p><Link className="dw-owner-primary" href={next.href}>Open next workflow ↗</Link><small>Read-only recommendation from existing commercial evidence. Owner review and authorization remain required.</small></section>
   <section className="dw-owner-agent"><div className="dw-owner-eyebrow">Growth Overseer</div><h2>{validMode?modeLabels[validMode]:"Status unavailable"}</h2><p>{validMode==="internal"?"The existing supervisor can run the allowlisted internal brief, campaign and newsletter tools.":validMode==="observe"?"The existing supervisor plans but does not execute internal tools.":validMode==="paused"?"The consolidated supervisor is paused. Independent jobs have separate controls.":"Supervisor state could not be verified."}</p><Link href="/admin/launch/overseer">Review execution controls ↗</Link><small>Opening the dashboard does not run any tools or change the supervisor mode.</small></section>
  </div>
  <section className="dw-owner-queue"><header><div><h2>Today's work queue</h2><p>{day} UTC · existing supervisor tasks · up to 10 records</p></div><Link href="/admin/launch/overseer">Full queue ↗</Link></header>
   {queue===null?<p role="alert">Task evidence unavailable.</p>:queue.length===0?<p>No supervisor tasks recorded today. Review the recommendation above or open the existing Growth Overseer.</p>:unresolved.length===0?<p>All loaded tasks are recorded as resolved or internally completed. This is not release approval.</p>:<div className="dw-owner-tasklist">{unresolved.slice(0,4).map(t=><article key={t.id}><div><strong>{String(t.task_key).replaceAll("_"," ")}</strong><small>{statuses[t.status as keyof typeof statuses]??"Unknown status"} · attempts {t.attempts}/3</small><p>{t.detail}</p></div>{roleLinks[t.lane]&&<Link href={roleLinks[t.lane]}>Review ↗</Link>}</article>)}</div>}
  </section>
 </section>;
}
