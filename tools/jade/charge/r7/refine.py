"""Run from the R5 charge.blend. All changes, including keys and hair, go to R7."""
import bpy as b, numpy as np, json
from mathutils import Quaternion as Q, Vector as V
from math import pi,cos,sin,radians,atan2,hypot,acos
from pathlib import Path
src=Path(b.data.filepath).parent
assert src.name=='JV01-E02-R5'
dest=src.parent/'JV01-E02-R7'
s=b.context.scene
rig=s.objects['Jade']
bones=rig.pose.bones
rows=json.loads((src/'motion.json').read_text())
metrics=json.loads((src/'metrics.json').read_text())
X=(1,0,0)
Z=(0,0,1)
def at(i):s.frame_set(302+i//2,subframe=.5*(i%2))
def update():b.context.view_layer.update()
def smooth(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def pulse(t,a,c,d,e):return smooth((t-a)/(c-a))*smooth((e-t)/(e-d))
def spin(p,axis,deg):
    if isinstance(p,str):p=bones[p]
    q=p.matrix.to_quaternion()
    p.rotation_quaternion=p.rotation_quaternion@q.inverted()@Q(axis,radians(deg))@q
def coords(mesh):
    a=np.empty(len(mesh.vertices)*3,'f')
    mesh.vertices.foreach_get('co',a)
    return a.reshape(-1,3)
def mesh(n):return s.objects[n].evaluated_get(b.context.evaluated_depsgraph_get()).data
# Swept cross sections in local ponytail space. Increase the root volume,
# keep the narrow channel between curls and flex the tips on separate beats.
tiers=json.loads((src.parent/'JV01-E02-R3/curls.json').read_text())
for name,(around,div) in dict(high=(32,7),low=(18,5),battle=(12,3)).items():
    item=tiers[name]
    p=np.array(item['points'])
    A=np.zeros_like(p)
    B=np.zeros_like(p)
    ix=0
    for j,span in enumerate([7,8,8,6]):
        for k in range(span*div+1):
            u=k/(span*div)
            sl=slice(ix,ix+around)
            ring=p[sl]
            center=ring.mean(0)
            w=smooth(u/.40)
            theta=2*pi*np.arange(around)/around
            flare=.20*(1-w)+.10*sin(pi*u)+.10*smooth((u-.62)/.35)
            split=.12*sin(pi*u)*np.cos(3*theta+u*2+j)
            ring[:]=center+(ring-center)*(1+flare+split[:,None])
            ring+=np.array([(.018-.011*j)*w,.028*w+.02*u*j/3,[.033,.012,-.005,.011][j]*w])
            lag=2.7*u+.43*j
            strength=u**1.7
            A[sl]=strength*np.array([.034*sin(lag),.023*cos(lag),.047*sin(lag+.45)])
            B[sl]=strength*np.array([-.034*cos(lag),.023*sin(lag),-.047*cos(lag+.45)])
            for n in range(around):
                value=(1.18-.16*j/3)*(.98+.13*cos(3*theta[n]+u*2+j))
                item['colors'][ix+n]=[c*value for c in item['colors'][ix+n]]
            ix+=around
    assert ix==len(p)
    item.update(points=p.tolist(),targets=[A.tolist(),B.tolist()])
(dest/'locks.json').write_text(json.dumps(tiers,separators=(',',':')))
o=s.objects['SilkLocks']
p=np.array(tiers['high']['points'])
o.data.vertices.foreach_set('co',p.astype('f').ravel())
o.data.update()
m=o.data.materials[0].node_tree.nodes.get('Principled BSDF')
m.inputs['Roughness'].default_value=.405
m.inputs['Base Color'].default_value=(.087,.033,.022,1)
o.shape_key_add(name='Basis')
keys=[]
for k,d in zip(['Crest','Release'],tiers['high']['targets']):
    key=o.shape_key_add(name=k,from_mix=False)
    key.slider_min=-1
    key.data.foreach_set('co',(p+np.array(d)).astype('f').ravel())
    keys.append(key)
face=list(s.objects['HairFace'].data.shape_keys.key_blocks)[1:]
at(0)
grip=bones['Palm.L'].matrix.inverted()@V(metrics[0]['hand'])
sword=s.objects['Sword'].data
def part(name):return [i for poly in sword.polygons if sword.materials[poly.material_index].name==name for i in poly.vertices]
handle,tip=part('Leather'),part('Frost')
rest=coords(s.objects['Boots'].data)
samples=[np.where((rest[:,2]<-.9)&((rest[:,0]>.101)==side)&((rest[:,1]<-.229)==front))[0] for side in [True,False] for front in [False,True]]
changed=['Root','Arm.L','Elbow.L','Hand.L','Ponytail']+[n+'.'+side for side in 'LR' for n in ['Thigh','Shin','Boot']]
def gait(t):
    # Preserve thigh length and the boot world orientation. Ease into the
    # support interval ahead of contact. Track a fixed boot-local point.
    for side,offset in [('R',0),('L',9)]:
        phase=(t-offset+3)%18-3
        if phase<-2 or phase>6.5:continue
        thigh,shin,boot=[bones[n+'.'+side] for n in ('Thigh','Shin','Boot')]
        rot=boot.matrix.to_quaternion()
        hip=thigh.head.copy()
        leg=shin.head-hip
        calf=boot.head-shin.head
        y,z=(boot.head-hip).yz
        w=pulse(phase,-2,0,5,6.5)
        # The ankle advances as the heel rolls onto the toe.
        goal=-.332+.0675*phase+.078*pulse(phase,3,5.5,6,7)
        y+=w*(goal-boot.head.y)
        l1,l2=hypot(*leg.yz),hypot(*calf.yz)
        r=min(l1+l2-.0005,hypot(y,z))
        alpha=atan2(y,-z)-acos(np.clip((l1*l1+r*r-l2*l2)/(2*l1*r),-1,1))
        beta=atan2(y,-z)+acos(np.clip((l2*l2+r*r-l1*l1)/(2*l2*r),-1,1))
        spin(thigh,X,(alpha-atan2(leg.y,-leg.z))*180/pi)
        update()
        spin(shin,X,(beta-atan2(shin.vector.y,-shin.vector.z))*180/pi)
        update()
        boot.rotation_quaternion=boot.rotation_quaternion@boot.matrix.to_quaternion().inverted()@rot
        update()
    h=float(coords(mesh('Boots'))[:,2].min())
    hop=metrics[round(2*t)]['heel']+.95
    goal=-.95+max(0,hop)
    root=bones['Root']
    root.location+=root.bone.matrix_local.to_3x3().inverted()@V((0,0,goal-h))
    update()
for i,row in enumerate(rows):
    at(i)
    t=i/2
    load=pulse(t,8,12.6,13.75,17)
    reach=pulse(t,13,16.8,18.3,21)
    follow=pulse(t,17,21,23,31)
    u=t*pi/9
    gait(t)
    # Move the whole chain forward before the cut, flex within the original cone.
    spin('Arm.L',Z,-30*load)
    update()
    spin('Arm.L',X,12*load)
    update()
    spin('Elbow.L',X,8*load)
    update()
    spin('Hand.L',Z,6*load)
    update()
    fore=bones['Elbow.L'].vector.normalized()
    hand=bones['Palm.L'].vector.normalized()
    if fore.angle(hand)>radians(34):
        turn=hand.rotation_difference(fore)
        spin('Hand.L',turn.axis,turn.angle*180/pi-34)
        update()
    spin('Ponytail',X,2.9+1.68*sin(u-.68)+3.5*pulse(t,17,20,24,29))
    spin('Ponytail',Z,2.5*sin(u-1.26)-3.4*follow)
    phase=u-.55-.52*pulse(t,13,18,19,26)
    weights=[cos(phase),sin(phase)]
    for k,w in zip(keys,weights):
        k.value=w
        k.keyframe_insert('value',frame=302+t)
    row['SilkLocks']={'weights':weights}
    face[0].value=.27+.54*load+.70*reach+.12*follow+.039*cos(u)
    face[1].value=.66-.5*load-.29*reach+.24*follow
    for key in face[:2]:key.keyframe_insert('value',frame=302+t)
    row['HairFace']['weights']=[k.value for k in face]
    for name in changed:
        p=bones[name]
        for prop in ['location','rotation_quaternion','scale']:p.keyframe_insert(prop,frame=302+t)
for action in b.data.actions:
    for curve in action.fcurves:
        for k in curve.keyframe_points:
            if k.co.x>=302:k.interpolation='LINEAR'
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
    metrics[i].update(tip=point.tolist(),hand=hand.tolist(),heel=float(shoe[:,2].min()),sole=trace,gap=(V(hand)-bones['Palm.L'].matrix@grip).length,
        wrist=bones['Elbow.L'].vector.angle(bones['Palm.L'].vector)*180/pi,knee=[bones['Thigh.'+k].vector.angle(bones['Shin.'+k].vector)*180/pi for k in 'LR'],
        ankle=[-bones['Boot.'+k].head.y for k in 'LR'],pelvis=bones['Root'].head.z)
(dest/'motion.json').write_text(json.dumps(rows,separators=(',',':')))
(dest/'metrics.json').write_text(json.dumps(metrics))
at(34)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(dest/'charge.blend'))
