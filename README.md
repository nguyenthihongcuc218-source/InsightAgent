# InsightAgent 2.0

基于 PRD V2.0 的独立 Next.js 应用，复用 Vercel json-render Chat 示例。当前已实现 Phase 03 Agent 配置与受控执行，保留 Phase 02 品牌与三栏工作空间：左侧导航和会话、中间对话及 Agent 执行、右侧动态洞察。反馈分析业务仍待开发。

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

Phase 03 使用用户在本地填写的密钥，原模型 ID 返回 model_not_found，经用户选择改为服务模型列表中的 qwen3-coder-flash-2025-07-28。密钥和 Base URL 不变。页面和健康接口无需密钥，提交消息时缺少配置返回 HTTP 503。不要把密钥发到聊天或提交 Git。

此应用直接使用服务端 OpenAI 兼容适配器，不需要 Jev 或 AI Gateway 账号。Phase 03 仅注册 GitHub 仓库与 PR 只读工具；上游天气、加密资产和 Hacker News 源文件保留但不启用。这些工具不是 GitHub Issues 分析实现。上游 Gateway Web Search 未注册，其原文件以 .upstream 后缀保留作参考。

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

## Agent 参数与真实联调

可在本地服务端配置 AGENT_MAX_STEPS（2–8，默认 5）、AGENT_MAX_OUTPUT_TOKENS（256–8192，默认 4096）、AGENT_TIMEOUT_MS（1000–55000，默认 55000）。最后一轮禁用工具并总结；不自动重试提供商调用。参数无效时拒绝执行，不静默回退。修改环境变量后重启。

运行 `.\Run.ps1 test:model` 会显式调用真实模型与 GitHub，可能产生模型费用；验证流式文本、工具结果与 Catalog 规格，统计及公开结果保存在被忽略的 .runtime。它不属于普通 test/test:e2e。工具限流、模型权限、余额等失败均会使验收失败，不算通过。

`/api/agent` 只返回配置是否完整、执行上限和工具名称，不返回密钥、Base URL 或模型 ID；配置就绪不等于已联网验证。执行面板展示每次请求的真实状态，部分工具失败和截断不会显示为完整成功。

匿名 GitHub 额度不足时可在 .env.local 本地配置 GITHUB_TOKEN；它仅用于服务端固定 GitHub API 的只读调用，不传给模型或客户端。不要在聊天发送 Token。UI 在服务端校验通过后显示，文字与工具事件实时流式；无效 UI 会被拦截并提示部分完成。
