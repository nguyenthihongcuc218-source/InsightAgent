export type FailureCode = 'feedback_format'|'feedback_coverage'|'skill_output'|'authentication'|'model_not_found'|'rate_limit'|'timeout'|'cancelled'|'provider'|'network'|'github_rate_limit'|'github_not_found'|'github_network'|'github_authentication'|'github_not_issue'|'mcp_connection'|'mcp_tool_denied'|'mcp_call';
export class AgentFailure extends Error {constructor(public code:FailureCode){super('['+code+'] '+failureMessages[code]);this.name='AgentFailure';}}
export class GitHubToolError extends Error {constructor(public code:'github_rate_limit'|'github_not_found'|'github_network'|'github_authentication'|'github_not_issue'){super(code);}}
export function failureCode(error: unknown): FailureCode {
  if(error instanceof AgentFailure)return error.code;
  if(error instanceof GitHubToolError)return error.code;
  const e=error as {statusCode?:number;name?:string;cause?:unknown;lastError?:unknown};
  if(e?.statusCode===401||e?.statusCode===403)return 'authentication';
  if(e?.statusCode===404)return 'model_not_found';
  if(e?.statusCode===429)return 'rate_limit';
  if(e?.name==='TimeoutError')return 'timeout';
  if(e?.name==='AbortError')return 'cancelled';
  if(e?.statusCode)return 'provider';
  if(e?.lastError && e.lastError!==error)return failureCode(e.lastError);
  return 'network';
}
export const failureMessages: Record<FailureCode,string> = {
  feedback_format:'反馈分析已自动重试一次，模型仍未返回符合要求的主题格式。请重试研究任务。',
  feedback_coverage:'反馈分析已自动重试一次，证据编号仍有遗漏、重复或越界，本次未生成报告。',
  skill_output:'Skills 输出格式或证据引用无效，请重试。',
  mcp_connection:'只读 MCP 连接或工具发现失败，请稍后重试。',
  mcp_tool_denied:'该工具不在只读 MCP 白名单中。',
  mcp_call:'只读 MCP 调用失败，请检查参数后重试。',
  github_authentication:'GitHub Token 无效或权限不足，请检查本地配置。',
  github_not_issue:'该编号是 Pull Request，不能作为用户 Issue 采集评论。',
  github_rate_limit:'GitHub 公共接口限流或拒绝访问，请稍后重试。',
  github_not_found:'GitHub 仓库或资源不存在，或无法公开访问。',
  github_network:'GitHub 数据请求失败，请检查连接或稍后重试。',
  authentication:'模型服务鉴权失败，请检查本地密钥与权限。',
  model_not_found:'模型不存在或当前账号无权访问，请检查模型 ID。',
  rate_limit:'模型服务限流或额度不足，请稍后重试。',
  timeout:'本次执行超时，已停止。可以缩小研究范围后重试。',
  cancelled:'本次执行已停止。',
  provider:'模型服务返回错误，请稍后重试。',
  network:'模型连接或响应失败，请检查服务连接后重试。',
};
export function safeAgentError(error:unknown){const code=failureCode(error);return '['+code+'] '+failureMessages[code];}
