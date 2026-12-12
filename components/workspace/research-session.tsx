"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useJsonRenderMessage } from "@json-render/react";
import { Streamdown } from "streamdown";
import { code } from "@streamdown/code";
import { ArrowDown, ArrowRight, ArrowUp, GitBranch, GitCompareArrows, MessageSquare, Radar, RotateCcw, Square, Sparkles, FileSearch, Layers3 } from "lucide-react";
import { displayError, hasInsight, toolSteps, latestRun, type ResearchMessage } from "@/lib/workspace";
import { ExecutionPanel } from "./execution-panel";
import { InsightPanel } from "./insight-panel";

import type {SavedReport} from "@/lib/saved-report";

const transport = new DefaultChatTransport({ api: "/api/generate" });
const suggestions = [
  { icon: Layers3, title: "生成反馈洞察报告", subtitle: "分析真实反馈并识别机会", prompt: "分析 langgenius/dify 最近更新的 4 个公开 Issue，每个最多读取 1 条评论，生成洞察报告。" },
  { icon: GitBranch, title: "了解一个开源项目", subtitle: "从公开仓库信息开始研究", prompt: "请查看 langgenius/dify 的 GitHub 仓库信息，概括项目定位与公开指标，并注明数据来源及范围。" },
  { icon: GitCompareArrows, title: "对比两个项目", subtitle: "发现项目之间的差异", prompt: "对比 langgenius/dify 与 n8n-io/n8n 的公开仓库信息，用表格展示差异，注明数据来源及范围。" },
  { icon: FileSearch, title: "采集公开用户反馈", subtitle: "读取 Issues、评论与仓库标签", prompt: "请采集 vercel/ai 最近更新的 5 条公开 Issues，排除 PR，再读取其中一条 Issue 的前 5 条评论和前 10 个仓库标签。注明分页范围、截断情况和真实来源，不做虚构分类。" },
];

function Message({ message, busy, onInsight }: { message: ResearchMessage; busy: boolean; onInsight: () => void }) {
  const { text, hasSpec } = useJsonRenderMessage(message.parts);
  const user = message.role === "user";
  return <article className={user ? "research-message user-message" : "research-message assistant-message"}>
    <div className="message-author">{user ? <span className="user-avatar">你</span> : <span className="agent-avatar"><Radar size={15} /></span>}<strong>{user ? "你" : "InsightAgent"}</strong>{!user && <span>研究助手</span>}</div>
    {text && <div className="message-text">{user ? <p>{text}</p> : <Streamdown plugins={{ code }} animated={busy}>{text}</Streamdown>}</div>}
    {hasSpec && <button className="insight-link" onClick={onInsight}><Layers3 size={15} />在洞察区查看交互内容<ArrowRight size={14} /></button>}
    {!text && !hasSpec && <p className="message-pending">{busy ? "正在整理响应…" : "本轮响应已结束，请查看执行记录。"}</p>}
  </article>;
}

