# InsightAgent 2.0

InsightAgent 帮助产品经理从公开 GitHub Issues 和评论中发现值得跟进的问题。输入仓库名和研究目标，工作台会展示反馈主题、产品机会和原始证据。你可以逐项核对原文、调整优先级，再导出供团队讨论的 Markdown 报告。

[浏览产品展示页与真实案例](https://nguyenthihongcuc218-source.github.io/InsightAgent/)

## 运行效果

![InsightAgent 桌面工作台，左侧为研究导航，中间为研究输入和 Agent 执行面板，右侧为动态洞察](docs/images/workspace.png)

在中间输入「分析 langgenius/dify 最近更新的 4 个公开 Issue，每个最多读取 1 条评论，生成洞察报告」。执行面板会显示采集和分析进度，生成的报告在右侧打开。

![重开 langgenius/dify 报告后的洞察区，展示反馈主题、机会优先级与原始 GitHub 证据](docs/images/report-review.png)

第二张图来自本地工作台重开的历史研究样本，包含 4 个 Issue 和 4 条评论。点击「核对证据」可查看原文节选并跳转 GitHub。另一次发布验收的导出件包含人工确认、驳回、机会排序和来源链接。[查看 Markdown 报告示例](release-evidence/deb9018-online-report.md)

## 本地运行

使用 Node.js 24 和 pnpm 11.1.3，在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地工作台](http://127.0.0.1:3002)。浏览页面无需凭据。要发起真实研究，首次运行时将 `.env.example` 复制为 `.env.local`，填写下表中的服务端参数后重启。若文件已存在，直接编辑即可。

| 服务端变量 | 用途 |
| --- | --- |
| `LLM_BASE_URL` | OpenAI 兼容服务的 API 根地址，服务需支持流式 Chat Completions 和工具调用 |
| `LLM_MODEL` | 该服务已向你的账号开放的模型 ID |
| `LLM_API_KEY` | 模型服务密钥 |
| `GITHUB_TOKEN` | 可选。提高公开 GitHub 数据读取额度，匿名读取也受 GitHub 限流约束 |

Windows 用户也可使用仓库的 PowerShell 启动脚本。首次安装本地工具后，即可使用 `.\Run.ps1 dev` 启动。

```powershell
npm install --prefix .tools --no-save node@24 pnpm@11.1.3
.\Run.ps1 install
.\Run.ps1 dev
```

### 一键重启本地生产版（Windows）

在项目目录运行：

```powershell
.\Run.ps1 restart
```

命令会停止本项目在 3002 端口运行的服务，执行生产构建，然后在后台启动新版本。看到 `Ready at http://127.0.0.1:3002` 后即可刷新工作台，也可以关闭终端。启动日志位于 `.runtime/restart-*.log`。

端口空闲时可直接用这条命令首次构建并启动。如果 3002 被其他程序占用，或无法从启动路径确认进程属于本项目，命令会提示并退出。此时可在该服务原来的终端按 Ctrl+C 停止它，再运行重启命令。构建失败时服务保持停止，修复终端中报告的错误后，再次执行同一命令即可。

## 从反馈到报告

1. **发起研究。** 在工作台输入公开仓库及采样要求，或选择「生成反馈洞察报告」。Agent 通过只读 MCP 采集数据，报告会注明样本范围及截断情况。
2. **核对机会。** 在反馈主题下展开 Issue 或评论，将 AI 归纳与原文对照，再确认或驳回机会。用「上移」「下移」调整优先级，驳回项退出排序。
3. **保存与重开。** 点击「保存报告」创建独立版本。刷新页面后，从左侧「已保存报告」重新打开。存档只保存在当前浏览器、当前站点，清理站点数据会删除存档。
4. **导出。** 点击「导出 Markdown」下载当前报告，文件保留审核决定、机会顺序，以及可点击的 Issue 和评论链接。

## 验证与开发

```sh
pnpm test
pnpm type-check
pnpm lint
pnpm build
pnpm test:e2e
```

端到端测试使用 Microsoft Edge 和本机 3003 端口。常规测试在离线数据上运行。需要验证真实服务时，可分别运行 `pnpm test:model`、`pnpm test:github`、`pnpm test:skills`，这些命令使用本地凭据并可能产生模型费用。服务存活状态可通过 [健康接口](http://127.0.0.1:3002/api/health) 查看。

| 目录 | 内容 |
| --- | --- |
| `app/`、`components/` | 页面、API 路由和三栏工作台 |
| `lib/github/`、`lib/mcp/`、`lib/tools/` | 公开 GitHub 数据采集、只读 MCP 和 Agent 工具 |
| `lib/skills/`、`lib/render/` | 反馈分析、机会识别、报告生成和组件渲染 |
| `scripts/`、`tests/` | 联调脚本、单元测试和浏览器测试 |
| `release-evidence/`、`docs/images/` | 发布验收记录、导出样本和 README 截图 |

产品与开发文档：[产品方向](PRD.md) · [架构与 MCP 接入](ARCHITECTURE.md) · [路线图](ROADMAP.md) · [MVP 验收记录](RELEASE_ACCEPTANCE.md) · [开发规则](AGENTS.md)

本项目基于 Vercel json-render 的 Chat 示例开发，沿用 Apache-2.0 许可证。[开源来源与变更](OPEN_SOURCE.md) · [许可证](LICENSE) · [上游 README](UPSTREAM_README.md)
