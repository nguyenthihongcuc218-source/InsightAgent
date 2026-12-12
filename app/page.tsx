"use client";

import { useCallback, useState } from "react";
import { ArrowUpRight, BookOpen, ChevronRight, Clock3, FlaskConical, LayoutDashboard, Menu, Monitor, Plus, Radar, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import { AgentStatus } from "@/components/workspace/agent-status";
import { ThemeToggle } from "@/components/theme-toggle";
import { Modal } from "@/components/workspace/modal";
import { ResearchSession } from "@/components/workspace/research-session";

type Session = { id: string; title: string };
type Panel = "history" | "skills" | "settings" | null;
const plannedSkills = [
  { title: "反馈分析", name: "Feedback Analysis", description: "清洗、分类与归纳用户反馈，识别共性问题。" },
  { title: "机会识别", name: "Opportunity Analysis", description: "从真实反馈中提取产品机会，辅助优先级判断。" },
  { title: "报告生成", name: "Report Generation", description: "组织结构化洞察、交互图表与原始证据。" },
];

export default function WorkspacePage() {
  const [sessions, setSessions] = useState<Session[]>([{ id: "research-initial", title: "新研究" }]);
  const [activeId, setActiveId] = useState("research-initial");
  const [panel, setPanel] = useState<Panel>(null);
  const [mobileNavigation, setMobileNavigation] = useState(false);
  const active = sessions.find((session) => session.id === activeId)!;
  const updateTitle = useCallback((id: string, title: string) => setSessions((items) => items.map((item) => item.id === id ? { ...item, title } : item)), []);
  function newResearch() {
    const id = crypto.randomUUID();
    setSessions((items) => [...items, { id, title: "新研究" }]);
    setActiveId(id); setPanel(null); setMobileNavigation(false);
  }
  function chooseSession(id: string) { setActiveId(id); setPanel(null); setMobileNavigation(false); }
  function openPanel(next: Panel) { setMobileNavigation(false); setPanel(next); }

  const navigation = <>
    <a className="brand" href="#workspace" onClick={() => { setPanel(null); setMobileNavigation(false); }}><span className="brand-icon"><Radar size={23} /></span><span>Insight<span className="brand-light">Agent</span><small>PRODUCT INTELLIGENCE</small></span></a>
    <button className="new-research" onClick={newResearch}><Plus size={17} />新建研究<span>＋</span></button>
    <div className="nav-section-label">工作空间</div>
    <nav aria-label="主导航"><button className={!panel ? "nav-item active" : "nav-item"} onClick={() => openPanel(null)}><LayoutDashboard size={17} />研究工作台<span className="nav-active-dot" /></button><button className={panel === "history" ? "nav-item active" : "nav-item"} onClick={() => openPanel("history")}><Clock3 size={17} />会话记录</button><button className={panel === "skills" ? "nav-item active" : "nav-item"} onClick={() => openPanel("skills")}><BookOpen size={17} />专业 Skills<span className="nav-label">预览</span></button></nav>
    <div className="nav-section-label recent-label">本次会话<span>{sessions.length}</span></div>
    <div className="session-list">{sessions.map((session) => <button key={session.id} title={session.title} className={session.id === activeId ? "session-item selected" : "session-item"} onClick={() => chooseSession(session.id)}><span className="session-dot" /><span>{session.title}</span></button>)}</div>
    <div className="sidebar-bottom"><div className="sidebar-note"><FlaskConical size={16} /><strong>让研究有迹可循</strong><p>从公开信息出发，<br />保留每一次探索的过程。</p></div><button className="nav-item" onClick={() => openPanel("settings")}><Settings2 size={17} />工作空间设置</button><div className="local-workspace"><span className="workspace-avatar"><Monitor size={17} /></span><span><strong>本地工作空间</strong><small>仅保留本次打开期间的会话</small></span></div></div>
  </>;

  return <div className="workspace-shell" id="workspace">
    <a className="skip-link" href="#research-main">跳转到研究工作区</a>
    <aside className="workspace-sidebar" aria-label="工作空间导航">{navigation}</aside>
    <div className="workspace-main" id="research-main">
      <header className="workspace-topbar"><div className="workspace-breadcrumb"><button className="icon-button mobile-menu" aria-label="打开导航" onClick={() => setMobileNavigation(true)}><Menu size={20} /></button><span className="breadcrumb-root">工作空间</span><ChevronRight size={13} /><strong title={active.title}>{active.title}</strong></div><div className="topbar-actions"><span className="readonly-label"><ShieldCheck size={14} />公开数据 · 只读工具</span><ThemeToggle /></div></header>
      <main className="workspace-sessions">{sessions.map((session) => <ResearchSession key={session.id} id={session.id} active={session.id === activeId} onTitle={updateTitle} />)}</main>
    </div>
    <Modal open={mobileNavigation} title="工作空间导航" onClose={() => setMobileNavigation(false)}><div className="mobile-navigation">{navigation}</div></Modal>
    <Modal open={panel === "history"} title="会话记录" onClose={() => setPanel(null)}><p className="modal-intro">切换回本次打开期间的研究。刷新或关闭页面后会话会清空，长期保存将在后续阶段接入。</p><div className="history-list">{sessions.map((session) => <button key={session.id} onClick={() => chooseSession(session.id)}><span><Clock3 size={17} /><strong>{session.title}</strong></span><ArrowUpRight size={16} /></button>)}</div><button className="primary-action" onClick={newResearch}><Plus size={16} />开始新研究</button></Modal>
    <Modal open={panel === "skills"} title="专业 Skills" onClose={() => setPanel(null)}><p className="modal-intro">将产品研究方法封装成可复用能力。以下 Skills 为规划预览，当前不会自动加载或执行。</p>{plannedSkills.map((skill) => <div className="skill-preview" key={skill.name}><div><Sparkles size={18} /><h3>{skill.title}</h3><span>规划中</span></div><small>{skill.name}</small><p>{skill.description}</p></div>)}</Modal>
    <Modal open={panel === "settings"} title="工作空间设置" onClose={() => setPanel(null)}><div className="setting-row"><h3>模型连接</h3><p>由服务端管理。此处不展示、保存或修改 API 密钥；实际可用性以请求结果为准。</p><AgentStatus open={panel === "settings"} /></div><div className="setting-row"><h3>数据与会话</h3><p>当前会话保存在此页面内存中。外部工具使用只读公开数据，报告保存与导出将在后续阶段提供。</p></div><div className="setting-row"><h3>技术与开源</h3><p>InsightAgent 基于 Vercel AI SDK 与 json-render 构建，保留开源许可证及原作者署名。</p></div></Modal>
  </div>;
}
