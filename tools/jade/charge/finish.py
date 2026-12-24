"""JV01-E02 R4. Work from the retained R3 rig, never the public package."""
import bpy as b
import json
import numpy as np
from pathlib import Path
from math import sin,cos,pi,radians
from mathutils import Vector as V, Quaternion
src=Path(b.data.filepath)
assert src.parent.name=='JV01-E02-R3'
out=src.parents[1]/'JV01-E02-R4'
out.mkdir(exist_ok=True)
s=b.context.scene
s.frame_set(319)
rig=s.objects['Jade']
robe=s.objects['Robe']
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
gold=(.88,.456,.086)
honey=(.55,.205,.029)
bright=(1,.699,.219)
jade=(.013,.46,.284)
mint=(.087,.816,.612)
trim=(.86,.48,.128)
tau=pi*2
def rgb(c,f):return [min(1,k*f) for k in c]
def make(name,bone):
    global item
    item={'name':name,'p':[],'f':[],'color':[],'weights':[],'delta':[[],[]] if bone!='SwordSocket' else [],'bone':bone}
    collection.append(item)
def pt(p,color,bind=None):
    item['p'].append(list(p))
    item['color'].append(color)
    item['weights'].append(bind[0] if bind else {item['bone']:1})
    for j,k in enumerate(item['delta']):k.append(list(bind[1][j]) if bind else [0,0,0])
def stitch(start,n,length,cap=False):
    for i in range(length-1):
        for j in range(n):
            u=start+i*n+j
            v=start+i*n+(j+1)%n
            item['f'].extend([[u,v,u+n],[v,v+n,u+n]])
    if cap:
        end=start+n*(length-1)
        for j in range(1,n-1):item['f'].extend([[start,start+j+1,start+j],[end,end+j,end+j+1]])
def tube(path,rad,color,normal,n,bind=None):
    start=len(item['p'])
    for i,p in enumerate(path):
        d=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        w=normal.cross(d).normalized()
        h=d.cross(w).normalized()
        for j in range(n):
            a=tau*j/n
            k=rad[i] if isinstance(rad,list) else rad
            pt(p+(cos(a)*w+sin(a)*h)*k,color,bind[i] if bind else None)
    stitch(start,n,len(path),True)
def orb(p,x,y,z,c,n):
    start=len(item['p'])
    m=n//2+1
    if x.cross(y).dot(z)<0:x=-x
    for i in range(m):
        a=.001+(pi-.002)*i/(m-1)
        for j in range(n):
            t=tau*j/n
            pt(p+(x*cos(t)+y*sin(t))*sin(a)-z*cos(a),c)
    stitch(start,n,m,True)
def oval(p,x,y,z,c,n):orb(p,x*X,y*Y,z*Z,c,n)
def guard():
    make('LotusGuard','SwordSocket')
    p=V((.577,-.3094,-.0765))
    up=V((.436,0,.9)).normalized()
    side=V((.9,0,-.436)).normalized()
    # Convex gold petals, a nested stone and a raised rim on both faces.
    for sign in (-1,1):
        face=Y*sign
        for i in range(4):
            a=tau*i/4
            w=side*cos(a)+up*sin(a)
            h=up*cos(a)-side*sin(a)
            center=p+w*(.052 if i%2==0 else .037)+face*.035
            span=.039 if i%2==0 else .026
            orb(center,w*span,h*.03,face*.014,gold,rounds)
            orb(center+face*.010,w*(span*.78),h*.021,face*.009,jade,rounds)
            if quality>0:
                path=[center+face*.018+w*(span*.68*cos(t))+h*(.018*sin(t)) for t in np.linspace(0,tau,rounds+1)]
                tube(path,.0034,bright,face,6)
        orb(p+face*.045,side*.039,up*.038,face*.019,bright,rounds)
        orb(p+face*.057,side*.029,up*.029,face*.017,jade,rounds)
        orb(p+face*.071+up*.009-side*.009,side*.008,up*.006,face*.004,mint,8)
