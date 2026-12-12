import {z} from "zod";
import type {Sample} from "./sample";
import {AgentFailure} from "../agent-errors";

const topic = z.object({
  title:z.string().trim().min(1).max(160),
  category:z.enum(["缺陷","功能需求","使用问题","其他"]),
  finding:z.string().trim().min(1).max(600),
  evidence:z.array(z.number().int().positive()).min(1),
}).strict();
export type Topic = z.infer<typeof topic>;
export type Ask = (instructions:string, data:unknown)=>Promise<unknown>;

export async function analyzeFeedback(sample:Sample,focus:string,ask:Ask) {
  const data = await ask(
    '对证据按共同问题归纳，最多 8 组。每条编号恰好出现一次。缺乏共性的样本独立成组。返回 JSON {"topics":[{"title":"主题","category":"缺陷|功能需求|使用问题|其他","finding":"基于原文的简短观察","evidence":[1]}]}。',
    {focus, evidence:sample.rows.map((row,i)=>({index:i+1,issue:row.issue,text:row.text}))});
  const parsed = z.object({topics:z.array(topic).min(1).max(8)}).strict().safeParse(data);
  if (!parsed.success) throw new AgentFailure("skill_output");
  const ids = parsed.data.topics.flatMap(t=>t.evidence);
  if (ids.length!==sample.rows.length || new Set(ids).size!==ids.length || ids.some(i=>i>sample.rows.length))
    throw new AgentFailure("skill_output");
  return parsed.data.topics;
}
