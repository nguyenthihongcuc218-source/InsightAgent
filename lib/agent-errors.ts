export type FailureCode = 'authentication'|'model_not_found'|'rate_limit'|'timeout'|'cancelled'|'provider'|'network'|'github_rate_limit'|'github_not_found'|'github_network';
export class AgentFailure extends Error {constructor(public code:FailureCode){super('['+code+'] '+failureMessages[code]);this.name='AgentFailure';}}
export class GitHubToolError extends Error {constructor(public code:'github_rate_limit'|'github_not_found'|'github_network'){super(code);}}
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
