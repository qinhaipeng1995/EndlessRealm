param([Parameter(Mandatory = $true)][ValidatePattern('^\d+\.\d+(\.\d+)?$')][string]$Version)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    $root = (Get-Location).Path
    $dest = Join-Path $root "晨曦谷-v$Version.zip"
    $files = Get-Item index.html,client/play.js,client/*.css,client/three-license.txt,shared/*.ts,configs/*.ts,server/party.mjs,server/start-party.mjs,server/realms.mjs,server/traveler.mjs,start-party.cmd,package.json,试玩说明.txt
    $files += Get-ChildItem client/assets -File -Recurse -Include *.webp,*.svg
    $zip = [IO.Compression.ZipFile]::Open($dest,[IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($file in $files) {
            $name = $file.FullName.Substring($root.Length+1).Replace('\','/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$name) | Out-Null
        }
    } finally { $zip.Dispose() }
    $zip = [IO.Compression.ZipFile]::OpenRead($dest)
    try {
        if ($zip.Entries.FullName -match 'sqlite') { throw 'Unexpected save' }
        foreach ($entry in $zip.Entries) {
            $stream = $entry.Open()
            try { $hash = (Get-FileHash -InputStream $stream).Hash } finally { $stream.Dispose() }
            if ($hash -ne (Get-FileHash -LiteralPath $entry.FullName).Hash) { throw "Hash mismatch $($entry.FullName)" }
        }
        Write-Output $zip.Entries.Count
    } finally { $zip.Dispose() }
    Get-Item $dest | Select-Object Name, Length
} finally { Pop-Location }
