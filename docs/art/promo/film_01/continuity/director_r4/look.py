from pathlib import Path
from PIL import Image,ImageDraw
r=Path('还我星杖_R2/05_逐镜生成包')
refs={f.stem[3:]:f for f in sorted(r.glob('*/0?_*.png')) if not any(k in f.name for k in ['站位','顺序','尾帧'])}
if __name__=='__main__':
    files=list(refs.values())+sorted(Path('motion_r3/还我星杖_R3/整段导演稿').glob('*/上传/*.png'))
    print(list(refs))
    im=Image.new('RGB',(960,1060)); d=ImageDraw.Draw(im)
    for i,f in enumerate(files):
        t=Image.open(f);t.thumbnail((157,84));x=i%6*160;y=i//6*106;im.paste(t,(x,y));d.text((x,y+84),str(i)+' '+f.parent.parent.name[:4])
    im.save('director_r4/look.jpg')
