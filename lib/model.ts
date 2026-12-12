import 'server-only';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { readModelConfig } from './model-config';
export function createModel(){
  const config=readModelConfig();
  return createOpenAICompatible({name:'insightagent',includeUsage:true,baseURL:config.baseURL,apiKey:config.apiKey}).chatModel(config.model);
}
