export class ModelConfigurationError extends Error {
  constructor(){ super('Model is not configured. Set LLM_BASE_URL, LLM_MODEL and LLM_API_KEY in .env.local.'); }
}
export function readModelConfig(env: Record<string,string|undefined> = process.env){
  const baseURL=env.LLM_BASE_URL?.trim();
  const model=env.LLM_MODEL?.trim();
  const apiKey=env.LLM_API_KEY?.trim();
  if(!baseURL || !model || !apiKey) throw new ModelConfigurationError();
  let url: URL;
  try { url=new URL(baseURL); } catch { throw new ModelConfigurationError(); }
  const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if((url.protocol!=='https:' && !(url.protocol==='http:' && local)) || url.username || url.password || url.search || url.hash) throw new ModelConfigurationError();
  return {baseURL:baseURL.replace(/\/+$/,''),model,apiKey};
}
