import { createUIMessageStream, type ModelMessage } from 'ai';
import { validateInsight } from './validated-spec';
import { applySpecPatch, type Spec, pipeJsonRender } from '@json-render/core';
import { createAgent } from './agent';
import { completionState, type AgentConfig } from './agent-config';
import { safeAgentError } from './agent-errors';
import type { ResearchMessage, RunProgress } from './workspace';

export function runAgentStream(agent:ReturnType<typeof createAgent>, messages:ModelMessage[], config:AgentConfig, requestSignal:AbortSignal) {
  return createUIMessageStream<ResearchMessage>({execute:async({writer})=>{
    const started=Date.now(),runId=crypto.randomUUID();
    const timeout=AbortSignal.timeout(config.timeoutMs);
    const signal=AbortSignal.any([requestSignal,timeout]);
    let terminal=false,step=0,toolFailures=false;
    let spec:Spec={root:'',elements:{}},hasSpec=false,invalidSpec=false;
    let finishInfo:{finishReason:string;totalTokens?:number}|undefined;
    let finishChunk:Parameters<typeof writer.write>[0]|undefined;
    const update=(stage:RunProgress['stage'],extra:Partial<RunProgress>={})=>{
      if(terminal)return;
      if(['completed','partial','limited','failed','cancelled','timeout'].includes(stage))terminal=true;
      writer.write({type:'data-run',id:runId,data:{runId,stage,step,maxSteps:config.maxSteps,elapsedMs:Date.now()-started,...extra}});
    };
    const abort=()=>{const timedOut=timeout.aborted;update(timedOut?'timeout':'cancelled');if(timedOut)writer.write({type:'error',errorText:'[timeout] 本次执行超时，已停止。'});};
    signal.addEventListener('abort',abort,{once:true});
    writer.write({type:'start',messageId:runId});
    update('connecting');
    try {
      signal.throwIfAborted();
      const result=await agent.stream({messages,abortSignal:signal,
        experimental_onStepStart:()=>{step++;update('model');},
        experimental_onToolCallStart:()=>update('tools'),
        experimental_onToolCallFinish:(event)=>{if(!event.success)toolFailures=true;},
        onStepFinish:()=>update('synthesizing'),
        onFinish:({finishReason,totalUsage})=>{finishInfo={finishReason,totalTokens:totalUsage.totalTokens};},
      });
      const stream=pipeJsonRender(result.toUIMessageStream<ResearchMessage>({sendStart:false,sendReasoning:false,onError:safeAgentError}));
      const reader=stream.getReader();
      try {while(true){const {done,value}=await reader.read();if(done)break;
        if(value.type==='error')update('failed');
        if(value.type==='tool-output-error'||value.type==='tool-output-denied')toolFailures=true;
        if(value.type==='finish'){finishChunk=value;continue;}
        if(value.type==='data-spec'){hasSpec=true;try{if(value.data.type==='patch')spec=applySpecPatch(spec,value.data.patch);else if(value.data.type==='flat')spec=value.data.spec;else invalidSpec=true;}catch{invalidSpec=true;}continue;}
        writer.write(value);}} finally {reader.releaseLock();}
      const validated=hasSpec&&!invalidSpec?validateInsight(spec):null;
      if(!terminal&&validated)writer.write({type:'data-spec',data:{type:'flat',spec:validated}});
      if(!terminal&&finishInfo){const state=completionState(finishInfo.finishReason,toolFailures);update(hasSpec&&!validated&&state==='completed'?'partial':state,{...finishInfo,...(hasSpec&&!validated?{warning:'invalid_ui' as const}:{})});}
      if(!terminal){update('failed');writer.write({type:'error',errorText:'[provider] 模型响应未正常完成，请重试。'});}
      if(finishChunk)writer.write(finishChunk);
    } catch(error) {
      if(signal.aborted)abort();else {update('failed');writer.write({type:'error',errorText:safeAgentError(error)});}
    } finally {signal.removeEventListener('abort',abort);}
  },onError:safeAgentError});
}
