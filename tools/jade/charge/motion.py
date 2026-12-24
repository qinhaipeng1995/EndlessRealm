"""JV01-E02 R3. Extend the working copy, preserving D4 as the input."""
from pathlib import Path
import bpy as b
from mathutils import Quaternion as Q, Vector as V
from math import sin,cos,radians,pi
import json
import runpy
src=Path(b.data.filepath)
assert src.parent.parent.name=='JV01-D4' and src.parent.name=='original'
out=src.parents[2]/'JV01-E02-R3'
out.mkdir(exist_ok=True)
s=b.context.scene
obj=s.objects
sculpt=runpy.run_path(str(Path(__file__).with_name('sculpt.py')))
sculpt['shape_glbs'](src.parent,out)
sculpt['reshape'](obj)
arm=obj['Jade']
bones=arm.pose.bones
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def spin(axis,deg):return Q(axis,radians(deg))
def smooth(u):
    u=min(max(u,0),1)
    return u*u*(3-2*u)
def window(t,a,b,c,d):return smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))
def at(n):s.frame_set(int(n),subframe=n-int(n))
def world(name):return bones[name].matrix.to_quaternion()
def aim(name,direction):
    p=bones[name]
    old=world(name)
    delta=p.vector.normalized().rotation_difference(V(direction).normalized())
    p.rotation_quaternion=p.rotation_quaternion@old.inverted()@delta@old
def turn(name,delta):
    p=bones[name]
    old=world(name)
    p.rotation_quaternion=p.rotation_quaternion@old.inverted()@delta@old
update=b.context.view_layer.update
start=302
s.frame_end=start+54
s.frame_start=start
s.render.fps=24
s.render.fps_base=1
for name,t in [('Carry',0),('Lift',13),('Reach',17),('Cut',20),('Recover',25),('Run',32),('End',54)]:
    s.timeline_markers.new('E02 '+name,frame=start+t)
def vertices(name,mat):
    mesh=obj[name].evaluated_get(b.context.evaluated_depsgraph_get())
    return [mesh.matrix_world@mesh.data.vertices[i].co for p in mesh.data.polygons if mesh.data.materials[p.material_index].name==mat for i in p.vertices]
# Extend only the blade beyond the guard, preserving grip and socket in bind space.
sword=obj['Sword']
axis=V((.436,0,.9)).normalized()
base=V((.577,-.309,-.077))
selected={i for p in sword.data.polygons if sword.data.materials[p.material_index].name in ('Catchlight','Crystal','Azure','Frost') for i in p.vertices}
for i in selected:
    v=sword.data.vertices[i]
    v.co+=axis*max(0,(v.co-base).dot(axis))*.28
