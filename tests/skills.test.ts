import {AgentFailure} from "../lib/agent-errors";
import {validateInsight} from '../lib/validated-spec';
import {evidenceProps} from '../lib/render/insight-catalog';
import {test} from "node:test";
import assert from "node:assert/strict";
import {analyzeFeedback} from "../lib/skills/feedback";
import {identifyOpportunities} from "../lib/skills/opportunity";
import {generateReport} from "../lib/skills/report";
import {scopeSchema,type Sample} from "../lib/skills/sample";
import {studyRequest} from "../lib/skills/run";

const sample:Sample={repository:"fixture/repo",fetchedAt:"2026-01-01T00:00:00Z",scope:scopeSchema.parse({issueLimit:3,commentsPerIssue:1}),scanned:3,excludedPRs:1,more:true,
  rows:[{id:"github:issue:1",issue:7,source:"https://github.com/fixture/repo/issues/7",text:"A fixture",truncated:false},
    {id:"github:comment:22",issue:7,source:"https://github.com/fixture/repo/issues/7#issuecomment-22",text:"Same issue discussion",truncated:true}]};
const topic={title:"Fixture",category:"缺陷" as const,finding:"Fixture finding",evidence:[1,2]};
test("feedback analysis rejects missing, duplicated and unknown evidence indices",async()=>{
  for(const evidence of [[1],[2,2],[1,3],[0,1]]) {
    let calls=0;
    await assert.rejects(analyzeFeedback(sample,"test",async()=>{calls++;return {topics:[{...topic,evidence}]};}),/feedback_(coverage|format)/);
    assert.equal(calls,2);
  }
});
test("opportunities resolve only to unique existing topics and may be empty",async()=>{
  for(const topics of [[2],[1,1]]) await assert.rejects(identifyOpportunities([topic],async()=>({
    opportunities:topics.map(topic=>({topic,proposal:"Test",validation:"Test"}))})),/skill_output/);
  assert.deepEqual(await identifyOpportunities([topic],async()=>({opportunities:[]})),[]);
});
test("report binds links to MCP rows and counts issue threads independently of comments",async()=>{
  const topics=await analyzeFeedback(sample,"test",async()=>({topics:[topic]}));
  const report=generateReport(sample,topics,[]);
  const elements=Object.values(report.elements);
  assert.deepEqual(elements.filter(el=>el.type==="EvidenceCard").map(el=>el.props.sourceUrl),sample.rows.map(r=>r.source));
  assert.ok(elements.some(el=>String(el.props.content).includes("1 个 Issue、1 条评论")));
  assert.ok(elements.some(el=>el.props.truncated===true));
});
test("explicit single repository research routes to Skills; collection and comparisons retain Agent behavior",()=>{
  assert.equal(studyRequest("分析 https://github.com/foo/bar 的反馈，生成洞察报告")?.repository,"foo/bar");
  assert.equal(studyRequest("采集 foo/bar 最近 3 条 Issues"),null);
  assert.equal(studyRequest("分析 foo/bar 和 foo/other 的反馈"),null);
});

test("theme contains only its opportunity and traceable evidence",()=>{
  const topics=[{...topic,evidence:[1]},{...topic,title:"Second",evidence:[2]}];
  const spec=generateReport(sample,topics,[{topic:2,proposal:"Test proposal",validation:"Test validation"}]);
  const themes=Object.values(spec.elements).filter(el=>el.type==="FeedbackTheme");
  const children=themes.map(theme=>theme.children!.map(id=>spec.elements[id]!));
  assert.deepEqual(children.map(group=>group.map(el=>el.type)),[["EvidenceCard"],["OpportunityCard","EvidenceCard"]]);
  assert.equal(children[1]![1]!.props.excerpt,sample.rows[1]!.text);
  assert.equal(themes[0]!.props.evidenceCount,1);
  assert.equal(validateInsight(spec),null,"generic model output cannot mint research cards");
});

test("evidence schema rejects substituted origins, issue numbers, comment anchors and paths",()=>{
  const props={repository:"fixture/repo",evidenceId:"github:comment:22",issueNumber:7,excerpt:"test",truncated:false,sourceUrl:sample.rows[1]!.source};
  assert.ok(evidenceProps.safeParse(props).success);
  for(const sourceUrl of ["javascript:alert(1)",props.sourceUrl.replace("github.com","elsewhere.test"),props.sourceUrl.replace("/7#","/8#"),props.sourceUrl.replace("-22","-23"),sample.rows[0]!.source]){
    assert.equal(evidenceProps.safeParse({...props,sourceUrl}).success,false);
  }
  assert.equal(evidenceProps.safeParse({...props,repository:"fixture/.."}).success,false);
});

test("feedback repairs coverage once using the same sample and identifies missing comment",async()=>{
  const inputs:unknown[]=[];
  const topics=await analyzeFeedback(sample,"test", async(instructions,input)=>{
    inputs.push(input);
    if(inputs.length===1) return {topics:[{...topic,evidence:[1]}]};
    assert.match(instructions,/遗漏编号 \[2\]/);
    return {topics:[topic]};
  });
  assert.deepEqual(inputs[1],inputs[0]);
  assert.deepEqual(topics,[topic]);
});
test("invalid JSON can recover; successful first response and provider failures never retry",async()=>{
  let calls=0;
  assert.deepEqual(await analyzeFeedback(sample,"test",async()=>{
    if(++calls===1) throw new AgentFailure("skill_output");
    return {topics:[topic]};
  }),[topic]);
  assert.equal(calls,2);
  calls=0;
  await analyzeFeedback(sample,"test",async()=>{calls++;return {topics:[topic]};});
  assert.equal(calls,1);
  for(const code of ["authentication","timeout","cancelled"] as const){
    calls=0;
    await assert.rejects(analyzeFeedback(sample,"test",async()=>{calls++;throw new AgentFailure(code);}),e=>e instanceof AgentFailure && e.code===code);
    assert.equal(calls,1);
  }
});
