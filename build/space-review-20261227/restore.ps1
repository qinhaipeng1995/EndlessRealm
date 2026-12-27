#requires -Version 7.0
[CmdletBinding(SupportsShouldProcess)]
param([Parameter(Mandatory)][string]$RelativePath)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$manifest = Join-Path $PSScriptRoot 'verified-groups.jsonl'
if ((Get-FileHash -LiteralPath $manifest -Algorithm SHA256).Hash -ne '5822D81B080125572FE373204D0C11C0FEABA698D976048980978A23B4E1ED8B') {
    throw '清单已变动，停止还原。'
}
$rel = $RelativePath.Replace('/','\')
if (!$rel.StartsWith('build\') -or $rel.Contains('..') -or $rel.Contains(':')) {
    throw '请输入清单内以 build 开头的项目相对路径。'
}
$selected = $null
foreach ($line in [IO.File]::ReadAllLines($manifest)) {
    $group = ConvertFrom-Json -InputObject $line
    $selected = $group.files | Where-Object { $_.p -eq $rel } | Select-Object -First 1
    if ($selected) { break }
}
if (!$selected) { throw '此路径不在去重清单中。' }
function Read-ArchiveItem([string]$name) {
    $file = Join-Path $root $name
    $part = $file
    while ($part -ne $root) {
        if (!$part.StartsWith($root + '\') -or ([IO.File]::GetAttributes($part) -band [IO.FileAttributes]::ReparsePoint)) {
            throw '路径发生重定向。'
        }
        $part = [IO.Path]::GetDirectoryName($part)
    }
    return Get-Item -LiteralPath $file -Force
}
$old = Read-ArchiveItem $selected.p
if (!$old.IsReadOnly) { throw '目标已经可写，不进行替换。' }
if ((Get-FileHash -LiteralPath $old.FullName).Hash -ne $group.h) { throw '文件内容已经改变。' }
if (!$PSCmdlet.ShouldProcess($old.FullName, '还原为独立可写文件')) { return }
$peer = $null
foreach ($entry in $group.files) {
    if ($entry.p -eq $selected.p) { continue }
    $candidate = Read-ArchiveItem $entry.p
    if ($candidate.IsReadOnly) { $peer = $candidate; break }
}
$tmp = Join-Path $old.DirectoryName ('.independent-' + [guid]::NewGuid().ToString('N'))
[IO.File]::Copy($old.FullName, $tmp, $false)
try {
    [IO.File]::SetAttributes($tmp,[IO.FileAttributes]::Archive)
    [IO.File]::SetCreationTimeUtc($tmp,[datetime]::FromFileTimeUtc([long]$selected.ct))
    [IO.File]::SetLastWriteTimeUtc($tmp,[datetime]::FromFileTimeUtc([long]$selected.tm))
    if ((Get-FileHash -LiteralPath $tmp).Hash -ne $group.h) { throw '复制校验失败。' }
    $changed = $false
    try {
        [IO.File]::SetAttributes($old.FullName,[IO.FileAttributes]::Archive)
        [IO.File]::Move($tmp,$old.FullName,$true)
        $changed = $true
    } finally {
        if (!$changed) { [IO.File]::SetAttributes($old.FullName, [IO.FileAttributes]'Archive, ReadOnly') }
        if ($peer) { [IO.File]::SetAttributes($peer.FullName, [IO.FileAttributes]'Archive, ReadOnly') }
    }
    if ((Get-FileHash -LiteralPath $old.FullName).Hash -ne $group.h) { throw '还原后校验失败。' }
    Write-Output "已还原独立副本 $($old.FullName)"
} finally {
    if ([IO.File]::Exists($tmp)) { Remove-Item -LiteralPath $tmp -Force }
}
