import fs from 'node:fs';
import {createModel} from '../lib/model';
import {createAgent} from '../lib/agent';
import {readAgentConfig} from '../lib/agent-config';
import {runAgentStream} from '../lib/agent-run';
import {safeAgentError} from '../lib/agent-errors';
import {applySpecPatch,type Spec} from '@json-render/core';
import {explorerCatalog} from '../lib/render/catalog';
// Explicit opt-in only: this command uses the configured provider and may incur cost.
if(!process.argv.includes('--live')){console.error('Use --live to explicitly run real provider checks.');process.exit(2);}
process.loadEnvFile('.env.local');
const config=readAgentConfig();
const cases=[{name:'text-stream',prompt:'只回复：连接成功。不调用工具，不生成 UI。',tool:false,ui:false},{name:'github-and-ui',prompt:'请调用 getGitHubRepo 查询 vercel/ai 的公开信息。简短总结并注明真实来源 URL，然后生成一个紧凑的交互区 UI，使用 Stack、Heading、Text、Metric 展示仓库名、stars 与来源链接。严格使用 Catalog 属性和 spec JSONL，不查询其他仓库。',tool:true,ui:true}];
let failed=false;
for(const item of cases){try{
 const events=[];let text='',tools=0,spec:Spec={root:'',elements:{}};
 const stream=runAgentStream(createAgent(createModel(),config),[{role:'user',content:item.prompt}],config,new AbortController().signal);
 for await(const event of stream){events.push(event);if(event.type==='text-delta')text+=event.delta;if(event.type==='tool-output-available')tools++;if(event.type==='data-spec'){if(event.data.type==='patch')spec=applySpecPatch(spec,event.data.patch);else if(event.data.type==='flat')spec=event.data.spec;}}
 const run=events.filter(event=>event.type==='data-run').at(-1)?.data;
 const validUI=!!spec.root&&explorerCatalog.validate(spec).success;
 const passed=run?.stage==='completed'&&text.length>0&&(!item.tool||tools>0)&&(!item.ui||validUI)&&!events.some(e=>e.type==='error');
 const report={name:item.name,passed,stage:run?.stage,steps:run?.step,textCharacters:text.length,toolResults:tools,validUI,totalTokens:run?.totalTokens,elapsedMs:run?.elapsedMs};
 console.log(JSON.stringify(report));
 if(!passed){failed=true;console.log(JSON.stringify({errors:events.filter(e=>e.type==='error').map(e=>e.errorText),validation:spec.root?explorerCatalog.validate(spec).success:false}));}
 fs.mkdirSync('.runtime',{recursive:true});fs.writeFileSync('.runtime/phase03-'+item.name+'.json',JSON.stringify({report,spec,events},null,2));
}catch(error){failed=true;console.log(JSON.stringify({name:item.name,passed:false,error:safeAgentError(error)}));}}
if(failed)process.exitCode=1;
