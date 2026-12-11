"use client";

import { useState } from "react";
import { Activity, ChevronDown, Check, Circle, Loader2, X } from "lucide-react";
import { stepStatus, toolLabel, type ToolStep } from "@/lib/workspace";

export function ExecutionPanel({ steps, busy, stopped, failed, started }: {
  steps: ToolStep[]; busy: boolean; stopped: boolean; failed: boolean; started: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const status = busy ? "执行中" : failed ? "遇到问题" : stopped ? "已停止" : started ? "本轮结束" : "等待任务";
  return <section className="execution-panel" aria-label="Agent 执行面板">
    <button className="execution-heading" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      <span><Activity size={15} /><strong>Agent 执行</strong><span className={busy ? "status-tag running" : "status-tag"}>{status}</span></span>
      <ChevronDown size={15} className={expanded ? "rotated" : ""} />
    </button>
    {expanded && <div className="execution-body" aria-live="polite">
      {steps.length ? <ol>{steps.map((step) => {
        const state = stepStatus(step, stopped || failed);
        const running = state === "执行中";
        return <li key={step.id}>
          <span className={state === "已完成" ? "step-icon complete" : "step-icon"}>
            {state === "已完成" ? <Check size={13} /> : running ? <Loader2 size={13} className="spin" /> : <X size={12} />}
          </span>
          <span className="step-name">{toolLabel(step.name)}</span><span className="step-state">{state}</span>
        </li>;
      })}</ol> : <p><Circle size={12} />{busy ? "正在等待模型响应，尚无工具调用。" : "工具调用发生后，执行记录会显示在这里。"}</p>}
      {busy && steps.length > 0 && <p><Loader2 size={12} className="spin" />正在整理响应…</p>}
    </div>}
  </section>;
}
