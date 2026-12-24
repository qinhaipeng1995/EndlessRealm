"""R5: fixed length sagittal leg solve, secondary fabric motion and sole contact traces."""
import bpy as b
import numpy as np
from mathutils import Vector as V,Quaternion as Q
from math import sin,cos,pi,atan2,acos,hypot,radians
from pathlib import Path
import json
src=Path(b.data.filepath).parent
assert src.name=='JV01-E02-R4'
dest=src.parent/'JV01-E02-R5'
dest.mkdir(exist_ok=True)
s=b.context.scene
rig=s.objects['Jade']
bones=rig.pose.bones
rows=json.loads((src/'motion.json').read_text())
metrics=json.loads((src/'metrics.json').read_text())
X=(1,0,0)
Z=(0,0,1)
def update():b.context.view_layer.update()
def at(i):s.frame_set(302+i//2,subframe=.5*(i%2))
def smooth(v):
    v=np.clip(v,0,1)
    return v*v*(3-2*v)
def pulse(t,a,c,d,e):return float(smooth((t-a)/(c-a))*(1-smooth((t-d)/(e-d))))
def spin(name,axis,deg):
    p=bones[name]
    q=p.matrix.to_quaternion()
    p.rotation_quaternion=p.rotation_quaternion@q.inverted()@Q(axis,radians(deg))@q
def face(name,q):
    p=bones[name]
    p.rotation_quaternion=p.rotation_quaternion@p.matrix.to_quaternion().inverted()@q
def mesh(name):return s.objects[name].evaluated_get(b.context.evaluated_depsgraph_get()).data
def coords(m):
    a=np.empty(len(m.vertices)*3,'f')
    m.vertices.foreach_get('co',a)
    return a.reshape(-1,3)
def flutter(name,p):
    x,y,z=p.T
    if name in ('Upper','Lower'):
        upper=name=='Upper'
        u=np.clip((.035-x)/.75,0,1)
        free=smooth((u-.08)/.9)
        bend=smooth((u-.06)/.42)
        phase=u*9.2+(.7 if upper else 2.0)
        fold=.009*np.sin(72*y+21*z+4*u)*bend
        base=np.stack([-.037*free,(.022 if upper else .028)*free+fold,(-.042 if upper else -.036)*free+.014*bend*np.sin(phase)],1)
        A=np.stack([.011*free*np.cos(phase),.020*free*np.sin(phase),.047*free*np.cos(phase)],1)
        B=np.stack([.011*free*np.sin(phase),-.020*free*np.cos(phase),.047*free*np.sin(phase)],1)
        return base,[A,B]
    a=np.arctan2(x-.101,y+.165)
    u=smooth((-z-.239)/.27)*smooth((np.hypot(x-.101,y+.165)-.116)/.154)
    back=smooth((y+.38)/.45)
    phase=7*a+3.5*z
    fold=.013*u*np.sin(phase)
    base=np.stack([fold*np.sin(a),fold*np.cos(a)+.038*u*back,.042*u*back+.013*u*np.cos(phase)],1)
    A=np.stack([.019*u*np.cos(phase),.035*u*back,.035*u*back+.011*u*np.sin(phase)],1)
    return base,[A]
# Store the same rest offsets and relative keys for Blender and the three meshes.
fabrics={}
for name in ['Upper','Lower','Robe','GiltHem']:
    o=s.objects[name]
    m=o.data
    p=coords(m).astype(float)
    mat=rig.matrix_world.inverted()@o.matrix_world
    scale=mat[0][0]
    assert all(abs(mat[i][j]-scale*int(i==j))<.00001 for i in range(3) for j in range(3))
    diff,targets=flutter(name,p*scale+np.array(mat.translation))
    m.vertices.foreach_set('co',(p+diff/scale).astype('f').ravel())
    if m.shape_keys:
        for key in m.shape_keys.key_blocks:
            pts=np.empty_like(p,dtype='f')
            key.data.foreach_get('co',pts.ravel())
            key.data.foreach_set('co',(pts+diff/scale).astype('f').ravel())
    else:o.shape_key_add(name='Basis')
    m.update()
    keys=[]
    for j,delta in enumerate(targets):
        k=o.shape_key_add(name=['Breeze','Echo'][j],from_mix=False)
        k.slider_min=-1
        k.data.foreach_set('co',(p+(diff+delta)/scale).astype('f').ravel())
        keys.append(k)
    fabrics[name]=keys
for tier in ['high','low','battle']:
    data=(src/('jade_'+tier+'.glb')).read_bytes()
    end=20+int.from_bytes(data[12:16],'little')
    doc=json.loads(data[20:end])
    blocks=[]
    for name in fabrics:
        node=next(n for n in doc['nodes'] if n.get('name')==(name+'Ribbon' if name in ('Upper','Lower') else name))
        prim=doc['meshes'][node['mesh']]['primitives'][0]
        a=doc['accessors'][prim['attributes']['POSITION']]
        v=doc['bufferViews'][a['bufferView']]
        p=np.ndarray((a['count'],3),dtype='<f4',buffer=data,offset=end+8+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4))
        diff,targets=flutter(name,p[:,[0,2,1]]*[1,-1,1])
        blocks.extend([(offset[:,[0,2,1]]*[1,1,-1]).astype('<f4').tobytes() for offset in [diff]+targets])
    (dest/('fabric_'+tier+'.bin')).write_bytes(b''.join(blocks))
