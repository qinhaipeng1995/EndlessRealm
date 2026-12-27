from pathlib import Path
from PIL import Image
import zipfile
root=Path('还我星杖_R2')
base=root/'05_逐镜生成包'
targets=sorted(base.glob('SH*/??_动作顺序.png'))
assert len(targets)==29
with zipfile.ZipFile('R2_上传图补丁.zip','w') as z:
 for p in targets:
  sheet=Image.new('RGB',(1152,1296))
  for j in range(8):
   with Image.open(p.parent/f'K{j+1:02}.png') as frame:
    assert frame.size==(576,324)
    sheet.paste(frame,(j%2*576,j//2*324))
  sheet.save(p)
  z.write(p,p.relative_to(root))
files=list(base.glob('SH*/??_*.png'))
assert len(files)==202
for p in files:
 with Image.open(p) as im:
  assert .4<=im.width/im.height<=2.5,p
  if p in targets:
   for j in range(8):
    x,y=j%2*576,j//2*324
    assert im.crop((x,y,x+576,y+324)).tobytes()==Image.open(p.parent/f'K{j+1:02}.png').convert('RGB').tobytes()
print(len(files),len(targets))
with zipfile.ZipFile('R2_上传图补丁.zip') as z:assert z.testzip() is None
with zipfile.ZipFile('PROMO_F01_R2.zip') as old,zipfile.ZipFile('PROMO_F01_R2_1.zip','w') as out:
 for info in old.infolist():
  p=Path(info.filename)
  if p in targets:out.write(p,info.filename)
  else:out.writestr(info,old.read(info))
with zipfile.ZipFile('PROMO_F01_R2_1.zip') as z:
 assert z.testzip() is None
 for p in targets:assert z.read(p.as_posix())==p.read_bytes()
 print(len(z.namelist()))