sword.data.update()
at(80)
leather=vertices('Sword','Leather')
center=sum(leather,V())/len(leather)
tip=max(vertices('Sword','Frost'),key=lambda p:(p-center).length)
oldAxis=(tip-center).normalized()
original=world('Palm.L')
localAxis=original.inverted()@oldAxis
socket=bones['SwordSocket']
localGrip=bones['Palm.L'].matrix.inverted()@center
cloth=list(obj['Robe'].data.shape_keys.key_blocks)[1:]
face=list(obj['HairFace'].data.shape_keys.key_blocks)[1:]
keys=cloth+face
print('morphs',[k.name for k in keys])
previous={}
for i in range(109):
    t=i*.5
    phase=(t+9)%18
    u=phase*pi/9
    at(80+phase)
    ground=min(v.co.z for v in obj['Boots'].evaluated_get(b.context.evaluated_depsgraph_get()).data.vertices)
    load=window(t,8,13,13.5,17.5)
    reach=window(t,12.5,17,18,22.5)
    cut=window(t,17.5,20.8,21.7,28)
    action=window(t,10,16,21,30)
    follow=window(t,18,22,23,31)
    back=window(t,23,28,28.5,34)
    # Offset the shoulders and trail the head very slightly behind the torso.
    lean=(4+6*action+5*reach-2*load)*(1-window(t,19,21.9,24.2,27))
    turn('Chest',spin(X,lean)@spin(Z,15-37*reach-20*cut+9*load)@spin(X,6+7*action-2*load))
    update()
    # Leave the planted leg unchanged. Increase extension during the aerial phase.
    for side,shift in [('L',9),('R',0)]:
        h=(phase-shift)%18
        airborne=window(h,4.3,7.4,7.75,9)
        trailing=window((h+9)%18,5.1,7.6,8,11.4)
        # Leave clearance between the raised cuff and the longer rear robe panel.
        if side=='R':
            trailing*=.32
        turn('Thigh.'+side,spin(X,-11*airborne+16*trailing))
        update()
        turn('Shin.'+side,spin(X,-7*airborne-14*trailing))
        update()
        turn('Boot.'+side,spin(X,-4*airborne-11*trailing))
    update()
    turn('Head',spin(X,-lean*.85)@spin(Z,16+33*reach+18*cut-4*load)@spin(X,-6-7*action))
    bones['Head'].scale=(1.145,1.145,1.145)
    for j,name in enumerate(['Upper','Lower']):
        turn(name,spin(Z,-65+30*reach-4*j)@spin(X,8-5*j))
    update()
    turn('Ponytail',spin(X,4*sin(u-.97)+8*reach-3*follow)@spin(Z,-59+4*sin(u-.39)))
    bones['Ponytail'].rotation_quaternion @= spin(Y,26+4*reach+2*sin(u-.7))
    armDir=V((.18+.10*sin(u)+.41*load,-.84+.29*load,-.39+.12*cos(u)+.44*load))
    armDir=armDir.lerp(V((.10,-.96,-.05)),reach).lerp(V((.13,-.97,-.26)),cut)
    armDir.x+=.20*window(t,19,22,24,28)
    aim('Arm.L',armDir)
    free=V((-.44,.15+.52*cos(u),-.79+.10*cos(u)))
    aim('Arm.R',free.lerp(V((-.10,.96,-.22)),action))
    update()
    aim('Elbow.R',V((-.22,-.22+.55*cos(u),-.78)).lerp(V((.23,.88,-.13)),action))
    pitch=27+4*sin(u+.22)+25*load+11*reach-36*cut+6*back
    yaw=-15+4*cos(u)+17*load-2*reach-8*cut
    p=radians(pitch)
    a=radians(yaw)
    target=V((cos(p)*sin(a),-cos(p)*cos(a),sin(p)))
    delta=oldAxis.rotation_difference(target)
    palm=spin(target,5+5*reach)@delta@original
    # Blend between wrist alignment and the line of the reach, inside a flexion cone.
    direction=palm@V(Y)
    intent=V((-.38,-.75,.17+.16*sin(u)+.65*load)).normalized()
    intent=intent.lerp(V((-.32,-.93,.24)),reach).lerp(V((-.42,-.78,-.41)),cut).normalized()
    q=direction.rotation_difference(intent)
    fore=Q().slerp(q,min(1,radians(34)/max(.0001,q.angle)))@direction
    aim('Elbow.L',fore)
    update()
    turn('Palm.L',palm@world('Palm.L').inverted())
    update()
    # Clear the flared fabric with the arm as a unit, retaining palm flexion.
    turn('Arm.L',spin(X,-6*window(t,20,22.25,23.5,26)))
    update()
    # Match the original contact height, including the airborne interval.
    newFloor=min(v.co.z for v in obj['Boots'].evaluated_get(b.context.evaluated_depsgraph_get()).data.vertices)
    if newFloor<ground:
        root=bones['Root']
        root.location+=root.bone.matrix_local.to_3x3().inverted()@V((0,0,ground-newFloor))
    face[0].value=.32+.55*action
    face[1].value=.45-.24*action
    face[2].value=0
    face[3].value=.44+.24*sin(2*u-.81)+.12*follow
    for bone in bones:
        q=bone.rotation_quaternion.copy()
        if bone.name in previous:q.make_compatible(previous[bone.name])
        bone.rotation_quaternion=q
        previous[bone.name]=q
        for prop in ['location','rotation_quaternion','scale']:
            bone.keyframe_insert(prop,frame=start+t)
    for key in keys:key.keyframe_insert('value',frame=start+t)
for action in b.data.actions:
    for curve in action.fcurves:
        for k in curve.keyframe_points:
            if k.co.x>=start:k.interpolation='LINEAR'
tracks=[]
metrics=[]
for i in range(109):
    at(start+i*.5)
    row={}
    for bone in bones:
        m=bone.parent.matrix.inverted()@bone.matrix if bone.parent else spin(X,-90).to_matrix().to_4x4()@bone.matrix
        v,q,r=m.decompose()
        row[bone.name]={'rotation':[q.x,q.y,q.z,q.w],'translation':list(v),'scale':list(r)}
    row['Robe']={'weights':[k.value for k in cloth]}
    row['HairFace']={'weights':[k.value for k in face]}
    tracks.append(row)
    pts=vertices('Sword','Leather')
    hand=sum(pts,V())/len(pts)
    point=max(vertices('Sword','Frost'),key=lambda p:(p-hand).length)
    dg=b.context.evaluated_depsgraph_get()
    boots=obj['Boots'].evaluated_get(dg)
    foot=min(v.co.z for v in boots.data.vertices)
    metrics.append(dict(t=i*.5,heel=foot,hand=list(hand),tip=list(point),wrist=bones['Elbow.L'].vector.angle(bones['Palm.L'].vector)*180/pi,
        gap=(hand-bones['Palm.L'].matrix@localGrip).length))
(out/'motion.json').write_text(json.dumps(tracks,separators=(',',':')))
(out/'metrics.json').write_text(json.dumps(metrics))
print('grip',max(m['gap'] for m in metrics),'wrist',max(m['wrist'] for m in metrics),'heel',min(m['heel'] for m in metrics))
at(start+17)
mirror=b.data.objects.new('Charge Facing',None)
s.collection.objects.link(mirror)
for o in list(s.objects):
    if o!=mirror and o.parent is None and o.type in ('MESH','ARMATURE'):o.parent=mirror
mirror.location.x=.202
mirror.scale.x=-1
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'charge.blend'))
