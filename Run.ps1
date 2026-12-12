param([ValidateSet('dev','start','restart','install','test','type-check','lint','build','test:e2e','test:model','test:github','test:skills','mcp:github')][string]$Task='dev')
$ErrorActionPreference='Stop'
$nodeDir=Join-Path $PSScriptRoot '.tools/node_modules/node/bin'
$node=Join-Path $nodeDir 'node.exe'
$pnpm=Join-Path $PSScriptRoot '.tools/node_modules/pnpm/bin/pnpm.cjs'
if(!(Test-Path $node) -or !(Test-Path $pnpm)){throw 'Local tools missing. Run: npm install --prefix .tools --no-save node@24 pnpm@11.1.3'}

function Get-PortOwners {
    Get-NetTCPConnection -State Listen -ErrorAction Stop |
        Where-Object LocalPort -eq 3002 |
        Select-Object -ExpandProperty OwningProcess -Unique
}

function Test-ProjectNextCommand($process, $mode) {
    if ($process.Name -ne 'node.exe') { return $false }
    # The pnpm shim can pass a quoted absolute path containing ".bin\..".
    $command = [regex]::Match($process.CommandLine, '^\s*(?:"[^"]+"|\S+)\s+(?:"([^"]+)"|(\S+))\s+(dev|start)\s+--hostname\s+127\.0\.0\.1\s+--port\s+3002\s*$')
    if (!$command.Success -or $command.Groups[3].Value -ne $mode) { return $false }
    $entry = ($command.Groups[1].Value + $command.Groups[2].Value).Replace('/', '\')
    if (![IO.Path]::IsPathRooted($entry)) { return $false }
    $entry = [IO.Path]::GetFullPath($entry)
    $modules = [regex]::Escape((Join-Path $PSScriptRoot 'node_modules'))
    return $entry -match "^$modules\\(?:\.pnpm\\next@[^\\]+\\node_modules\\)?next\\dist\\bin\\next$"
}

function Stop-WorkspaceListener {
    $owners = @(Get-PortOwners)
    if (!$owners.Count) { return }
    if ($owners.Count -ne 1) { throw 'Multiple processes listen on port 3002. Restart cancelled.' }
    $listener = Get-Process -Id $owners[0] -ErrorAction Stop
    try {
        $null = $listener.Handle
        $info = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.Id)"
        $owned = Test-ProjectNextCommand $info 'start'
        # In dev mode Next forks the listener. Check its Next entry and the parent CLI.
        if (!$owned -and $info.Name -eq 'node.exe' -and $info.CommandLine -match '[/\\]next[/\\]dist[/\\]server[/\\]lib[/\\]start-server\.js"?\s*$') {
            $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$($info.ParentProcessId)"
            $owned = Test-ProjectNextCommand $parent 'dev'
        }
        if (!$owned) { throw 'Port 3002 is not a recognized InsightAgent server. Restart cancelled.' }
        Write-Host "Stopping workspace server (PID $($listener.Id))..."
        $listener.Kill()
        if (!$listener.WaitForExit(10000)) { throw 'Timed out waiting for the workspace server to stop.' }
    } finally { $listener.Dispose() }
}

function Restart-Workspace {
    $runtime = [IO.Directory]::CreateDirectory((Join-Path $PSScriptRoot '.runtime')).FullName
    $lock = [IO.File]::Open((Join-Path $runtime 'restart.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        Stop-WorkspaceListener
        & $node $pnpm run build
        if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE. The service is stopped." }
        if (@(Get-PortOwners).Count) { throw 'Port 3002 became busy during the build. Start cancelled.' }
        $log = Join-Path $runtime ('restart-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
        $entry = Join-Path $PSScriptRoot 'node_modules\next\dist\bin\next'
        $server = Start-Process -FilePath $node -ArgumentList @("`"$entry`"", 'start', '--hostname', '127.0.0.1', '--port', '3002') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput "$log.out.log" -RedirectStandardError "$log.err.log" -PassThru
        try {
            $deadline = [DateTime]::UtcNow.AddSeconds(60)
            while (!$server.HasExited -and [DateTime]::UtcNow -lt $deadline) {
                $health = $null
                try { $health = Invoke-RestMethod -Uri 'http://127.0.0.1:3002/api/health' -TimeoutSec 2 } catch {}
                if ($health.status -eq 'ok' -and $health.app -eq 'insightagent-v2' -and @(Get-PortOwners) -contains $server.Id) {
                    Write-Host "Ready at http://127.0.0.1:3002 (PID $($server.Id)). Logs: $log.*.log"
                    return
                }
                Start-Sleep -Milliseconds 300
            }
            throw "Startup failed. Check $log.err.log"
        } catch {
            if (!$server.HasExited) { $server.Kill() }
            throw
        } finally { $server.Dispose() }
    } finally { $lock.Dispose() }
}

$oldPath=$env:PATH
$env:PATH="$nodeDir;$(Join-Path $PSScriptRoot '.tools/node_modules/.bin');$env:PATH"
$env:NEXT_TELEMETRY_DISABLED='1'
Push-Location $PSScriptRoot
try {
 if($Task -eq 'restart'){ Restart-Workspace; return }
 if($Task -eq 'install'){ & $node $pnpm install --frozen-lockfile }
 else { & $node $pnpm run $Task }
 if($LASTEXITCODE -ne 0){throw "$Task failed with exit code $LASTEXITCODE"}
} finally {Pop-Location; $env:PATH=$oldPath}
