"""JV01 A1. Non-runtime pose studies for art review, on a copy of M2."""
import bpy as b
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from math import radians, exp
from pathlib import Path
import sys

src=Path(b.data.filepath)
assert src.parent.name=='m2' and src.name=='jade.blend'
out=src.parents[1]/'a1'
out.mkdir(exist_ok=True)
scene=b.context.scene
scene.timeline_markers.clear()
scene.frame_set(1)
body=scene.objects['output_unwrapped']
tails=[scene.objects[k] for k in ('Upper','Lower')]
view=b.context.view_layer
T=Matrix.Translation
V=Vector
cx=.101
cy=-.165
def ease(u):
    t=min(1,max(0,u))
    return (3-2*t)*t*t

# The profile has a softer chin and longer toe than the imported scan.
# Move the textured surface and its features together, leaving the soles fixed.
for vertex in body.data.vertices:
    x,y,z=vertex.co
    front=ease((-y-.15)/.18)
    chin=exp(-((z-.245)/.078)**2-((x-cx)/.139)**2)*front
    vertex.co.y-=.017*chin+.023*ease((-.78-z)/.10)*ease((-y-.18)/.15)
    vertex.co.z+=.016*exp(-((z-.278)/.147)**2)*ease((z-.121)/.105)
    vertex.co.x+=.009*chin*(x-cx)/.09
body.data.update()

# Keep the two scarf ends separate at the neck. A flatter side projection
# lets the gold cuffs read while preserving the front silhouette.
for ob in tails:
    w=ob.matrix_world.copy()
    inv=w.inverted()
    for v in ob.data.vertices:
        x,y,z=w@v.co
        a=ease((-.08-x)/.33)
        v.co=inv@V((x-.021*a,y+a*(.014-.26*(y+.03)),z+a*(.006 if ob==tails[0] else -.019)))

rig=b.data.armatures.new('A1 Study')
arm=b.data.objects.new('A1 Pose',rig)
scene.collection.objects.link(arm)
view.objects.active=arm
arm.select_set(True)
arm.show_in_front=True
rig.display_type='STICK'
b.ops.object.mode_set(mode='EDIT')
def joint(name,a,z,parent=None):
    e=rig.edit_bones.new(name)
    e.head=a
    e.tail=z
    if parent:e.parent=rig.edit_bones[parent]
joint('Root',(cx,cy,-.3),(cx,cy,-.10))
joint('Chest',(cx,cy,-.1),(cx,cy,.164),'Root')
joint('Head',(cx,cy,.164),(cx,cy,.64),'Chest')
joint('Ponytail',(.048,.034,.72),(-.354,.307,.526),'Head')
for idx,k in enumerate(('Upper','Lower')):
    joint(k,(.025,-.053,.125),(-.31,-.05,.126-.108*idx),'Chest')
    joint(k+'End',(-.31,-.05,.126-.108*idx),(-.62,-.04,.18-.23*idx),k)
for side in (-1,1):
    suffix='.L' if side==1 else '.R'
    def at(x,z,y=cy):return (cx+side*x,y,z)
    joint('Arm'+suffix,at(.157,.050),at(.271,-.097),'Chest')
    joint('Elbow'+suffix,at(.271,-.097),at(.358,-.215,-.18),'Arm'+suffix)
    joint('Hand'+suffix,at(.358,-.215,-.18),at(.411,-.33,-.18),'Elbow'+suffix)
    joint('Thigh'+suffix,at(.105,-.276),at(.144,-.58,-.179),'Root')
    joint('Shin'+suffix,at(.144,-.58,-.179),at(.171,-.807),'Thigh'+suffix)
    joint('Boot'+suffix,at(.171,-.807),at(.183,-.875,-.303),'Shin'+suffix)
b.ops.object.mode_set(mode='OBJECT')
def bind(obj,weights):
    groups={k:obj.vertex_groups.new(name=k) for k in rig.bones.keys()}
    for i,v in enumerate(obj.data.vertices):
        entries=weights(i,*(obj.matrix_world@v.co))
        for key,value in entries.items():
            if value>0:groups[key].add([i],value,'REPLACE')
    m=obj.modifiers.new('Study pose','ARMATURE')
    m.object=arm
    m.use_deform_preserve_volume=True
