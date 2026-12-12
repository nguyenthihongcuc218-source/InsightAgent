import {test} from "node:test";
import assert from "node:assert/strict";
import type {Spec} from "@json-render/core";
import {reviewItems,reviewedSpec,moveOpportunity,activeOrder,type ReviewState} from "../lib/report-review";

test("ranking moves whole evidence-bearing themes, preserving other sections and original spec",()=>{
  const spec:Spec={root:"report",elements:{report:{type:"Stack",props:{},children:["a","note","b","c"]},
    note:{type:"Text",props:{content:"scope"}}}};
  for(const key of ["a","b","c"]) {
    spec.elements[key]={type:"FeedbackTheme",props:{},children:[key+"p",key+"e"]};
    spec.elements[key+"p"]={type:"OpportunityCard",props:{proposal:"same text"}};
    spec.elements[key+"e"]={type:"EvidenceCard",props:{evidenceId:key}};
  }
  const before=structuredClone(spec);
  const items=reviewItems(spec);
  const state:ReviewState={order:items.map(i=>i.opportunityId),decisions:{bp:"rejected"}};
  const moved=moveOpportunity(state,"cp",-1);
  assert.deepEqual(activeOrder(moved),["cp","ap"]);
  const display=reviewedSpec(spec,items,moved);
  assert.deepEqual(display.elements.report!.children,["c","note","a","b"]);
  assert.equal(display.elements.cp!.props.reviewKey,"cp");
  assert.deepEqual(display.elements.c!.children,["cp","ce"]);
  assert.equal(moveOpportunity(moved,"cp",-1),moved);
  assert.equal(moveOpportunity(moved,"bp",1),moved);
  assert.deepEqual(spec,before);
});
test("reports without evidence-backed opportunities keep their original renderer",()=>{
  assert.deepEqual(reviewItems({root:"old",elements:{old:{type:"Text",props:{content:"legacy"}}}}),[]);
});
