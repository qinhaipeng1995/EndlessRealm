"""R3 rest-space shaping. Use the same deformation on D4 Blender and all exported LODs."""
import json
import numpy as np
from math import pi

def smooth(a,b,x):
    u=np.clip((x-a)/(b-a),0,1)
    return u*u*(3-2*u)

def sculpt(name,p):
    # Work in Z-up Blender coordinates.
    x,y,z=p.T
    if name=='HairFace':
        # Parallel and perpendicular distances from the hair clasp.
        d=(.048-x)*.815+(y-.034)*.579
        w=(x-.048)*.579+(y-.034)*.815
        mask=smooth(.115,.465,d)*smooth(.062,.205,y)
        curl=.048*np.sin(8.4*d-1.4)+.012*np.sin(14*d+.4)
        lift=.058+curl-.10*(z-.53)+.023*np.cos(w*13.5+d*7)
        fan=.12*w+.016*np.sin(9*d+4*z)
        length=.021*(1-np.cos(d*5.8))
        return p+mask[:,None]*np.stack([-.815*length+.579*fan,.579*length+.815*fan,lift],1)
    u=x-.101
    v=y+.165
    a=np.arctan2(u,v)
    r=np.hypot(u,v)
    back=smooth(-.19,.19,v)
    hem=smooth(.224,.61,-z)*smooth(.07,.175,r)
    phase=10*a+3.4*z+1.7*np.sin(3*a)
    pleat=.018*np.cos(phase)+.007*np.cos(6*a+z*6)+.005*np.cos(16*a-z*3)
    fold=hem*(.026+pleat+.035*back)
    # Wind lifts and pulls the back panels behind the hip. Leave the belt fixed.
    dx=fold*np.sin(a)
    dy=fold*np.cos(a)+hem*(.019+.125*back)
    dz=hem*(.008+.084*back+.008*np.sin(phase)+.016*np.cos(4*a))+.034*back*smooth(.25,.44,-z)
    return p+np.stack([dx,dy,dz],1)

def reshape(objects):
    for name in ('HairFace','Robe'):
        mesh=objects[name].data
        points=np.empty((len(mesh.vertices),3),np.float32)
        mesh.vertices.foreach_get('co',points.ravel())
        rest=sculpt(name,points)
        for key in mesh.shape_keys.key_blocks:
            key.data.foreach_get('co',points.ravel())
            key.data.foreach_set('co',sculpt(name,points).astype(np.float32).ravel())
        mesh.vertices.foreach_set('co',rest.astype(np.float32).ravel())
        mesh.update()

def shape_glbs(original,out):
    for tier in ('high','low','battle'):
        file='jade_'+tier+'.glb'
        src=(original/file).read_bytes()
        end=20+int.from_bytes(src[12:16],'little')
        doc=json.loads(src[20:end])
        data=bytearray(src[end+8:])
        def read(idx,subset=False):
            a=doc['accessors'][idx]
            if 'bufferView' not in a:
                sparse=a.get('sparse')
                if not sparse:
                    return np.zeros((0 if subset else a['count'],3),dtype=np.float32)
                val=sparse['values']
                v=doc['bufferViews'][val['bufferView']]
                return np.ndarray((sparse['count'],3),dtype='<f4',buffer=data,offset=v.get('byteOffset',0)+val.get('byteOffset',0))
            v=doc['bufferViews'][a['bufferView']]
            assert a['componentType']==5126 and a['type']=='VEC3'
            return np.ndarray((a['count'],3),dtype='<f4',buffer=data,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4))
        def entries(idx):
            a=doc['accessors'][idx]
            if 'bufferView' in a:return slice(None)
            if 'sparse' not in a:return slice(0,0)
            spec=a['sparse']['indices']
            view=doc['bufferViews'][spec['bufferView']]
            return np.frombuffer(data,dtype={5121:'u1',5123:'<u2',5125:'<u4'}[spec['componentType']],count=a['sparse']['count'],offset=view.get('byteOffset',0)+spec.get('byteOffset',0))
        def transform(p):
            bx=p[:,[0,2,1]]*np.array([1,-1,1])
            return sculpt(name,bx)[:,[0,2,1]]*np.array([1,1,-1])
        seen=set()
        for node in doc['nodes']:
            name=node.get('name')
            if name not in ('Robe','HairFace'):continue
            for part in doc['meshes'][node['mesh']]['primitives']:
                attr=part['attributes']
                if attr['POSITION'] in seen:continue
                seen.add(attr['POSITION'])
                coords=read(attr['POSITION'])
                p=coords.astype(np.float64)
                result=transform(p)
                # Transform normals by cofactor of the local Jacobian.
                i,j,k=[(transform(p+e)-transform(p-e))*5000 for e in np.eye(3)*.0001]
                basis=np.stack([np.cross(j,k),np.cross(k,i),np.cross(i,j)],2)
                def adjust(n):
                    v=np.einsum('nij,nj->ni',basis,n)
                    return v/np.maximum(1.e-9,np.linalg.norm(v,axis=1,keepdims=True))
                normal=read(attr['NORMAL'])
                new=adjust(normal)
                for target in part.get('targets',[]):
                    if 'POSITION' in target:
                        ids=entries(target['POSITION'])
                        delta=read(target['POSITION'],True)
                        delta[:]=transform(p[ids]+delta)-result[ids]
                    if 'NORMAL' in target:
                        ids=entries(target['NORMAL'])
                        delta=read(target['NORMAL'],True)
                        n=normal.copy()
                        n[ids]+=delta
                        delta[:]=adjust(n)[ids]-new[ids]
                normal[:]=new
                coords[:]=result
                assert np.isfinite(coords).all() and np.isfinite(normal).all()
                for a in [attr['POSITION']]+[t['POSITION'] for t in part.get('targets',[]) if 'POSITION' in t]:
                    entry=doc['accessors'][a]
                    arr=read(a)
                    if 'bufferView' not in entry:arr=np.vstack([arr,np.zeros(3)])
                    entry['min']=arr.min(0).tolist()
                    entry['max']=arr.max(0).tolist()
        assert len(seen)>=2
        header=json.dumps(doc,separators=(',',':')).encode()
        header+=b' '*((-len(header))%4)
        content=src[:8]+(28+len(header)+len(data)).to_bytes(4,'little')+len(header).to_bytes(4,'little')+src[16:20]+header+src[end:end+8]+data
        (out/('rest_'+tier+'.glb')).write_bytes(content)
        print('Sculpted',tier,len(seen))
