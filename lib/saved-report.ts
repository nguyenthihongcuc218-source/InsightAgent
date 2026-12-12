import {z} from "zod";
import type {Spec} from "@json-render/core";
import {feedbackThemeProps,opportunityProps,evidenceProps} from "./render/insight-catalog";
import {activeOrder,reviewItems,reviewedSpec,type ReviewState} from "./report-review";

const key=z.string().regex(/^[a-zA-Z0-9:_-]{1,128}$/).refine(s=>!(s in Object.prototype));
const children=z.array(key).max(100);
const leaf=z.array(key).max(0);
const element=z.discriminatedUnion("type",[
  z.object({type:z.literal("Stack"),props:z.object({direction:z.literal("vertical"),gap:z.literal("md")}),children}),
  z.object({type:z.literal("Text"),props:z.object({content:z.string()}),children:leaf}),
  z.object({type:z.literal("FeedbackTheme"),props:feedbackThemeProps,children}),
  z.object({type:z.literal("OpportunityCard"),props:opportunityProps,children:leaf}),
  z.object({type:z.literal("EvidenceCard"),props:evidenceProps,children:leaf}),
]);
const snapshot=z.object({
  version:z.literal(1), id:z.string().uuid(), savedAt:z.string().datetime(),
  spec:z.object({root:key,elements:z.record(key,element)}),
  review:z.object({order:z.array(key),decisions:z.record(key,z.enum(["pending","confirmed","rejected"]))}),
});
export type SavedReport=z.infer<typeof snapshot>;
export function parseReport(input:unknown):SavedReport {
  const report=snapshot.parse(input);
  const {spec,review}=report;
  const root=spec.elements[spec.root];
  if(root?.type!=="Stack") throw Error("Invalid report root");
  const visited=new Set([spec.root]);
  function child(id:string){
    const entry=spec.elements[id];
    if(!entry || visited.has(id)) throw Error("Invalid report reference");
    visited.add(id);
    return entry;
  }
  let themeCount=0;
  for(const id of root.children){
    const theme=child(id);
    if(theme.type==="Text") continue;
    if(theme.type!=="FeedbackTheme") throw Error("Invalid theme");
    themeCount++;
    const cards=theme.children.map(child);
    if(!cards.some(c=>c.type==="EvidenceCard") || cards.some(c=>c.type!=="EvidenceCard" && c.type!=="OpportunityCard") ||
       cards.filter(c=>c.type==="OpportunityCard").length>1) throw Error("Invalid theme cards");
  }
  const ids=new Set(reviewItems(spec).map(i=>i.opportunityId));
  if(!themeCount || visited.size!==Object.keys(spec.elements).length || review.order.length!==ids.size ||
    new Set(review.order).size!==ids.size || [...review.order,...Object.keys(review.decisions)].some(id=>!ids.has(id))) throw Error("Invalid report review");
  return report;
}
const prefix="insightagent.report.v1.";
export function saveReport(storage:Storage,spec:Spec,review:ReviewState) {
  const report=parseReport({version:1,id:crypto.randomUUID(),savedAt:new Date().toISOString(),spec,review});
  storage.setItem(prefix+report.id,JSON.stringify(report));
  return report;
}
export function readReports(storage:Storage) {
  const reports:SavedReport[]=[];
  let unreadable=0;
  for(let i=0;i<storage.length;i++){
    const name=storage.key(i);
    if(!name?.startsWith(prefix)) continue;
    try {
      const report=parseReport(JSON.parse(storage.getItem(name)!));
      if(name!==prefix+report.id) throw Error("Invalid key");
      reports.push(report);
    } catch {unreadable++;}
  }
  return {reports:reports.sort((a,b)=>b.savedAt.localeCompare(a.savedAt)),unreadable};
}
export function reportTitle(spec:Spec){
  const title=spec.elements[spec.root]?.children?.map(id=>spec.elements[id]).find(e=>e?.type==="Text");
  return String(title?.props.content || "GitHub 反馈洞察");
}
function prose(value:unknown){
  return String(value).replace(/[\r\n]+/g," ").replace(/[&<>\\`*_{}\[\]()#!|~]/g,c=>"&#"+c.charCodeAt(0)+";");
}
export function reportMarkdown(spec:Spec,review:ReviewState) {
  const display=reviewedSpec(spec,reviewItems(spec),review);
  const ranks=activeOrder(review);
  const lines=["# "+prose(reportTitle(spec)),""];
  let seenTitle=false;
  for(const id of display.elements[display.root]!.children!){
    const node=display.elements[id]!;
    if(node.type==="Text"){
      if(seenTitle) lines.push(prose(node.props.content),"");
      seenTitle=true;
      continue;
    }
    const p=node.props;
    lines.push("## "+prose(p.title),"",prose(p.category)+" · "+p.issueCount+" 个 Issue · "+p.evidenceCount+" 条证据","","AI 归纳："+prose(p.finding),"");
    for(const cardId of node.children??[]){
      const card=display.elements[cardId]!, c=card.props;
      if(card.type==="OpportunityCard"){
        const decision=review.decisions[cardId]??"pending";
        const status={pending:"待审核",confirmed:"已确认",rejected:"已驳回"}[decision];
        lines.push("### 产品机会","","人工审核："+status+" · "+(decision==="rejected"?"不参与排序":"优先级 "+(ranks.indexOf(cardId)+1)),"",prose(c.proposal),"","建议验证："+prose(c.validation),"");
      } else if(card.type==="EvidenceCard"){
        lines.push("- ["+c.evidenceId+"]("+c.sourceUrl+")"+(c.truncated?"（节选）":""),"  "+prose(c.excerpt),"");
      }
    }
  }
  return lines.join("\n");
}
