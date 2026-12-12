"use client";
type Item={title?:string;body?:string;name?:string;description?:string|null;number?:number;author?:string|null;sourceUrl?:string;bodyTruncated?:boolean;labels?:{name:string}[]};
type Result={transport?:string;repository?:string;fetchedAt?:string;count?:number;excludedPullRequests?:number;pagination?:{startPage:number;pagesFetched:number;hasMore:boolean;nextPage:number|null;complete:boolean};issues?:Item[];comments?:Item[];labels?:Item[]};
export function FeedbackResult({output}:{output:unknown}){
 if(!output||typeof output!=='object')return null;const data=output as Result;
 if(data.transport!=='mcp'||!data.pagination)return null;
 const items=data.issues??data.comments??data.labels??[];
 return <div className="feedback-result"><div className="feedback-scope"><strong>{data.repository} · {data.count??items.length} 条</strong><span>只读 MCP · 第 {data.pagination.startPage} 页起，共 {data.pagination.pagesFetched} 页</span><span>{data.pagination.hasMore?'还有后续数据，下一页 '+data.pagination.nextPage:data.pagination.complete?'已到达当前筛选结果末页':'已到达末页，前面的页未包含在本次结果中'}</span>{data.excludedPullRequests!==undefined&&<span>已排除 {data.excludedPullRequests} 条 PR；当前数量仅代表已采集样本。</span>}<span>采集时间：{data.fetchedAt}</span></div>
 {items.length===0?<p>当前采集页没有符合条件的数据。</p>:items.map((item,index)=><article className="feedback-item" key={item.sourceUrl??index}><strong>{item.number?'#'+item.number+' ':''}{item.title??item.name??'Issue 评论'}</strong>{item.author&&<small>@{item.author}</small>}{item.body&&<p>{item.body}</p>}{item.description&&<p>{item.description}</p>}{item.labels?.length? <small>标签：{item.labels.map(label=>label.name).join('、')}</small>:null}{item.bodyTruncated&&<small>正文已截断，请查看 GitHub 原文。</small>}{item.sourceUrl?.startsWith('https://github.com/')&&<a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">查看 GitHub 来源 ↗</a>}</article>)}
 </div>;
}