# Sample the hem with the original rig weights and both cloth shape deltas.
points=np.array([tuple(v.co) for v in robe.data.vertices])
keys=robe.data.shape_keys.key_blocks
delta=np.array([[tuple(v.co) for v in k.data] for k in list(keys)[1:]])-points
x,y,z=points.T
angle=np.degrees(np.arctan2(x-.101,y+.165))
radius=np.hypot(x-.101,y+.165)
def hem():
    make('GiltHem','Root')
    for side in [-1,1]:
        stations=[]
        for a in np.linspace(10,137,64):
            ids=np.where((np.abs(angle*side-a)<2.7)&(z<-.36)&(radius>.23))[0]
            if not len(ids):continue
            j=ids[np.argmin(z[ids]+.25*np.abs(np.radians(angle[ids]*side-a)))]
            stations.append((j,a))
        assert len(stations)>55
        coords=[]
        links=[]
        for i,(v,a) in enumerate(stations):
            ids=[j for j,_ in stations[max(0,i-2):i+3]]
            r=float(radius[ids].mean())
            pos=V((.101+side*r*sin(radians(a)),-.165+r*cos(radians(a)),float(z[ids].mean())+.003))
            coords.append(pos)
            weights={}
            for j in ids:
                for g in robe.data.vertices[j].groups:
                    name=robe.vertex_groups[g.group].name
                    weights[name]=weights.get(name,0)+g.weight/len(ids)
            links.append((weights,delta[:,ids].mean(1).tolist()))
        tube(coords,.0155,trim,Z,8 if quality else 6,links)
        if quality:
            inner=[p+Z*.015-(V((p.x-.101,p.y+.165,0))).normalized()*.004 for p in coords]
            tube(inner,.0048,bright,Z,6,links)
