import {wrapLanguageModel} from 'ai';
import {AgentFailure,failureCode} from './agent-errors';
// The SDK logs provider errors by default. Scrub before it can see response bodies/headers.
export function protectModel(model:Parameters<typeof wrapLanguageModel>[0]['model']){
 return wrapLanguageModel({model,middleware:{specificationVersion:'v3',
  wrapGenerate:async({doGenerate})=>{try{return await doGenerate();}catch(error){throw new AgentFailure(failureCode(error));}},
  wrapStream:async({doStream})=>{
   try{const result=await doStream();const reader=result.stream.getReader();return {...result,stream:new ReadableStream({
    async pull(controller){try{const {done,value}=await reader.read();if(done){controller.close();reader.releaseLock();}else controller.enqueue(value.type==='error'?{...value,error:new AgentFailure(failureCode(value.error))}:value);}catch(error){controller.error(new AgentFailure(failureCode(error)));reader.releaseLock();}},
    async cancel(reason){try{await reader.cancel(reason);}finally{reader.releaseLock();}},
   })};}catch(error){throw new AgentFailure(failureCode(error));}
  },
 }});
}
