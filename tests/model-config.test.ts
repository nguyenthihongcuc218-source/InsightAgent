import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readModelConfig,ModelConfigurationError} from '../lib/model-config';
const base={LLM_BASE_URL:'https://provider.example/v1/',LLM_MODEL:'example-model',LLM_API_KEY:'test-only-placeholder'};
test('uses server configuration and normalizes URL',()=>{assert.deepEqual(readModelConfig(base),{baseURL:'https://provider.example/v1',model:'example-model',apiKey:'test-only-placeholder'});});
test('requires every field without disclosing values',()=>{for(const field of Object.keys(base)){assert.throws(()=>readModelConfig({...base,[field]:''}),ModelConfigurationError);}});
test('rejects insecure remote endpoints, embedded credentials and invalid URLs',()=>{for(const url of ['http://remote.example/v1','https://user:password@host.example','broken','https://host.example?key=value']){assert.throws(()=>readModelConfig({...base,LLM_BASE_URL:url}),ModelConfigurationError);}});
test('allows loopback endpoint for local integration testing',()=>{assert.equal(readModelConfig({...base,LLM_BASE_URL:'http://127.0.0.1:9876/v1'}).baseURL,'http://127.0.0.1:9876/v1');});
