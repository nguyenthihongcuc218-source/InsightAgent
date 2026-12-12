"use client";

import {useState} from "react";
import type {Spec} from "@json-render/core";
import {activeOrder,moveOpportunity,reviewedSpec,reviewItems,type Decision,type ReviewState} from "@/lib/report-review";
import {reportMarkdown,reportTitle,saveReport} from "@/lib/saved-report";
import {ExplorerRenderer} from "@/lib/render/renderer";

import {ReviewContext} from "./review-controls";

export function ReviewableReport({spec,busy,initial}:{spec:Spec;busy:boolean;initial?:ReviewState}){
  const items=reviewItems(spec);
  if(!Object.values(spec.elements).some(e=>e.type==="FeedbackTheme")) return <ExplorerRenderer spec={spec} loading={busy}/>;
  return <ReviewSession spec={spec} items={items} initial={initial}/>;
}

function ReviewSession({spec,items,initial}:{spec:Spec;items:ReturnType<typeof reviewItems>;initial?:ReviewState}){
  const [state,setState]=useState<ReviewState>(()=>initial??({order:items.map(item=>item.opportunityId),decisions:{}}));
  const [saved,setSaved]=useState<ReviewState|undefined>(initial);
  const [failure,setFailure]=useState("");
  function save(){
    try {saveReport(window.localStorage,spec,state);setSaved(state);setFailure("");}
    catch {setFailure("保存失败。请检查浏览器存储权限或剩余空间，也可直接导出 Markdown。");}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([reportMarkdown(spec,state)],{type:"text/markdown;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;link.download=reportTitle(spec).replace(/[^\p{L}\p{N}._-]+/gu,"-").slice(0,100)+".md";
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const active=activeOrder(state);
  const confirmed=state.order.filter(id=>state.decisions[id]==="confirmed").length;
  const rejected=state.order.length-active.length;
  const decide=(id:string,value:Decision)=>setState(prev=>({...prev,decisions:{...prev.decisions,[id]:value}}));
  const move=(id:string,direction:-1|1)=>setState(prev=>moveOpportunity(prev,id,direction));
  return <ReviewContext.Provider value={{state,active,decide,move}}>
    <div className="review-summary" role="status"><strong>机会审核</strong>
      <span>已审核 {confirmed+rejected}/{items.length} · 确认 {confirmed} · 驳回 {rejected}</span>
    </div>
    <div className="report-actions"><button type="button" disabled={saved===state} onClick={save}>{saved===state?"已保存到此浏览器":"保存报告"}</button><button type="button" onClick={download}>导出 Markdown</button></div>
    {failure && <p role="alert">{failure}</p>}
    <ExplorerRenderer spec={reviewedSpec(spec,items,state)}/>
  </ReviewContext.Provider>;
}
