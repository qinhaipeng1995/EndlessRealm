from pathlib import Path
import json,zipfile,hashlib,sys
from PIL import Image
import pypdfium2 as pdf
P=Path('continuity');R=P/'还我星杖_R2'
items=json.loads((P/'items.json').read_text(encoding='utf8'))
last=None;num=0
for i,a in enumerate(items,1):
 d=R/'05_逐镜生成包'/a['id']
 for f in a['files']:
  w,h=Image.open(d/f).size
  assert .4<=w/h<=2.5,(d,f,w,h)
 a['text']={k:(d/(k+'.txt')).read_text(encoding='utf8') for k in a['parts']}
 if last:
  same=last.read_bytes()==(d/'K01.png').read_bytes()
  if a['check'][0]=='共享帧':assert same
  assert (d/'接点.png').exists()
  num+=same
 last=d/'K08.png'
 frames=sorted(d.glob('K??.png'));assert len(frames)==8
 for f in frames:
  w,h=Image.open(f).size;assert w*9==h*16
 assert len(set(hashlib.sha256(f.read_bytes()).digest() for f in frames))==8
 assert '实机' not in a['text']['整段复制']
(R/'从这里开始.html').write_text((P/'desk.html').read_text(encoding='utf8').replace('PAYLOAD',json.dumps(items,ensure_ascii=False)),encoding='utf8')
print(num,len(items),sum(len(a['parts'])-3 for a in items))
for p in R.rglob('*.pdf'):
 x=pdf.PdfDocument(p);print(p.name,len(x))
 for page in x:assert page.render(scale=.3).width
for p in R.rglob('*.xlsx'):
 with zipfile.ZipFile(p) as z:assert z.testzip()==None
assert len(list(R.rglob('*.xlsx')))==7
if 'zip' in sys.argv:
 with zipfile.ZipFile(P/'PROMO_F01_R2.zip','w',zipfile.ZIP_DEFLATED,compresslevel=1) as z:
  for f in R.rglob('*'):
   if f.is_file() and f.suffix!='.ndjson':z.write(f,f.relative_to(P))
 with zipfile.ZipFile(P/'PROMO_F01_R2.zip') as z:print(len(z.namelist()),z.testzip())
