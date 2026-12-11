# InsightAgent 2.0 开发规则

本项目基于 json-render Chat 示例独立提取。上游原始规则保留在 UPSTREAM_AGENTS.md，原说明保留在 UPSTREAM_README.md。

- 每次实质修改前说明目标、文件和预期结果；更新相关测试，验证通过后创建 Git commit。
- 当前推进 PRD V2.0 的 Phase 02：品牌与三栏工作空间。反馈分析 Skills、GitHub Issues、MCP 和业务持久化属于后续阶段；界面不得把规划预览或测试夹具表述为已完成的真实分析。
- 保留 Apache-2.0 LICENSE、来源提交及修改记录，不将上游能力描述为原创。
- 使用 Node.js 24、pnpm 11，依赖变更前检查 npm 版本和兼容性。以官方示例兼容组合为起点，不批量升级到最新版。
- 本独立 Windows 应用使用 Next.js 直接启动，端口 3002；不采用上游 monorepo 的全局 portless、内部 workspace 包及文档站目录约定。
- 模型配置仅在服务端读取，密钥不得写入源码、聊天、测试快照、日志或 NEXT_PUBLIC_ 变量。测试仅使用虚构凭据。
- 使用 pnpm test、pnpm type-check、pnpm lint、pnpm build、pnpm test:e2e 验证。离线流式夹具通过不代表真实模型可用。
- 文档位于本项目根目录。保留事实、AI 推断和模拟测试数据的区别。
