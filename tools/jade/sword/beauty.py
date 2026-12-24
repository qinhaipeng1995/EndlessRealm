"""D4. Append expression and secondary hair animation to the editable rig and its three GLBs."""
from pathlib import Path
import bpy
import json,struct
import numpy as np

src=Path(bpy.data.filepath)
assert src.parent.parent.name=='JV01-D3'
dest=src.parents[2]/'JV01-D4'/src.parent.name
dest.mkdir(parents=True,exist_ok=True)
names=['Resolve','Smile','Flinch','Locks']

def ease(v,a,b):
    t=np.clip((v-a)/(b-a),0,1)
    return t*t*(3-2*t)

def swell(t,a,b,c,d):
    return ease(t,a,b)*(1-ease(t,c,d))

def targets(pos):
    x,y,z=pos.T
    u=x-.101
    d=np.abs(u)
    s=np.sign(u)
    def mask(x0,y0,w,h):
        return np.exp(-((d-x0)/w)**2-((y-y0)/h)**2)*ease(z,.29,.37)
    brow=mask(.071,.389,.079,.031)
    eye=mask(.097,.323,.073,.054)
    cheek=mask(.133,.267,.064,.042)
    corner=mask(.054,.252,.031,.020)
    lip=mask(0,.247,.044,.015)
    # Move the inner brow, compress the eye from above and retract the smile.
    focus=np.stack([-.006*brow*s, (.22*(d-.114)-.003)*brow-.22*eye*(y-.300)-.012*corner+.002*lip,.002*cheek],1)
    smile=np.stack([s*.003*corner,.005*corner+.004*cheek-.001*lip+.005*brow,.003*cheek+.002*corner],1)
    flinch=np.stack([-.003*eye*s,-.58*(y-.318)*eye+.009*brow-.017*corner+.004*lip,.002*lip],1)
    # Small outer curl separation, tapered out before the tie and ear line.
    tip=ease(-u,.31,.66)*ease(y,.36,.56)*(1-ease(z,.01,.27))
    curl=np.sin(21*y+5*z+2.6*x)
    locks=np.stack([-.019*tip,tip*(.023*curl+.010),tip*(.031*np.cos(19*y+2*z)-.008)],1)
    return [np.where(np.abs(v)<.000005,0,v).astype('<f4') for v in (focus,smile,flinch,locks)]

def motion(t):
    focus=.24*swell(t,0,6,42,48)
    flick=0.
    for a in [33,57,104,120,135,181]:
        focus+=swell(t,a-7,a-2,a+1,a+7)
        flick+=swell(t,a-2,a+2,a+3,a+7)-.36*swell(t,a+3,a+6,a+6.5,a+9)
    focus+=.54*swell(t,149,160,190,211)
    flinch=swell(t,66,68,69,74)
    smile=(1-min(1,focus))*(1-flinch)*(.76+.22*swell(t,78,84,87,94))
    gait=swell(t,0,6,42,48)
    bounce=gait*np.sin((t-6)*np.pi*2/9-1.42)
    return [min(1,focus),smile,flinch,np.clip(.38+.23*bounce+.32*flick+.18*swell(t,148,165,187,210),0,1)]

rows=np.array([motion(t*.5) for t in range(433)],dtype='<f4')
# A delayed follow-through should never reset the ends at a loop boundary.
for start,end in [(0,216),(6,24),(24,42),(48,66),(66,78),(78,96),(96,144),(144,216)]:
    rows[end*2]=rows[start*2]
