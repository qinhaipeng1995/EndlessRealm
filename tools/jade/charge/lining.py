"""Recess the integrated legacy tassel into the inner tunic. Keep all UVs and rig indices."""
import bpy as b
import numpy as np
import json
from pathlib import Path
out=Path(b.data.filepath).parent
assert out.name=='JV01-E02-R4'
def step(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def tuck(p):
    x,h,f=p.T
    width=.033+.034*step(.218,.36,-h)
    k=(1-step(width-.008,width+.008,abs(x-.125)))*step(.333,.361,f)*step(.157,.219,-h)*(1-step(.375,.395,-h))
    drape=np.stack([(.12-x)*.50,(-.154-h)*.66,(.257-f)*.95],axis=1)
    print('Recess',np.count_nonzero(k>.5))
    return k[:,None]*drape
mesh=b.context.scene.objects['Robe'].data
base=np.array([tuple(v.co) for v in mesh.vertices])
change=tuck(base[:,[0,2,1]]*[1,1,-1])[:,[0,2,1]]*[1,-1,1]
for key in mesh.shape_keys.key_blocks:
    points=np.array([tuple(v.co) for v in key.data])
    key.data.foreach_set('co',(points+change).astype(np.float32).ravel())
mesh.vertices.foreach_set('co',(base+change).astype(np.float32).ravel())
mesh.update()
for tier in ['high','low','battle']:
    name='rest_'+tier+'.glb'
    buf=bytearray((out.parent/'JV01-E02-R3'/name).read_bytes())
    end=20+int.from_bytes(buf[12:16],'little')
    gltf=json.loads(buf[20:end])
    node=next(n for n in gltf['nodes'] if n['name']=='Robe')
    part=gltf['meshes'][node['mesh']]['primitives'][0]
    a=gltf['accessors'][part['attributes']['POSITION']]
    v=gltf['bufferViews'][a['bufferView']]
    points=np.ndarray((a['count'],3),dtype='<f4',buffer=buf,offset=end+8+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4))
    points+=tuck(points.copy())
    a['min']=points.min(0).tolist()
    a['max']=points.max(0).tolist()
    header=json.dumps(gltf,separators=(',',':')).encode()
    header+=b' '*((-len(header))%4)
    binary=buf[end:]
    (out/name).write_bytes(buf[:8]+(20+len(header)+len(binary)).to_bytes(4,'little')+len(header).to_bytes(4,'little')+buf[16:20]+header+binary)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'charge.blend'))
