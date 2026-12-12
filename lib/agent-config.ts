import { z } from 'zod';
export const agentConfigSchema = z.object({
  maxSteps: z.coerce.number().int().min(2).max(8).default(5),
  maxOutputTokens: z.coerce.number().int().min(256).max(8192).default(4096),
  timeoutMs: z.coerce.number().int().min(1000).max(55000).default(55000),
});
export class AgentConfigurationError extends Error { constructor(){super('Agent configuration is invalid.');} }
export function readAgentConfig(env: Record<string,string|undefined> = process.env) {
  const result = agentConfigSchema.safeParse({maxSteps:env.AGENT_MAX_STEPS,maxOutputTokens:env.AGENT_MAX_OUTPUT_TOKENS,timeoutMs:env.AGENT_TIMEOUT_MS});
  if (!result.success) throw new AgentConfigurationError();
  return result.data;
}
export type AgentConfig = z.infer<typeof agentConfigSchema>;
export const AGENT_TOOL_NAMES = ['getGitHubRepo','getGitHubPullRequests','getGitHubIssues','getGitHubIssueComments','getGitHubLabels'] as const;
export function completionState(reason:string, toolFailures:boolean) {
  if(reason === 'length' || reason === 'tool-calls') return 'limited' as const;
  if(reason !== 'stop') return 'failed' as const;
  return toolFailures ? 'partial' as const : 'completed' as const;
}