def sash():
    make('SilkTassel','Root')
    p=V((.166,-.409,-.151))
    oval(p,.055,.024,.045,honey,rounds)
    for j in range(4):
        a=j*pi/2
        pos=p+.038*(X*cos(a)+Z*sin(a))
        oval(pos,.028,.022,.026,bright,rounds)
        oval(pos-Y*.012,.021,.016,.019,jade,rounds)
    oval(p-.026*Y,.03,.017,.03,gold,rounds)
    oval(p-.035*Y,.021,.014,.021,jade,rounds)
    oval(p-.054*Z,.013,.014,.032,honey,10)
    base=p-.082*Z-.02*Y+.016*X
    oval(base,.034,.026,.026,bright,rounds)
    oval(base-.022*Z,.032,.027,.009,honey,rounds)
    # Varying-radius silk bundle. A pair of morph keys swings it clear of the scabbard.
    n=[20,32,48][quality]
    rings=[0,.12,.34,.61,.90,1]
    start=len(item['p'])
    for t in rings:
        c=base+V((.126*t**1.25,-.008-.027*t,-.021-.120*t))
        for j in range(n):
            a=tau*j/n
            f=.84+.16*cos(a*(n//4))
            r=(.022+.032*t**1.5)*(.95+.05*cos(a*(n//4)))
            v=c+V((r*cos(a),r*.63*sin(a),r*.49*cos(a)+.004*t*sin(4*a)))
            offset=[V((.052,-.004,.041))*t**1.45,V((-.040,.004,-.019))*t**1.4]
            pt(v,rgb(bright if t>.9 else gold,f),({'Root':1},offset))
    stitch(start,n,len(rings),True)
def motion(t):
    a=sin((t-3)*tau/18)
    push=sin(pi*min(1,max(0,(t-10)/19)))**2
    return [max(0,a)*.5+.49*push,max(0,-a)*.58*(1-push)]
def expression(t,values):
    phase=sin(pi*min(1,max(0,(t-10)/18)))**2
    return [.24+.48*phase,.54-.16*phase,values[2],values[3]]
def build_mesh(data):
    name=data['name']
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(data['p'],[],data['f'])
    mesh.update()
    for face in mesh.polygons:face.use_smooth=True
    colors=mesh.color_attributes.new(name='Palette',type='FLOAT_COLOR',domain='POINT')
    for px,col in zip(colors.data,data['color']):px.color=(*col,1)
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    attr=tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Palette'
    bsdf=tree.nodes.get('Principled BSDF')
    tree.links.new(attr.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=.31
    bsdf.inputs['Metallic'].default_value=.24
    mesh.materials.append(mat)
    obj=b.data.objects.new(name,mesh)
    s.collection.objects.link(obj)
    obj.parent=rig
    groups={}
    for i,ws in enumerate(data['weights']):
        for g,w in ws.items():
            if g not in groups:groups[g]=obj.vertex_groups.new(name=g)
            groups[g].add([i],w,'REPLACE')
    modifier=obj.modifiers.new('Rig','ARMATURE')
    modifier.object=rig
    if data['delta']:
        obj.shape_key_add(name='Basis')
        for j,d in enumerate(data['delta']):
            key=obj.shape_key_add(name=['Sweep','Settle'][j],from_mix=False)
            for i,offset in enumerate(d):key.data[i].co=V(data['p'][i])+V(offset)
            for i,row in enumerate(tracks):
                key.value=row[name]['weights'][j]
                key.keyframe_insert('value',frame=302+i/2)
tracks=json.loads((src.parent/'motion.json').read_text())
metrics=json.loads((src.parent/'metrics.json').read_text())
def finger_points(material):
    obj=s.objects['Sword'].evaluated_get(b.context.evaluated_depsgraph_get())
    return [obj.data.vertices[i].co.copy() for p in obj.data.polygons if obj.data.materials[p.material_index].name==material for i in p.vertices]
elbow=rig.pose.bones['Elbow.L']
palm=rig.pose.bones['Palm.L']
s.frame_set(302)
anchor=palm.matrix.inverted()@V(metrics[0]['hand'])
face=s.objects['HairFace'].data.shape_keys.key_blocks
for i,row in enumerate(tracks):
    t=i/2
    if 12<t<21:
        s.frame_set(302+i//2,subframe=.5*(i%2))
        phase=sin(pi*(t-12)/9)**2
        q=elbow.matrix.to_quaternion()
        elbow.rotation_quaternion=elbow.rotation_quaternion@q.inverted()@Quaternion(Z,radians(-21*phase))@q
        elbow.keyframe_insert('rotation_quaternion',frame=302+t)
        b.context.view_layer.update()
        q=(elbow.parent.matrix.inverted()@elbow.matrix).to_quaternion()
        row['Elbow.L']['rotation']=[q.x,q.y,q.z,q.w]
        grip=finger_points('Leather')
        hand=sum(grip,V())/len(grip)
        tip=max(finger_points('Frost'),key=lambda p:(p-hand).length)
        metrics[i].update(hand=list(hand),tip=list(tip),gap=(hand-palm.matrix@anchor).length,wrist=elbow.vector.angle(palm.vector)*180/pi)
    row['SilkTassel']={'weights':motion(t)}
    row['GiltHem']=row['Robe']
    row['HairFace']['weights']=expression(t,row['HairFace']['weights'])
    for j in (0,1):
        face[j+1].value=row['HairFace']['weights'][j]
        face[j+1].keyframe_insert('value',frame=302+t)
for tier,quality,rounds in [('high',2,16),('low',1,12),('battle',0,8)]:
    collection=[]
    guard()
    hem()
    sash()
    print(tier,[(item['name'],len(item['f'])) for item in collection])
    if quality==2:
        for obj in collection:build_mesh(obj)
    (out/('ornaments_'+tier+'.json')).write_text(json.dumps(collection,separators=(',',':')))
(out/'motion.json').write_text(json.dumps(tracks,separators=(',',':')))
(out/'metrics.json').write_text(json.dumps(metrics))
s.frame_set(319)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'charge.blend'))
