import {ReviewControls} from "@/components/workspace/review-controls";
import type { ReactNode } from "react";
import type { z } from "zod";
import type { feedbackThemeProps, opportunityProps, evidenceProps } from "./insight-catalog";

export function FeedbackTheme({props,children}:{props:z.infer<typeof feedbackThemeProps>;children?:ReactNode}) {
  return <article className="feedback-theme" aria-label={props.title}>
    <header><span>反馈主题 · {props.category}</span><h3>{props.title}</h3>
      <small>{props.issueCount} 个 Issue · {props.evidenceCount} 条证据</small></header>
    <p className="theme-finding"><strong>AI 归纳</strong>{props.finding}</p>
    {children}
  </article>;
}

export function OpportunityCard({props}:{props:z.infer<typeof opportunityProps> & {reviewKey?:string}}) {
  return <section className="opportunity-card" aria-label="产品机会">
    <h4>产品机会 · 待验证</h4><p>{props.proposal}</p>
    <p><strong>建议验证</strong>{props.validation}</p>
    {props.reviewKey && <ReviewControls id={props.reviewKey}/>}
  </section>;
}

export function EvidenceCard({props}:{props:z.infer<typeof evidenceProps>}) {
  const kind = props.evidenceId.startsWith("github:comment:") ? "评论" : "Issue";
  return <details className="source-card">
    <summary>原始证据 · {kind} #{props.issueNumber}</summary>
    <div><small>{props.repository} · {props.evidenceId}</small>
      <blockquote>{props.excerpt || "这条反馈没有正文。"}</blockquote>
      {props.truncated && <small>仅展示节选，可在原文中查看完整内容。</small>}
      <a href={props.sourceUrl} target="_blank" rel="noopener noreferrer">查看 GitHub {kind} 原文 ↗</a>
    </div>
  </details>;
}
