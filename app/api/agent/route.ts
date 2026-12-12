import {connectGitHubMcp} from '@/lib/mcp/github-client';
import {readModelConfig} from '@/lib/model-config';
import {readAgentConfig,AGENT_TOOL_NAMES} from '@/lib/agent-config';
export const dynamic='force-dynamic';
export async function GET(){
  let modelConfigured=false;try{readModelConfig();modelConfigured=true;}catch{}
  let config;try{config=readAgentConfig();}catch{}
  let mcp={connected:false,readOnly:true,transport:'in-memory',server:'insightagent-github-readonly',tools:[] as string[]};
  try{const session=await connectGitHubMcp();try{mcp={...mcp,connected:true,tools:session.tools.map(tool=>tool.name)};}finally{await session.close();}}catch{}
  return Response.json({name:'InsightAgent',modelConfigured,agentConfigured:!!config,config:config??null,tools:AGENT_TOOL_NAMES,connectionVerified:false,mcp},{headers:{'Cache-Control':'no-store'}});
}
