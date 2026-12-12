"use client";

import {createContext,useContext} from "react";
import type {Decision,ReviewState} from "@/lib/report-review";
type Controls={state:ReviewState; active:string[]; decide:(id:string,value:Decision)=>void; move:(id:string,direction:-1|1)=>void};
export const ReviewContext=createContext<Controls|null>(null);

const labels:Record<Decision,string>={pending:"待审核",confirmed:"已确认",rejected:"已驳回"};
export function ReviewControls({id}:{id:string}){
  const review=useContext(ReviewContext);
  if(!review) return null;
  const {state,active,decide,move}=review;
  const decision=state.decisions[id]??"pending";
  const index=active.indexOf(id);
  return <div className="review-controls" aria-label="人工审核操作" role="group">
    <strong aria-live="polite">{labels[decision]} · {index<0?"不参与排序":"优先级 "+(index+1)}</strong>
    <div><button type="button" onClick={event=>{
      const cards=event.currentTarget.closest("article")?.querySelectorAll<HTMLDetailsElement>(".source-card");
      cards?.forEach(card=>{card.open=true;});
      cards?.[0]?.querySelector("summary")?.focus();
    }}>核对证据</button>
    <button type="button" disabled={decision==="confirmed"} onClick={()=>decide(id,"confirmed")}>确认机会</button>
    <button type="button" disabled={decision==="rejected"} onClick={()=>decide(id,"rejected")}>驳回机会</button>
    {decision!=="pending" && <button type="button" onClick={()=>decide(id,"pending")}>撤回决定</button>}
    <button type="button" disabled={index<=0} onClick={()=>move(id,-1)}>上移</button>
    <button type="button" disabled={index<0 || index===active.length-1} onClick={()=>move(id,1)}>下移</button></div>
  </div>;
}