points=np.array([v.co[:] for v in body.data.vertices])
_,idx=np.unique(points.round(5),axis=0,return_inverse=True)
idx=idx.flatten()
edges=np.empty(len(body.data.edges)*2,dtype=np.int32)
body.data.edges.foreach_get('vertices',edges)
edges=edges.reshape(-1,2)
def parts(height):
    parent=list(range(len(idx)))
    def find(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for i,j in edges[np.max(points[edges,2],axis=1)<height]:
        parent[find(idx[i])]=find(idx[j])
    groups={}
    for i in np.where(points[:,2]<height)[0]:
        groups.setdefault(find(idx[i]),[]).append(i)
    return sorted(groups.values(),key=len,reverse=True)
arms=parts(-.13)
robe=parts(-.37)
assert len(arms)==3 and len(robe)>=3
arm_mask=np.zeros(len(idx))
arm_mask[arms[1]+arms[2]]=1
hem=np.zeros(len(idx))
hem[robe[1]+robe[2]]=1
low=parts(-.462)
for island in low:
    if points[island,2].min()>-.8:hem[island]=1
def skin(i,x,y,z):
    d=abs(x-cx)
    side='.L' if x>cx else '.R'
    if z>.095:
        head=ease((z-.145)/.075)
        tail=ease((y-.073)/.14)*ease((z-.26)/.14)*ease((.072-x)/.31)
        return {'Ponytail':head*tail,'Head':head*(1-tail),'Chest':1-head}
    if z<-.37 and not arm_mask[i]:
        if hem[i]:
            return {'Root':1}
        leg=ease((-.462-z)/.115)
        knee=ease((-.52-z)/.13)
        ankle=ease((-.755-z)/.087)
        return {'Root':1-leg,'Thigh'+side:leg*(1-knee),'Shin'+side:leg*knee*(1-ankle),'Boot'+side:leg*ankle}
    torso=ease((z+.166)/.12)
    limb=ease((d-(.114-.61*z))/.056)*ease((.094-z)/.1)*ease((z+.395)/.047)
    if z<-.13:limb=arm_mask[i]
    along=.6*(d-.271)-.8*(z+.097)
    elbow=ease((along+.052)/.107)
    hand=ease((along-.125)/.055)
    return {'Chest':(1-limb)*torso,'Root':(1-limb)*(1-torso),
            'Arm'+side:limb*(1-elbow),'Elbow'+side:limb*elbow*(1-hand),'Hand'+side:limb*hand}
names=list(rig.bones.keys())
raw=np.zeros((len(idx),len(names)),dtype=np.float32)
for i,(x,y,z) in enumerate(points):
    for k,a in skin(i,x,y,z).items():raw[idx[i],names.index(k)]=a
# Relax across mesh edges, including UV boundaries but not between the
# fingertips and the robe even when the two project onto the same pixels.
active=(points[:,2]>-.155)&(points[:,2]<.11)
both=np.vstack([edges,edges[:,::-1]])
ii,jj=idx[both[active[both[:,0]]]].T
unique=np.unique(ii)
degree=np.bincount(ii)[unique]
for iteration in range(24):
    for j in range(raw.shape[1]):
        avg=np.bincount(ii,weights=raw[jj,j])[unique]/degree
        raw[unique,j]=.35*raw[unique,j]+.65*avg
def smoothed(i,*_):
    row=raw[idx[i]]
    return {names[j]:float(row[j]) for j in np.nonzero(row>.00001)[0]}
bind(body,smoothed)
for ob in tails:
    bind(ob,lambda i,x,y,z:{ob.name:1-ease((-.16-x)/.26),ob.name+'End':ease((-.16-x)/.26)})

# Use the original R7 grip and sword as a removable pose prop.
with b.data.libraries.load(str(src.parents[1]/'r7/armed/jade_figure.blend')) as (lib,loaded):
    loaded.collections=['08 Arms posed','10 Sword']
prop=b.data.objects.new('Grip study',None)
scene.collection.objects.link(prop)
def ref(x,y,d):return V((x-427,-d,829-y))/3.47
origin=ref(560,451,99)
for c in loaded.collections:
    for ob in list(c.objects):
        if c.name.startswith('08') and not ob.name.startswith(('Palm','Grip finger','Wrist.','Thumb.')):continue
        scene.collection.objects.link(ob)
        world=Matrix.LocRotScale(ob.location,ob.rotation_euler,ob.scale)
        ob.parent=prop
        ob.matrix_parent_inverse=Matrix.Identity(4)
        ob.matrix_local=Matrix.Scale(3.47*.00227,4)@T(-origin)@world
        print('PROP',ob.name)
body.shape_key_add(name='Neutral')
close=body.shape_key_add(name='Grip proxy')
for i,p in enumerate(close.data):
    x,y,z=p.co
    if x<.35 or not arm_mask[i]:continue
    a=ease((.6*(x-.459)-.8*(z+.215)+.017)/.044)
    p.co=p.co.lerp(V((.456,-.18,-.210)),a*.995)
flare=body.shape_key_add(name='Knee clearance')
for i,p in enumerate(flare.data):
    x,y,z=p.co
    if z<-.37 and hem[i]:
        t=ease((-.37-z)/.19)
        p.co.y+=t*(y+.16)*.23
        p.co.z+=t*(.022+.018*ease((x-.09)/.16))
        p.co.x+=t*(x-cx)*.047

def axis(a,k):
    return Quaternion(V({'X':(1,0,0),'Y':(0,1,0),'Z':(0,0,1)}[k]),radians(a))
def setbone(name,q):
    bone=arm.pose.bones[name]
    rest=bone.bone.matrix_local.to_quaternion()
    bone.rotation_quaternion=rest.inverted()@q@rest
def aim(name,delta):
    bone=arm.pose.bones[name]
    view.update()
    rot=(bone.tail-bone.head).rotation_difference(V(delta))
    bone.matrix=T(bone.head)@rot.to_matrix().to_4x4()@T(-bone.head)@bone.matrix
    view.update()

def place(i,turn,raised,knee):
    scene.frame_set(i)
    for bone in arm.pose.bones:bone.matrix_basis=Matrix.Identity(4)
    view.update()
    if raised:
        setbone('Chest',axis(10,'Z')@axis(-5 if knee else 0,'X'))
        setbone('Head',axis(-4,'Z')@axis(-4,'Y'))
        setbone('Ponytail',axis(-6 if knee else -3,'Y'))
        for k in ('Upper','Lower'):
            setbone(k,axis(6 if knee else 2,'Y'))
            setbone(k+'End',axis(-5,'Y'))
        aim('Arm.L',(.10,-.06,-.14) if not knee else (.12,-.12,-.05))
        aim('Elbow.L',(.08,-.12,.026) if not knee else (.036,-.108,.104))
        aim('Arm.R',(-.088,-.04,-.15) if not knee else (-.13,.07,-.11))
        aim('Elbow.R',(-.056,-.089,-.12) if not knee else (-.108,-.06,-.079))
    if knee:
        for side,thigh,shin in [('.L',-24,28),('.R',10,18)]:
            setbone('Thigh'+side,axis(thigh,'X'))
            setbone('Shin'+side,axis(shin,'X'))
            setbone('Boot'+side,axis(-thigh-shin,'X'))
    view.update()
    close.value=float(raised)
    close.keyframe_insert('value',frame=i)
    flare.value=float(knee)
    flare.keyframe_insert('value',frame=i)
    prop.location=arm.pose.bones['Hand.L'].head
    prop.rotation_euler=(0,radians(10 if knee else 0),0)
    prop.scale=(1,1,1) if raised else (.00001,)*3
    for attr in ['location','rotation_euler','scale']:prop.keyframe_insert(attr,frame=i)
    for bone in arm.pose.bones:
        for attr in ['location','rotation_quaternion']:bone.keyframe_insert(attr,frame=i)
    template=scene.objects['View_%03d'%turn]
    cam=template.copy()
    cam.data=template.data.copy()
    scene.collection.objects.link(cam)
    cam.data.ortho_scale=2.42 if raised else 2.15
    if raised and turn==0:cam.location.x=.097
    scene.timeline_markers.new('Study %02d'%i,frame=i).camera=cam
    scene.camera=cam
    view.update()

poses=[(0,False,False),(90,False,False),(180,False,False),(315,False,False),
       (0,True,False),(45,True,False),(90,True,True),(0,True,True),(135,True,True)]
for i,params in enumerate(poses,1):place(i,*params)
scene.frame_end=len(poses)
scene.frame_set(1)
scene.render.resolution_x=780
scene.render.resolution_y=930
scene.render.filepath=str(out/'pose_')
scene.cycles.samples=5
scene.view_settings.exposure=-.72
scene.render.film_transparent=True
scene.render.image_settings.color_mode='RGBA'
scene.world.color=(.62,.56,.55)
scene.objects['Rim'].data.energy=510
scene.objects['Key'].data.color=(1,.91,.84)
scene.objects['Fill'].data.color=(.92,.94,1)
scene.objects['Fill'].data.energy=135
b.ops.object.light_add(type='AREA',location=(-1.8,.6,1.9))
edge=b.context.object
edge.name='Amber edge'
edge.data.energy=185
edge.data.size=1.35
edge.data.color=(1,.66,.38)
edge.rotation_euler=(-edge.location).to_track_quat('-Z','Y').to_euler()
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='TEXTURE'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'study.blend'))
