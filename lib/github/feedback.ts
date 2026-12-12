import {z} from 'zod';
import {GitHubToolError} from '../agent-errors';
const segment=z.string().min(1).max(100).regex(/^[a-zA-Z0-9_.-]+$/).refine(value=>value!=='.'&&value!=='..');
const repository={owner:segment,repo:segment};
const paging={page:z.number().int().min(1).max(10000).default(1),perPage:z.number().int().min(1).max(20).default(10),maxPages:z.number().int().min(1).max(3).default(1)};
export const issueListSchema=z.object({...repository,...paging,state:z.enum(['open','closed','all']).default('open'),labels:z.array(z.string().min(1).max(100).refine(s=>!s.includes(','))).max(10).default([]),since:z.string().datetime({offset:true}).nullable().default(null),sort:z.enum(['created','updated','comments']).default('updated'),direction:z.enum(['asc','desc']).default('desc')}).strict();
export const commentListSchema=z.object({...repository,...paging,issueNumber:z.number().int().positive().max(2147483647),since:z.string().datetime({offset:true}).nullable().default(null)}).strict();
export const labelListSchema=z.object({...repository,...paging}).strict();
const labelSchema=z.object({id:z.number().int(),name:z.string(),color:z.string(),description:z.string().nullable().optional()});
const userSchema=z.object({login:z.string()}).nullable();
const issueSchema=z.object({id:z.number().int(),number:z.number().int(),title:z.string(),body:z.string().nullable().optional(),state:z.enum(['open','closed']),user:userSchema,labels:z.array(z.union([labelSchema,z.string()])),created_at:z.string(),updated_at:z.string(),closed_at:z.string().nullable(),comments:z.number().int().nonnegative(),pull_request:z.unknown().optional(),reactions:z.object({total_count:z.number()}).optional()});
const commentSchema=z.object({id:z.number().int(),body:z.string().nullable().optional(),user:userSchema,created_at:z.string(),updated_at:z.string(),reactions:z.object({total_count:z.number()}).optional()});
export type FeedbackContext={signal?:AbortSignal;fetch?:typeof fetch;token?:string};
function client(context:FeedbackContext){
 const signal=AbortSignal.any([...(context.signal?[context.signal]:[]),AbortSignal.timeout(20000)]);
 return async(path:string,params?:URLSearchParams)=>{
  signal.throwIfAborted();
  const url=new URL(path,'https://api.github.com');if(url.origin!=='https://api.github.com'||!url.pathname.startsWith('/repos/'))throw new GitHubToolError('github_network');
  if(params)url.search=params.toString();
  const headers:Record<string,string>={Accept:'application/vnd.github+json','User-Agent':'InsightAgent','X-GitHub-Api-Version':'2022-11-28'};
  const token=context.token??process.env.GITHUB_TOKEN?.trim();if(token)headers.Authorization='Bearer '+token;
  let response:Response;
  try{response=await (context.fetch??fetch)(url,{method:'GET',headers,signal,redirect:'error',cache:'no-store'});}catch{if(signal.aborted)throw signal.reason;throw new GitHubToolError('github_network');}
  if(response.status===401)throw new GitHubToolError('github_authentication');
  if(response.status===403||response.status===429)throw new GitHubToolError('github_rate_limit');
  if(response.status===404)throw new GitHubToolError('github_not_found');
  if(!response.ok)throw new GitHubToolError('github_network');
  try{return {data:await response.json() as unknown,next:/<[^>]+>;\s*rel="next"/.test(response.headers.get('link')??'')};}catch{throw new GitHubToolError('github_network');}
 };
}
function repoPath(input:{owner:string;repo:string}){return '/repos/'+encodeURIComponent(input.owner)+'/'+encodeURIComponent(input.repo);}
function repoURL(input:{owner:string;repo:string}){return 'https://github.com/'+encodeURIComponent(input.owner)+'/'+encodeURIComponent(input.repo);}
async function assertPublic(get:ReturnType<typeof client>,path:string){const {data}=await get(path);if(!data||typeof data!=='object'||!('private' in data)||data.private!==false)throw new GitHubToolError('github_not_found');}
function text(body:string|null|undefined,max:number){const value=body??'';return {body:value.slice(0,max),bodyTruncated:value.length>max,originalBodyLength:value.length};}
async function pages<T>(get:ReturnType<typeof client>,path:string,input:{page:number;perPage:number;maxPages:number},params:URLSearchParams,itemSchema:z.ZodType<T>){
 const items:T[]=[];let hasMore=false,lastPage=input.page,pagesFetched=0;
 for(let index=0;index<input.maxPages;index++){
  lastPage=input.page+index;params.set('page',String(lastPage));params.set('per_page',String(input.perPage));
  const result=await get(path,params);const parsed=z.array(itemSchema).safeParse(result.data);if(!parsed.success)throw new GitHubToolError('github_network');
  items.push(...parsed.data);pagesFetched++;hasMore=result.next;if(!hasMore)break;
 }
 return {items,pagination:{startPage:input.page,perPage:input.perPage,pagesFetched,nextPage:hasMore?lastPage+1:null,hasMore,complete:input.page===1&&!hasMore}};
}
export async function collectIssues(raw:unknown,context:FeedbackContext={}){
 const input=issueListSchema.parse(raw),get=client(context),path=repoPath(input);await assertPublic(get,path);
 const params=new URLSearchParams({state:input.state,sort:input.sort,direction:input.direction});if(input.labels.length)params.set('labels',input.labels.join(','));if(input.since)params.set('since',input.since);
 const result=await pages(get,path+'/issues',input,params,issueSchema);
 const seen=new Set<number>();let excludedPullRequests=0;const issues=[];
 for(const issue of result.items){if(issue.pull_request!==undefined){excludedPullRequests++;continue;}if(seen.has(issue.id))continue;seen.add(issue.id);issues.push({evidenceId:'github:issue:'+issue.id,number:issue.number,title:issue.title,...text(issue.body,2000),state:issue.state,author:issue.user?.login??null,labels:issue.labels.map(label=>typeof label==='string'?{name:label}: {name:label.name,color:label.color,description:label.description??null}),createdAt:issue.created_at,updatedAt:issue.updated_at,closedAt:issue.closed_at,commentCount:issue.comments,reactionCount:issue.reactions?.total_count??null,sourceUrl:repoURL(input)+'/issues/'+issue.number});}
 return {repository:input.owner+'/'+input.repo,sourceUrl:repoURL(input)+'/issues',fetchedAt:new Date().toISOString(),filters:{state:input.state,labels:input.labels,sinceUpdatedAt:input.since,sort:input.sort,direction:input.direction},pagination:result.pagination,scope:'Bounded page sample, not all user feedback. since filters updated time. Pull requests excluded.',scannedItems:result.items.length,excludedPullRequests,count:issues.length,issues};
}
export async function collectComments(raw:unknown,context:FeedbackContext={}){
 const input=commentListSchema.parse(raw),get=client(context),path=repoPath(input);await assertPublic(get,path);
 const issue=await get(path+'/issues/'+input.issueNumber);const parsed=issueSchema.safeParse(issue.data);if(!parsed.success)throw new GitHubToolError('github_network');if(parsed.data.pull_request!==undefined)throw new GitHubToolError('github_not_issue');
 const params=new URLSearchParams();if(input.since)params.set('since',input.since);
 const result=await pages(get,path+'/issues/'+input.issueNumber+'/comments',input,params,commentSchema);
 const seen=new Set<number>();const comments=result.items.filter(item=>{if(seen.has(item.id))return false;seen.add(item.id);return true;}).map(item=>({evidenceId:'github:comment:'+item.id,issueNumber:input.issueNumber,author:item.user?.login??null,...text(item.body,1500),createdAt:item.created_at,updatedAt:item.updated_at,reactionCount:item.reactions?.total_count??null,sourceUrl:repoURL(input)+'/issues/'+input.issueNumber+'#issuecomment-'+item.id}));
 return {repository:input.owner+'/'+input.repo,issueNumber:input.issueNumber,sourceUrl:repoURL(input)+'/issues/'+input.issueNumber,fetchedAt:new Date().toISOString(),sinceUpdatedAt:input.since,pagination:result.pagination,scope:'Bounded issue comments; deleted authors are null; bodies may be truncated.',count:comments.length,comments};
}
export async function collectLabels(raw:unknown,context:FeedbackContext={}){
 const input=labelListSchema.parse(raw),get=client(context),path=repoPath(input);await assertPublic(get,path);
 const result=await pages(get,path+'/labels',input,new URLSearchParams(),labelSchema);const seen=new Set<number>();const labels=result.items.filter(item=>{if(seen.has(item.id))return false;seen.add(item.id);return true;}).map(item=>({id:item.id,name:item.name,color:item.color,description:item.description??null,sourceUrl:repoURL(input)+'/labels/'+encodeURIComponent(item.name)}));
 return {repository:input.owner+'/'+input.repo,sourceUrl:repoURL(input)+'/labels',fetchedAt:new Date().toISOString(),pagination:result.pagination,scope:'Repository labels are metadata, not model classifications.',count:labels.length,labels};
}