at(0)
grip=bones['Palm.L'].matrix.inverted()@V(metrics[0]['hand'])
sword=s.objects['Sword'].data
def part(material):return [i for poly in sword.polygons if sword.materials[poly.material_index].name==material for i in poly.vertices]
handle=part('Leather')
tip=part('Frost')
rest=coords(s.objects['Boots'].data)
samples=[np.where((rest[:,2]<-.9)&((rest[:,0]>.101)==side)&((rest[:,1]<-.229)==front))[0] for side in [True,False] for front in [False,True]]
changed=['Root','Head','Chest','Arm.L','Arm.R','Upper','Lower','UpperEnd','LowerEnd','Ponytail']+[part+'.'+side for side in 'LR' for part in ['Thigh','Shin','Boot']]
def feet(i):
    t=i/2
    active=pulse(t,12,16.5,17.2,22)
    extra=pulse(t,20,23.1,24.5,28.5)
    upper={name:bones[name].matrix.to_quaternion() for name in ['Head','Arm.L','Arm.R','Upper','Lower']}
    spin('Chest',X,1.7+5*active-1.7*extra)
    update()
    face('Head',Q(X,radians(1.7*active))@upper['Head'])
    bones['Head'].scale=(1.118,)*3
    face('Arm.L',upper['Arm.L'])
    face('Arm.R',Q(Z,radians(-11*active))@upper['Arm.R'])
    face('Upper',Q(X,radians(-2.0-4.5*extra))@upper['Upper'])
    face('Lower',Q(X,radians(-4.6-3.3*extra))@upper['Lower'])
    update()
    spin('Ponytail',X,3.6*extra+1.8*active+4.8*pulse(t%18,2,4,5.5,8))
    spin('UpperEnd',X,2.5*sin(t*pi/9-.9)-2.7*extra)
    spin('LowerEnd',X,3.9*sin(t*pi/9-1.8)-2.0)
    for side in 'LR':
        thigh,shin,boot=[bones[n+'.'+side] for n in ['Thigh','Shin','Boot']]
        hip,knee,ankle=[p.head.copy() for p in [thigh,shin,boot]]
        q=boot.matrix.to_quaternion()
        length=1.078
        thigh.scale=(length,)*3
        boot.scale=(1.027,)*3
        # Follow the original foot plant, opening the stride only on the attacking pass.
        leg=(knee-hip)
        calf=(ankle-knee)
        l1=hypot(leg.y,leg.z)*length
        l2=hypot(calf.y,calf.z)*length
        y,z=(ankle-hip).yz
        y*=length
        z*=length
        if side=='R':
            ys=[-.205,-.307,-.432,-.526,-.582,-.492,-.398,-.308,-.213,-.122,-.061]
            zs=[-.667,-.677,-.684,-.707,-.748,-.805,-.809,-.811,-.809,-.795,-.762]
            weight=pulse(t,13,15.5,20,23)
            tilt=-5.5*active
        else:
            ys=[-.085,-.052,.047,.184,.270,.218,.135,.064,-.046,-.171,-.317]
            zs=[-.792,-.758,-.732,-.718,-.717,-.671,-.665,-.646,-.642,-.652,-.66]
            weight=pulse(t,13,15.5,18,21)
            tilt=13*active
        y+=weight*(float(np.interp(t,range(13,24),ys))-hip.y-y)
        z+=weight*(float(np.interp(t,range(13,24),zs))-hip.z+.065*active-z)
        # Let the leading heel reach the turf before the pelvis absorbs the landing.
        if side=='R':z-=.026*pulse(t,17,17.5,17.5,18)
        r=min(l1+l2-.001,max(abs(l1-l2)+.001,hypot(y,z)))
        line=atan2(y,-z)
        alpha=line-acos(np.clip((l1*l1+r*r-l2*l2)/(2*l1*r),-1,1))
        beta=line+acos(np.clip((l2*l2+r*r-l1*l1)/(2*l2*r),-1,1))
        if weight<.001:continue
        spin(thigh.name,X,(alpha-atan2(leg.y,-leg.z))*180/pi)
        update()
        delta=shin.tail-shin.head
        spin(shin.name,X,(beta-atan2(delta.y,-delta.z))*180/pi)
        update()
        face(boot.name,Q(X,radians(tilt))@q)
    update()
    # Use actual sole vertices for height and contact, including rotational changes.
    z=coords(mesh('Boots'))[:,2].min()
    goal=metrics[i]['heel']
    hop=max(0,goal+.95)
    goal=-.95+hop*(.83-.55*active)
    bones['Root'].location+=bones['Root'].bone.matrix_local.to_3x3().inverted()@V((0,0,goal-float(z)))
    update()
