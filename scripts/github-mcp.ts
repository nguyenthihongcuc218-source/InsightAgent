import {createGitHubMcpServer} from '../lib/mcp/github-server';
import {StdioServerTransport} from '@modelcontextprotocol/server/stdio';
// stdio stdout is reserved for MCP JSON-RPC. Load only the selected workspace env.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const envFile=fileURLToPath(new URL('../.env.local',import.meta.url));
if(fs.existsSync(envFile))process.loadEnvFile(envFile);
const server=createGitHubMcpServer();
await server.connect(new StdioServerTransport());
process.once('SIGINT',()=>{void server.close().finally(()=>process.exit(0));});
process.once('SIGTERM',()=>{void server.close().finally(()=>process.exit(0));});
