$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    foreach ($platform in 'wx','tt','mini-party') {
        if ($platform -eq 'mini-party') {
            $root = (Get-Location).Path
            $files = Get-Item -LiteralPath @(
                'package.json', 'start-mini.cmd',
                'server/start-mini.mjs', 'server/party.mjs', 'server/realms.mjs', 'server/traveler.mjs',
                'build/mini/mini-wx.html', 'build/mini/mini-tt.html'
            )
            $files += Get-ChildItem -LiteralPath 'shared','configs' -File -Filter '*.ts'
        } else {
            $root = (Resolve-Path "build/mini/$platform").Path
            $files = Get-Item "$root/game.js","$root/game.json","$root/project.config.json","$root/assets/*.webp","$root/assets/*.wav"
        }
        $dest = Join-Path (Get-Location).Path "endless-$platform-v0.9.0-dev12.zip"
        $stream = [IO.File]::Open($dest,[IO.FileMode]::Create)
        try {
            $zip = [IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
            try {
                foreach ($file in $files) {
                    $name = $file.FullName.Substring($root.Length+1).Replace('\','/')
                    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$name) | Out-Null
                }
            } finally { $zip.Dispose() }
        } finally { $stream.Dispose() }
        $zip = [IO.Compression.ZipFile]::OpenRead($dest)
        try {
            if ($zip.Entries.Count -ne $files.Count) { throw "Incomplete archive $dest" }
            foreach ($entry in $zip.Entries) {
                $stream = $entry.Open()
                try { $hash = (Get-FileHash -InputStream $stream).Hash } finally { $stream.Dispose() }
                if ($hash -ne (Get-FileHash -LiteralPath (Join-Path $root $entry.FullName)).Hash) { throw "Hash mismatch $($entry.FullName)" }
            }
            Write-Output "$platform $($zip.Entries.Count) files verified"
        } finally { $zip.Dispose() }
    }
} finally { Pop-Location }
