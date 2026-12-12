# InsightAgent MVP 发布验收 · deb9018

截至 2026-12-12，本地发布预演通过。Vercel 预览地址、部署 ID、匿名访问保护和云端完整研究尚待验证。

| 项目 | 本次记录 |
| --- | --- |
| 应用基线 | `deb901823f318302a38bbd846ee0fcc4cf6f828b` |
| 部署输入 | 由 `git archive deb9018` 导出 111 个已跟踪文件。Git tree 为 `7867bd5131ac6d5b7b335b34e769cd1c7394d57a`。已检查不含本机 .env.local、.tools、.runtime、.git、.vercel 或 node_modules。 |
| 已运行环境 | Windows 本机生产服务，http://127.0.0.1:3002 ，浏览器使用隔离的 Edge 会话。 |
| 基线回归与发布检查 | 54 项单元测试、17 项端到端测试、类型检查、Lint 与本地生产构建通过。 |

## 真实研究与下载

最终预演时间为北京时间 2026-12-12 14:51:25 至 14:52:04。浏览器通过正常工作台入口向真实服务提交 langgenius/dify 研究。首页扫描 20 条记录，排除 15 个 PR，本次样本为 4 个 Issue 与 4 条评论，得到 4 个反馈主题与 4 项机会。

在隔离会话中展开证据，上移一项机会，确认该项并驳回另一项。保存后刷新并从「已保存报告」打开。浏览器逐项比对主题顺序、审核状态、优先级和 8 条来源链接，再读取下载的 Markdown 比对这三组值。入库的 Markdown 仅清理行末空格；原始下载件保留在本机该次运行的 .runtime 目录。确认与驳回是测试人员的验收操作，不代表产品负责人的正式决策。

- [浏览器实际下载的本地预演报告](release-evidence/deb9018-local-report.md)
- [最终预演机器记录](release-evidence/deb9018-local-checks.json)

## 异常恢复

在已保存报告的浏览器会话中，拦截后续生成请求并依次注入证据覆盖失败、GitHub 限流、超时三种受控错误流。每种错误均显示相应原因及重试入口。最后撤销拦截并点击重试，真实服务返回 HTTP 200，生成回复，错误状态清除。再次刷新打开原报告后，审核与证据完全一致。实际服务端的覆盖校验、GitHub 错误映射和超时终止另由单元测试验证。没有刻意耗尽线上 GitHub 配额。

试跑期间另有一次在真实研究阶段未达到验收条件，当次没有记录更细原因。本验收是成功路径与故障恢复的功能验证，尚未测定成功率。

## 本机登录准备

系统 npm 缓存位于不可写的 Program Files 目录。已使用项目内 .runtime/npm-cache 安装 Vercel CLI 69.1.0 到 .runtime/vercel-cli。在当前项目的 cmd 中可执行 `.runtime\vercel-cli\node_modules\.bin\vercel.cmd login`。该目录被 Git 忽略，无需管理员权限。

## 受限预览的放行条件

1. 用 Vercel 账号绑定目标项目，Preview 环境配置服务端模型参数与 GitHub Token。对目标项目启用覆盖预览的 Vercel Authentication。
2. 使用上述干净的基线目录部署到 Preview，记录 Vercel 返回的唯一部署地址与标识。发布测试脚本、验收记录和本地凭据均不作为基线部署输入。
3. 在本地进程环境提供目标项目的 `VERCEL_AUTOMATION_BYPASS_SECRET`。从仓库运行 `node --import tsx scripts/release-acceptance.ts <预览部署根地址>`。脚本先以匿名身份检查首页、健康接口及生成接口，再用官方授权流程建立浏览器会话。凭据不写入报告。
4. 在同一预览域名完成真实研究、持久化、Markdown 下载和异常恢复。只有在这些检查实际通过后，才记录线上通过及对应下载文件。目前随附的下载物均为本地预演。

本地复验使用 `node --import tsx scripts/release-acceptance.ts http://127.0.0.1:3002 --local`。每次运行产物位于 .runtime 下相应的独立时间目录。
