// Loaded by clean-history.ps1. Paths are derived from the game root, never from a ZIP entry.
using System;
using System.IO;
using System.IO.Compression;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Win32.SafeHandles;

namespace EndlessRealm {
    public sealed class History {
        readonly string project, stage, journal, version;
        readonly DateTime cutoff;
        readonly Dictionary<string, Package> packages = new Dictionary<string, Package>();
        readonly List<Item> plan = new List<Item>();
        class Package { public string File, Hash; public int Count; }
        class Item {
            public string Path, Key, Entry, Hash;
            public long Size, Modified, Created;
            public string Line() {
                return string.Join("\t", Path, Key, Entry, Hash, Size, Modified, Created);
            }
        }
        public long Bytes { get; private set; }
        public int Count { get { return plan.Count; } }
        public int Protected { get; private set; }

        const FileAttributes Unsafe = FileAttributes.ReparsePoint | FileAttributes.Offline | FileAttributes.System;
        static readonly Regex Scratch = new Regex(
            @"^(?:extracted(?:-[a-zA-Z0-9-]+)?|(?:mini|web)-extracted|(?:download|web)-(?:candidate|final|public|unpacked)|checks/[a-zA-Z0-9_-]+)$");
        static readonly Regex Media = new Regex(@"^client/assets/[a-zA-Z0-9_./-]+\.(png|webp|jpg)$");
        static readonly Regex Platform = new Regex(
            @"^(?:game\.(?:js|json)|project\.config\.json|(?:assets|packs)/[a-zA-Z0-9_./-]+\.(?:js|json|webp|png|jpg|mp3|wav|woff2?))$");
        static readonly Regex SafePath = new Regex(@"^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*(?:/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)*$");
        static void Check(bool ok, string reason) { if (!ok) throw new IOException(reason); }
        static string Digest(Stream s) {
            using (var sha = SHA256.Create())
                return BitConverter.ToString(sha.ComputeHash(s)).Replace("-", "").ToLowerInvariant();
        }

