#requires -Version 7.4
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Archives,
    [ValidateSet('extras','history','private')][string]$Group='extras',
    [string]$Destination,
    [string]$Path,
    [switch]$Verify,
    [switch]$List,
    [switch]$PreserveLinks
)
$ErrorActionPreference='Stop'
if(!$Destination -and !$Verify -and !$List){throw 'Specify a separate destination or use -List or -Verify.'}
if(!$Verify -and !$List -and !$IsWindows){throw 'Restore paths are for Windows.'}
if(!$List -and !('RestoreGameBackup' -as [type])){
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
public static class RestoreGameBackup {
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
 static extern bool CreateHardLinkW(string link,string original,IntPtr options);
 static void OK(bool value,string message){if(!value)throw new InvalidDataException(message);}
 static string Digest(string file){using var s=File.OpenRead(file);return Convert.ToHexString(SHA256.HashData(s));}
 static void Direct(string p){
  for(var d=new DirectoryInfo(p);d!=null;d=d.Parent)OK(!d.Exists||(d.Attributes&FileAttributes.ReparsePoint)==0,"Linked directory");
 }
 static string Target(string root,string rel){
    OK(!Path.IsPathRooted(rel)&&!rel.Contains(':')&&!rel.Contains('/')&&!rel.Split('\\').Any(s=>s=="."||s==".."||s==""||s.Equals(".git",StringComparison.OrdinalIgnoreCase)||s.EndsWith(".")||s.EndsWith(" ")),"Unsafe name");
    var t=Path.GetFullPath(Path.Combine(root,rel));
    OK(t.StartsWith(root+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase),"Bad path");return t;
 }
 public static string Run(string folder,string kind,string dest,string chosen,bool verify,bool share){
   var opened=new Dictionary<int,ZipArchive>();
   var links=new Dictionary<string,string>();
   var hash=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
   string prefix=File.Exists(Path.Combine(folder,kind+"-index.tsv"))?kind+"-":"";
   var index=Path.Combine(folder,prefix+"index.tsv");
   foreach(var line in File.ReadLines(Path.Combine(folder,prefix+"SHA256SUMS"))){
      if(line.Length==0)continue;
      OK(line.Length>66&&line.Substring(64,2)=="  ","Manifest syntax");hash.Add(line.Substring(66),line.Substring(0,64));
   }
   OK(Digest(index)==hash["index.tsv"],"Index hash mismatch");
   if(!verify){dest=Path.GetFullPath(dest).TrimEnd(Path.DirectorySeparatorChar);Direct(dest);}
   int ok=0,skips=0,reused=0;long bytes=0;
   var buffer=new byte[524288];var dirs=new HashSet<string>();
   try{
    foreach(string row in File.ReadLines(index)){
      var a=row.Split('\t');OK(a.Length==8,"Index columns");
      string rel=a[0];if(chosen.Length>0&&!rel.Equals(chosen.Replace('/','\\'),StringComparison.OrdinalIgnoreCase))continue;
      long length=long.Parse(a[1]);OK(length>=0,"Invalid length");
      string outFile=null,stage=null;FileStream writer=null;
      try{
       if(!verify){
        outFile=Target(dest,rel);var dir=Path.GetDirectoryName(outFile);
        if(dirs.Add(dir)){Direct(dir);Directory.CreateDirectory(dir);Direct(dir);}
        if(File.Exists(outFile)){
           OK((File.GetAttributes(outFile)&FileAttributes.ReparsePoint)==0&&Digest(outFile)==a[2],"An existing file differs: "+rel);
           skips++;continue;
        }
        var key=a[6]+":"+a[2];
        if(share&&a[6]!="-"&&links.TryGetValue(key,out string peer)&&CreateHardLinkW(outFile,peer,IntPtr.Zero)){reused++;continue;}
        stage=Path.Combine(dir,".restoring-"+Guid.NewGuid().ToString("N"));
        writer=new FileStream(stage,FileMode.CreateNew,FileAccess.Write,FileShare.None);
       }
       using var whole=IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
       long size=0;
       foreach(string token in a[7].Split(',')){
        var chunk=token.Split(':');int n=int.Parse(chunk[0]);OK(n>0&&chunk.Length==2&&chunk[1].Length==64,"Chunk reference");
        if(!opened.TryGetValue(n,out var zip)){
          string name=kind+"-"+n.ToString("000")+".zip";string file=Path.Combine(folder,name);
          OK(Digest(file)==hash[name],"Part hash mismatch "+name);
          zip=ZipFile.OpenRead(file);opened.Add(n,zip);
        }
        var e=zip.GetEntry(chunk[1]);OK(e!=null&&e.Length<=buffer.Length&&e.Length+size<=length,"Bad chunk for "+rel);
        int len=(int)e.Length;
        using(var s=e.Open()){s.ReadExactly(buffer,0,len);}
        whole.AppendData(buffer,0,len);writer?.Write(buffer,0,len);size+=len;
       }
       OK(length==size&&Convert.ToHexString(whole.GetHashAndReset())==a[2],"File checksum: "+rel);
       if(!verify){
        writer.Dispose();writer=null;
        OK(Digest(stage)==a[2],"Readback failed "+rel);
        File.SetCreationTimeUtc(stage,DateTime.FromFileTimeUtc(long.Parse(a[4])));
        File.SetLastWriteTimeUtc(stage,DateTime.FromFileTimeUtc(long.Parse(a[3])));
        File.Move(stage,outFile);stage=null;
        var flags=((FileAttributes)int.Parse(a[5])) & (FileAttributes.ReadOnly|FileAttributes.Hidden|FileAttributes.Archive);
        if(flags!=0)File.SetAttributes(outFile,flags);
        if(share&&a[6]!="-")links.TryAdd(a[6]+":"+a[2],outFile);
       }
       ok++;bytes+=size;
      }finally{writer?.Dispose();if(stage!=null&&File.Exists(stage))File.Delete(stage);}
    }
    OK(ok+skips+reused>0,"Nothing matched");
    return "Verified "+ok+" files, "+bytes+" bytes. Existing identical "+skips+". Reused links "+reused+".";
   }finally{foreach(var zip in opened.Values)zip.Dispose();}
 }
}
'@
}
$folder=(Resolve-Path -LiteralPath $Archives).ProviderPath
if($List){
 $index=Join-Path $folder "$Group-index.tsv"
 if(![io.file]::Exists($index)){$index=Join-Path $folder 'index.tsv'}
 foreach($line in [IO.File]::ReadLines($index)){$a=$line.Split([char]9);[pscustomobject]@{Path=$a[0];Bytes=[long]$a[1];SHA256=$a[2]}}
 return
}
$dest=if($Destination){$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Destination)}else{''}
[RestoreGameBackup]::Run($folder,$Group,$dest,[string]$Path,[bool]$Verify,[bool]$PreserveLinks)
