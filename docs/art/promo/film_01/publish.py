import json,zipfile,hashlib,html,shutil
from pathlib import Path
from pypdf import PdfReader
from PIL import Image
from xml.etree import ElementTree as ET
import pypdfium2 as pdf
R=next(Path('.').glob('无尽*制作包'))
s="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>还我星杖！｜导演台</title>
<style>body{margin:auto;max-width:1100px;background:#f7f5ec;color:#153846;font:16px/1.7 Microsoft Yahei,sans-serif;padding:24px}nav{position:sticky;top:0;background:#f7f5ec;padding:8px 0}a,button{color:white;background:#006961;padding:6px 10px;border-radius:7px;border:0;cursor:pointer;text-decoration:none;display:inline-block;margin:2px}article{scroll-margin-top:120px;background:white;padding:22px;border-radius:18px;margin:24px 0}img{width:100%;border-radius:12px}pre{font:inherit;white-space:pre-wrap}summary{cursor:pointer;color:#007067;font-weight:bold}strong{color:#aa4b28}h2{margin:0}</style>
<h1>还我星杖！　/　无尽荒境</h1>导演台　·　180 秒　·　16∶9　·　24 fps　｜　先试 03、14、23。解压后使用。<br>
<a href="01_导演剧本/导演分镜册.pdf">分镜册</a><a href="00_使用说明/即梦生成操作指南.pdf">操作指南</a><a href="07_实机与片尾/公共测试版_竖屏无声.webm">实录</a>
<p>多图模式按参考序号上传，八格图放最后。首尾帧模式只传 K01 和 K08。图片为动作参考，角色转向、道具和出场时机以脚本为准。第 29、30 镜直接后期合成。</p>
<nav>"""+''.join(f'<a href="#SH{i:02}">{i:02}</a>' for i in range(1,31))+'</nav>'
for d in sorted((R/'05_逐镜生成包').glob('SH*')):
 path=d.relative_to(R).as_posix()
 frames=sorted(d.glob('K*.png'));assert len(frames)==8
 assert len({hashlib.sha256(f.read_bytes()).digest() for f in frames})==8
 for f in frames:
  with Image.open(f) as a:assert a.width*9==a.height*16;a.verify()
 def read(n):return html.escape((d/(n+'.txt')).read_text(encoding='utf8'))
 s+=f'<article id="{d.name}"><h2>{d.name}　{read("分镜脚本").splitlines()[-8].split()[-1]}　→　{read("分镜脚本").splitlines()[-1].split()[-1]}</h2><img loading="lazy" src="{path}/八格连续分镜.png"><br>'
 for f in sorted(d.glob('参考*.png'))+[d/'八格连续分镜.png',frames[0],frames[-1]]:
  s+=f'<a href="{path}/{f.name}" target="_blank">{f.stem}</a>'
 s+='<pre>'+read('参考图上传顺序')+'</pre>'
 for n in ['多图参考提示词','首尾帧提示词','失败简化版','分镜脚本']:
  s+=f'<details><summary>{n}</summary><pre>{read(n)}</pre><button onclick="copyText(this)">复制文本</button></details>'
 s+='</article>'
s+='<script>async function copyText(b){let p=b.previousElementSibling;try{await navigator.clipboard.writeText(p.innerText);b.innerText="已复制"}catch{let r=document.createRange();r.selectNodeContents(p);let s=getSelection();s.removeAllRanges();s.addRange(r);b.innerText="已选中，请按 Ctrl+C"}}</script>'
(R/'从这里开始.html').write_text(s,encoding='utf8')
for f in R.rglob('*.pdf'):
 doc=pdf.PdfDocument(f);print(f.name,len(doc))
 for p in doc:
  bm=p.render(scale=.4);assert bm.width>0
for f in R.rglob('*.xlsx'):
 with zipfile.ZipFile(f) as z:
  assert not z.testzip()
  rows=ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('.//{*}row')
  print(f.name,len(rows));assert len(rows) in [18,31]
assert len(list(R.rglob('K??.png')))==240
assert len(list((R/'02_角色资产').glob('C*/??.png')))==40
with zipfile.ZipFile('promo_f01.zip','w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
 for f in R.rglob('*'):
  if f.is_file() and f.suffix!='.ndjson':z.write(f)
with zipfile.ZipFile('promo_f01.zip') as z:print(len(z.namelist()),z.testzip(),Path('promo_f01.zip').stat().st_size)
