import {Client,InMemoryTransport} from '@modelcontextprotocol/client';
import {createGitHubMcpServer,MCP_READ_TOOLS,type GitHubMcpTool} from './github-server';
import {AgentFailure,failureMessages,type FailureCode} from '../agent-errors';
import type {FeedbackContext} from '../github/feedback';
export async function connectGitHubMcp(context:FeedbackContext={}){
 context.signal?.throwIfAborted();
 const server=createGitHubMcpServer(context),client=new Client({name:'insightagent',version:'0.4.0'});
 const [clientTransport,serverTransport]=InMemoryTransport.createLinkedPair();
 const close=async()=>{await Promise.allSettled([client.close(),server.close()]);};
 try{await server.connect(serverTransport);await client.connect(clientTransport);const listing=await client.listTools();
  const names=listing.tools.map(tool=>tool.name);
  if(names.length!==MCP_READ_TOOLS.length||MCP_READ_TOOLS.some(name=>!names.includes(name))||listing.tools.some(tool=>tool.annotations?.readOnlyHint!==true))throw new Error('Read-only MCP tool manifest mismatch');
  return {client,tools:listing.tools,close};
 }catch{await close();context.signal?.throwIfAborted();throw new AgentFailure('mcp_connection');}
}
export async function callGitHubMcp(name:GitHubMcpTool,input:Record<string,unknown>,context:FeedbackContext={}):Promise<Record<string,unknown>&{transport:string;mcpServer:string;mcpTool:GitHubMcpTool}>{
 if(!MCP_READ_TOOLS.includes(name))throw new AgentFailure('mcp_tool_denied');
 const session=await connectGitHubMcp(context);
 try{context.signal?.throwIfAborted();const result=await session.client.callTool({name,arguments:input},{signal:context.signal,timeout:25000});
  if(result.isError){const code=(result.structuredContent as Record<string,unknown>|undefined)?.error;throw new AgentFailure(typeof code==='string'&&code in failureMessages?code as FailureCode:'mcp_call');}
  if(!result.structuredContent||typeof result.structuredContent!=='object'||Array.isArray(result.structuredContent))throw new AgentFailure('mcp_call');
  return {...result.structuredContent,transport:'mcp',mcpServer:'insightagent-github-readonly',mcpTool:name};
 }catch(error){context.signal?.throwIfAborted();if(error instanceof AgentFailure)throw error;throw new AgentFailure('mcp_call');}finally{await session.close();}
}
