"use client";

import { useJsonRenderMessage } from "@json-render/react";
import { Layers3, FileText, Database, ArrowUpRight, ChartNoAxesCombined, Link2, Sparkles } from "lucide-react";
import type {SavedReport} from "@/lib/saved-report";
import { FeedbackResult } from "./feedback-result";
import { ReviewableReport } from "./report-review";
import { toolLabel, type ResearchMessage, type ToolStep } from "@/lib/workspace";

function Artifact({ message, busy, restored }: { restored?:SavedReport; message: ResearchMessage; busy: boolean }) {
  const { spec, hasSpec } = useJsonRenderMessage(message.parts);
  if (!hasSpec || !spec) return <div className="insight-placeholder" role="status">正在组织洞察内容…</div>;
  return <div className="artifact-content"><ReviewableReport spec={spec} busy={busy} initial={restored?.review} /></div>;
}

export function InsightPanel({ restored, artifacts, steps, busy, selected, onSelect, tab, onTabChange }: {
  restored?:SavedReport; artifacts: ResearchMessage[]; steps: ToolStep[]; busy: boolean;
  selected: string | null; onSelect: (id: string) => void; tab: string; onTabChange: (tab: string) => void;
}) {

  const active = artifacts.find((message) => message.id === selected)?.id ?? artifacts.at(-1)?.id;
  const results = steps.filter((step) => step.output !== undefined || step.error);
  return <section className="insight-panel" aria-label="动态洞察工作区">
    <header className="panel-heading"><span className="panel-title"><Layers3 size={17} />动态洞察</span><span className="subtle-badge">交互式工作区</span></header>
    <div className="insight-toolbar">
      <div className="segmented-control" role="tablist" aria-label="洞察视图">
        <button role="tab" aria-selected={tab === "insights"} onClick={() => onTabChange("insights")}><FileText size={14} />洞察报告</button>
        <button role="tab" aria-selected={tab === "results"} onClick={() => onTabChange("results")}><Database size={14} />工具结果{results.length > 0 && <span className="count-badge">{results.length}</span>}</button>
      </div>
      {artifacts.length > 1 && <select aria-label="选择洞察版本" value={active} onChange={(event) => onSelect(event.target.value)}>{artifacts.map((message, index) => <option key={message.id} value={message.id}>洞察 {index + 1}</option>)}</select>}
    </div>
    <div className="insight-scroll" hidden={tab !== "insights"} role="tabpanel" aria-label="洞察报告">
      {!artifacts.length ? <div className="insight-empty">
        <div className="insight-grid-art" aria-hidden="true"><div className="art-card"><div className="art-header"><span /><i /><i /></div><div className="art-chart"><i /><i /><i /><i /><i /></div><div className="art-lines"><i /><i /></div></div><span className="art-spark"><Sparkles size={19} /></span></div>
        <span className="eyebrow">FROM QUESTIONS TO INSIGHTS</span>
        <h2>让信息，成为洞察。</h2>
        <p>发起研究后，图表、数据表格与交互组件<br className="desktop-break" />会在这里逐步呈现。</p>
        <div className="insight-outline">
          <div><ChartNoAxesCombined size={17} /><span><strong>看清数据</strong><small>用可交互图表探索分析结果</small></span></div>
          <div><Link2 size={17} /><span><strong>回到来源</strong><small>在工具结果中查看实际返回的数据</small></span></div>
          <div><ArrowUpRight size={17} /><span><strong>继续追问</strong><small>每次生成单独保留，方便切换查看</small></span></div>
        </div>
        <div className="empty-note"><span />尚未生成报告 · 不展示模拟研究结论</div>
      </div> : artifacts.map((message) => <div key={message.id} hidden={message.id !== active}><div className="artifact-label"><span className="live-dot" />{busy && message.id === artifacts.at(-1)?.id ? "洞察正在生成" : "本次会话的生成内容"}</div><Artifact restored={message.id===restored?.id?restored:undefined} message={message} busy={busy && message.id === artifacts.at(-1)?.id} /></div>)}
    </div>
    <div className="insight-scroll results-view" hidden={tab !== "results"} role="tabpanel" aria-label="工具结果">
      {!results.length ? <div className="results-empty"><Database size={28} /><h3>尚无工具结果</h3><p>实际调用工具后，返回的数据会保留在这里。<br />报告中的来源链接可打开原始 Issue 和评论。</p></div> : results.map((step) => <details className="tool-result" key={step.id}><summary><Database size={15} />{toolLabel(step.name)}<span>{step.error ? "失败" : "已返回"}</span></summary><FeedbackResult output={step.output} /><pre>{step.error ?? (typeof step.output === "string" ? step.output : JSON.stringify(step.output, null, 2))}</pre></details>)}
    </div>
    <footer className="insight-footer"><span className="footer-mark">i</span>AI 生成内容需核对原始来源，再作产品决策。</footer>
  </section>;
}
