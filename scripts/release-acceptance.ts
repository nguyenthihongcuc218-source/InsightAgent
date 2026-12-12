import {chromium,expect} from "@playwright/test";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {releaseTarget,protectedResponse} from "./release-target";

const local=process.argv.includes("--local");
const tunnel=process.argv.includes("--dev-tunnel");
const site=releaseTarget(process.argv[2]??"",local,tunnel);
const mode=local?"local":tunnel?"dev-tunnel":"preview";
const dir=".runtime/release-"+mode+"/"+new Date().toISOString().replaceAll(":","-");
await mkdir(dir,{recursive:true});
const checks:string[]=[];
const record={origin:site.origin,mode,baseline:"deb9018",started:new Date().toISOString(),checks};
let step="access";
const browser=await chromium.launch({channel:"msedge",headless:true});
try{
  const context=await browser.newContext({viewport:{width:1536,height:1000}});
  if(!local){
    for(const path of ["/","/api/health","/api/generate"]){
      const res=await fetch(new URL(path,site),{method:path.endsWith("generate")?"POST":"GET",redirect:"manual",signal:AbortSignal.timeout(12000)});
      if(!protectedResponse(res.status,res.headers.get("location"),tunnel))throw Error("Anonymous request not denied");
      checks.push("Anonymous "+path+" denied: "+res.status);
    }
  }
  if(tunnel){
    if(process.env.MVP_TUNNEL_ORIGIN!==site.origin || !process.env.MVP_TUNNEL_CONNECT) throw Error("Missing host-bound connect grant");
    step="private-session";
    const session=await fetch(site.origin+"/api/health",{redirect:"manual",signal:AbortSignal.timeout(15000),headers:{"X-Tunnel-Authorization":"tunnel "+process.env.MVP_TUNNEL_CONNECT}});
    expect(session.status).toBe(200);expect(await session.json()).toMatchObject({app:"insightagent-v2"});
    const name=".Tunnels.Relay.WebForwarding.Cookies";
    const pair=session.headers.getSetCookie().map(c=>c.split(";")[0]!).find(c=>c.startsWith(name+"="));
    if(!pair)throw Error("Missing relay session");
    await context.addCookies([{url:site.origin,name,value:pair.slice(name.length+1),secure:true,httpOnly:true,sameSite:"Lax"}]);
  } else if(!local){
    const secret=process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    if(!secret)throw Error("Configure preview automation access locally");
    const handshake=await context.request.get(site.href,{headers:{"x-vercel-protection-bypass":secret,"x-vercel-set-bypass-cookie":"true"},maxRedirects:0});
    if(![302,303,307,308].includes(handshake.status()))throw Error("Protection did not establish a browser session");
    await handshake.dispose();
  }
  step="browser-health";
  const page=await context.newPage();
  const health=await page.goto(site.origin+"/api/health",{timeout:30000});
  expect(health?.status()).toBe(200);
  if(tunnel && health?.headers()["content-type"]?.includes("text/html")){
    expect(new URL(page.url()).origin).toBe(site.origin);
    await expect(page.locator("body")).toContainText(site.hostname);
    const proceed=page.getByText(/^(继续|Continue)$/i,{exact:true});
    await Promise.all([page.waitForNavigation(),proceed.click()]);
    checks.push("Confirmed first-visit notice for the verified tunnel hostname");
  }
  const appHealth=await page.evaluate(async()=>{const r=await fetch("/api/health",{redirect:"error"});return r.ok?await r.json():null;});
  expect(appHealth).toMatchObject({app:"insightagent-v2",status:"ok"});
  step="workspace-load";
  await page.goto(site.href);
  await page.getByRole("button",{name:"Toggle theme"}).first().waitFor();
  await page.getByRole("button",{name:"生成反馈洞察报告"}).click();
  step="real-research";
  await page.getByRole("button",{name:"发送研究任务"}).click();
  const panel=page.getByRole("region",{name:"动态洞察工作区"});
  const cards=panel.locator("article").filter({has:page.locator(".opportunity-card")});
  const issue=page.locator(".request-error");
  const outcome=()=>Promise.race([panel.locator(".feedback-theme").first().waitFor({timeout:70000}).then(()=>"report"),issue.waitFor({timeout:70000}).then(()=>"error")]);
  if(await outcome()==="error"){
    checks.push("First live attempt showed a request error; operator retry used");
    await page.getByRole("button",{name:"重试请求"}).click();
    await expect(issue).toHaveCount(0);
    if(await outcome()==="error")throw Error("Live retry failed");
  }
  if(await cards.count()<2){step="insufficient-real-opportunities-for-ranking";throw Error("Sample produced fewer than two opportunities");}
  checks.push("Live research produced at least two reviewable opportunities");
  step="review-save";
  const titles=await cards.locator("h3").allTextContents();
  const card=(i:number)=>panel.getByRole("article",{name:titles[i]!,exact:true});
  await card(1).getByRole("button",{name:"核对证据"}).click();
  await card(1).getByRole("button",{name:"上移"}).click();
  await card(1).getByRole("button",{name:"确认机会"}).click();
  await card(0).getByRole("button",{name:"驳回机会"}).click();
  const contents=async()=>({titles:await panel.locator(".feedback-theme h3").allTextContents(),
    states:await panel.locator(".review-controls>strong").allTextContents(),
    sources:await panel.locator(".source-card a").evaluateAll(a=>a.map(el=>(el as HTMLAnchorElement).href))});
  const before=await contents();
  expect(before.sources.length).toBeGreaterThan(0);
  expect(before.sources.every(url=>/^https:\/\/github\.com\/langgenius\/dify\/issues\/\d+(#issuecomment-\d+)?$/.test(url))).toBe(true);
  await panel.getByRole("button",{name:"保存报告",exact:true}).click();
  await expect(panel.getByRole("button",{name:"已保存到此浏览器"})).toBeDisabled();
  const reopen=async()=>{
    await page.reload();
    await page.getByRole("button",{name:"已保存报告",exact:true}).click();
    await page.getByRole("dialog",{name:"已保存报告"}).getByRole("button",{name:/langgenius\/dify/}).click();
    await expect(card(1)).toContainText("已确认 · 优先级 1");
    expect(await contents()).toEqual(before);
  };
  step="reopen-export";
  await reopen();
  const download=page.waitForEvent("download");
  await panel.getByRole("button",{name:"导出 Markdown"}).click();
  await (await download).saveAs(dir+"/report.md");
  const md=await readFile(dir+"/report.md","utf8");
  expect([...md.matchAll(/\]\((https:\/\/github\.com\/[^)]+)\)/g)].map(m=>m[1])).toEqual(before.sources);
  expect([...md.matchAll(/^## (.+)$/gm)].map(m=>m[1]!.replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))))).toEqual(before.titles);
  expect([...md.matchAll(/^人工审核：(.+)$/gm)].map(m=>m[1])).toEqual(before.states);
  checks.push("Saved, reloaded, reopened and verified downloaded Markdown: "+before.titles.length+" themes, "+before.states.length+" opportunities, "+before.sources.length+" source URLs");
  step="controlled-failures";
  const route=site.origin+"/api/generate";
  const errors=[["feedback_coverage","证据编号"],["github_rate_limit","GitHub"],["timeout","超时"]] as const;
  let injected=0;
  await page.route(route,async r=>{
    const pair=errors[injected++];
    if(!pair)return r.fallback();
    const events=[{type:"start",messageId:"controlled-"+injected},{type:"error",errorText:"["+pair[0]+"] controlled acceptance failure"},{type:"finish"}];
    await r.fulfill({contentType:"text/event-stream",headers:{"x-vercel-ai-ui-message-stream":"v1"},body:events.map(e=>"data: "+JSON.stringify(e)+"\n\n").join("")+"data: [DONE]\n\n"});
  });
  await page.getByRole("textbox",{name:"研究目标"}).fill("请用一句话介绍产品研究方法。");
  await page.getByRole("button",{name:"发送研究任务"}).click();
  for(const [code,expected] of errors){
    await expect(page.locator(".request-error")).toContainText(expected);
    checks.push("Controlled browser stream error surfaced: "+code);
    if(code==="timeout"){
      await page.unroute(route);
      const response=page.waitForResponse(r=>r.url()===route && r.request().method()==="POST",{timeout:65000});
      await page.getByRole("button",{name:"重试请求"}).click();
      expect((await response).status()).toBe(200);
    }else await page.getByRole("button",{name:"重试请求"}).click();
  }
  step="recover";
  await expect(page.locator(".assistant-message .message-text").last()).not.toHaveText("已打开保存的洞察报告。",{timeout:65000});
  await expect(page.locator(".assistant-message .message-text").last()).toContainText(/\S/);
  await expect(page.getByRole("button",{name:"停止生成"})).toHaveCount(0,{timeout:65000});
  await expect(page.locator(".request-error")).toHaveCount(0);
  await reopen();
  checks.push("Final retry reached the live service; prior saved report remained identical");
  await writeFile(dir+"/result.json",JSON.stringify({...record,success:true,finished:new Date().toISOString()},null,2));
  console.log(JSON.stringify(record));
}catch{
  await writeFile(dir+"/result.json",JSON.stringify({...record,success:false,failedStep:step},null,2));
  console.error("Acceptance stopped at "+step+"; see "+dir+"/result.json");process.exitCode=1;
}finally{await browser.close();}