export function ResearchSession({ id, active, onTitle, restored }: { restored?:SavedReport; id: string; active: boolean; onTitle: (id: string, title: string) => void }) {
  const [input, setInput] = useState("");
  const [stopped, setStopped] = useState(false);
  const [mobilePanel, setMobilePanel] = useState(restored?"insights":"chat");
  const [insightTab, setInsightTab] = useState("insights");
  const [selected, setSelected] = useState<string | null>(null);
  const [showLatest, setShowLatest] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { messages, sendMessage, status, error, stop, regenerate, clearError } = useChat<ResearchMessage>({ id, transport, messages:restored?[{id:restored.id,role:"assistant",parts:[{type:"text",text:"已打开保存的洞察报告。"},{type:"data-spec",data:{type:"flat",spec:restored.spec}}]}]:[] });
  const busy = status === "submitted" || status === "streaming";
  const steps = toolSteps(messages);
  const artifacts = messages.filter(hasInsight);

  useEffect(() => {
    if (active && scroll.current && stickToBottom.current) scroll.current.scrollTop = messages.length ? scroll.current.scrollHeight : 0;
  }, [messages, active, busy]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || busy) return;
    if (!messages.length) onTitle(id, text.slice(0, 24));
    setStopped(false);
    clearError();
    setInput("");
    setSelected(null);
    stickToBottom.current = true;
    setShowLatest(false);
    try { await sendMessage({ text }); } catch { /* useChat exposes the error in the conversation. */ }
  }, [input, busy, messages.length, onTitle, id, clearError, sendMessage]);

  function openInsight(messageId: string) { setInsightTab("insights"); setSelected(messageId); setMobilePanel("insights"); }
  function scrollLatest() { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; stickToBottom.current = true; setShowLatest(false); }

  return <div className="research-session" hidden={!active} data-mobile-panel={mobilePanel}>
    <div className="mobile-view-tabs" role="tablist" aria-label="工作区视图">
      <button role="tab" aria-selected={mobilePanel === "chat"} onClick={() => setMobilePanel("chat")}><MessageSquare size={15} />对话</button>
      <button role="tab" aria-selected={mobilePanel === "insights"} onClick={() => setMobilePanel("insights")}><Layers3 size={15} />洞察{artifacts.length > 0 && <span>{artifacts.length}</span>}</button>
    </div>
    <section className="conversation-panel" aria-label="研究对话">
      <header className="panel-heading"><span className="panel-title"><MessageSquare size={17} />研究对话</span><span className="conversation-mode"><span />Agent 模式</span></header>
      <div className="conversation-scroll" ref={scroll} onScroll={() => {
        const element = scroll.current;
        if (!element) return;
        const bottom = element.scrollHeight - element.scrollTop - element.clientHeight < 70;
        stickToBottom.current = bottom;
        setShowLatest(!bottom);
      }}>
        {!messages.length ? <div className="conversation-welcome"><div className="welcome-icon"><Radar size={26} /></div><span className="eyebrow">YOUR RESEARCH PARTNER</span><h1>从一个好问题开始。</h1><p>描述你的研究目标，<br />一起把公开信息变成清晰的判断。</p><div className="suggestions">{suggestions.map(({ icon: Icon, title, subtitle, prompt }) => <button key={title} onClick={() => { setInput(prompt); inputRef.current?.focus(); }}><span className="suggestion-icon"><Icon size={18} /></span><span><strong>{title}</strong><small>{subtitle}</small></span><ArrowUp size={15} className="suggestion-arrow" /></button>)}</div><p className="scope-note">已支持 Issues、评论、标签的只读采集。<br />洞察报告可追溯至原始 Issue 和评论。</p></div> : <div className="message-list">{messages.map((message, index) => <Message key={message.id} message={message} busy={busy && index === messages.length - 1} onInsight={() => openInsight(message.id)} />)}{status === "submitted" && <div className="submitted-status" role="status"><span className="thinking-dots"><i /><i /><i /></span>正在连接研究助手…</div>}</div>}
      </div>
      <div className="conversation-bottom">
        {showLatest && <button className="latest-button" onClick={scrollLatest}><ArrowDown size={13} />回到最新消息</button>}
        {error && <div className="request-error" role="alert"><p>{displayError(error)}</p><button onClick={() => { setStopped(false); void regenerate().catch(() => {}); }} disabled={busy}><RotateCcw size={13} />重试请求</button></div>}
        <ExecutionPanel steps={steps} busy={busy} stopped={stopped} failed={Boolean(error)} started={messages.length > 0} run={latestRun(messages)} />
        <form className="research-composer" onSubmit={(event) => { event.preventDefault(); void send(); }}>
          <label className="sr-only" htmlFor={id + "-prompt"}>研究目标</label>
          <textarea id={id + "-prompt"} ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="输入研究目标，或粘贴 GitHub 仓库链接…" rows={3} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} />
          <div className="composer-toolbar"><span><GitBranch size={13} />公开信息研究</span>{busy ? <button className="send-button stop-button" type="button" aria-label="停止生成" onClick={() => { void stop(); setStopped(true); }}><Square size={14} fill="currentColor" /></button> : <button className="send-button" type="submit" aria-label="发送研究任务" disabled={!input.trim()}><ArrowUp size={18} /></button>}</div>
        </form>
        <div className="composer-help"><span><Sparkles size={11} />InsightAgent</span><span>Enter 发送 · Shift + Enter 换行</span></div>
      </div>
    </section>
    <InsightPanel restored={restored} artifacts={artifacts} steps={steps} busy={busy} selected={selected} onSelect={setSelected} tab={insightTab} onTabChange={setInsightTab} />
  </div>;
}
