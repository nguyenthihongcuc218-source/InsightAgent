import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

function restartFixture(t: import('node:test').TestContext, listener: 'none' | 'foreign' | 'relative' | 'project') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'InsightAgent restart '));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.copyFileSync('Run.ps1', path.join(dir, 'Run.ps1'));
  const tools = path.join(dir, '.tools/node_modules');
  fs.mkdirSync(path.join(tools, 'node'), {recursive: true});
  fs.symlinkSync(path.dirname(process.execPath), path.join(tools, 'node/bin'), 'junction');
  fs.mkdirSync(path.join(tools, 'pnpm/bin'), {recursive: true});
  fs.writeFileSync(path.join(tools, 'pnpm/bin/pnpm.cjs'),
    "require('node:fs').appendFileSync('actions', process.argv.slice(2).join(' ') + '\\n'); process.exit(7);");

  // Simulate only OS process discovery and termination. The launcher runs a real failing build command.
  const harness = `
    $ErrorActionPreference='Stop'
    function Get-NetTCPConnection { if ($env:TEST_LISTENER -ne 'none') { [pscustomobject]@{LocalPort=3002; OwningProcess=42} } }
    function Get-CimInstance {
      $entry = if ($env:TEST_LISTENER -eq 'project') { Join-Path $PWD 'node_modules/next/dist/bin/next' } elseif ($env:TEST_LISTENER -eq 'relative') { 'node_modules/next/dist/bin/next' } else { 'C:\\different-app\\node_modules\\next\\dist\\bin\\next' }
      [pscustomobject]@{Name='node.exe';ExecutablePath=(Join-Path $PWD '.tools/node_modules/node/bin/node.exe');CommandLine=('"node.exe" "'+$entry+'" start --hostname 127.0.0.1 --port 3002')}
    }
    function Get-Process {
      $p = [pscustomobject]@{Id=42;Handle=1}
      $p | Add-Member ScriptMethod Kill { Add-Content actions stop }
      $p | Add-Member ScriptMethod WaitForExit { $true }
      $p | Add-Member ScriptMethod Dispose {}
      $p
    }
    function Start-Process { Add-Content actions start; throw 'Unexpected start after failure' }
    & ./Run.ps1 restart
  `;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', harness],
    {cwd: dir, env: {...process.env, TEST_LISTENER: listener}, encoding: 'utf8', timeout: 30000});
  assert.ifError(result.error);
  assert.equal(result.status, 1, result.stderr);
  const log = path.join(dir, 'actions');
  return {error: result.stderr, actions: fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split(/\r?\n/) : []};
}

for (const listener of ['foreign', 'relative'] as const) {
  test(`restart preserves a ${listener} listener and skips the build`, t => {
    const result = restartFixture(t, listener);
    assert.match(result.error, /not a recognized InsightAgent server/);
    assert.deepEqual(result.actions, []);
  });
}

for (const listener of ['none', 'project'] as const) {
  test(`restart with ${listener} listener stops on build failure`, t => {
    const result = restartFixture(t, listener);
    assert.match(result.error, /Build failed with exit code 7/);
    assert.deepEqual(result.actions, listener === 'project' ? ['stop', 'run build'] : ['run build']);
  });
}