        // Reject junctions on every component. This is also used to protect receipts and restore targets.
        public static void Direct(string directory) {
            for (var d = new DirectoryInfo(directory); d != null; d = d.Parent)
                Check(d.Exists && (d.Attributes & FileAttributes.ReparsePoint) == 0, "Unsafe path: " + d.FullName);
        }
        public static void Regular(string path) {
            Direct(Path.GetDirectoryName(path));
            Check(File.Exists(path) && (File.GetAttributes(path) & Unsafe) == 0, "Unavailable file: " + path);
        }
        [StructLayout(LayoutKind.Sequential)]
        struct Info { public uint attributes, cl, ch, al, ah, wl, wh, volume, high, low, links, idh, idl; }
        [DllImport("kernel32.dll", SetLastError=true)]
        static extern bool GetFileInformationByHandle(SafeFileHandle handle, out Info info);
        static bool Independent(FileStream s) {
            Info i;
            return GetFileInformationByHandle(s.SafeFileHandle, out i) && i.links == 1;
        }
        public History(string root, string name, string number, DateTime before) {
            Check(Regex.IsMatch(number, @"^\d+\.\d+\.\d+$"), "Invalid version");
            Check(name == "integration_" + number.Replace('.', '_'), "Unexpected integration directory");
            project = Path.GetFullPath(root);
            stage = Path.Combine(project, "build", name);
            version = number;
            cutoff = before;
            journal = Path.Combine(project, "build", "history-retention", name + ".tsv");
            Direct(stage);
            Regular(Path.Combine(stage, "release.json"));
        }
        public void Add(string key, string hash, int count) {
            Check(key == "wx" || key == "tt" || key == "mini-party", "Unexpected platform");
            Check(Regex.IsMatch(hash, "^[a-f0-9]{64}$") && count > 0 && count < 4000, "Invalid release ledger");
            string file = Path.Combine(project, "releases", "dev"+version, "endless-"+key+"-v0.9.0-dev"+version+".zip");
            Regular(file);
            packages.Add(key, new Package { File=file, Hash=hash, Count=count });
        }
        public void AddWeb(string hash, int count) {
            // Some old web packages exist ONLY here. Read them, never move them.
            if (string.IsNullOrEmpty(hash)) return;
            Check(Regex.IsMatch(hash, "^[a-f0-9]{64}$") && count > 0 && count < 4000, "Invalid web ledger");
            string build = Path.Combine(stage,"build");
            Direct(build);
            string fileName = "endless-web-party-dev"+version+".zip";
            foreach (var d in new DirectoryInfo(build).GetDirectories()) {
                if ((d.Attributes & Unsafe) != 0) continue;
                string file = Path.Combine(d.FullName, fileName);
                if (!File.Exists(file)) continue;
                Regular(file);
                Check(!packages.ContainsKey("web"), "Ambiguous web package");
                packages.Add("web", new Package { File=file, Hash=hash, Count=count });
            }
        }
        static bool Matches(string path, string key, string entry) {
            if (!SafePath.IsMatch(path) || path.Contains("..") || path.Contains("./")) return false;
            if (key == "wx" || key == "tt")
                return Platform.IsMatch(entry) && path == "build/mini/" + key + "/" + entry;
            if (!path.EndsWith("/"+entry, StringComparison.Ordinal)) return false;
            string area = path.Substring(0, path.Length-entry.Length-1);
            if (!Scratch.IsMatch(area)) return false;
            if (key == "mini-party")
                return entry == "build/mini/mini-wx.html" || entry == "build/mini/mini-tt.html";
            return key == "web" && (entry == "client/play.js" || Media.IsMatch(entry));
        }
        string Target(string path) {
            string absolute = Path.GetFullPath(Path.Combine(stage, path.Replace('/','\\')));
            Check(absolute.StartsWith(stage+"\\",StringComparison.OrdinalIgnoreCase), "Path escapes history");
            return absolute;
        }
        void Guard() {
            Direct(stage);
            Check(!File.Exists(Path.Combine(stage,".keep")) && !Directory.Exists(Path.Combine(stage,".keep")), "Pinned");
        }
        void Probe(DirectoryInfo d) {
            Check((d.Attributes & Unsafe) == 0, "Linked folder");
            foreach (var f in d.GetFileSystemInfos()) {
                Check((f.Attributes & Unsafe) == 0, "Linked or offline file");
                Check(f.LastWriteTimeUtc < cutoff && f.CreationTimeUtc < cutoff, "Recently changed");
                Check(!Regex.IsMatch(f.Name, @"(?i)^(?:\.keep|\.git|\.env.*|PG_VERSION|.*\.(?:pid|lock|pem|key|pfx))$"), "Pinned or active");
                if (f is DirectoryInfo) Probe((DirectoryInfo)f);
            }
        }
        void WithPackages(Action<Dictionary<string, ZipArchive>> work) {
            Check(packages.Count >= 3 && packages.ContainsKey("mini-party"), "Missing release packages");
            var open = new Dictionary<string, ZipArchive>();
            var streams = new List<FileStream>();
            try {
                foreach (var pair in packages) {
                    var p = pair.Value;
                    Regular(p.File);
                    var file = File.OpenRead(p.File);
                    streams.Add(file);
                    Check(Digest(file) == p.Hash, "Archive mismatch: "+pair.Key);
                    file.Position=0;
                    var zip = new ZipArchive(file, ZipArchiveMode.Read, true);
                    open.Add(pair.Key, zip);
                    Check(zip.Entries.Count == p.Count && zip.Entries.Select(e=>e.FullName).Distinct().Count()==p.Count, "Entry list mismatch");
                }
                work(open);
            } finally {
                foreach (var zip in open.Values) zip.Dispose();
                foreach (var f in streams) f.Dispose();
            }
        }
        static string HashEntry(ZipArchiveEntry e) {
            Check(e != null && e.Length >= 0 && e.Length < 128L*1024*1024, "Invalid ZIP entry");
            using (var data = e.Open()) return Digest(data);
        }
        void Consider(string path, string key, ZipArchiveEntry entry) {
            if (!Matches(path,key,entry.FullName)) return;
            string target = Target(path);
            var f = new FileInfo(target);
            if (!f.Exists) return;
            Regular(target);
            if ((f.Attributes & (Unsafe|FileAttributes.ReadOnly)) != 0 || f.Length != entry.Length) { Protected++; return; }
            string hash;
            using (var stream = File.Open(target, FileMode.Open, FileAccess.Read, FileShare.None)) {
                if (!Independent(stream)) { Protected++; return; }
                hash = Digest(stream);
            }
            if (hash != HashEntry(entry)) { Protected++; return; }
            plan.Add(new Item { Path=path, Key=key, Entry=entry.FullName, Hash=hash,
                Size=f.Length, Modified=f.LastWriteTimeUtc.ToFileTimeUtc(), Created=f.CreationTimeUtc.ToFileTimeUtc() });
            Bytes += f.Length;
        }
        public void Run(bool apply) {
            Guard();
            Probe(new DirectoryInfo(stage));
            var areas = new List<string>();
            foreach (var d in new DirectoryInfo(stage).GetDirectories()) {
                if (Scratch.IsMatch(d.Name)) areas.Add(d.Name);
                else if (d.Name=="checks") foreach (var c in d.GetDirectories())
                    if (Scratch.IsMatch("checks/"+c.Name)) areas.Add("checks/"+c.Name);
            }
            WithPackages(zips => {
                foreach (var zip in zips) {
                    bool platform = zip.Key=="wx" || zip.Key=="tt";
                    foreach (var e in zip.Value.Entries) {
                        if (platform) Consider("build/mini/"+zip.Key+"/"+e.FullName,zip.Key,e);
                        else foreach (var area in areas) Consider(area+"/"+e.FullName,zip.Key,e);
                    }
                }
                if (!apply || plan.Count == 0) return;
                Probe(new DirectoryInfo(stage));
                Guard();
                Direct(Path.GetDirectoryName(journal));
                // Persist the entire recovery map before the first deletion. A partial run remains recoverable.
                using (var s = new FileStream(journal,FileMode.CreateNew,FileAccess.Write,FileShare.None))
                using (var log = new StreamWriter(s,new UTF8Encoding(false))) {
                    foreach (var item in plan) log.WriteLine(item.Line());
                    log.Flush(); s.Flush(true);
                }
                foreach (var item in plan) {
                    string path=Target(item.Path);
                    Guard();
                    Regular(path);
                    var f=new FileInfo(path);
                    Check(f.LastWriteTimeUtc.ToFileTimeUtc()==item.Modified && f.CreationTimeUtc.ToFileTimeUtc()==item.Created, "Changed after preview");
                    using (var stream=File.Open(path, FileMode.Open, FileAccess.Read, FileShare.None))
                        Check(Independent(stream) && Digest(stream)==item.Hash, "Changed or shared");
                    File.Delete(path);
                }
            });
        }
        public static void WriteReport(string directory, string json) {
            Direct(directory);
            string target = Path.Combine(directory, "last-run.json");
            string tmp = target+".new-"+Guid.NewGuid().ToString("N");
            using (var stream=File.Open(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            using (var w=new StreamWriter(stream,new UTF8Encoding(false))) w.WriteLine(json);
            if (File.Exists(target)) { Regular(target); File.Replace(tmp,target,null); }
            else File.Move(tmp,target);
        }
        public void Restore() {
            Regular(journal);
            WithPackages(zips => {
                foreach (var line in File.ReadAllLines(journal)) {
                    var c = line.Split('\t');
                    Check(c.Length==7 && Matches(c[0],c[1],c[2]), "Invalid receipt");
                    string target=Target(c[0]);
                    Direct(Path.GetDirectoryName(target));
                    if (File.Exists(target)) { Protected++; continue; }
                    var e=zips[c[1]].GetEntry(c[2]);
                    Check(HashEntry(e)==c[3] && e.Length==long.Parse(c[4]), "Recovery mismatch");
                    string temp=target+".restore-"+Guid.NewGuid().ToString("N");
                    using (var stream=File.Open(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None))
                    using (var src=e.Open()) src.CopyTo(stream);
                    try {
                        using (var stream=File.OpenRead(temp)) Check(Digest(stream)==c[3], "Bad restored content");
                        File.SetCreationTimeUtc(temp,DateTime.FromFileTimeUtc(long.Parse(c[6])));
                        File.SetLastWriteTimeUtc(temp,DateTime.FromFileTimeUtc(long.Parse(c[5])));
                        File.Move(temp,target);
                        Bytes+=e.Length;
                        plan.Add(new Item { Path=c[0] });
                    } finally { if (File.Exists(temp)) File.Delete(temp); }
                }
            });
        }
    }
}
