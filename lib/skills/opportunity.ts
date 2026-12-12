import {z} from "zod";
import {AgentFailure} from "../agent-errors";
import type {Ask,Topic} from "./feedback";

const opportunity = z.object({topic:z.number().int().positive(),proposal:z.string().trim().min(1).max(450),
  validation:z.string().trim().min(1).max(450)}).strict();
export type Opportunity = z.infer<typeof opportunity>;
export async function identifyOpportunities(topics:Topic[],ask:Ask) {
  const data = await ask('从反馈主题中挑选最多 4 项值得验证的产品机会。每个主题最多一个，证据不足可返回空数组。勿估算商业收益、用户数或开发成本。返回 JSON {"opportunities":[{"topic":1,"proposal":"可检验的产品建议","validation":"下一步验证方法"}]}。',
    topics.map((t,i)=>({index:i+1,title:t.title,category:t.category,finding:t.finding})));
  const parsed = z.object({opportunities:z.array(opportunity).max(4)}).strict().safeParse(data);
  if (!parsed.success) throw new AgentFailure("skill_output");
  const items = parsed.data.opportunities;
  if (items.some(o=>o.topic>topics.length) || new Set(items.map(o=>o.topic)).size!==items.length) throw new AgentFailure("skill_output");
  return items;
}
