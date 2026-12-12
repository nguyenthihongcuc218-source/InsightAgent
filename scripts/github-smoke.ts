import fs from 'node:fs';
import {callGitHubMcp,connectGitHubMcp} from '../lib/mcp/github-client';
import {createAgent} from '../lib/agent';
import {createModel} from '../lib/model';
import {readAgentConfig} from '../lib/agent-config';
import {runAgentStream} from '../lib/agent-run';
import {safeAgentError} from '../lib/agent-errors';
if(!process.argv.includes('--live')){console.error('Explicit --live is required.');process.exit(2);}
process.loadEnvFile('.env.local');
try{
 const session=await connectGitHubMcp();console.log(JSON.stringify({mcpConnected:true,readOnlyTools:session.tools.map(tool=>tool.name)}));await session.close();
 const base={owner:'vercel',repo:'ai'};
 const issues=await callGitHubMcp('github_list_issues',{...base,perPage:10,maxPages:2,state:'all',sort:'comments'});
 const rows=issues.issues as {number:number;commentCount:number;sourceUrl:string}[];
 const issue=rows.find(row=>row.commentCount>0);if(!issue)throw new Error('No issue with comments in current sample');
 const comments=await callGitHubMcp('github_list_issue_comments',{...base,issueNumber:issue.number,perPage:5});
 const labels=await callGitHubMcp('github_list_labels',{...base,perPage:5});
 if(!rows.length||!comments.count||!labels.count)throw new Error('Empty live acceptance dataset');
 const report={issues:rows.length,comments:comments.count,labels:labels.count,issueNumber:issue.number,source:issue.sourceUrl,transport:issues.transport};console.log(JSON.stringify({collectionPassed:true,...report}));
 const prompt='请通过 MCP 获取 vercel/ai 的 3 条最新公开 Issues（排除 PR），获取 Issue #'+issue.number+' 的前 2 条评论，并读取前 3 个仓库标签。依次调用 getGitHubIssues、getGitHubIssueComments、getGitHubLabels。简短总结实际返回的标题、评论数量、标签，给出来源与分页范围，不生成 UI，不做反馈聚类，不重复调用已成功的工具。';
 const config=readAgentConfig();const events=[];
 for await(const event of runAgentStream(createAgent(createModel(),config),[{role:'user',content:prompt}],config,new AbortController().signal))events.push(event);
 const calls=events.filter(e=>e.type==='tool-input-available').map(e=>e.toolName);
 const outputs=events.filter(e=>e.type==='tool-output-available');
 const run=events.filter(e=>e.type==='data-run').at(-1)?.data;
 const passed=run?.stage==='completed'&&['getGitHubIssues','getGitHubIssueComments','getGitHubLabels'].every(name=>calls.includes(name))&&outputs.length>=3;
 console.log(JSON.stringify({agentPassed:passed,stage:run?.stage,tools:calls,steps:run?.step,elapsedMs:run?.elapsedMs,totalTokens:run?.totalTokens}));
 fs.mkdirSync('.runtime',{recursive:true});fs.writeFileSync('.runtime/phase04-live.json',JSON.stringify({report,issues,comments,labels,events},null,2));
 if(!passed)process.exitCode=1;
}catch(error){console.log(JSON.stringify({passed:false,error:safeAgentError(error)}));process.exitCode=1;}
