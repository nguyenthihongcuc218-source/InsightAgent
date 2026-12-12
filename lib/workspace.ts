import {failureMessages,type FailureCode} from './agent-errors';
import type { UIMessage } from "ai";
import { SPEC_DATA_PART, SPEC_DATA_PART_TYPE, type SpecDataPart } from "@json-render/core";

export type RunProgress = {runId:string;stage:'connecting'|'model'|'tools'|'synthesizing'|'completed'|'partial'|'limited'|'failed'|'cancelled'|'timeout';step:number;maxSteps:number;elapsedMs:number;totalTokens?:number;finishReason?:string;warning?:"invalid_ui"};
export type ResearchMessage = UIMessage<unknown, { [SPEC_DATA_PART]: SpecDataPart; run:RunProgress }>;
export function latestRun(messages:ResearchMessage[]){const last=messages.at(-1);if(last?.role!=='assistant')return undefined;return last.parts.filter(part=>part.type==='data-run').at(-1)?.data;}
export type ToolStep = {
  id: string;
  name: string;
  state: string;
  output?: unknown;
  error?: string;
};

const TOOL_NAMES: Record<string, string> = {
  collectFeedbackSample: "采集研究样本 · MCP",
  analyzeFeedback: "反馈分析",
  identifyOpportunities: "机会识别",
  generateInsightReport: "报告生成",
  getGitHubIssues: "采集 GitHub Issues · MCP",
  getGitHubIssueComments: "采集 Issue 评论 · MCP",
  getGitHubLabels: "采集仓库标签 · MCP",
  getGitHubRepo: "读取 GitHub 仓库",
  getGitHubPullRequests: "读取 Pull Requests",
  getWeather: "查询天气数据",
  getCryptoPrice: "查询市场价格",
  getCryptoPriceHistory: "查询价格历史",
  getHackerNewsTop: "读取 Hacker News",
  webSearch: "检索公开信息",
};

export function toolLabel(name: string) { return TOOL_NAMES[name] ?? name; }

export function toolSteps(messages: ResearchMessage[]): ToolStep[] {
  return messages.flatMap((message) => message.parts.flatMap((part) => {
    if (!part.type.startsWith("tool-") && part.type !== "dynamic-tool") return [];
    const tool = part as unknown as Record<string, unknown>;
    if (typeof tool.toolCallId !== "string") return [];
    return [{
      id: message.id + ":" + tool.toolCallId,
      name: part.type === "dynamic-tool" ? String(tool.toolName ?? "工具") : part.type.slice(5),
      state: String(tool.state ?? "input-streaming"),
      output: tool.output,
      error: typeof tool.errorText === "string" ? tool.errorText : undefined,
    }];
  }));
}

export function stepStatus(step: ToolStep, stopped = false) {
  if (step.state === "output-available") return "已完成";
  if (step.state === "output-error") return "失败";
  if (step.state === "output-denied") return "未执行";
  if (stopped) return "已中止";
  if (step.state.startsWith("approval-")) return "等待确认";
  return "执行中";
}

export function hasInsight(message: ResearchMessage) {
  return message.role === "assistant" && message.parts.some((part) => part.type === SPEC_DATA_PART_TYPE);
}

export function displayError(error: Error) {
  const known = error.message.match(/\[(feedback_format|feedback_coverage|skill_output|authentication|model_not_found|rate_limit|timeout|cancelled|provider|network|github_rate_limit|github_not_found|github_network|github_authentication|github_not_issue|mcp_connection|mcp_tool_denied|mcp_call)\]/)?.[1];
  if(known) return failureMessages[known as FailureCode];
  if (error.message.includes("Model is not configured")) return "模型尚未配置完成。请检查服务端连接配置后重试。";
  if (error.message.includes("Rate limit")) return "请求过于频繁，请稍后重试。";
  return "本次请求未能完成。请检查模型连接，或稍后重试。";
}
