from pathlib import Path
from PIL import Image,ImageDraw
R=next(Path('.').glob('无尽*制作包'))
L=sorted((R/'05_逐镜生成包').glob('SH*'))
for j in range(3):
 out=Image.new('RGB',(1312,940));draw=ImageDraw.Draw(out)
 for y,d in enumerate(L[j*10:j*10+10]):
  draw.text((2,y*94+35),d.name[2:])
  for x,p in enumerate(sorted(d.glob('K*.png'))):out.paste(Image.open(p).resize((160,90)),(30+x*160,y*94))
 out.save('continuity/a%d.jpg'%j,quality=90)
out=Image.new('RGB',(1104,1036));draw=ImageDraw.Draw(out)
for i in range(29):
 x=i//10*368;y=i%10*103;draw.text((x,y+45),str(i+1))
 for k,p in enumerate([L[i]/'K08.png',L[i+1]/'K01.png']):out.paste(Image.open(p).resize((172,97)),(x+20+k*173,y))
out.save('continuity/j.jpg',quality=90)
