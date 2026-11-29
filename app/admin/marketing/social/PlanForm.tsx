"use client";
import {useState} from "react";
import {createPlan} from "./actions";
import {compatibleSocialFormat,suggestedSocialDates} from "../../../../src/lib/marketing/social-handoff";
type Draft={id:string;channel:string;campaign_name:string};
type Asset={id:string;theme:string;format:string;palette:string};
export default function PlanForm({drafts,assets,today}:{drafts:Draft[];assets:Asset[];today:string}){
 const [draftId,setDraftId]=useState(drafts[0]?.id??"");
 const [assetId,setAssetId]=useState("");
 const [date,setDate]=useState("");
 const selected=drafts.find(d=>d.id===draftId);
 const eligible=assets.filter(a=>compatibleSocialFormat(selected?.channel??"",a.format));
 const suggestions=suggestedSocialDates(today),suggestion=suggestions.find(s=>s.channel===selected?.channel);
 const validAsset=eligible.some(a=>a.id===assetId);
 const maxDate=suggestions.length?new Date(Date.parse(today+"T00:00:00Z")+180*86400000).toISOString().slice(0,10):"";
 return <form action={createPlan} className="dw-admin-form">
 <label>Reviewed copy<select name="draft_id" required value={draftId} onChange={e=>{setDraftId(e.target.value);setAssetId("");setDate("");}}>{drafts.map(d=><option key={d.id} value={d.id}>{d.channel} — {d.campaign_name}</option>)}</select></label>
 <label>Compatible reviewed graphic<select name="asset_id" required value={validAsset?assetId:""} onChange={e=>setAssetId(e.target.value)}><option value="">Select a reviewed graphic</option>{eligible.map(v=><option key={v.id} value={v.id}>{v.theme} · {v.format} · {v.palette} · {v.id.slice(0,8)}</option>)}</select></label>
 {!eligible.length&&<p role="status">No compatible reviewed graphic is available in the loaded source list.</p>}
 <label>Proposed date (UTC)<input name="planned_on" type="date" min={today} max={maxDate||undefined} value={date} onChange={e=>setDate(e.target.value)} required/></label>
 {suggestion&&<><button type="button" onClick={()=>setDate(suggestion.date)}>Use proposed date: {suggestion.date}</button><small>{suggestion.basis}</small></>}
 <small>Latest 100 reviewed items per source list. Database enforces current review, compatibility, duplicates and dates. Verify that copy and graphic themes match before preparing.</small>
 <button disabled={!selected||!validAsset||!maxDate||date<today||date>maxDate}>Create private plan</button></form>;
}
