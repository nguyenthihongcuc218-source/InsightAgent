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
