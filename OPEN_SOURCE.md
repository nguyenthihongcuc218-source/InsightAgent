# 开源来源与原创边界

## 许可证与来源

本项目从 [vercel-labs/json-render](https://github.com/vercel-labs/json-render/tree/ed5a7b591a8e555b41256ff6ac4620daacd0fd81/examples/chat) 的 Chat 示例提取。保留 [Apache-2.0 许可证](LICENSE)、[上游 README](UPSTREAM_README.md)、[上游开发规则](UPSTREAM_AGENTS.md) 和原示例 CHANGELOG。仓库以独立 Git 历史记录 InsightAgent 变更，没有声称保留上游完整 Git 历史。

## 复用能力

原示例对话页面、ToolLoopAgent 提示与工具循环、天气/GitHub/加密资产/Hacker News 工具、Catalog/Registry、图表与 3D 组件、流式规格渲染及状态动作均来自上游。json-render、AI SDK、shadcn、Recharts 的框架能力不属于本项目原创。

## Phase 01 修改

- 将示例提取为独立 Next.js 应用，使用发布包和本地配置，固定依赖并生成锁文件。
- 新增服务端 OpenAI 兼容模型配置，取消必须使用 Gateway 的主模型接入；暂不注册 Gateway Web Search。
- 增加健康接口、缺失配置及无效请求处理，不返回提供商原始错误。
- 新增初始化单元测试、Schema 测试、浏览器和离线流式交互验证。
- 新增 Windows 局部工具入口及产品、架构、路线图文档。

反馈分析 Skills、产品机会规则、业务组件、证据溯源和审核均尚未开发。后续变更继续记录在 Git 和项目文档中。

字体由 Google Fonts 构建时下载改为 geist npm 包本地提供；主题开关和配置导出作了 lint 兼容性修正，功能由浏览器测试验证。依赖保留各自许可证。

## Phase 02 修改

替换 Chat 示例页面为 InsightAgent 品牌三栏工作空间，新增独立会话、执行状态及洞察面板；保留 AI SDK 消息传输、Agent 和 json-render Catalog/Registry/Renderer。新增品牌 SVG 图标与 Open Graph 图像路由，替换上游示例分享图。依赖及服务端模型配置未更改，原许可证与署名文件保留。

## Phase 03 修改

继续复用 AI SDK ToolLoopAgent、工具 schema 和 json-render。通用示例提示词替换为 InsightAgent 研究指令，仅注册 GitHub 只读工具；新增配置边界、请求校验、真实生命周期、模型错误脱敏和显式真实联调脚本。其他上游工具源文件保留，许可证与署名不变。未升级依赖。

## Phase 04 修改

新增官方 MCP TypeScript SDK @modelcontextprotocol/client 2.5.0 与 @modelcontextprotocol/server 2.5.0（MIT），版本/Node >=20 兼容性经 npm 核对；pnpm 锁文件同步。没有升级已有 AI SDK 或 json-render。新增独立 GitHub 公开反馈采集和项目自有 MCP 适配器，复用官方 SDK 的协议、客户端、服务端和 transport，没有自造 JSON-RPC。该适配器不代表 GitHub 官方托管 MCP。

## MVP 仓库整理

移除未注册的天气、加密行情、Hacker News 和 Gateway Web Search 示例源文件。原始实现可在文首固定版本的上游示例中查阅。
