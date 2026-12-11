# InsightAgent 2.0 技术架构

## 基线

源码来自 vercel-labs/json-render 的 examples/chat，提交 ed5a7b591a8e555b41256ff6ac4620daacd0fd81。本项目独立提取应用，使用已发布 @json-render/core、react、shadcn 0.24.0，替换上游 workspace 引用。

初始版本遵循示例锁文件：Next.js 16.1.6、React 19.2.4、AI SDK 6.0.103、@ai-sdk/react 3.0.84、Zod 4.3.6、TypeScript 5.9.3。适配器为 @ai-sdk/openai-compatible 2.0.96。已查 npm 版本，AI SDK 最新为 7.1.4；7.1 是后续评估目标，本阶段不混用不同主版本。

## 请求路径

app/page.tsx 使用 useChat 和 DefaultChatTransport → POST /api/generate → createAgent → ToolLoopAgent 执行模型和工具调用 → pipeJsonRender 将 JSONL 规格转换为 data-spec 事件 → useJsonRenderMessage 解析 → ExplorerRenderer 通过 Catalog/Registry 渲染 React 组件。

- lib/model-config.ts：检查服务端配置，要求 HTTPS 或本机测试端点。
- lib/model.ts：服务端 OpenAI 兼容客户端；不自动猜测模型 ID。
- lib/agent.ts：上游提示词、只读工具和最多 5 步循环。
- lib/tools/：上游演示数据工具，不包含反馈聚类、机会识别或 GitHub Issues 业务。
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

Google Fonts 在本机无法连接，字体改用 geist 1.10.0 提供的本地 GeistSans/GeistMono。独立 ESLint 配置使用 Next.js 配套规则，主题开关通过 useSyncExternalStore 保持服务端与客户端挂载状态一致；新增主题切换浏览器测试。页面布局保留原示例。
