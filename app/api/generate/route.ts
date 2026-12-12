import {studyRequest,runSkills} from '@/lib/skills/run';
import {createAgent} from '@/lib/agent';
import {createModel} from '@/lib/model';
import {ModelConfigurationError} from '@/lib/model-config';
import {readAgentConfig,AgentConfigurationError} from '@/lib/agent-config';
import {runAgentStream} from '@/lib/agent-run';
import {parseRequestMessages} from '@/lib/request-messages';
import {minuteRateLimit,dailyRateLimit} from '@/lib/rate-limit';
import {convertToModelMessages,createUIMessageStreamResponse} from 'ai';
import {safeAgentError} from '@/lib/agent-errors';
export const maxDuration=60;
export async function POST(req:Request){
  let messages, study;
  try {
    const text=await req.text();
    if(new TextEncoder().encode(text).length>256000)return Response.json({error:'Request too large'},{status:413});
    const input=parseRequestMessages(JSON.parse(text));
    study=studyRequest(input.at(-1)!.parts.flatMap(p=>p.type==="text"?[p.text]:[]).join(" "));
    messages=await convertToModelMessages(input,{ignoreIncompleteToolCalls:true});
  } catch {return Response.json({error:'Invalid messages'},{status:400});}
  try {
    const config=readAgentConfig();
    const model=createModel();
    const ip=req.headers.get('x-forwarded-for')?.split(',')[0]??'anonymous';
    const limits=await Promise.all([minuteRateLimit.limit(ip),dailyRateLimit.limit(ip)]);
    if(limits.some(result=>!result.success))return Response.json({error:'Rate limit exceeded'},{status:429});
    return createUIMessageStreamResponse({stream:study?runSkills(study,model,config,req.signal):runAgentStream(createAgent(model,config),messages,config,req.signal)});
  }catch(error){
    if(error instanceof ModelConfigurationError || error instanceof AgentConfigurationError)return Response.json({error:error.message},{status:503});
    return Response.json({error:safeAgentError(error)},{status:502});
  }
}
