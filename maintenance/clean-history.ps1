#requires -Version 5.1
[CmdletBinding(DefaultParameterSetName='Trim')]
param(
    [Parameter(ParameterSetName='Trim')][switch]$Apply,
    [Parameter(ParameterSetName='Trim')][switch]$Scheduled,
    [Parameter(ParameterSetName='Trim')][ValidateRange(1,100)][int]$Keep = 3,
    [Parameter(ParameterSetName='Trim')][ValidateRange(15,43200)][int]$MinAgeMinutes = 30,
    [Parameter(Mandatory,ParameterSetName='Recover')][ValidatePattern('^[0-9]+\.[0-9]+\.[0-9]+$')][string]$Restore
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $root 'build'
$releases = Join-Path $root 'releases'
$logs = Join-Path $build 'history-retention'
$cutoff = [DateTime]::UtcNow.AddMinutes(-$MinAgeMinutes)
Add-Type -AssemblyName System.IO.Compression
if (!('EndlessRealm.History' -as [type])) {
    $compiler = @{Path=(Join-Path $PSScriptRoot 'BuildHistory.cs')}
    if ($PSVersionTable.PSEdition -ne 'Core') {
        $compiler.ReferencedAssemblies = @('System.Core.dll','System.IO.Compression.dll','System.dll')
    }
    Add-Type @compiler
}
function Read-Manifest([string]$name) {
    $path = Join-Path $build "$name\release.json"
    [EndlessRealm.History]::Regular($path)
    return ([IO.File]::ReadAllText($path) | ConvertFrom-Json)
}
function New-History([string]$number) {
    $name = 'integration_' + $number.Replace('.','_')
    $manifest = Read-Manifest $name
    $job = [EndlessRealm.History]::new($root, $name, $number, $cutoff)
    foreach ($key in 'wx','tt','mini-party') {
        $filename = "endless-$key-v0.9.0-dev$number.zip"
        $record = $manifest.ledger.$filename
        if (!$record.sha256) { throw "Missing $key ledger" }
        $job.Add($key, $record.sha256, $record.count)
    }
    if ($manifest.webZip.sha256) { $job.AddWeb($manifest.webZip.sha256, $manifest.webZip.count) }
    return $job
}
function Protect-References([string]$content, [string]$reason) {
    foreach ($match in [regex]::Matches($content,'(?i)integration_[0-9]+_[0-9]+_[0-9]+(?![0-9])')) {
        $protected[$match.Value] = $reason
    }
}
function Protect-Processes {
    $processes = @(Get-CimInstance -ClassName Win32_Process -Property CommandLine,ExecutablePath,ProcessId -ErrorAction Stop)
    if (!$processes.Count) { throw 'Cannot verify running processes.' }
    foreach ($p in $processes) {
        if ($p.ProcessId -ne $PID) { Protect-References "$($p.CommandLine) $($p.ExecutablePath)" 'Active process' }
    }
}
function Get-PublishedVersions {
    foreach ($folder in Get-ChildItem -LiteralPath $releases -Directory) {
        if ($folder.Name -cnotmatch '^dev([0-9]+\.[0-9]+\.[0-9]+)$') { continue }
        $v = $Matches[1]
        if (([version]$v).ToString() -ne $v) { continue }
        [EndlessRealm.History]::Direct($folder.FullName)
        $ok = $true
        foreach ($k in 'wx','tt','mini-party') {
            $zip = Join-Path $folder.FullName "endless-$k-v0.9.0-dev$v.zip"
            if (!(Test-Path -LiteralPath $zip -PathType Leaf)) { $ok = $false; break }
            [EndlessRealm.History]::Regular($zip)
        }
        if ($ok) { [version]$v }
    }
}
$sha = [Security.Cryptography.SHA256]::Create()
try { $scope = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($root.ToUpperInvariant()))) }
finally { $sha.Dispose() }
$mutex = [Threading.Mutex]::new($false, "Local\EndlessRealm-Build-Retention-$scope")
$held = $false
try {
    try { $held = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $held = $true }
    if (!$held) { throw 'Another history operation is already running.' }
    foreach ($dir in $PSScriptRoot,$root,$build,$releases) { [EndlessRealm.History]::Direct($dir) }
    if (Test-Path -LiteralPath $logs) { [EndlessRealm.History]::Direct($logs) }
    if ($Restore) {
        $job = New-History $Restore
        $job.Restore()
        return [pscustomobject]@{Restored=$Restore; Files=$job.Count; Bytes=$job.Bytes; AlreadyPresent=$job.Protected}
    }

    $readme = Join-Path $root 'README.md'
    [EndlessRealm.History]::Regular($readme)
    $marker = '(?m)^\u5f53\u524d\u516c\u5171\u6d4b\u8bd5\u7248\s+\[dev\.([0-9]+\.[0-9]+\.[0-9]+)\s'
    $found = [regex]::Matches([IO.File]::ReadAllText($readme),$marker)
    if ($found.Count -ne 1) { throw 'Public version not uniquely identified. Paused.' }
    $current = [version]$found[0].Groups[1].Value
    # An idle hourly check should not walk the development tree. Re-evaluate at least daily.
    # This shortcut can only skip work. Manual runs always verify the actual builds.
    $last = Join-Path $logs 'last-run.json'
    if ($Scheduled -and $Apply -and (Test-Path -LiteralPath $last -PathType Leaf)) {
        [EndlessRealm.History]::Regular($last)
        $prior = [IO.File]::ReadAllText($last) | ConvertFrom-Json
        $stable = $prior.Applied -and $prior.Scheduled -and $prior.Current -eq $current.ToString() -and
            $prior.Keep -eq $Keep -and $prior.MinAgeMinutes -eq $MinAgeMinutes -and
            [IO.File]::GetLastWriteTimeUtc($last) -gt [DateTime]::UtcNow.AddDays(-1) -and
            [IO.File]::GetLastWriteTimeUtc($readme) -lt [IO.File]::GetLastWriteTimeUtc($last)
        foreach ($reason in $prior.Skipped.psobject.Properties.Value) {
            if ($reason -notin 'Already processed','Multiple candidate directories','Referenced by project','No eligible duplicates' -and
                $reason -notmatch '^Unavailable file: .*\\integration_[0-9_]+\\release\.json$') { $stable = $false }
        }
        if ($stable) { return 'No new public version or deferred builds. Skipping full scan.' }
    }
    $versions = @(Get-PublishedVersions | Sort-Object -Descending -Unique)
    if ($versions.Count -eq 0 -or $versions[0] -ne $current) { throw 'Release in progress or incomplete. Paused.' }
    $latest = @($versions | Select-Object -Skip 1 -First $Keep | ForEach-Object { $_.ToString() })
    $live = 'integration_' + $current.ToString().Replace('.','_')
    $public = Read-Manifest $live
    $anchors = @{}
    foreach ($rel in 'client/play.js','build/mini/wx/game.js','build/mini/tt/game.js','build/mini/mini-wx.html','build/mini/mini-tt.html') {
        $path = Join-Path $root $rel
        [EndlessRealm.History]::Regular($path)
        if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $public.build.$rel) {
            throw "Public build is changing. Paused at $rel"
        }
        $anchors[$path] = [IO.File]::GetLastWriteTimeUtc($path)
    }
    $anchors[$readme] = [IO.File]::GetLastWriteTimeUtc($readme)
    $protected = @{}
    $tracked = @(git.exe --no-optional-locks -C $root ls-files -- build)
    if ($LASTEXITCODE -ne 0 -or $tracked.Count) { throw 'Cannot confirm build is untracked. Paused.' }
    foreach ($folder in 'tools','tests','client','server','shared','configs') {
        $source = Join-Path $root $folder
        [EndlessRealm.History]::Direct($source)
        foreach ($f in Get-ChildItem -LiteralPath $source -File -Recurse) {
            if ($f.Extension -notin '.js','.ts','.mjs','.cjs','.ps1','.cmd','.json' -or $f.Name -eq 'play.js') { continue }
            [EndlessRealm.History]::Regular($f.FullName)
            Protect-References ([IO.File]::ReadAllText($f.FullName)) 'Referenced by project'
        }
    }
    $stages = @(Get-ChildItem -LiteralPath $build -Directory -Filter 'integration_*')
    foreach ($stage in $stages) {
        if ($stage.Name -match '^(integration_[0-9]+_[0-9]+_[0-9]+)_') { $protected[$Matches[1]] = 'Multiple candidate directories' }
        if ($stage.Attributes -band [IO.FileAttributes]::ReparsePoint) { $protected[$stage.Name] = 'Linked directory'; continue }
        $base = Join-Path $stage.FullName 'base.txt'
        if (($stage.Name -eq $live -or !(Test-Path -LiteralPath (Join-Path $stage.FullName 'release.json'))) -and (Test-Path -LiteralPath $base)) {
            [EndlessRealm.History]::Regular($base)
            Protect-References ([IO.File]::ReadAllText($base)) 'Base of active or unfinished work'
        }
    }
    $skipped = [ordered]@{}
    $cleaned = @()
    $total = 0L
    $count = 0
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $checked = $false
    if ($Apply) { [void][IO.Directory]::CreateDirectory($logs); [EndlessRealm.History]::Direct($logs) }
    foreach ($version in ($versions | Select-Object -Skip ($Keep+1))) {
        $v = $version.ToString()
        $name = 'integration_' + $v.Replace('.','_')
        $dir = Join-Path $build $name
        if (!(Test-Path -LiteralPath $dir -PathType Container)) { continue }
        if (Test-Path -LiteralPath (Join-Path $logs "$name.tsv")) { $skipped[$v]='Already processed'; continue }
        if (!$checked -or $timer.Elapsed.TotalSeconds -ge 5) { Protect-Processes; $checked=$true; $timer.Restart() }
        if ($protected.ContainsKey($name)) { $skipped[$v]=$protected[$name]; continue }
        if ([IO.Directory]::GetLastWriteTimeUtc($dir) -ge $cutoff) { $skipped[$v]='Recent'; continue }
        foreach ($path in $anchors.Keys) {
            if ($anchors[$path] -ne [IO.File]::GetLastWriteTimeUtc($path)) { throw 'Public build changed. Paused.' }
        }
        try {
            $job = New-History $v
            $job.Run([bool]$Apply)
            if (!$job.Count) { $skipped[$v]='No eligible duplicates'; continue }
            $cleaned += [pscustomobject]@{Version=$v; Files=$job.Count; Bytes=$job.Bytes; Protected=$job.Protected}
            $total += $job.Bytes
            $count += $job.Count
        } catch {
            if ($Apply -and (Test-Path -LiteralPath (Join-Path $logs "$name.tsv"))) { throw }
            $skipped[$v]=$_.Exception.GetBaseException().Message
        }
    }
    $result = [ordered]@{
        Time=(Get-Date -Format o); Applied=[bool]$Apply; Scheduled=[bool]$Scheduled
        Current=$current.ToString(); Keep=$Keep; Newest=$latest; MinAgeMinutes=$MinAgeMinutes
        Files=$count; Bytes=$total; Versions=$cleaned; Skipped=$skipped
    } | ConvertTo-Json -Depth 5
    if ($Apply) { [EndlessRealm.History]::WriteReport($logs,$result) }
    $result
} finally {
    if ($held) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
