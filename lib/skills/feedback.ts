import {z} from "zod";
import type {Sample} from "./sample";
import {AgentFailure} from "../agent-errors";

const topic = z.object({
  title:z.string().trim().min(1).max(160),
  category:z.enum(["缺陷","功能需求","使用问题","其他"]),
  finding:z.string().trim().min(1).max(600),
  evidence:z.array(z.number().int().positive()).min(1),
}).strict();
const analysis = z.object({topics:z.array(topic).min(1).max(8)}).strict();
export type Topic = z.infer<typeof topic>;
export type Ask = (instructions:string, data:unknown)=>Promise<unknown>;

const instructions = [
  "根据原文把所有样本按共同问题归入 1 至 8 个主题。Issue 和评论各是一条独立证据，主题可以合并多条。",
  "evidence 只填输入的 index 整数。跨所有主题，每条 index 必须恰好出现一次；同一讨论串的评论也不能遗漏。",
  '仅返回形如 {"topics":[{"title":"简短主题","category":"功能需求","finding":"基于原文的观察","evidence":[1]}]} 的 JSON。',
  "category 必须选缺陷、功能需求、使用问题、其他之一。title 最多 160 字，finding 最多 600 字。",
].join("\n");

export async function analyzeFeedback(sample:Sample,focus:string,ask:Ask):Promise<Topic[]> {
  const evidence = sample.rows.map((row,i)=>({
    index:i+1, thread:"Issue #"+row.issue, kind:row.id.startsWith("github:comment:")?"评论":"Issue", text:row.text,
  }));
  const indices = evidence.map(row=>row.index);
  let correction = "";
  let failure:"feedback_format"|"feedback_coverage" = "feedback_format";
  for(let attempt=0;attempt<2;attempt++){
    let data:unknown;
    try {
      data = await ask([instructions,correction].filter(Boolean).join("\n"),{focus,indices,evidence});
    } catch(error) {
      // Only the JSON decoder raises skill_output here. Network, auth and abort errors propagate.
      if(!(error instanceof AgentFailure && error.code==="skill_output")) throw error;
    }
    const parsed = analysis.safeParse(data);
    if(!parsed.success){
      failure = "feedback_format";
      correction = "上次结果未通过 JSON 结构校验。请按示例的字段、类型、分类和长度要求重新输出完整 JSON，不附加字段或说明。";
      continue;
    }
    const refs = parsed.data.topics.flatMap(t=>t.evidence);
    const missing = indices.filter(id=>!refs.includes(id));
    const duplicated = indices.filter(id=>refs.filter(ref=>ref===id).length>1);
    const outside = refs.some(id=>id>indices.length);
    if(!missing.length && !duplicated.length && !outside) return parsed.data.topics;
    failure = "feedback_coverage";
    correction = `重新检查原文并输出完整分组。上次遗漏编号 [${missing}]，重复编号 [${duplicated}]，${outside?"存在":"没有"}越界引用。合法编号仅为 [${indices}]。`;
  }
  throw new AgentFailure(failure);
}
