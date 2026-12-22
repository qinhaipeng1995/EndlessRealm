"""JV01 C • motion and cloth study in an isolated copy of the approved outfit."""
import bpy as b
from math import atan2, acos, hypot, sin, cos, pi, radians
from mathutils import Quaternion, Vector
from pathlib import Path
import json

src=Path(b.data.filepath)
original=src.parent.name=='rig' and src.name=='jade.blend'
assert original or (src.parents[1].name=='outfits' and src.name=='wardrobe.blend')
dest=src.parents[1]/'polish'/'original' if original else src.parents[2]/'polish'/src.parent.name
dest.mkdir(parents=True,exist_ok=True)
s=b.context.scene
arm=s.objects['Jade']
rest=arm.data.bones
bones=arm.pose.bones
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def rot(axis,d):return Quaternion(axis,radians(d))
def ease(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)

# Store the rest pose offset of the sculpted palm. The hand is a child of
# the forearm, so the running wrist needs only a small relative rotation.
s.frame_set(49)
base={p.name:p.rotation_quaternion.copy() for p in bones}
def local(name,q):
    r=rest[name].matrix_local.to_quaternion()
    return r.inverted()@q@r
def pose(name,q):
    target=local(name,q)
    target.make_compatible(base[name])
    bones[name].rotation_quaternion=base[name].slerp(target,blend)

feet={}
for side,sign in [('L',1),('R',-1)]:
    ankle=rest['Boot.'+side].head_local
    feet[side]=[v.co-ankle for v in s.objects['Boots'].data.vertices
        if (v.co.x-.101)*sign>0 and v.co.z<-.84]
def plant(side,offset,drop,pitch):
    a,l=hypot(.304,.014),hypot(.227,.014)
    reach=hypot(offset,drop)
    assert abs(a-l)<reach<a+l,(side,reach,offset,drop)
    beta=acos((reach**2-a*a-l*l)/(2*a*l))
    theta=atan2(offset,drop)-atan2(l*sin(beta),a+l*cos(beta))
    thigh=theta-atan2(-.014,.304)
    shin=theta+beta-atan2(.014,.227)
    for key,value in [('Thigh.',thigh),('Shin.',shin-thigh),('Boot.',pitch-shin)]:
        bones[key+side].rotation_quaternion=local(key+side,Quaternion(X,value))
    return thigh

# Five intervals of support. In flight the heel folds toward the hip,
# then the knee leads the foot forward. All distances are in model units.
path=[-.160,-.096,-.032,.032,.096,.160,.212,.244,.257,.244,.205,.144,.058,-.04,-.13,-.195,-.224,-.207]
height=[0,0,0,0,0,0,.027,.050,.066,.076,.085,.093,.099,.101,.094,.078,.055,.028]
pitch=[-5,0,0,0,6,19,30,37,41,42,38,32,25,16,7,0,-6,-8]
def stride(side,sign,k):
    t=2*pi*k/18
    angle=radians(pitch[k]*blend)
    sole=feet[side]
    pivot=min(sole,key=lambda p:sin(angle)*p.y+cos(angle)*p.z)
    # During support rotate around the true bottom vertex instead of the ankle.
    y=path[k]*blend
    if k<=5:y-=pivot.y*(cos(angle)-1)-pivot.z*sin(angle)
    rise=-.143-sin(angle)*pivot.y-cos(angle)*pivot.z
    theta=plant(side,y,.531+bob*blend-height[k]*blend-rise,angle)
    wave=cos(t+.12)
    upper=10+39*wave
    elbow=-51+11*wave-5*sin(t)
    pose('Arm.'+side,rot(X,upper)@rot(Y,sign*3))
    pose('Elbow.'+side,rot(Y,-sign*3)@rot(X,elbow)@rot(Y,sign*(6-10*max(0,wave) if side=='L' else 6)))
    pose('Hand.'+side,rot(X,7+4*sin(t))@rot(Z,-sign*6))
    pose('Skirt.'+side,rot(X,min(0,theta*34+3)-2)@rot(Y,-sign*(1.6+1.1*sin(t))))
    if side=='L':
        p=bones['Palm.L']
        p.rotation_quaternion=base[p.name]@local(p.name,rot(X,-9))
        p.rotation_quaternion=base[p.name].slerp(p.rotation_quaternion,blend)
    return theta
