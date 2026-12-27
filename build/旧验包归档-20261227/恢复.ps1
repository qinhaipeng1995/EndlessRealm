#requires -Version 7.4
[CmdletBinding(DefaultParameterSetName='List')]
param(
    [Parameter(ParameterSetName='Some')][string]$Name,
    [Parameter(ParameterSetName='All')][switch]$All,
    [Parameter(ParameterSetName='Check')][switch]$Verify,
    [string]$Destination,
    [string]$Bundle='*'
)
$ErrorActionPreference='Stop'
function Assert-PlainFolder([string]$p){
    for($d=[IO.DirectoryInfo]::new($p);$d;$d=$d.Parent){
        if($d.Exists -and $d.Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Linked directory $d"}
    }
}
if(!$Destination){$Destination=Split-Path $PSScriptRoot -Parent}
$root=[IO.Path]::GetFullPath($Destination).TrimEnd('\')+'\'
Assert-PlainFolder $root
$count=0
foreach($archive in Get-ChildItem -LiteralPath $PSScriptRoot -File -Filter '*.zip' | Where-Object {$_.BaseName -like $Bundle}){
    if($archive.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked archive'}
    $hold=$archive.OpenRead()
    try{
        if($Name -or $All -or $Verify){
            $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($hold))
            if($digest -ne [IO.File]::ReadAllText($archive.FullName+'.sha256').Trim()){throw "Archive checksum $archive"}
            $hold.Position=0
        }
        $z=[IO.Compression.ZipArchive]::new($hold,'Read',$true)
        try{
            $reader=[IO.StreamReader]::new($z.GetEntry('index.tsv').Open())
            try{$lines=$reader.ReadToEnd().TrimEnd().Split([char]10)}finally{$reader.Dispose()}
            foreach($line in $lines){
                $rel,$length,$hash,$written,$created,$blocks=$line.TrimEnd().Split([char]9)
                if(!$rel -or $rel -match '[/:]' -or $rel -match '(^|\\)\.\.?(\\|$)' -or $rel.StartsWith('\')){throw 'Unexpected path'}
                if($Name -and $Name -ine $rel){continue}
                $count++
                if(!$Name -and !$All -and !$Verify){[pscustomobject]@{Bundle=$archive.BaseName;MiB=[math]::Round([long]$length/1MB,2);Name=$rel};continue}
                $path=[IO.Path]::GetFullPath($root+$rel)
                if(!$path.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)){throw 'Outside destination'}
                $tmp=$null;$out=$null
                $sha=[Security.Cryptography.IncrementalHash]::CreateHash([Security.Cryptography.HashAlgorithmName]::SHA256)
                try{
                    if(!$Verify){
                        $parent=[IO.Path]::GetDirectoryName($path)
                        Assert-PlainFolder $parent
                        if([IO.File]::Exists($path)){Write-Warning "Exists, skipped $rel";continue}
                        if([IO.DriveInfo]::new([IO.Path]::GetPathRoot($path)).AvailableFreeSpace -lt ([long]$length+400MB)){throw 'Low free space'}
                        [void][IO.Directory]::CreateDirectory($parent)
                        Assert-PlainFolder $parent
                        $tmp=$path+'.'+[guid]::NewGuid().ToString('N')+'.tmp'
                        $out=[IO.File]::Open($tmp,'CreateNew','Write','None')
                    }
                    $size=0L
                    $buf=[byte[]]::new(262144)
                    foreach($b in $blocks.Split(',')){
                        $entry=$z.GetEntry($b)
                        if(!$entry -or $entry.Length -gt $buf.Length -or $size+$entry.Length -gt [long]$length){throw 'Invalid archive entry'}
                        $s=$entry.Open()
                        try{$s.ReadExactly($buf,0,$entry.Length)}finally{$s.Dispose()}
                        $sha.AppendData($buf,0,$entry.Length)
                        if($out){$out.Write($buf,0,$entry.Length)}
                        $size+=$entry.Length
                    }
                    if($size -ne [long]$length -or [Convert]::ToHexString($sha.GetHashAndReset()) -cne $hash){throw "Hash mismatch $rel"}
                    if($out){
                        $out.Dispose()
                        if((Get-FileHash -LiteralPath $tmp).Hash -cne $hash){throw 'Write error'}
                        [IO.File]::SetCreationTimeUtc($tmp,[datetime]::FromFileTimeUtc([long]$created))
                        [IO.File]::SetLastWriteTimeUtc($tmp,[datetime]::FromFileTimeUtc([long]$written))
                        [IO.File]::Move($tmp,$path)
                        "Restored $rel"
                    }
                }finally{if($out){$out.Dispose()};$sha.Dispose();if($tmp -and [IO.File]::Exists($tmp)){[IO.File]::Delete($tmp)}}
            }
        }finally{$z.Dispose()}
    }finally{$hold.Dispose()}
}
if(!$count){throw 'No matching entries'}
if($Verify){"Verified $count files"}
