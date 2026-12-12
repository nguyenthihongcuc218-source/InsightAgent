import {generateReport} from "../../lib/skills/report";
import {test,expect} from "@playwright/test";

test("study shortcut submits the chosen repository and displays the finished report with evidence",async({page})=>{
  const source="https://github.com/fixture/repo/issues/12";
  const spec={root:"source",elements:{source:{type:"Link",props:{text:"Fixture Issue #12",href:source},children:[]}}};
  const events=[
    {type:"start",messageId:"fixture-report"},
    {type:"tool-input-available",toolCallId:"stage",toolName:"generateInsightReport",dynamic:true,input:{}},
    {type:"tool-output-available",toolCallId:"stage",dynamic:true,output:{sources:[source]}},
    {type:"data-spec",data:{type:"flat",spec}},
    {type:"finish"},
  ];
  await page.route("**/api/generate",async route=>{
    expect(route.request().postData()).toContain("langgenius/dify");
    await route.fulfill({contentType:"text/event-stream",headers:{"x-vercel-ai-ui-message-stream":"v1"},
      body:events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join("")+"data: [DONE]\n\n"});
  });
  await page.goto("/");
  await expect(page.getByRole("button",{name:"Toggle theme"}).first()).toBeVisible();
  await page.getByRole("button",{name:"生成反馈洞察报告"}).click();
  await expect(page.getByRole("textbox",{name:"研究目标"})).toHaveValue(/洞察报告/);
  await page.getByRole("button",{name:"发送研究任务"}).click();
  await expect(page.getByRole("region",{name:"动态洞察工作区"}).getByRole("link",{name:"Fixture Issue #12"})).toHaveAttribute("href",source);
  await expect(page.getByRole("region",{name:"Agent 执行面板"})).toContainText("报告生成");
});

test("topic, opportunity and expandable comment evidence share one report card",async({page})=>{
  const source="https://github.com/fixture/repo/issues/12#issuecomment-22";
  const spec=generateReport({repository:"fixture/repo",fetchedAt:"2026-01-01T00:00:00Z",scanned:2,excludedPRs:0,more:true,
    scope:{state:"all",labels:[],since:null,sort:"updated",direction:"desc",issueLimit:1,commentsPerIssue:1},
    rows:[{id:"github:issue:11",issue:12,source:source.split("#")[0]!,text:"Fixture issue",truncated:false},
      {id:"github:comment:22",issue:12,source,text:"<script>fixture</script>",truncated:true}]},
    [{title:"Fixture theme",category:"功能需求",finding:"Fixture observation",evidence:[1,2]}],
    [{topic:1,proposal:"Fixture proposal",validation:"Fixture validation"}]);
  const events=[{type:"start",messageId:"research"},{type:"data-spec",data:{type:"flat",spec}},{type:"finish"}];
  await page.route("**/api/generate",route=>route.fulfill({contentType:"text/event-stream",headers:{"x-vercel-ai-ui-message-stream":"v1"},body:events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join("")+"data: [DONE]\n\n"}));
  await page.goto("/");
  await expect(page.getByRole("button",{name:"Toggle theme"}).first()).toBeVisible();
  await page.getByRole("button",{name:"生成反馈洞察报告"}).click();
  await page.getByRole("button",{name:"发送研究任务"}).click();
  const card=page.getByRole("region",{name:"动态洞察工作区"}).getByRole("article",{name:"Fixture theme"});
  await expect(card.getByRole("region",{name:"产品机会"})).toContainText("Fixture validation");
  await expect(card).toContainText("1 个 Issue · 2 条证据");
  await card.getByText("原始证据 · 评论 #12").click();
  await expect(card.locator("details[open] blockquote")).toHaveText("<script>fixture</script>");
  await expect(card.locator("details[open]").getByRole("link")).toHaveAttribute("href",source);
  await expect(card.locator("details[open]")).toContainText("仅展示节选");
});
