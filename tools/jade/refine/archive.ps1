$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path 'build/dev16').Path
$path = Join-Path $root 'JV01-C2/jv01_c_r2.zip'
$entries = @('JV01/b1/look_0.png','JV01/b1/look_1.png','JV01/b1/look_2.png',
    'JV01/a2/pose_0001.png','JV01/a2/pose_0002.png','JV01/a2/pose_0003.png','JV01/a2/pose_0005.png','JV01/a2/pose_0007.png',
    'JV01-C2/index.html','JV01-C2/review.html','JV01-C2/original.html','JV01-C2/three-license.txt','JV01-C2/lab.js',
    'JV01-C2/high.js','JV01-C2/low.js','JV01-C2/battle.js','JV01-C2/original/high.js','JV01-C2/original/low.js',
    'JV01-C2/original/battle.js','JV01-C2/takeoff.webp','JV01-C2/steps.png','JV01-C2/front.png',
    'JV01-C2/side.png','JV01-C2/mixed.png','JV01-C2/distance.png','JV01-C2/battle_front.png')
$stream = [IO.File]::Open($path,[IO.FileMode]::Create)
try {
    $archive = [IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($name in $entries) {
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $root $name),$name) | Out-Null
        }
    } finally { $archive.Dispose() }
} finally { $stream.Dispose() }
$archive = [IO.Compression.ZipFile]::OpenRead($path)
try {
    if ($archive.Entries.Count -ne $entries.Count) { throw 'Unexpected archive length' }
    foreach ($name in $entries) {
        $stream = $archive.GetEntry($name).Open()
        try {
            $hash = Get-FileHash -InputStream $stream
            if ($hash.Hash -ne (Get-FileHash -LiteralPath (Join-Path $root $name)).Hash) { throw $name }
        } finally { $stream.Dispose() }
    }
} finally { $archive.Dispose() }
Write-Output $entries.Count
Get-Item -LiteralPath $path | Select-Object FullName, Length
(Get-FileHash -LiteralPath $path).Hash
