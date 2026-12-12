import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateInsight} from '../lib/validated-spec';
const spec={root:'text',elements:{text:{type:'Text',props:{content:'真实输入值'},children:[]}}};
test('fills only nullable UI props and preserves original data',()=>{const result=validateInsight(spec);assert.ok(result);assert.equal(result.elements.text?.props.content,'真实输入值');assert.equal(result.elements.text?.props.muted,null);assert.equal('muted' in spec.elements.text.props,false);});
test('rejects unknown components, invalid values, missing references and cycles',()=>{assert.equal(validateInsight({...spec,elements:{text:{...spec.elements.text,type:'ExecuteCode'}}}),null);assert.equal(validateInsight({...spec,elements:{text:{...spec.elements.text,props:{content:123}}}}),null);assert.equal(validateInsight({...spec,elements:{text:{...spec.elements.text,children:['missing']}}}),null);assert.equal(validateInsight({...spec,elements:{text:{...spec.elements.text,children:['text']}}}),null);});
