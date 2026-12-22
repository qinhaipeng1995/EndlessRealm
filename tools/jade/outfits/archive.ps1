$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path 'build/dev16/JV01').Path
$path = Join-Path $root 'outfits/jv01_b_review.zip'
$entries = @('b1/look_0.png','b1/look_1.png','b1/look_2.png',
    'outfits/index.html','outfits/three-license.txt','outfits/lab.js','outfits/high.js','outfits/low.js')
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
Get-FileHash -LiteralPath $path