starts=[0,0,6,24,42,48,66,78,96,112,128,96,144,168,192,144]
def export_glb(tier):
    file='jade_'+tier+'.glb'
    data=(src.parent/file).read_bytes()
    end=20+struct.unpack_from('<I',data,12)[0]
    g=json.loads(data[20:end])
    buf=bytearray(data[end+8:])
    def append(a,target=None):
        view=dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes)
        if target:view['target']=target
        g['bufferViews'].append(view)
        buf.extend(a.tobytes())
        buf.extend(bytes((-len(buf))%4))
        return len(g['bufferViews'])-1
    def acc(**kw):
        g['accessors'].append(kw)
        return len(g['accessors'])-1
    node=next(i for i,n in enumerate(g['nodes']) if n['name']=='HairFace')
    mesh=g['meshes'][g['nodes'][node]['mesh']]
    prim=mesh['primitives'][0]
    a=g['accessors'][prim['attributes']['POSITION']]
    view=g['bufferViews'][a['bufferView']]
    assert 'byteStride' not in view and a['componentType']==5126 and a['count']<65536
    pos=np.frombuffer(buf,'<f4',a['count']*3,view['byteOffset']+a.get('byteOffset',0)).copy().reshape(-1,3)
    mesh['extras']=dict(targetNames=names)
    mesh['weights']=rows[0].tolist()
    prim['targets']=[]
    for delta in targets(pos):
        idx=np.where((delta!=0).any(axis=1))[0].astype('<u2')
        assert len(idx)>5
        sparse=dict(count=len(idx),indices=dict(bufferView=append(idx),componentType=5123),
                    values=dict(bufferView=append(delta[idx])))
        n=acc(componentType=5126,type='VEC3',count=len(pos),sparse=sparse,
            min=delta.min(axis=0).tolist(),max=delta.max(axis=0).tolist())
        prim['targets'].append(dict(POSITION=n))
    # Share a single motion table across all 16 cuts.
    table=append(rows)
    for clip,start in zip(g['animations'],starts):
        clock=max((s['input'] for s in clip['samplers']),key=lambda i:g['accessors'][i]['count'])
        count=g['accessors'][clock]['count']
        assert count==round(g['accessors'][clock]['max'][0]*48)+1
        out=acc(bufferView=table,byteOffset=2*start*16,count=4*count,type='SCALAR',componentType=5126)
        clip['channels'].append(dict(sampler=len(clip['samplers']),target=dict(node=node,path='weights')))
        clip['samplers'].append(dict(input=clock,output=out,interpolation='LINEAR'))
    for mat in g['materials']:
        if mat['name']=='Linen':mat['pbrMetallicRoughness']['roughnessFactor']=.83
        if mat['name']=='Jade silk':mat['pbrMetallicRoughness']['roughnessFactor']=.43
    g['buffers'][0]['byteLength']=len(buf)
    meta=json.dumps(g,separators=(',',':')).encode()
    meta+=b' '*((-len(meta))%4)
    header=struct.pack('<4s4I',b'glTF',2,28+len(meta)+len(buf),len(meta),0x4E4F534A)
    (dest/file).write_bytes(header+meta+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
    print('D4',src.parent.name,tier,len(pos),28+len(meta)+len(buf)-len(data))

for tier in ['high','low','battle']:export_glb(tier)
s=bpy.context.scene
o=s.objects['HairFace']
assert not o.data.shape_keys and np.allclose(np.array(o.matrix_world),np.eye(4),atol=.0001)
o.shape_key_add(name='Basis')
xyz=np.empty(len(o.data.vertices)*3,dtype='f')
o.data.vertices.foreach_get('co',xyz)
xyz=xyz.reshape(-1,3)
pos=xyz[:,[0,2,1]].copy()
pos[:,2]*=-1
for i,delta in enumerate(targets(pos)):
    key=o.shape_key_add(name=names[i],from_mix=False)
    delta=delta[:,[0,2,1]].copy()
    delta[:,1]*=-1
    key.data.foreach_set('co',(xyz+delta).ravel())
    for j,row in enumerate(rows):
        key.value=row[i]
        key.keyframe_insert('value',frame=74+j*.5)
for curve in o.data.shape_keys.animation_data.action.fcurves:
    for key in curve.keyframe_points:key.interpolation='LINEAR'
for name,val in [('Jade silk',.43),('Linen',.83)]:
    m=bpy.data.materials.get(name)
    if m and m.use_nodes:
        for node in m.node_tree.nodes:
            if node.type=='BSDF_PRINCIPLED':node.inputs['Roughness'].default_value=val
s.frame_set(74)
s.render.filepath=str(dest/'beauty_')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'beauty.blend'))
