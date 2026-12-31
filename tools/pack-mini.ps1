param([ValidatePattern('^[0-9]+(\.[0-9]+)*$')][string]$Version = '15.8.3')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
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
            $files = Get-Item "$root/game.js","$root/game.json","$root/project.config.json"
            # wx assets are PNG, tt assets stay webp: collect the whole folder.
            $files += Get-ChildItem -LiteralPath "$root/assets" -File
            $groups = (Get-Content -LiteralPath "$root/game.json" -Raw -Encoding UTF8 | ConvertFrom-Json).subPackages
            if ($groups.Count -ne 6) { throw "Expected six subpackages $platform" }
            $mainBytes = ($files | Measure-Object Length -Sum).Sum
            # WeChat game main package limit is 4 MB; the 3 MB project target only warns.
            if ($mainBytes -ge 4194304) { throw "Main package exceeds 4 MB $platform" }
            if ($mainBytes -ge 3000000) { Write-Warning "$platform main package $mainBytes bytes, over the 3,000,000 target" }
            foreach ($group in $groups) {
                if ($group.root -cne "packs/$($group.name)/" -or $group.name -cnotmatch '^[a-z]+$') { throw 'Invalid pack path' }
                $dir = Join-Path $root $group.root
                $files += Get-Item -LiteralPath "$dir/game.js"
                $files += Get-ChildItem -LiteralPath "$dir/assets" -File -Recurse
            }
            $audio = ($files | Where-Object Extension -eq '.mp3').Count
            if ($audio -ne 90) { throw "Incomplete audio bank $platform ($audio)" }
            if (($files | Measure-Object Length -Sum).Sum -gt 20000000) { throw "Package exceeds 20 MB $platform" }
        }
        $dest = Join-Path (Get-Location).Path "endless-$platform-v0.9.0-dev$Version.zip"
        $stream = [IO.File]::Open($dest,[IO.FileMode]::CreateNew)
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
