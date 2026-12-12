"use client";
import {useEffect,useState} from 'react';
type Status={modelConfigured:boolean;agentConfigured:boolean;config:{maxSteps:number;maxOutputTokens:number;timeoutMs:number}|null;tools:string[];mcp?:{connected:boolean;readOnly:boolean;tools:string[]}};
export function AgentStatus({open}:{open:boolean}){
 const [status,setStatus]=useState<Status|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{if(!open)return;const controller=new AbortController();fetch('/api/agent',{signal:controller.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('status');return r.json();}).then(value=>{setStatus(value);setFailed(false);}).catch(()=>{if(!controller.signal.aborted)setFailed(true);});return ()=>controller.abort();},[open]);
 return <div className="agent-connection" role="status">{failed?'无法读取配置状态，请稍后重新打开面板。':!status?'正在读取服务端配置…':<><p>{status.modelConfigured?'模型配置已就绪，实际连接以请求结果为准。':'模型配置缺失或无效，请在本地配置后重启服务。'}</p>{status.config?<p>最多 {status.config.maxSteps} 轮 · 每轮最多 {status.config.maxOutputTokens} 输出 tokens · 总超时 {status.config.timeoutMs/1000} 秒</p>:<p>Agent 配置无效，请检查服务端参数。</p>}<p>已启用只读工具：GitHub 仓库概况、Pull Requests、Issues、评论和标签。</p><p>{status.mcp?.connected?"只读 MCP 已连接，3 个采集工具已发现（应用内传输）。":"只读 MCP 未连接，请检查服务状态。"}</p></>}</div>;
}
