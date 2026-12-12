"use client";

import {useState} from "react";
import type {Spec} from "@json-render/core";
import {activeOrder,moveOpportunity,reviewedSpec,reviewItems,type Decision,type ReviewState} from "@/lib/report-review";
import {ExplorerRenderer} from "@/lib/render/renderer";

import {ReviewContext} from "./review-controls";

export function ReviewableReport({spec,busy}:{spec:Spec;busy:boolean}){
  const items=reviewItems(spec);
  if(!items.length) return <ExplorerRenderer spec={spec} loading={busy}/>;
  return <ReviewSession spec={spec} items={items}/>;
}

function ReviewSession({spec,items}:{spec:Spec;items:ReturnType<typeof reviewItems>}){
  const [state,setState]=useState<ReviewState>(()=>({order:items.map(item=>item.opportunityId),decisions:{}}));
  const active=activeOrder(state);
  const confirmed=state.order.filter(id=>state.decisions[id]==="confirmed").length;
  const rejected=state.order.length-active.length;
  const decide=(id:string,value:Decision)=>setState(prev=>({...prev,decisions:{...prev.decisions,[id]:value}}));
  const move=(id:string,direction:-1|1)=>setState(prev=>moveOpportunity(prev,id,direction));
  return <ReviewContext.Provider value={{state,active,decide,move}}>
    <div className="review-summary" role="status"><strong>机会审核</strong>
      <span>已审核 {confirmed+rejected}/{items.length} · 确认 {confirmed} · 驳回 {rejected}</span>
    </div>
    <ExplorerRenderer spec={reviewedSpec(spec,items,state)}/>
  </ReviewContext.Provider>;
}
