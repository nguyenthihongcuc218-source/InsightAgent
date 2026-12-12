import type { Spec } from "@json-render/core";
import { validateInsight } from "../validated-spec";
import { AgentFailure } from "../agent-errors";
import type { Sample } from "./sample";
import type { Topic } from "./feedback";
import type { Opportunity } from "./opportunity";

export function generateReport(sample: Sample, topics: Topic[], opportunities: Opportunity[]) {
  const spec: Spec = {root:"report",elements:{
    report:{type:"Stack",props:{direction:"vertical",gap:"md"},children:[]},
  }};
  function add(parent:string, id:string, type:string, props:Record<string,unknown>) {
    spec.elements[id] = {type,props,children:[]};
    spec.elements[parent]!.children!.push(id);
  }

  const {scope} = sample;
  const issueCount = new Set(sample.rows.map(row=>row.issue)).size;
  add("report","title","Text",{content:sample.repository+" · GitHub 反馈洞察"});
  add("report","sample","Text",{content:`采集于 ${sample.fetchedAt}。扫描首页 ${sample.scanned} 项，排除 ${sample.excludedPRs} 条 PR。样本含 ${issueCount} 个 Issue、${sample.rows.length-issueCount} 条评论。另有 Issue 待采样：${sample.more?"可能有":"无"}。`});
  add("report","filters","Text",{content:`状态 ${scope.state}，按 ${scope.sort} / ${scope.direction} 排序；标签 ${scope.labels.join(", ")||"不限"}，更新起点 ${scope.since||"不限"}。每个 Issue 最多读取 ${scope.commentsPerIssue} 条评论。`});

  for (const [index,topic] of topics.entries()) {
    const key = "theme-"+(index+1);
    const evidence = topic.evidence.map(id=>sample.rows[id-1]!);
    add("report",key,"FeedbackTheme",{
      title:topic.title, category:topic.category, finding:topic.finding,
      issueCount:new Set(evidence.map(row=>row.issue)).size, evidenceCount:evidence.length,
    });
    const opportunity = opportunities.find(item=>item.topic===index+1);
    if (opportunity) add(key,key+"-opportunity","OpportunityCard",{proposal:opportunity.proposal,validation:opportunity.validation});
    for (const row of evidence) {
      const excerpt = row.text.slice(0,480);
      add(key,"evidence-"+row.id,"EvidenceCard",{repository:sample.repository,evidenceId:row.id,issueNumber:row.issue,
        sourceUrl:row.source,excerpt,truncated:row.truncated || excerpt.length<row.text.length});
    }
  }
  if (!opportunities.length) add("report","no-opportunities","Text",{content:"本次样本未形成可验证的机会建议。"});
  const validated = validateInsight(spec,{researchReport:true});
  if (!validated) throw new AgentFailure("skill_output");
  return validated;
}
