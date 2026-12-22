$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path 'build/dev16/JV01').Path
$path = Join-Path $root 'polish/jv01_c_review.zip'
$entries = @('b1/look_0.png','b1/look_1.png','b1/look_2.png',
    'a2/pose_0001.png','a2/pose_0002.png','a2/pose_0003.png','a2/pose_0005.png','a2/pose_0007.png',
    'polish/index.html','polish/review.html','polish/original.html','polish/three-license.txt','polish/lab.js',
    'polish/high.js','polish/low.js','polish/battle.js','polish/original/high.js','polish/original/low.js',
    'polish/original/battle.js','polish/run_front.webp','polish/run_side.webp','polish/base_front.png',
    'polish/base_side.png','polish/high_front.png','polish/low_front.png','polish/battle_front.png','polish/base_battle.png')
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
Get-Item -LiteralPath $path | Select-Object FullName, Length
(Get-FileHash -LiteralPath $path).Hash
