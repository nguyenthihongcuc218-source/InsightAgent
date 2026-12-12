import { z } from 'zod';
import type { UIMessage } from 'ai';
const schema=z.object({messages:z.array(z.object({id:z.string().min(1).max(200),role:z.enum(['user','assistant']),parts:z.array(z.record(z.string(),z.unknown())).min(1).max(200)})).min(1).max(100)});
export function parseRequestMessages(body:unknown):UIMessage[]{
  const parsed=schema.parse(body);
  if(!parsed.messages.at(-1)?.parts.some(p=>p.type==='text'&&typeof p.text==='string'&&p.text.trim()))throw new Error('User text required');
  if(parsed.messages.at(-1)?.role!=='user')throw new Error('Last message must be user');
  return parsed.messages.map(message=>({...message,parts:message.parts.filter(part=>part.type==='text'||(message.role==='assistant'&&typeof part.type==='string'&&(part.type.startsWith('tool-')||part.type==='dynamic-tool'||part.type==='step-start')))})) as UIMessage[];
}
