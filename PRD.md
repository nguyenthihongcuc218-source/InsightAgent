# InsightAgent 产品方向

依据用户提供的 PRD V2.0。产品面向 AI 产品经理、产品经理和独立开发者，从 GitHub 公开反馈中识别共性问题与产品机会，输出可交互、可追溯、可审核的洞察报告。

## MVP 闭环

自然语言目标与仓库地址 → 只读获取 Issues、评论、标签和时间 → Feedback Analysis Skill 清洗与分类 → Opportunity Analysis Skill 识别机会 → Report Generation Skill 输出分析结果、证据 ID 和 UI Schema → json-render 渲染 → 人工审核和优先级调整 → 保存及 Markdown 导出。

## 界面与业务边界

正式界面为左侧导航、中间对话和执行过程、右侧动态洞察。Phase 01 建立可运行基础，Phase 02 已完成三栏界面，Phase 03 已接入受控 Agent 执行与真实模型联调。

预期组件包括 MetricCard、BarChart、TrendChart、FeedbackTable、OpportunityCard、PriorityMatrix、EvidenceCard 和 FilterControl。它们是后续业务 Catalog，不将原示例组件视为已完成这些业务能力。

只使用公开数据和只读工具。区分原始事实、模型推断和测试夹具；所有结论应有证据关联。API 密钥仅保存在服务端配置。暂不开发账号权限、复杂多 Agent、独立评测平台、全渠道采集或商业化系统。

## 验收原则

完成真实反馈到审核、保存和导出的业务闭环才算 MVP 完成。Phase 01 的安装、构建和离线测试不替代真实模型和 GitHub 业务验收。模型、Skills、工具和 UI 保持解耦。后续需明确本地持久化与 Vercel 执行环境的兼容方案。

## Phase 02 交付范围

InsightAgent 品牌、三栏工作区、本次页面内多会话切换、流式对话、真实工具执行记录、右侧交互洞察及版本切换已实现。移动端以页签切换对话与洞察，导航在窄屏收起。报告为空时仅显示引导，不显示模拟业务数据。

会话未持久化；Skills 面板仅说明规划。GitHub Issues/MCP、反馈分析、证据关联、审核、优先级及导出仍属后续阶段。

## Phase 03 交付范围

使用本地 OpenAI 兼容服务真实联调。Agent 聚焦 GitHub 公开信息，支持必要澄清、只读工具往返、真实来源总结和动态 UI。提供受限的服务端执行参数，界面区分完成、部分完成、上限截断、失败、取消和超时。未实现反馈分类、机会分析 Skills 或持久化工作流。

## Phase 04 交付范围

支持公开仓库 Issues、Issue 评论和标签的有界采集与只读 MCP 接入。用户可按状态、更新时间、标签和排序指定范围，并继续请求后续页。工具结果呈现来源、正文、截断和分页信息，明确排除 PR。当前是数据获取能力，反馈分析 Skills、业务聚类和机会识别仍待 Phase 05。
