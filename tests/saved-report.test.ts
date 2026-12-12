import {test} from "node:test";
import assert from "node:assert/strict";
import {generateReport} from "../lib/skills/report";
import {parseReport,reportMarkdown,saveReport,readReports} from "../lib/saved-report";
const original=generateReport({repository:"fixture/archive",fetchedAt:"2026-01-01T00:00:00Z",scanned:1,excludedPRs:0,more:false,
  scope:{state:"all",labels:[],since:null,sort:"updated",direction:"desc",issueLimit:1,commentsPerIssue:0},
  rows:[{id:"github:issue:1",issue:1,source:"https://github.com/fixture/archive/issues/1",text:"[open](bad) <script>",truncated:true}]},
  [{title:"One",category:"其他",finding:"Observation",evidence:[1]}],[]);
const snapshot={version:1,id:crypto.randomUUID(),savedAt:new Date().toISOString(),spec:original,review:{order:[],decisions:{}}};
test("reports without opportunities round-trip and escape untrusted excerpt markup",()=>{
  const restored=parseReport(JSON.parse(JSON.stringify(snapshot)));
  const md=reportMarkdown(restored.spec,restored.review);
  assert.match(md,/本次样本未形成/);
  assert.match(md,/https:\/\/github.com\/fixture\/archive\/issues\/1/);
  assert.ok(!md.includes("<script>")&&!md.includes("[open](bad)"));
});
test("rejects mismatched reviews, unsupported versions, cycles and changed source links",()=>{
  assert.throws(()=>parseReport({...snapshot,review:{order:["unknown"],decisions:{}}}));
  assert.throws(()=>parseReport({...snapshot,version:2}));
  const cyclic=structuredClone(snapshot);
  cyclic.spec.elements.report!.children!.push("report");
  assert.throws(()=>parseReport(cyclic));
  const altered=structuredClone(snapshot);
  Object.values(altered.spec.elements).find(e=>e.type==="EvidenceCard")!.props.sourceUrl="https://example.com/";
  assert.throws(()=>parseReport(altered));
});

test("independent saves survive a corrupt sibling and a failed write",()=>{
  const rows=new Map<string,string>();
  const storage:Storage={
    get length(){return rows.size;}, key:i=>[...rows.keys()][i]??null,
    clear:()=>rows.clear(),removeItem:key=>{rows.delete(key);},getItem:key=>rows.get(key)??null,
    setItem:(key,value)=>{rows.set(key,value);},
  };
  const first=saveReport(storage,original,snapshot.review);
  const second=saveReport(storage,original,snapshot.review);
  assert.notEqual(first.id,second.id);
  storage.setItem("insightagent.report.v1.bad","broken");
  storage.setItem("unrelated","ignore");
  assert.equal(readReports(storage).unreadable,1);
  storage.setItem=()=>{throw new Error("quota");};
  assert.throws(()=>saveReport(storage,original,snapshot.review),/quota/);
  assert.deepEqual(new Set(readReports(storage).reports.map(r=>r.id)),new Set([first.id,second.id]));
});
