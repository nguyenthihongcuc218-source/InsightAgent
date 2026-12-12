import type {Spec} from "@json-render/core";
import {validateInsight} from "../validated-spec";
import {AgentFailure} from "../agent-errors";
import type {Sample} from "./sample";
import type {Topic} from "./feedback";
import type {Opportunity} from "./opportunity";

export function generateReport(sample:Sample,topics:Topic[],opportunities:Opportunity[]) {
  const children:string[] = [];
  const spec:Spec = {root:"report",elements:{report:{type:"Stack",props:{direction:"vertical",gap:"md"},children}}};
  function add(type:string,props:Record<string,string>) {
    const key = "item"+children.length;
    spec.elements[key] = {type,props,children:[]};
    children.push(key);
  }
  const text = (content:string)=>add("Text",{content});
  text(sample.repository+" · GitHub 反馈洞察");
  const issueCount = new Set(sample.rows.map(row=>row.issue)).size;
  const {scope} = sample;
  text(`采集于 ${sample.fetchedAt}。扫描首页 ${sample.scanned} 项，排除 ${sample.excludedPRs} 条 PR。样本含 ${issueCount} 个 Issue、${sample.rows.length-issueCount} 条评论。另有 Issue 待采样：${sample.more?"可能有":"无"}。`);
  text(`状态 ${scope.state}，按 ${scope.sort} / ${scope.direction} 排序；标签 ${scope.labels.join(", ")||"不限"}，更新起点 ${scope.since||"不限"}。每个 Issue 最多读取 ${scope.commentsPerIssue} 条评论。`);
  for (const [index,topic] of topics.entries()) {
    const evidence = topic.evidence.map(id=>sample.rows[id-1]!);
    text(`主题 ${index+1} · ${topic.category} · ${topic.title}（${new Set(evidence.map(e=>e.issue)).size} 个 Issue）`);
    text("AI 归纳："+topic.finding);
    const opportunity = opportunities.find(item=>item.topic===index+1);
    if (opportunity) {text("机会假设："+opportunity.proposal);text("建议验证："+opportunity.validation);}
    for (const row of evidence) add("Link",{text:`#${row.issue} · ${row.id}${row.truncated?"（节选）":""}`,href:row.source});
  }
  if (!opportunities.length) text("本次样本未形成可验证的机会建议。");
  const validated = validateInsight(spec);
  if (!validated) throw new AgentFailure("skill_output");
  return validated;
}
