import { z } from "zod";

export const feedbackThemeProps = z.object({
  title: z.string().min(1).max(160),
  category: z.enum(["缺陷", "功能需求", "使用问题", "其他"]),
  finding: z.string().min(1).max(600),
  issueCount: z.number().int().positive(),
  evidenceCount: z.number().int().positive(),
}).strict();

export const opportunityProps = z.object({
  proposal: z.string().min(1).max(450),
  validation: z.string().min(1).max(450),
}).strict();

export const evidenceProps = z.object({
  repository: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  evidenceId: z.string().regex(/^github:(issue|comment):[1-9]\d*$/),
  issueNumber: z.number().int().positive(),
  excerpt: z.string().max(480),
  truncated: z.boolean(),
  sourceUrl: z.string().regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/[1-9]\d*(?:#issuecomment-[1-9]\d*)?$/),
}).strict().refine(p => {
  const [,kind,id] = p.evidenceId.split(":");
  if (p.repository.split("/").some(part => part === "." || part === "..")) return false;
  const issue = "https://github.com/"+p.repository+"/issues/"+p.issueNumber;
  return p.sourceUrl === (kind === "comment" ? issue+"#issuecomment-"+id : issue);
}, "Evidence must link to its own issue or comment");

export const insightComponents = {
  FeedbackTheme: {props: feedbackThemeProps, slots:["default"], description:"反馈主题，包含同一主题的机会及证据卡片。"},
  OpportunityCard: {props: opportunityProps, description:"基于当前主题的机会假设及建议验证方法。"},
  EvidenceCard: {props: evidenceProps, description:"只读 GitHub 证据、采集节选及原始地址。"},
};
