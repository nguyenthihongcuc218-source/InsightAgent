import {readFile} from "node:fs/promises";
import {test,expect} from "@playwright/test";
import {generateReport} from "../../lib/skills/report";

test("review and rank, save, reload, reopen, download the same decisions and sources",async({page})=>{
  const ids=[1,2,3];
  const spec=generateReport({repository:"fixture/archive",fetchedAt:"2026-01-01T00:00:00Z",scanned:3,excludedPRs:0,more:false,
    scope:{state:"all",labels:[],since:null,sort:"updated",direction:"desc",issueLimit:3,commentsPerIssue:1},
    rows:[...ids.map(i=>({id:"github:issue:"+i,issue:i,source:"https://github.com/fixture/archive/issues/"+i,text:"Evidence "+i,truncated:false})),
      {id:"github:comment:77",issue:3,source:"https://github.com/fixture/archive/issues/3#issuecomment-77",text:"Comment sample",truncated:true}]},
    ids.map(i=>({title:"Topic "+i,category:"功能需求",finding:"Observation "+i,evidence:i===3?[3,4]:[i]})),
    ids.map(topic=>({topic,proposal:"Proposal "+topic,validation:"Validate "+topic})));
  let requests=0;
  await page.route("**/api/generate",route=>{
    requests++;
    const events=[{type:"start",messageId:"report-source"},{type:"data-spec",data:{type:"flat",spec}},{type:"finish"}];
    return route.fulfill({contentType:"text/event-stream",headers:{"x-vercel-ai-ui-message-stream":"v1"},
      body:events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join("")+"data: [DONE]\n\n"});
  });
  await page.goto("/");
  await expect(page.getByRole("button",{name:"Toggle theme"}).first()).toBeVisible();
  const input=page.getByRole("textbox",{name:"研究目标"});
  await input.fill("Archive fixture");
  await input.press("Enter");
  const panel=page.getByRole("region",{name:"动态洞察工作区"});
  const topic=(id:number)=>panel.getByRole("article",{name:"Topic "+id});
  await topic(1).getByRole("button",{name:"驳回机会"}).click();
  await topic(3).getByRole("button",{name:"上移"}).click();
  await topic(3).getByRole("button",{name:"确认机会"}).click();
  await panel.getByRole("button",{name:"保存报告",exact:true}).click();
  await expect(panel.getByRole("button",{name:"已保存到此浏览器"})).toBeDisabled();
  await page.reload();
  await page.getByRole("button",{name:"已保存报告",exact:true}).click();
  await page.getByRole("dialog",{name:"已保存报告"}).getByRole("button",{name:/fixture\/archive/}).click();
  await expect(panel.getByRole("article").first()).toHaveAccessibleName("Topic 3");
  await expect(topic(3)).toContainText("已确认 · 优先级 1");
  await expect(topic(2)).toContainText("待审核 · 优先级 2");
  await expect(topic(1)).toContainText("已驳回 · 不参与排序");
  await topic(3).getByRole("button",{name:"核对证据"}).click();
  await expect(topic(3).getByRole("link",{name:/评论/})).toHaveAttribute("href","https://github.com/fixture/archive/issues/3#issuecomment-77");
  const downloading=page.waitForEvent("download");
  await panel.getByRole("button",{name:"导出 Markdown"}).click();
  const file=await downloading;
  expect(file.suggestedFilename()).toMatch(/\.md$/);
  const markdown=await readFile((await file.path())!,"utf8");
  const sections=markdown.split(/^## /m).slice(1);
  expect(sections.map(s=>s.split("\n")[0])).toEqual(["Topic 3","Topic 2","Topic 1"]);
  for(const [i,expected] of ["已确认 · 优先级 1","待审核 · 优先级 2","已驳回 · 不参与排序"].entries()){
    expect(sections[i]).toContain(expected);
    expect(sections[i]).toContain("https://github.com/fixture/archive/issues/"+[3,2,1][i]);
  }
  expect(sections[0]).toContain("https://github.com/fixture/archive/issues/3#issuecomment-77");
  expect(requests).toBe(1);
});
