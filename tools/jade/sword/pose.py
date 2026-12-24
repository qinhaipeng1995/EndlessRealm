"""Independent JV01-D sword choreography on the R2 rig. Never edit the input file."""
import bpy as b
from mathutils import Quaternion as Q,Vector as V
from math import pi,radians,sin,cos,hypot,atan2,acos
from pathlib import Path
import json
import sys,runpy
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
advanced='r3' in args
revision=advanced or 'r2' in args
src=Path(b.data.filepath)
assert src.parent.parent.name=='JV01-C2'
out=src.parents[2]/('JV01-D3' if advanced else 'JV01-D2' if revision else 'JV01-D')/src.parent.name
out.mkdir(exist_ok=True,parents=True)
s=b.context.scene
arm=s.objects['Jade']
bones=arm.pose.bones
rest=arm.data.bones
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def rot(axis,d):return Q(axis,radians(d))
def local(name,q):
    r=rest[name].matrix_local.to_quaternion()
    return r.inverted()@q@r
def smooth(u):
    t=max(0,min(1,u))
    return t*t*(3-2*t)
def pulse(t,a,c,d):
    return smooth((t-a)/(c-a))*smooth((d-t)/(d-c))
def before(name,q):
    p=bones[name]
    p.rotation_quaternion=local(name,q)@p.rotation_quaternion
def setframe(f):
    s.frame_set(int(f),subframe=f-int(f))
def snapshot():
    return {p.name:(p.rotation_quaternion.copy(),p.location.copy(),p.scale.copy()) for p in bones}
cloth=[s.objects[n].data.shape_keys.key_blocks[k] for n,k in
       [('Robe','Clearance'),('Robe','StrideDrape'),('SashTabs','Clearance')] if n in s.objects]
setframe(13)
hold=snapshot()
grip=bones['Palm.L'].matrix.to_quaternion()
if advanced:
    art=runpy.run_path(str(Path(__file__).with_name('mastery.py')))
if revision:
    solve=runpy.run_path(str(Path(__file__).with_name('direction.py')))['prepare'](s,bones,art if advanced else None)
poses=[]
for i in range(49):
    setframe(49+i/2)
    poses.append((snapshot(),[k.value for k in cloth]))
# Braking continues the left support and lowers the trailing foot.
def plant(side,dy,height,angle,bob):
    l1,l2=hypot(.304,.014),hypot(.227,.014)
    h=.531+bob-height
    alpha=acos(max(-1,min(1,(dy*dy+h*h-l1*l1-l2*l2)/(2*l1*l2))))
    theta=atan2(dy,h)-atan2(l2*sin(alpha),l1+l2*cos(alpha))
    thigh=theta-atan2(-.014,.304)
    shin=theta+alpha-atan2(.014,.227)
    for name,v in [('Thigh.',thigh),('Shin.',shin-thigh),('Boot.',radians(angle)-shin)]:
        bones[name+side].rotation_quaternion=local(name+side,Q(X,v))
previous={}
root=bones['Root']
last=None
end=216 if advanced else 96
s.frame_end=74+end
if advanced:
    for label,start in [('Sweep',96),('Rising',112),('Lunge',128),('Summon',144),('Awaken',168),('Recall',192)]:
        s.timeline_markers.new(label,frame=74+start)
for name,offset in [('Sword launch',0),('Carry',6),('Running cut',24),('Brake',42),
                    ('Standing cut',48),('Recoil',66),('Guard',78),('End',end)]:
    s.timeline_markers.new(name,frame=74+offset)
