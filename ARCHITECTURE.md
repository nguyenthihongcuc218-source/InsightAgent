# InsightAgent 2.0 技术架构

## 基线

源码来自 vercel-labs/json-render 的 examples/chat，提交 ed5a7b591a8e555b41256ff6ac4620daacd0fd81。本项目独立提取应用，使用已发布 @json-render/core、react、shadcn 0.24.0，替换上游 workspace 引用。

初始版本遵循示例锁文件：Next.js 16.1.6、React 19.2.4、AI SDK 6.0.103、@ai-sdk/react 3.0.84、Zod 4.3.6、TypeScript 5.9.3。适配器为 @ai-sdk/openai-compatible 2.0.96。已查 npm 版本，AI SDK 最新为 7.1.4；7.1 是后续评估目标，本阶段不混用不同主版本。

## 请求路径

components/workspace/research-session.tsx 使用 useChat 和 DefaultChatTransport → POST /api/generate → createAgent → ToolLoopAgent 执行模型和工具调用 → pipeJsonRender 将 JSONL 规格转换为 data-spec 事件 → useJsonRenderMessage 解析 → ExplorerRenderer 通过 Catalog/Registry 渲染 React 组件。

- lib/model-config.ts：检查服务端配置，要求 HTTPS 或本机测试端点。
- lib/model.ts：服务端 OpenAI 兼容客户端；不自动猜测模型 ID。
- lib/agent.ts：InsightAgent 研究指令、GitHub 只读工具与可配置循环。
- lib/tools/：GitHub 仓库与 PR 工具，以及通过 MCP 采集 Issues、评论和标签的工具。
- lib/render/catalog.ts：组件与属性 Schema，限制可生成组件；测试确认未知组件和错误属性会被 Catalog 校验拒绝。
- lib/render/registry.tsx：受控 React 组件实现。
- lib/render/renderer.tsx：状态、可见性、动作和 UI 渲染。当前沿用上游流式行为，业务级数据及证据校验留给后续实现。
- app/api/health：服务存活状态，不验证模型权限。

## 独立化改动

TypeScript/ESLint 配置不再依赖内部包，Tailwind 扫描已发布 shadcn 包。Streamdown 与代码高亮插件共享 Shiki 3.23.0，保留上游高亮契约检查。

Windows 直接运行 Next.js，开发端口 3002，浏览器测试端口 3003；不安装全局 portless。工具局部放在 .tools，缓存/日志/构建产物不提交 Git。

模型由服务端环境变量配置。未配置返回明确 503；错误响应不转发提供商原始错误或凭据。可选 Upstash 限流代码保留，未配置时不连接 Redis。没有 Python 后端、Jev、账号系统或业务数据库。

## 后续设计

后续实现 Skills 发现与加载、GitHub API/MCP、证据 ID 关联、人工审核、报告保存和任务生命周期。ToolLoopAgent 的存在不等于已经实现暂停恢复、业务规划或 Skills 体系。部署 Vercel 前需解决本地文件不可作为可靠长期报告存储的问题。

## 本机兼容性调整

Google Fonts 在本机无法连接，字体改用 geist 1.10.0 提供的本地 GeistSans/GeistMono。独立 ESLint 配置使用 Next.js 配套规则，主题开关通过 useSyncExternalStore 保持服务端与客户端挂载状态一致；新增主题切换浏览器测试。Phase 01 保留原示例布局，Phase 02 已替换为品牌工作空间。

## Phase 02 工作空间

app/page.tsx 管理本次页面生命周期内的会话、导航和说明面板；components/workspace/research-session.tsx 为每个会话独立使用 useChat。切换时隐藏而非销毁组件，保留消息、进行中的响应和报告本地交互状态。刷新页面不会保留会话。

lib/workspace.ts 从 AI SDK 的静态与动态工具消息提取执行状态；execution-panel.tsx 展示真实返回状态，不模拟业务计划。insight-panel.tsx 将 data-spec 消息交给原 ExplorerRenderer，并提供报告版本与实际工具输出切换。各报告保持挂载，避免切换时重置 StateProvider。

桌面为三栏；900px 以下使用对话/洞察页签，600px 以下导航收起为原生 dialog。支持键盘、输入法组合输入、停止、重试与深浅主题。取消请求通过 req.signal 传入 Agent。Skills 是明确标记的规划预览，未实现加载执行。

## Phase 03 执行链路

/api/generate → 请求大小/角色校验 → 服务端模型与 Agent 参数校验 → ToolLoopAgent → runAgentStream → data-run / 工具事件 / data-spec → 执行面板与原 json-render 渲染器。客户端生命周期数据、文件和推理消息不会作为下一轮模型输入。未完成工具调用在续问时忽略。

lib/agent-config.ts 校验步数、输出和总超时；最后一轮 toolChoice=none。lib/agent-run.ts 每次请求使用独立 runId、AbortSignal 和真实 SDK 回调；终态包括 completed、partial、limited、failed、cancelled、timeout。总 token 数仅在提供商返回时显示，耗时为事件发生时的实际时间。

lib/protected-model.ts 在 SDK 日志前清理提供商异常；仅保留分类后的安全错误，sendReasoning=false。GitHub 工具接收取消信号和 15 秒超时，HTTP 错误变成工具失败事件。工具失败可继续总结，但整次执行标为部分完成。

