import {readModelConfig} from '@/lib/model-config';
import {readAgentConfig,AGENT_TOOL_NAMES} from '@/lib/agent-config';
export const dynamic='force-dynamic';
export async function GET(){
  let modelConfigured=false;try{readModelConfig();modelConfigured=true;}catch{}
  let config;try{config=readAgentConfig();}catch{}
  return Response.json({name:'InsightAgent',modelConfigured,agentConfigured:!!config,config:config??null,tools:AGENT_TOOL_NAMES,connectionVerified:false},{headers:{'Cache-Control':'no-store'}});
}