for i in range(end*2+1):
    t=i*.5
    tick=74+t
    brake=max(0,min(1,(t-42)/6))
    weight=smooth(t/6)*(1-smooth(brake))
    phase=(t-6)%18
    u=phase*2*pi/18
    index=i if t<6 else 12+int(phase*2)
    run,fold=poses[index]
    for p in bones:
        name=p.name
        q,loc,scale=hold[name]
        v,l,r=run[name]
        w=weight
        if name.startswith(('Thigh.','Shin.','Boot.','Sole.','Skirt.','Root')) and t<=42:w=1
        if name in ('Arm.L','Elbow.L','Hand.L','Palm.L','SwordSocket') or name.startswith(('Index','Thumb','Ring','Middle','Little')):w=0
        p.rotation_quaternion=q.slerp(v,w)
        p.location=loc.lerp(l,w)
        p.scale=scale.lerp(r,w)
    for key,value in zip(cloth,fold):
        key.value=value*(1-smooth(brake))
    if 42<t<48:
        # Ground plate rotates from heel strike to a flat sole then settles.
        bob=(-.0395-.023*sin(brake*pi))*(1-smooth(brake))
        root.location=rest['Root'].matrix_local.to_3x3().inverted()@V((0,0,bob))
        plant('L',-.160*(1-smooth(min(1,brake*1.5))),0,-5*(1-smooth(brake*4)),bob)
        # Match the actual ankle at the first frame of braking.
        plant('R',.244*(1-smooth(brake)),.172*(1-smooth(brake)),42*(1-smooth(brake)),bob)
    hit=t-24 if t<48 else t-48
    wind=pulse(hit,2,5,7.5)
    drive=pulse(hit,5,8.5,15)
    follow=pulse(hit,8,10.5,15.5)
    recoil=pulse(t,66,68,73)-.23*pulse(t,70,73,78)
    breath=(1-cos(2*pi*(t-78)/18))*.5 if 78<=t<=96 else 0
    sway=weight*cos(u+.12)
    before('Chest',rot(Z,10*wind-20*drive+4*recoil)@rot(X,2.4*wind-6*drive+8*recoil+1.6*breath))
    before('Head',rot(Z,-7*wind+15*drive-3*recoil)@rot(X,3*drive-5*recoil-breath))
    before('Ponytail',rot(Y,6*follow-4*wind+4*recoil+2*breath))
    before('Arm.R',rot(X,11*drive-6*wind+7*recoil))
    before('Arm.L',rot(X,weight*8+14*sway+12*wind-32*drive+13*follow+13*recoil-2*breath)@rot(Y,-10*weight-9*wind))
    before('Elbow.L',rot(X,-4*sway-17*wind+57*drive+8*follow-9*recoil))
    if advanced:
        art['body'](t,u,weight,hit,before,poses[0][0],bones)
    b.context.view_layer.update()
    # Solve palm in world space. Fingers and sword share exactly the same local grip.
    carry=weight*(1-drive)*(1-wind)
    target=rot(Z,8*carry+6*wind-40*drive)@rot(X,17*weight+6*sway-29*wind+65*drive+18*follow-9*recoil+3*breath)@rot(Y,16*carry-12*drive)@rot((.436,0,.9),-23*carry+12*drive)@grip
    # Limit the swing between the physical forearm and the middle metacarpal.
    # Leave roll about the grip free. Soften the last ten degrees of the limit.
    fore=bones['Elbow.L'].vector.normalized()
    axis=target@V(Y)
    bend=axis.angle(fore)
    if bend>radians(25):
        keep=radians(25)+radians(12)*(1-2.718281828**(-(bend-radians(25))/radians(12)))
        target=Q(axis.cross(fore).normalized(),bend-keep)@target
    if revision:
        target=solve(hit,weight,sway,recoil,breath,t)
    palm=bones['Palm.L']
    parent=palm.parent.matrix.to_quaternion()
    base=palm.parent.bone.matrix_local.to_quaternion().inverted()@palm.bone.matrix_local.to_quaternion()
    palm.rotation_quaternion=base.inverted()@parent.inverted()@target
    if advanced and 144<t<216:
        art['release'](t,bones)
    if 42<t<48:
        b.context.view_layer.update()
        boot=s.objects['Boots'].evaluated_get(b.context.evaluated_depsgraph_get())
        floor=min((boot.matrix_world@v.co).z for v in boot.data.vertices)+.95
        root.location-=rest['Root'].matrix_local.to_3x3().inverted()@V((0,0,floor))
    if t>=48:root.location=poses[0][0]['Root'][1]
    if advanced and t>=48:
        # Move the pelvis and solve both legs back to their planted ankle locations.
        sink,shift=art['stance'](t)
        if sink:
            root.location+=rest['Root'].matrix_local.to_3x3().inverted()@V((0,-shift,-sink))
            for side in ('L','R'):
                plant(side,shift,0,0,-sink)
            cloth[0].value=art['clearance'](min(.96,sink**.5*5.7))
    for p in bones:
        q=p.rotation_quaternion.copy()
        if p.name in previous:q.make_compatible(previous[p.name])
        p.rotation_quaternion=q
        previous[p.name]=q
        p.keyframe_insert('rotation_quaternion',frame=tick)
        if p.name=='Root':p.keyframe_insert('location',frame=tick)
        if revision and p.name=='SwordSocket':p.keyframe_insert('location',frame=tick)
        if p.name in ('SwordSocket','Palm.L'):p.keyframe_insert('scale',frame=tick)
    for key in cloth:key.keyframe_insert('value',frame=tick)
for action in b.data.actions:
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            if point.co.x>=74:point.interpolation='LINEAR'
# Archive local joint tracks in glTF coordinates. Only root changes basis.
tracks=[]
for i in range(end*2+1):
    setframe(74+i/2)
    row={}
    for p in bones:
        m=p.parent.matrix.inverted()@p.matrix if p.parent else rot(X,-90).to_matrix().to_4x4()@p.matrix
        v,q,r=m.decompose()
        row[p.name]={'rotation':[q.x,q.y,q.z,q.w],'translation':list(v),'scale':list(r)}
    row['Robe']={'weights':[cloth[0].value,cloth[1].value]}
    if len(cloth)>2:row['SashTabs']={'weights':[cloth[2].value]}
    tracks.append(row)
(out/'motion.json').write_text(json.dumps(tracks,separators=(',',':')))
s.frame_start=74
s.frame_set(74)
s.render.filepath=str(out/'sword_')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'sword.blend'))
print('SWORD',out.name,len(tracks))
