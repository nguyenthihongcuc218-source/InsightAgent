# InsightAgent 2.0

基于 PRD V2.0 的独立 Next.js 应用，复用 Vercel json-render Chat 示例。当前已实现 Phase 02 品牌与三栏工作空间：左侧导航和会话、中间对话及 Agent 执行、右侧动态洞察。反馈分析业务仍待开发。

## 本地运行

本项目根目录为 D:\vibe coding项目\InsightAgent 2.0。需要 Node.js 24、pnpm 11。

当前机器已经局部安装工具，可在此目录运行：

```powershell
.\Run.ps1 dev
```

打开 http://127.0.0.1:3002。健康接口为 /api/health。停止前台服务使用 Ctrl+C。

在新机器可先安装局部工具，然后按锁文件安装项目依赖：

```powershell
npm install --prefix .tools --no-save node@24 pnpm@11.1.3
.\Run.ps1 install
```

也可以在已满足版本要求的终端直接使用 pnpm install --frozen-lockfile、pnpm dev。

## 模型配置

将 .env.example 复制为 .env.local，仅在本地填写 LLM_BASE_URL、LLM_MODEL、LLM_API_KEY。已有文件不要覆盖。兼容服务必须支持 Chat Completions、流式响应和工具调用。

Phase 02 保留已有本地模型配置，未修改或读取密钥内容。模型 ID 尚未经过提供商实测；页面和健康接口无须密钥即可运行，提交消息时缺少配置返回 HTTP 503。请使用重新生成的密钥，不要把密钥发到聊天或提交 Git。

此应用直接使用服务端 OpenAI 兼容适配器，不需要 Jev 或 AI Gateway 账号。保留的上游示例工具包含天气、GitHub 仓库/PR、加密资产和 Hacker News，只读调用真实公开接口；它们不是 InsightAgent 的 GitHub Issues 分析实现。上游 Gateway Web Search 未注册，其原文件以 .upstream 后缀保留作参考。

## 验证

```powershell
.\Run.ps1 test
.\Run.ps1 type-check
.\Run.ps1 lint
.\Run.ps1 build
.\Run.ps1 test:e2e
```

浏览器测试使用本机 Edge，另起 3003 端口并强制清空测试服务密钥。离线流式 UI 夹具只验证渲染与本地交互，不代表真实模型生成成功。

## 文档

- [产品方向](PRD.md)
- [技术架构](ARCHITECTURE.md)
- [阶段路线图与验收记录](ROADMAP.md)
- [开源复用与变更说明](OPEN_SOURCE.md)
- [原始示例说明](UPSTREAM_README.md)
- [开发规则](AGENTS.md)

修改 .env.local 后需要重启服务。当前只绑定本机地址，未部署公网；可选限流未配置时是关闭的。
