export const skills = [
  { id: "feedback", title: "反馈分析", name: "Feedback Analysis", description: "按问题主题对样本分类，每条证据只归入一个主题。" },
  { id: "opportunity", title: "机会识别", name: "Opportunity Analysis", description: "从反馈主题提出机会假设及下一步验证方法。" },
  { id: "report", title: "报告生成", name: "Report Generation", description: "汇总样本范围、机会假设和可回溯的 GitHub 来源。" },
] as const;
export type SkillId = typeof skills[number]["id"];
