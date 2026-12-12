param([ValidateSet('dev','start','install','test','type-check','lint','build','test:e2e','test:model','test:github','test:skills','mcp:github')][string]$Task='dev')
$ErrorActionPreference='Stop'
$nodeDir=Join-Path $PSScriptRoot '.tools/node_modules/node/bin'
$pnpm=Join-Path $PSScriptRoot '.tools/node_modules/pnpm/bin/pnpm.cjs'
if(!(Test-Path (Join-Path $nodeDir 'node.exe')) -or !(Test-Path $pnpm)){throw 'Local tools missing. Run: npm install --prefix .tools --no-save node@24 pnpm@11.1.3'}
$oldPath=$env:PATH
$env:PATH="$nodeDir;$(Join-Path $PSScriptRoot '.tools/node_modules/.bin');$env:PATH"
$env:NEXT_TELEMETRY_DISABLED='1'
Push-Location $PSScriptRoot
try {
 if($Task -eq 'install'){ & (Join-Path $nodeDir 'node.exe') $pnpm install --frozen-lockfile }
 else { & (Join-Path $nodeDir 'node.exe') $pnpm run $Task }
 if($LASTEXITCODE -ne 0){throw "$Task failed with exit code $LASTEXITCODE"}
} finally {Pop-Location; $env:PATH=$oldPath}
