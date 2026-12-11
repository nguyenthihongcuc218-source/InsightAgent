import { createAgent } from '@/lib/agent';
import { ModelConfigurationError } from '@/lib/model-config';
import { minuteRateLimit, dailyRateLimit } from '@/lib/rate-limit';
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from 'ai';
import { pipeJsonRender } from '@json-render/core';
import { headers } from 'next/headers';
export const maxDuration = 60;
export async function POST(req: Request) {
  let body;
  try { body = await req.json(); } catch { return Response.json({error:'Invalid JSON body'},{status:400}); }
  if (!body || !Array.isArray(body.messages) || !body.messages.length) return Response.json({error:'messages array is required'},{status:400});
  const uiMessages: UIMessage[] = body.messages;
  let modelMessages;
  try { modelMessages=await convertToModelMessages(uiMessages); } catch { return Response.json({error:'Invalid messages'},{status:400}); }
  let agent;
  try { agent=createAgent(); } catch(error) {
    if(error instanceof ModelConfigurationError) return Response.json({error:error.message},{status:503});
    return Response.json({error:'Model initialization failed'},{status:500});
  }
  const ip=(await headers()).get('x-forwarded-for')?.split(',')[0] ?? 'anonymous';
  const limits=await Promise.all([minuteRateLimit.limit(ip),dailyRateLimit.limit(ip)]);
  if(limits.some(result=>!result.success)) return Response.json({error:'Rate limit exceeded'},{status:429});
  try {
    const result=await agent.stream({messages:modelMessages,abortSignal:req.signal});
    return createUIMessageStreamResponse({stream:createUIMessageStream({
      execute:async({writer})=>{writer.merge(pipeJsonRender(result.toUIMessageStream({onError:()=> 'Model request failed. Check the server configuration.'})));},
      onError:()=> 'Model request failed. Check the server configuration.'
    })});
  } catch { return Response.json({error:'Model request failed. Check the server configuration.'},{status:502}); }
}
