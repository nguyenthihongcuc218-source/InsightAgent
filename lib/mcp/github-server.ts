import {McpServer} from '@modelcontextprotocol/server';
import {collectIssues,collectComments,collectLabels,issueListSchema,commentListSchema,labelListSchema,type FeedbackContext} from '../github/feedback';
import {safeAgentError,failureCode} from '../agent-errors';
export const MCP_READ_TOOLS=['github_list_issues','github_list_issue_comments','github_list_labels'] as const;
export type GitHubMcpTool=typeof MCP_READ_TOOLS[number];
export function createGitHubMcpServer(context:FeedbackContext={}){
 const server=new McpServer({name:'insightagent-github-readonly',version:'0.4.0'});
 const annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:true};
 const run=async(operation:(input:unknown,context:FeedbackContext)=>Promise<object>,input:unknown,signal:AbortSignal)=>{
  try{const result=await operation(input,{...context,signal:AbortSignal.any([signal,...(context.signal?[context.signal]:[])])});return {content:[{type:'text' as const,text:JSON.stringify(result)}],structuredContent:result as Record<string,unknown>};}
  catch(error){return {isError:true,content:[{type:'text' as const,text:safeAgentError(error)}],structuredContent:{error:failureCode(error)}};}
 };
 server.registerTool('github_list_issues',{description:'Read bounded pages of public repository Issues. Excludes PRs. Preserves evidence IDs and source URLs.',inputSchema:issueListSchema,annotations},(input,ctx)=>run(collectIssues,input,ctx.mcpReq.signal));
 server.registerTool('github_list_issue_comments',{description:'Read bounded comment pages for a public Issue, not a PR.',inputSchema:commentListSchema,annotations},(input,ctx)=>run(collectComments,input,ctx.mcpReq.signal));
 server.registerTool('github_list_labels',{description:'Read public repository labels. Labels are metadata, not inferred classifications.',inputSchema:labelListSchema,annotations},(input,ctx)=>run(collectLabels,input,ctx.mcpReq.signal));
 return server;
}
