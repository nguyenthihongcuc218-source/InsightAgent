import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import path from 'node:path';
test('stdio server supports external MCP discovery and rejects write tools',async()=>{
 const transport=new StdioClientTransport({command:process.execPath,args:['--import','tsx',path.resolve('scripts/github-mcp.ts')],cwd:process.cwd(),env:{GITHUB_TOKEN:'',LLM_API_KEY:''},stderr:'pipe'});
 const client=new Client({name:'offline-stdio-test',version:'1.0.0'});
 try{await client.connect(transport);const {tools}=await client.listTools();assert.deepEqual(tools.map(t=>t.name).sort(),['github_list_issue_comments','github_list_issues','github_list_labels']);assert.ok(tools.every(t=>t.annotations?.readOnlyHint===true));await assert.rejects(client.callTool({name:'create_issue',arguments:{owner:'fixture',repo:'fixture'}}));}finally{await client.close();}
});