for f in range(50,74):
    s.frame_set(f)
    k=(f-55)%18
    t=2*pi*k/18
    blend=ease((f-49)/6)
    for p in bones:p.rotation_quaternion=base[p.name]
    bob=-.043-.032*cos(2*t-1.68)
    bones['Root'].location=rest['Root'].matrix_local.to_3x3().inverted()@Vector((0,0,bob*blend))
    bones['Root'].keyframe_insert('location',frame=f)
    a=stride('L',1,k)
    c=stride('R',-1,(k+9)%18)
    pose('Chest',rot(Z,9*cos(t+.05))@rot(X,-10-1.65*sin(2*t-.5))@rot(Y,2.6*sin(t+.64)))
    pose('Head',rot(X,7.5+1.4*sin(2*t-1.05))@rot(Z,-7.4*cos(t-.05))@rot(Y,-1.9*sin(t+.17)))
    pose('Ponytail',rot(Z,-8-4.2*cos(t-.65))@rot(Y,3.5+5.6*sin(2*t-1.28))@rot(X,3.3*cos(2*t-.9)))
    for j,name in enumerate(['Upper','Lower']):
        pose(name,rot(Z,-30-4*sin(t-.3))@rot(Y,6+4.6*sin(2*t-.8-j*.35)))
        pose(name+'End',rot(Z,-4-3*sin(t-.9))@rot(Y,9.2*sin(2*t-2-j*.27)))
    for p in bones:
        p.keyframe_insert('rotation_quaternion',frame=f)
    for name in (['Robe'] if original else ['Robe','SashTabs']):
        lift=s.objects[name].data.shape_keys.key_blocks['Clearance']
        lift.value=blend*min(1,.71-.31*min(a,c))
        lift.keyframe_insert('value',frame=f)

# Sculpt small radial folds into the skirt below the belt. Preserve the
# split and gold border and apply the same offset to both morph targets.
robe=s.objects['Robe']
for j,v in enumerate(robe.data.vertices):
    x,y,z=v.co
    d=x-.101
    r=y+.165
    w=ease((-.32-z)/.19)
    if w==0 or (abs(d)>.28 and z>-.40):continue
    angle=atan2(d,-r)
    fold=w*(.021*cos(12*angle+.55*w)+.011*sin(18*angle-.9*w))
    delta=Vector((fold*d,fold*r,-.003*w*cos(12*angle)))
    for key in robe.data.shape_keys.key_blocks:key.data[j].co+=delta
    v.co+=delta
# Add running-only clearance in the upper front pleats and over the rear boot.
runfold=robe.shape_key_add(name='StrideDrape',from_mix=False)
for p in runfold.data:
    x,y,z=p.co
    rear=ease((y+.14)/.2)*ease((-.43-z)/.15)
    front=ease((-y-.22)/.13)*ease((-.29-z)/.14)*ease((z+.6)/.15)
    p.co.z+=.060*rear
    p.co.y+=.018*rear-.056*front
for f in range(1,74):
    runfold.value=ease((f-49)/4)
    runfold.keyframe_insert('value',frame=f)
# Add relief to the main locks. Fade to zero at roots and around face seams.
hair=s.objects['HairFace']
for v in hair.data.vertices:
    x,y,z=v.co
    t=ease((y-.105)/.26)*ease((.08-x)/.33)*ease((z-.23)/.15)
    if t:
        v.co.z+=t*(.0106*sin(37*z+6*x-3*y)+.0038*cos(76*z+9*x))
        v.co.y+=t*.010*sin(28*z+3*x)
hair.data.update()
s.frame_set(55)
s.render.filepath=str(dest/'stride_')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(dest/'wardrobe.blend'))
if original:
    # Reuse the A exporter only after saving into the isolated original folder.
    path=Path(__file__).parents[1]/'rig'/'export.py'
    exec(compile(path.read_text(encoding='utf8'),str(path),'exec'),globals())
