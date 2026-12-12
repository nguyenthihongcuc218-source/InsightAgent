# InsightAgent 2.0 开发规则

本项目基于 json-render Chat 示例独立提取。上游原始规则保留在 UPSTREAM_AGENTS.md，原说明保留在 UPSTREAM_README.md。

- 每次实质修改前说明目标、文件和预期结果；更新相关测试，验证通过后创建 Git commit。
- 当前推进 Phase 08。保存版本须包含已校验的报告和对应的审核状态，导出顺序与界面一致。人工决定仅来自当前报告中的用户操作，必须保留原始证据和 AI 分析。业务卡片只由已校验的研究结果生成。反馈分类必须覆盖实际样本，机会假设必须引用已有主题。报告数量和原始来源由服务端计算。
- 保留 Apache-2.0 LICENSE、来源提交及修改记录，不将上游能力描述为原创。
- 使用 Node.js 24、pnpm 11，依赖变更前检查 npm 版本和兼容性。以官方示例兼容组合为起点，不批量升级到最新版。
- 本独立 Windows 应用使用 Next.js 直接启动，端口 3002；不采用上游 monorepo 的全局 portless、内部 workspace 包及文档站目录约定。
- 模型配置仅在服务端读取，密钥不得写入源码、聊天、测试快照、日志或 NEXT_PUBLIC_ 变量。测试仅使用虚构凭据。
- 使用 pnpm test、pnpm type-check、pnpm lint、pnpm build、pnpm test:e2e 验证。离线流式夹具通过不代表真实模型可用。
- 文档位于本项目根目录。保留事实、AI 推断和模拟测试数据的区别。

- 真实模型验收通过显式 test:model、test:github 或 test:skills 运行；普通自动化测试使用离线模型。禁止把离线夹具或 GitHub 限流后的响应记作真实数据验收成功。
- 模型错误必须在进入 SDK 默认日志前脱敏；禁止记录提供商原始响应、请求头和私有推理。

- MCP 使用官方 SDK，工具白名单仅允许公开数据读取；readOnlyHint 是描述，实际只读还必须由固定 GET 请求与工具注册白名单保证。不得把应用内 MCP 描述为 GitHub 官方托管 MCP。
- 采集结果必须保留分页、筛选、截断、来源和采集时间；Issues 必须排除 PR，评论必须验证 Issue 类型。不得把分页样本说成全量反馈。
