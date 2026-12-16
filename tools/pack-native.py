from PIL import Image,ImageChops
from pathlib import Path
from hashlib import sha256
import json,concurrent.futures
out=Path('client/mini/native')
out.mkdir(exist_ok=True)
def pack(k):
 f=Path('client/mini/assets')/(k+'.webp')
 im=Image.open(f)
 t=out/f.name
 im.save(t,'WEBP',quality=83,method=6,alpha_quality=100)
 assert Image.open(t).size==im.size
 assert ImageChops.difference(im.convert('RGBA').getchannel('A'),Image.open(t).convert('RGBA').getchannel('A')).getbbox() is None
 return f.name,sha256(f.read_bytes()).hexdigest(),f.stat().st_size-t.stat().st_size
with concurrent.futures.ThreadPoolExecutor(3) as pool:
 rows=list(pool.map(pack,'meadow flora biomes land waymarks camp brook headwater bridge turf chests spring ruin'.split()))
(out/'sources.json').write_text(json.dumps({k:h for k,h,n in rows},indent=4)+'\n')
print(sum(n for k,h,n in rows),[(k,n) for k,h,n in rows])
