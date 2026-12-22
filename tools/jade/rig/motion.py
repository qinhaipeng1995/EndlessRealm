"""Continuous grip, brace, recovery and a repeatable two-step run at 24 fps."""
from math import atan2, acos, hypot
def local(name,q):
    rest = rig.bones[name].matrix_local.to_quaternion()
    return rest.inverted()@q@rest
def pose(name,q):
    arm.pose.bones[name].rotation_quaternion = local(name,q)
def orient(name,q):
    p = arm.pose.bones[name]
    parent = p.parent.matrix.to_quaternion()@p.parent.bone.matrix_local.to_quaternion().inverted()
    pose(name,parent.inverted()@q)
def plant(side,y,h):
    a,l = hypot(.304,.014),hypot(.227,.014)
    reach = hypot(y,h)
    assert abs(a-l)<reach<a+l
    beta = acos((reach**2-a*a-l*l)/(2*a*l))
    theta = atan2(y,h)-atan2(l*sin(beta),a+l*cos(beta))
    thigh = theta-atan2(-.014,.304)
    shin = theta+beta-atan2(.014,.227)
    pose('Thigh.'+side,Quaternion(X,thigh))
    pose('Shin.'+side,Quaternion(X,shin-thigh))
    pose('Boot.'+side,Quaternion(X,-shin))
def stride(side,phase,bob):
    # Stance velocity is constant in model space. Playback can translate
    # the character at 0.56 units/cycle or preview the same stride in place.
    swing = phase>.5
    t = phase*2-(1 if swing else 0)
    y = .14*(1-2*ease(t)) if swing else -.14+.28*t
    h = .531+bob-(.128*sin(pi*t)**2 if swing else 0)
    plant(side,y*run,.531+(h-.531)*run)
    pose('Arm.'+side,rot(X,-26*cos(phase*2*pi)))
    pose('Elbow.'+side,rot(X,-23-9*sin(phase*2*pi)))
    pose('Skirt.'+side,rot(X,-8*max(0,cos(phase*2*pi+1.22))))

s.frame_start,s.frame_end = 1,73
s.render.fps = 24
s.render.fps_base = 1
arm.show_in_front = False
lift = s.objects['Robe'].data.shape_keys.key_blocks['Clearance']
s.timeline_markers.clear()
for name,f in [('Relax',1),('Hold',13),('Brace',25),('Hold again',37),('Relax again',49),('Run',55),('Loop',73)]:
    s.timeline_markers.new(name,frame=f)
def root(z):
    arm.pose.bones['Root'].location = rig.bones['Root'].matrix_local.to_3x3().inverted()@V((0,0,z))
last = {}
for f in range(1,74):
    for p in arm.pose.bones:p.matrix_basis=I
    holding = ease(min(f-1,49-f)/12)
    bend = ease(min(f-13,37-f)/12)
    run = ease((f-49)/6)
    phase = ((f-55)%18)/18
    for name,r in sources[1].items():
        arm.pose.bones[name].rotation_quaternion = r.slerp(sources[5][name],holding).slerp(sources[7][name],bend)
    root(-.0335*bend)
    if bend:
        step = min(f-13,37-f)
        for side,start,strideLength in [('L',0,-.106637),('R',6,.157933)]:
            t = ease((step-start)/6)
            plant(side,t*strideLength,.531-.0335*bend-.054*sin(pi*t))
    pose('Skirt.L',rot(X,-5*bend))
    if run>0:
        before = {p.name:p.rotation_quaternion.copy() for p in arm.pose.bones}
        bob = -.037-.009*cos(4*pi*phase)
        root(bob*run)
        stride('L',phase,bob)
        stride('R',(phase+.5)%1,bob)
        pose('Chest',rot(X,-7)@rot(Z,6*cos(2*pi*phase)))
        pose('Head',rot(X,5)@rot(Z,-4*cos(2*pi*phase)))
        pose('Ponytail',rot(Y,3+5*sin(4*pi*phase-.7)))
        for j,k in enumerate(['Upper','Lower']):
            pose(k,rot(Z,-20)@rot(Y,5+3*sin(4*pi*phase-j)))
            pose(k+'End',rot(Y,6*sin(4*pi*phase-j-1)))
        for p in arm.pose.bones:
            if not p.name.startswith(('Thigh.','Shin.','Boot.')):
                p.rotation_quaternion = before[p.name].slerp(p.rotation_quaternion,run)
    view.update()
    palm = rot(Y,-1)@rot(X,91)@rot(Y,-16)
    if run>0:
        palm = rot(X,run*(-33-25*cos(phase*2*pi)))@palm
    orient('Palm.L',palm.slerp(rot(Y,10*bend),holding))
    arm.pose.bones['Palm.L'].scale = (.82+.18*holding,)*3
    arm.pose.bones['Palm.L'].keyframe_insert('scale',frame=f)
    # The rest geometry is the sculpted grip. Uncurl about the blade axis
    # with a slight delay for the last two fingers.
    for j,(labels,_) in enumerate(digits.values()):
        relax = 1-ease((holding-.028*j)/(.84-.028*j))
        for k,label in enumerate(labels):
            if j==4:
                q = rot(Z,(-12,-17)[k]*relax)
            else:
                q = rot((.436,0,.9),(-28+j*2,43,48)[k]*relax)
            pose(label,q)
    weapon = max(.0001,ease(min(f-9,41-f)/4))
    arm.pose.bones['SwordSocket'].scale = (weapon,)*3
    for p in arm.pose.bones:
        q = p.rotation_quaternion.copy()
        if p.name in last:q.make_compatible(last[p.name])
        p.rotation_quaternion = q
        last[p.name] = q
        p.keyframe_insert('rotation_quaternion',frame=f)
    arm.pose.bones['Root'].keyframe_insert('location',frame=f)
    arm.pose.bones['SwordSocket'].keyframe_insert('scale',frame=f)
    lift.value = bend+.85*run
    lift.keyframe_insert('value',frame=f)
arm.animation_data.action.name = 'JadeMotion'
s.camera = s.objects['View_000.001']
s.camera.data.ortho_scale = 2.42
s.camera.location.x = .097
