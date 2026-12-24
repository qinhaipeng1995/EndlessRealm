param([switch]$R2,[switch]$R3,[switch]$R4)
if($R4){$R3=$true}
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = if ($R2) { (Resolve-Path 'build/dev16/JV01-D2').Path } else { (Resolve-Path 'build/dev16/JV01-D').Path }
$path = Join-Path $root $(if ($R2) { 'jv01_d_r2.zip' } else { 'jv01_d_review.zip' })
$entries = @('index.html','stage.js','three-license.txt','sword.webp','check.png','d01.png','d02.png','d03.png','clay.png')
if ($R2) { $entries += 'compare.png' }
if ($R3) {
    $root = (Resolve-Path 'build/dev16/JV01-D3').Path
    $path = Join-Path $root 'jv01_d_r3.zip'
    $entries += @('compare.png','d04.png','d05.png','d06.png','d07.png','d08.png','stride.png')
}
if ($R4) {
    $root = (Resolve-Path 'build/dev16/JV01-D4').Path
    $path = Join-Path $root 'jv01_d_r4.zip'
    $entries += @('details.png','portrait.png','focus.png','cloth.png','locks.png','hit.png','miss.png','expressions.png','contact.png')
}
foreach ($suit in 'original','wind','star','jade') {
    foreach ($tier in 'high','low','battle') {
        $entries += "$suit/jade_$tier.js"
    }
}
foreach ($name in $entries) {
    if (!(Test-Path -LiteralPath (Join-Path $root $name) -PathType Leaf)) { throw $name }
}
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
