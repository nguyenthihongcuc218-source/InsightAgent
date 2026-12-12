import {test,expect} from "@playwright/test";
import {generateReport} from "../../lib/skills/report";

test("review, rank and restore opportunities independently in each report version",async({page})=>{
  const spec=generateReport({repository:"fixture/review",fetchedAt:"2026-01-01T00:00:00Z",scanned:2,excludedPRs:0,more:false,
    scope:{state:"all",labels:[],since:null,sort:"updated",direction:"desc",issueLimit:2,commentsPerIssue:0},
    rows:[1,2].map(i=>({id:"github:issue:"+i,issue:i,source:"https://github.com/fixture/review/issues/"+i,text:"Evidence "+i,truncated:false}))},
    [1,2].map(i=>({title:"Theme "+i,category:"功能需求" as const,finding:"Fixture",evidence:[i]})),
    [1,2].map(topic=>({topic,proposal:"Shared proposal",validation:"Fixture validation"})));
  let calls=0;
  await page.route("**/api/generate",route=>{
    const events=[{type:"start",messageId:"review-"+(++calls)},{type:"data-spec",data:{type:"flat",spec}},{type:"finish"}];
    return route.fulfill({contentType:"text/event-stream",headers:{"x-vercel-ai-ui-message-stream":"v1"},
      body:events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join("")+"data: [DONE]\n\n"});
  });
  await page.goto("/");
  await expect(page.getByRole("button",{name:"Toggle theme"}).first()).toBeVisible();
  const input=page.getByRole("textbox",{name:"研究目标"});
  const panel=page.getByRole("region",{name:"动态洞察工作区"});
  const one=panel.getByRole("article",{name:"Theme 1"});
  const two=panel.getByRole("article",{name:"Theme 2"});
  await input.fill("审核测试");
  await input.press("Enter");
  await one.getByRole("button",{name:"核对证据"}).click();
  await expect(one.getByRole("link")).toHaveAttribute("href","https://github.com/fixture/review/issues/1");
  await one.getByRole("button",{name:"确认机会"}).click();
  await two.getByRole("button",{name:"上移"}).click();
  await expect(panel.getByRole("article").first()).toHaveAccessibleName("Theme 2");
  await expect(one).toContainText("已确认 · 优先级 2");
  await two.getByRole("button",{name:"驳回机会"}).click();
  await expect(two).toContainText("已驳回 · 不参与排序");
  await expect(two.getByRole("button",{name:"上移"})).toBeDisabled();
  await expect(one).toContainText("已确认 · 优先级 1");
  await expect(panel).toContainText("已审核 2/2");
  await page.getByRole("tab",{name:"工具结果"}).click();
  await page.getByRole("tab",{name:"洞察报告",exact:true}).click();
  await input.fill("另一个版本");
  await input.press("Enter");
  await expect(panel.getByLabel("选择洞察版本")).toHaveValue("review-2");
  await expect(one).toContainText("待审核 · 优先级 1");
  await panel.getByLabel("选择洞察版本").selectOption("review-1");
  await expect(one).toContainText("已确认 · 优先级 1");
  await two.getByRole("button",{name:"撤回决定"}).click();
  await expect(two).toContainText("待审核 · 优先级 1");
  await two.getByRole("button",{name:"下移"}).click();
  await expect(panel.getByRole("article").first()).toHaveAccessibleName("Theme 1");
  await page.getByRole("button",{name:"新建研究"}).first().click();
  await input.fill("独立会话");
  await input.press("Enter");
  await expect(one).toContainText("待审核 · 优先级 1");
  await page.getByRole("button",{name:"审核测试",exact:true}).first().click();
  await expect(one).toContainText("已确认 · 优先级 1");
  expect(calls).toBe(3);
});
