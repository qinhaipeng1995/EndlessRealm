"""Bake local occlusion from the actual quantized game mesh. Run in Blender."""
import sys
import json
import struct
from math import sqrt, cos, sin
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import numpy as np

root=Path('build/dev16/JV01')
revision='r7' if 'r7' in sys.argv else 'r6' if 'r6' in sys.argv else 'r5'
def bake(relative):
    source=root/revision/'source'/relative
    target=root/revision/relative
    target.parent.mkdir(parents=True,exist_ok=True)
    buf=source.read_bytes()
    length=struct.unpack_from('<I',buf,12)[0]
    doc=json.loads(buf[20:20+length])
    data=bytearray(buf[28+length:])
    def read(index,dtype,width):
        accessor=doc['accessors'][index]
        view=doc['bufferViews'][accessor['bufferView']]
        base=view['byteOffset']+accessor.get('byteOffset',0)
        size=np.dtype(dtype).itemsize
        return np.ndarray((accessor['count'],width),dtype,buffer=data,offset=base,
            strides=(view.get('byteStride',size*width),size)).copy()
    coords=[]
    faces=[]
    parts=[]
    for node in doc['nodes']:
        p=doc['meshes'][node['mesh']]['primitives'][0]
        attrs=p['attributes']
        xyz=read(attrs['POSITION'],'<i2',3)*node['scale']+node['translation']
        normal=read(attrs['NORMAL'],'i1',3)/127
        tri=read(p['indices'],'<u2',1).reshape(-1,3).astype(int)
        name=node['name']
        # The raised eye pieces should never cast false shadows onto the cheeks.
        if name not in ('Ink','Amber','Honey','Pearl','Catchlight','Rosewood'):
            faces.extend((tri+len(coords)).tolist())
            coords.extend(xyz.tolist())
        parts.append((name,xyz,normal,tri,attrs))
    tree=BVHTree.FromPolygons(coords,faces,all_triangles=True)
    count=32
    rays=[]
    for i in range(count):
        h=(i+.5)/count
        a=i*2.39996322973
        rays.append((sqrt(h)*cos(a),sqrt(h)*sin(a),sqrt(1-h)))
    stats={}
    for name,xyz,normals,tri,attrs in parts:
        if name.startswith('Sword_') or name in ('Pearl','Ink','Rosewood','Catchlight','DeepBrown'):
            continue
        colors=np.ones((len(xyz),4))
        old=attrs.get('COLOR_0')
        if old is not None:colors=read(old,'<u2',4)/65535
        if name in ('Amber','Honey'):
            y=xyz[:,1]
            bright=(np.max(y)-y)/np.ptp(y)
            colors[:,:3]*=(.31+.69*bright[:,None])
        else:
            ao=np.zeros(len(xyz))
            for j,(pt,normal) in enumerate(zip(xyz,normals)):
                n=Vector(normal).normalized()
                v=n.orthogonal().normalized()
                w=n.cross(v)
                origin=Vector(pt)+n*.16
                total=0
                for a,b,c in rays:
                    dist=tree.ray_cast(origin,v*a+w*b+n*c,15)[3]
                    if dist is not None:total+=(1-dist/15)**2
                ao[j]=total/count
            # One edge-aware pass removes isolated ray noise without crossing seams.
            i=tri.ravel()
            k=np.roll(tri,1,axis=1).ravel()
            weights=np.maximum(0,(normals[i]*normals[k]).sum(axis=1))**3
            smooth=(np.bincount(i,ao[k]*weights,minlength=len(ao))+2*ao)/(np.bincount(i,weights,minlength=len(ao))+2)
            amount={'FaceVertex':.50,'Peach':.52,'HairVertex':.91,'Silk':.83,'Ivory':.80}.get(name,.71)
            colors[:,:3]*=1-amount*np.minimum(1,smooth[:,None]*1.35)*np.array([.88,.97,1.])
            stats[name]=[round(float(np.mean(ao)),4),round(float(np.max(ao)),4)]
        if old is not None:
            accessor=doc['accessors'][old]
            view=doc['bufferViews'][accessor['bufferView']]
            base=view['byteOffset']+accessor['byteOffset']
            target_colors=np.ndarray(colors.shape,'<u2',buffer=data,offset=base,strides=(view['byteStride'],2))
            target_colors[:]=np.rint(colors*65535)
            del target_colors
        else:
            packed=np.rint(colors*255).astype('u1').tobytes()
            doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(packed),target=34962))
            attrs['COLOR_0']=len(doc['accessors'])
            doc['accessors'].append(dict(bufferView=len(doc['bufferViews'])-1,componentType=5121,
                count=len(xyz),type='VEC4',normalized=True))
            data.extend(packed)
    doc['buffers'][0]['byteLength']=len(data)
    meta=json.dumps(doc,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    header=struct.pack('<4sIIII',b'glTF',2,28+len(meta)+len(data),len(meta),0x4e4f534a)
    target.write_bytes(header+meta+struct.pack('<I4s',len(data),b'BIN\0')+data)
    target.with_suffix('.ao.json').write_text(json.dumps(stats,indent=4))
    print(target,target.stat().st_size)

bake('armed/jade_wear.glb')
bake('jade_lite.glb')
