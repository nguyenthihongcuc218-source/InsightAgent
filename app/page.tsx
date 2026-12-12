"use client";

import { useCallback, useState } from "react";
import { ArrowUpRight, BookOpen, ChevronRight, Clock3, FlaskConical, LayoutDashboard, Menu, Monitor, Plus, Radar, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import { skills } from "@/lib/skills/catalog";
import { AgentStatus } from "@/components/workspace/agent-status";
import { ThemeToggle } from "@/components/theme-toggle";
import { Modal } from "@/components/workspace/modal";
import { ResearchSession } from "@/components/workspace/research-session";

import {readReports,reportTitle,type SavedReport} from "@/lib/saved-report";

type Session = { id: string; title: string; restored?:SavedReport };
type Panel = "reports" | "history" | "skills" | "settings" | null;


export default function WorkspacePage() {
  const [sessions, setSessions] = useState<Session[]>([{ id: "research-initial", title: "新研究" }]);
  const [activeId, setActiveId] = useState("research-initial");
  const [panel, setPanel] = useState<Panel>(null);
  const [mobileNavigation, setMobileNavigation] = useState(false);
  const [library,setLibrary]=useState<SavedReport[]>([]);
  const [libraryMessage,setLibraryMessage]=useState("");
  function openReports(){
    try {const {reports,unreadable}=readReports(window.localStorage);setLibrary(reports);setLibraryMessage(unreadable?"部分记录无法读取。":"");}
    catch {setLibrary([]);setLibraryMessage("无法读取浏览器存储，请检查存储权限。");}
    openPanel("reports");
  }
  function restore(report:SavedReport){
    const id=crypto.randomUUID();
    setSessions(items=>[...items,{id,title:reportTitle(report.spec),restored:report}]);chooseSession(id);
  }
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
    <nav aria-label="主导航"><button className={!panel ? "nav-item active" : "nav-item"} onClick={() => openPanel(null)}><LayoutDashboard size={17} />研究工作台<span className="nav-active-dot" /></button><button className={panel === "history" ? "nav-item active" : "nav-item"} onClick={() => openPanel("history")}><Clock3 size={17} />会话记录</button><button className={panel==="reports"?"nav-item active":"nav-item"} onClick={openReports}><BookOpen size={17}/>已保存报告</button><button className={panel === "skills" ? "nav-item active" : "nav-item"} onClick={() => openPanel("skills")}><BookOpen size={17} />专业 Skills<span className="nav-label">3</span></button></nav>
    <div className="nav-section-label recent-label">本次会话<span>{sessions.length}</span></div>
    <div className="session-list">{sessions.map((session) => <button key={session.id} title={session.title} className={session.id === activeId ? "session-item selected" : "session-item"} onClick={() => chooseSession(session.id)}><span className="session-dot" /><span>{session.title}</span></button>)}</div>
    <div className="sidebar-bottom"><div className="sidebar-note"><FlaskConical size={16} /><strong>让研究有迹可循</strong><p>从公开信息出发，<br />保留每一次探索的过程。</p></div><button className="nav-item" onClick={() => openPanel("settings")}><Settings2 size={17} />工作空间设置</button><div className="local-workspace"><span className="workspace-avatar"><Monitor size={17} /></span><span><strong>本地工作空间</strong><small>仅保留本次打开期间的会话</small></span></div></div>
  </>;

  return <div className="workspace-shell" id="workspace">
    <a className="skip-link" href="#research-main">跳转到研究工作区</a>
    <aside className="workspace-sidebar" aria-label="工作空间导航">{navigation}</aside>
    <div className="workspace-main" id="research-main">
      <header className="workspace-topbar"><div className="workspace-breadcrumb"><button className="icon-button mobile-menu" aria-label="打开导航" onClick={() => setMobileNavigation(true)}><Menu size={20} /></button><span className="breadcrumb-root">工作空间</span><ChevronRight size={13} /><strong title={active.title}>{active.title}</strong></div><div className="topbar-actions"><span className="readonly-label"><ShieldCheck size={14} />公开数据 · 只读工具</span><ThemeToggle /></div></header>
      <main className="workspace-sessions">{sessions.map((session) => <ResearchSession key={session.id} id={session.id} restored={session.restored} active={session.id === activeId} onTitle={updateTitle} />)}</main>
    </div>
    <Modal open={mobileNavigation} title="工作空间导航" onClose={() => setMobileNavigation(false)}><div className="mobile-navigation">{navigation}</div></Modal>
    <Modal open={panel==="reports"} title="已保存报告" onClose={()=>setPanel(null)}><p className="modal-intro">保存在此浏览器，按保存时间排列。</p>{libraryMessage && <p role="alert">{libraryMessage}</p>}{!library.length && !libraryMessage && <p>暂无已保存报告。</p>}<div className="history-list">{library.map(report=><button key={report.id} onClick={()=>restore(report)}><span><strong>{reportTitle(report.spec)}</strong></span><time dateTime={report.savedAt}>{new Date(report.savedAt).toLocaleString()}</time></button>)}</div></Modal>
    <Modal open={panel === "history"} title="会话记录" onClose={() => setPanel(null)}><p className="modal-intro">切换回本次打开期间的研究。刷新或关闭页面后会话会清空，已保存的报告可从左侧导航重新打开。</p><div className="history-list">{sessions.map((session) => <button key={session.id} onClick={() => chooseSession(session.id)}><span><Clock3 size={17} /><strong>{session.title}</strong></span><ArrowUpRight size={16} /></button>)}</div><button className="primary-action" onClick={newResearch}><Plus size={16} />开始新研究</button></Modal>
    <Modal open={panel === "skills"} title="专业 Skills" onClose={() => setPanel(null)}><p className="modal-intro">在工作台输入“分析 owner/repo 的反馈，生成洞察报告”，按顺序运行以下 Skills。</p>{skills.map((skill) => <div className="skill-preview" key={skill.name}><div><Sparkles size={18} /><h3>{skill.title}</h3><span>已接入</span></div><small>{skill.name}</small><p>{skill.description}</p></div>)}</Modal>
    <Modal open={panel === "settings"} title="工作空间设置" onClose={() => setPanel(null)}><div className="setting-row"><h3>模型连接</h3><p>由服务端管理。此处不展示、保存或修改 API 密钥；实际可用性以请求结果为准。</p><AgentStatus open={panel === "settings"} /></div><div className="setting-row"><h3>数据与会话</h3><p>当前会话保存在此页面内存中。外部工具使用只读公开数据，已保存报告保存在当前浏览器，也可下载为 Markdown。</p></div><div className="setting-row"><h3>技术与开源</h3><p>InsightAgent 基于 Vercel AI SDK 与 json-render 构建，保留开源许可证及原作者署名。</p></div></Modal>
  </div>;
}