GET /api/agent 是配置存在性检查，不发模型请求。scripts/model-smoke.ts 是显式真实联调入口。自动化测试通过注入 MockLanguageModelV3 驱动真实 Agent 循环和工具执行，并替换外部 fetch，避免消耗真实服务额度。

公共 GitHub 接口仍受匿名额度限制；经用户选择接入可选服务端 GITHUB_TOKEN，只允许附加至固定 api.github.com 地址并拒绝重定向；本阶段未新增 MCP、Issues 采集和 Skills。客户端会话依然不持久化，也没有后台恢复任务。

真实联调后增加执行约束：请求明确提及 owner/repo 或 GitHub 仓库 URL 时，第一轮强制 getGitHubRepo，防止模型跳过取数。提示词只包含原 Catalog 的研究相关组件子集，原渲染器能力保留。UI patch 在服务器汇集，补齐缺省 nullable 属性并校验组件、属性、引用和循环后，作为完整 spec 交付；文字和工具事件仍实时流式显示。无效 UI 不下发，执行标记部分完成并保留文字说明。

工具选择按当前请求收敛：仅明确提及 PR / Pull Requests / 拉取请求 / 合并请求时向模型提供 PR 工具。参数校验失败、工具异常和拒绝执行都会计入部分完成；工具错误后下一轮禁用工具并总结，避免同一错误反复重试。

即使配置 GitHub Token，也只返回明确标记 private=false 的公开仓库。PR 工具先检查仓库可见性，私有或未知可见性均拒绝；Token 不扩大本阶段的数据范围。

## Phase 04 公开反馈与 MCP

lib/github/feedback.ts 提供独立采集函数，统一 schema 校验、GET、Token、重定向拒绝、公开仓库检查、20 秒总超时、分页预算和响应字段校验。只依赖 fetch 和 Zod，可注入 fetch 用于离线测试。来源 URL 由固定 GitHub 域名和仓库/Issue/评论标识构造；evidenceId 保留 GitHub ID，尚未开发业务证据关联/审核。

lib/mcp/github-server.ts 使用官方 McpServer 注册 github_list_issues、github_list_issue_comments、github_list_labels 三个只读工具。lib/mcp/github-client.ts 完成真正协议握手、发现验证和调用，限制精确白名单，传播取消信号，finally 关闭客户端及服务端；没有静默降级绕过 MCP 的 REST 调用。lib/tools/github-feedback.ts 将同一 schema 映射到 AI SDK 工具。scripts/github-mcp.ts 为外部主机提供 stdio 入口。

Agent → AI SDK 工具 → MCP Client → InMemoryTransport → MCP Server → GitHub REST GET → 规范化结果 → Agent / 工具结果区。仓库概况与 PR 继续沿用已有 REST 工具。应用内传输不开放网络端口；不会把 Token 交给模型、浏览器或任意 MCP 地址。只读注解不是安全边界，实际边界由工具白名单、固定 API 地址、固定 GET、schema 和公开仓库校验共同实现。

Issue 列表排除 pull_request 项并按 ID 去重；评论先确认仓库公开及目标非 PR；标签保留原始名称、描述与颜色。输出包括 fetchedAt、filters、pagination、count、sourceUrl、正文截断标记。分页后续失败会让工具明确失败，不伪装成完整/空列表。Link 仅判断有无 next，不跟随外部 URL，后续页由固定 API 重新构造。

GET /api/agent 增加 MCP 握手和发现状态，不访问 GitHub 或模型；连接成功不等于外部数据源权限通过。界面工具结果展示样本范围和可点击原文，正文按文本渲染；原始 JSON 仍保留。

## Phase 05 反馈研究

单仓库反馈研究由生成接口分派给 lib/skills/run.ts。采样器复用只读 MCP，分析与机会模块在对应步骤按需加载。服务端校验每条证据恰好归入一个主题、每个机会引用已有主题，之后从 MCP 样本生成来源链接并校验 json-render 组件。模型输出只用于研究归纳和建议。取消、超时、空样本或输出校验失败时不会发布报告。

## Phase 06 洞察组件

业务 Schema 位于 lib/render/insight-catalog.ts。报告 Skill 将每个 FeedbackTheme 的 OpportunityCard 和 EvidenceCard 放入同一子树，证据 ID、链接、截断标记和计数来自 MCP 样本。通用 Agent 的 UI 校验不接收业务卡片。右侧洞察区复用现有 json-render 注册表，支持旧版报告及按主题展开证据。

## Phase 08 报告存档与 Markdown

右侧工作台按次保存不可变的本地版本。每条 localStorage 记录使用独立 UUID，包含版本号、保存时间、原始报告和人工审核状态。打开时重新校验组件、树结构、证据链接与机会 ID。恢复和 Markdown 导出均复用审核视图的排序规则。写入失败时保留页面编辑状态，损坏的记录不会阻塞其他版本。

## 本地联调入口

外部 MCP 客户端可在项目目录通过 stdio 启动 `node --import tsx scripts/github-mcp.ts`。stdout 专用于 JSON-RPC。应用内调用沿用 InMemoryTransport。

服务端参数及默认值见 [.env.example](.env.example)。修改配置后重启。GET /api/agent 可检查配置状态和工具发现，真实模型权限与调用结果需通过联调验证。
