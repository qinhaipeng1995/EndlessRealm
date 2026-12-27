#requires -Version 5.1
# Synthetic workspace only. Do not use the game's real builds, processes or Git index.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
$parent = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
$id = 'er-retention-' + [guid]::NewGuid().ToString('N')
$fixture = Join-Path $parent $id
if (Test-Path -LiteralPath $fixture) { throw 'Fixture collision' }
function Write-Sample([string]$rel,[string]$content) {
    $path = Join-Path $fixture $rel
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path))
    [IO.File]::WriteAllText($path,$content,[Text.UTF8Encoding]::new($false))
}
function Assert-True([bool]$ok,[string]$description) {
    if (!$ok) { throw "Failed: $description" }
}
function Get-CimInstance {
    [pscustomobject]@{ProcessId=-1; CommandLine='working in integration_1_0_3'}
}
function Write-Package([string]$rel,[string]$entry) {
    $path = Join-Path $fixture $rel
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path))
    $stream = [IO.File]::Open($path,'CreateNew','Write','None')
    $zip = [IO.Compression.ZipArchive]::new($stream,'Create')
    $writer = [IO.StreamWriter]::new($zip.CreateEntry($entry).Open())
    $writer.Write('bundle')
    $writer.Dispose()
    $zip.Dispose()
    return @{count=1;sha256=(Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant()}
}
try {
    foreach ($dir in 'maintenance','client','tests','configs','server','shared','tools') {
        [void][IO.Directory]::CreateDirectory((Join-Path $fixture $dir))
    }
    git.exe init --quiet $fixture
    if ($LASTEXITCODE) { throw 'Failed to initialize temporary test repository' }
    foreach ($file in 'BuildHistory.cs','clean-history.ps1') {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination (Join-Path $fixture 'maintenance')
    }
    $clean = Join-Path $fixture 'maintenance\clean-history.ps1'
    $marker = [regex]::Unescape('\u5f53\u524d\u516c\u5171\u6d4b\u8bd5\u7248')
    Write-Sample 'README.md' "$marker [dev.1.0.12 live]"
    Write-Sample 'tools/input.mjs' 'integration_1_0_4'
    $anchors = @{}
    foreach ($k in 'client/play.js','build/mini/wx/game.js','build/mini/tt/game.js','build/mini/mini-wx.html','build/mini/mini-tt.html') {
        Write-Sample $k 'bundle'
        $anchors[$k] = (Get-FileHash -LiteralPath (Join-Path $fixture $k)).Hash
    }
    foreach ($i in 1..12) {
        $v = "1.0.$i"
        $stage = "build/integration_1_0_$i"
        $ledger = @{}
        foreach ($key in 'wx','tt','mini-party') {
            $file = "endless-$key-v0.9.0-dev$v.zip"
            $entry = if ($key -eq 'mini-party') { 'build/mini/mini-wx.html' } else { 'game.js' }
            $ledger[$file] = Write-Package "releases/dev$v/$file" $entry
        }
        Write-Sample "$stage/release.json" (@{ledger=$ledger;build=$anchors}|ConvertTo-Json -Depth 5)
        Write-Sample "$stage/build/mini/wx/game.js" 'bundle'
        Write-Sample "$stage/build/mini/tt/game.js" 'edited'
        Write-Sample "$stage/build/mini/mini-wx.html" 'bundle'
        Write-Sample "$stage/previous/build/mini/wx/game.js" 'bundle'
        Write-Sample "$stage/checks/sample/build/mini/mini-wx.html" 'bundle'
        Write-Sample "$stage/checks/sample/keep.zip" 'archive'
    }
    Write-Sample 'build/integration_1_0_2/.keep' 'pinned'
    Write-Sample 'build/integration_1_0_5_other/notes' 'candidate'
    Write-Sample 'releases/dev1.0.6/endless-wx-v0.9.0-dev1.0.6.zip' 'broken'
    Write-Sample 'build/integration_1_0_13/base.txt' '../integration_1_0_7/'
    Get-ChildItem -LiteralPath (Join-Path $fixture 'build') -Force -Recurse | ForEach-Object {
        $_.CreationTimeUtc = [DateTime]::UtcNow.AddDays(-2)
        $_.LastWriteTimeUtc = [DateTime]::UtcNow.AddDays(-2)
    }
    Write-Sample 'build/integration_1_0_8/busy' 'working'
    $sample = Join-Path $fixture 'build/integration_1_0_1'
    $target = Join-Path $sample 'build/mini/wx/game.js'
    $preview = & $clean | ConvertFrom-Json
    Assert-True (($preview.Newest -join ',') -eq '1.0.11,1.0.10,1.0.9') 'semantic version order'
    Assert-True ($preview.Files -eq 2 -and $preview.Versions[0].Version -eq '1.0.1' -and (Test-Path -LiteralPath $target)) 'preview and exclusions'
    $result = & $clean -Apply | ConvertFrom-Json
    Assert-True ($result.Files -eq 2 -and !(Test-Path -LiteralPath $target)) 'remove only verified duplicates'
    foreach ($i in 2..12) { Assert-True (Test-Path -LiteralPath (Join-Path $fixture "build/integration_1_0_$i/build/mini/wx/game.js")) "kept $i" }
    foreach ($path in 'build/mini/tt/game.js','build/mini/mini-wx.html','previous/build/mini/wx/game.js','checks/sample/keep.zip') {
        Assert-True (Test-Path -LiteralPath (Join-Path $sample $path)) $path
    }
    $repeat = & $clean -Apply | ConvertFrom-Json
    Assert-True ($repeat.Files -eq 0) 'idempotence'
    Write-Sample 'build/integration_1_0_1/checks/sample/build/mini/mini-wx.html' 'work'
    $restored = & $clean -Restore '1.0.1'
    Assert-True ($restored.Files -eq 1 -and $restored.AlreadyPresent -eq 1 -and [IO.File]::ReadAllText($target) -eq 'bundle') 'lossless recovery and no overwrite'
    $null = & $clean -Apply -Scheduled
    $retry = & $clean -Apply -Scheduled | ConvertFrom-Json
    Assert-True ($retry.Skipped.'1.0.8' -eq 'Recent') 'temporary exclusions are rechecked'
    $null = & $clean -Apply -Scheduled -Keep 11
    $idle = & $clean -Apply -Scheduled -Keep 11
    Assert-True ($idle -like 'No new public version*') 'idle scheduled run'
    Write-Sample 'client/play.js' 'unpublished change'
    $blocked = $false
    try { $null = & $clean -Apply } catch { $blocked = $_.Exception.Message -like 'Public build is changing*' }
    Assert-True $blocked 'public build changing'
    'PASS preview, numeric ordering, active/project/base references, pin, ambiguous release, corrupt archive, recent edit, protected files, repeat run, recovery, changed public build'
} finally {
    $resolved = (Get-Item -LiteralPath $fixture -Force).FullName
    if ($resolved -ne "$parent\$id" -or $id -notmatch '^er-retention-[0-9a-f]{32}$' -or
        ((Get-Item -LiteralPath $resolved -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -or
        (Get-ChildItem -LiteralPath $resolved -Force -Recurse -Attributes ReparsePoint)) { throw 'Unexpected fixture path' }
    Remove-Item -LiteralPath $resolved -Recurse -Force
}
