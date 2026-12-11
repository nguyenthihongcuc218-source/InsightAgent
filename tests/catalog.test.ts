import {test} from 'node:test';
import assert from 'node:assert/strict';
import {explorerCatalog} from '../lib/render/catalog';
const text={root:'text',elements:{text:{type:'Text',props:{content:'Offline fixture',muted:null},children:[]}}};
test('sample catalog accepts a valid text spec',()=>{assert.equal(explorerCatalog.validate(text).success,true);});
test('sample catalog rejects an unknown executable component',()=>{assert.equal(explorerCatalog.validate({...text,elements:{text:{...text.elements.text,type:'ExecuteJavaScript'}}}).success,false);});
test('sample catalog rejects malformed component props',()=>{assert.equal(explorerCatalog.validate({...text,elements:{text:{...text.elements.text,props:{content:123,muted:null}}}}).success,false);});