for i,row in enumerate(rows):
    at(i)
    t=i/2
    u=t*pi/9
    active=pulse(t,10,16,18,27)
    for name,keys in fabrics.items():
        lag=.44 if name=='Upper' else 1.44
        weights=[cos(u-lag),sin(u-lag)] if len(keys)==2 else [.30+.39*active+.24*sin(2*u-1.25)]
        node=name+'Ribbon' if name in ('Upper','Lower') else name
        row.setdefault(node,{'weights':[]})['weights']=row.get(node,{}).get('weights',[])[:2]+weights
        for key,val in zip(keys,weights):
            key.value=val
            key.keyframe_insert('value',frame=302+t)
    feet(i)
    for name in changed:
        p=bones[name]
        for prop in ['location','rotation_quaternion','scale']:p.keyframe_insert(prop,frame=302+t)
for i,row in enumerate(rows):
    at(i)
    for name in changed:
        p=bones[name]
        m=p.parent.matrix.inverted()@p.matrix if p.parent else Q(X,-pi/2).to_matrix().to_4x4()@p.matrix
        v,q,scale=m.decompose()
        row[name]={'translation':list(v),'rotation':[q.x,q.y,q.z,q.w],'scale':list(scale)}
    vertices=coords(mesh('Sword'))
    hand=vertices[handle].mean(0,dtype=np.float64)
    distal=vertices[tip].astype(float)
    point=distal[np.argmax(np.linalg.norm(distal-hand,axis=1))]
    shoe=coords(mesh('Boots'))
    trace=[]
    for sample in samples:
        pts=shoe[sample]
        low=pts[:,2].min()
        p=pts[pts[:,2]<low+.025].mean(0)
        trace.append([float(.202-p[0]),float(low),float(-p[1])])
    metrics[i].update(tip=point.tolist(),hand=hand.tolist(),heel=float(shoe[:,2].min()),sole=trace,gap=(V(hand)-bones['Palm.L'].matrix@grip).length)
print('Stride',[(n,metrics[n*2]['heel']) for n in range(14,21)],'grip',max(m['gap'] for m in metrics))
(dest/'motion.json').write_text(json.dumps(rows,separators=(',',':')))
(dest/'metrics.json').write_text(json.dumps(metrics))
at(34)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(dest/'charge.blend'))
