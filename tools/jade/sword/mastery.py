"""D3. Angles around the stroke plane are independent from its tilt."""
import bpy
from math import sin,cos,pi,radians,sqrt
from mathutils import Quaternion,Vector,Matrix
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)

def rot(axis,deg):
    return Quaternion(axis,radians(deg))

def ease(t,a,b):
    v=max(0,min(1,(t-a)/(b-a)))
    return v*v*(3-2*v)

def clearance(value):
    # In the first millimetres of knee motion the inner seam moves farther than the knee.
    return value*(.66+.34*ease(value,.14,.16))

def pulse(t,a,b,c):
    return ease(t,a,b)*(1-ease(t,b,c))

def track(t,keys):
    for (a,*left),(b,*right) in zip(keys,keys[1:]):
        if t<=b:
            k=ease(t,a,b)
            return [x+(y-x)*k for x,y in zip(left,right)]
    return keys[-1][1:]

guard=[44,10,10,.55,sqrt(1-.62**2-.55**2),-.62,-27]
def stance(t):
    # Relative to the held pose. Positive depth moves towards the target.
    return track(t,[
        [48,0,0],[52.5,.022,-.018],[56,.009,.031],[59,.026,.041],[66,0,0],
        [69,.019,-.022],[78,0,0],[96,0,0],[101,.021,-.017],[106,.012,.019],
        [115,.027,.012],[122,.005,.021],[131,.021,-.021],[135,.022,.060],
        [138,.024,.052],[144,0,0],[151,.012,-.009],[165,0,0],[175,.014,-.012],
        [181,.020,.035],[201,0,0],[216,0,0]])

def strike(t):
    # Sweep right to left, drop into the next rising cut, pull back and thrust.
    pitch,yaw,tilt,x,y,z,bend=track(t,[
        [96,*guard],[101,54,6,67,.84,.52,.16,-33],
        [107,-4,7,49,.84,1,.23,-36],
        [109,-9,7,40,.78,1,.10,-36],
        [114,-21,1,17,.50,.84,-.13,-35],
        [116,-24,3,9,.61,.74,-.23,-35],
        [122,62,-4,9,.52,.76,.35,-12],
        [125,65,-1,10,.52,.77,.23,-15],
        [131,24,10,23,.83,.39,-.35,-33],
        [135,1,-7,23,.24,1,.27,-36],
        [137,1,-7,23,.24,1,.25,-36],
        [144,*guard],[151,49,9,11,.63,.71,-.25,-19],
        [163,48,6,8,.61,.77,.16,-18],
        [174,50,6,8,.59,.78,.22,-17],
        [180,29,5,12,.36,.94,.00,-22],
        [188,31,6,12,.37,.93,.02,-23],
        [201,48,9,11,.63,.71,-.24,-19],
        [209,49,9,11,.63,.71,-.25,-19],[216,*guard]])
    return radians(pitch),radians(yaw),radians(tilt),x,y,z,bend

def impulse(t):
    return (pulse(t,5,8.5,13)-.32*pulse(t,11,14,17))

def body(t,u,w,h,before,openPose,bones):
    drive=impulse(h)
    gather=pulse(h,1,4.5,7.5)
    delay=impulse(h-1.5)*(1-ease(h,15,18))
    extra=0
    yaw=0
    lean=0
    if t>96:
        yaw,lean=track(t,[
            [96,0,0],[100,20,3],[106,-21,-9],[111,-12,-4],[115,12,-7],
            [121,-18,2],[125,-9,3],[130,16,5],[135,-27,-13],[138,-21,-9],[144,0,0],
            [151,6,1],[163,-6,3],[174,10,5],[180,-19,-9],[188,-13,-6],
            [201,5,1],[216,0,0]])
        extra=sum(impulse(t-a) for a in (98,113,127,172))
        relax=ease(t,149,154)*(1-ease(t,205,210))
        for p in bones:
            if p.name.startswith(('Index','Thumb','Little','Ring','Middle')):
                p.rotation_quaternion=p.rotation_quaternion.slerp(openPose[p.name][0],relax)
    # Keep the foot contacts. A short counter-turn leads into the cut.
    twist=w*3*cos(u+.2)+3*gather-4*drive+yaw
    nod=14*w-5*gather+12*drive-lean+6*pulse(t,101,107,112)
    before('Chest',rot(Z,twist)@rot(X,nod))
    before('Head',rot(Z,-twist*.79)@rot(X,-nod*.68))
    before('Arm.R',rot(X,extra*19-6*gather)@rot(Y,6*extra))
    # Lower ends reach their extrema after the roots and settle separately.
    kick=delay+sum(impulse(t-a-1.5)*(1-ease(t-a,14,17)) for a in (98,113,127,172))
    halo=ease(t,150,165)*(1-ease(t,188,209))
    before('Ponytail',rot(Y,3.6*w*sin(2*u-1.5)+6*kick+4*halo*sin(t*.38))@rot(Z,-4*extra))
    for j,label in enumerate(('Upper','Lower')):
        before(label,rot(Z,-3*w-3*kick-9*halo)@rot(Y,1.6*w*sin(2*u-1-j*.65)+2*kick))
        before(label+'End',rot(Y,3*w*sin(2*u-2-j*.4)+4*kick+5*halo*sin(t*.38-j*.55)))

def release(t,bones):
    if not 151<t<209:return
    bpy.context.view_layer.update()
    palm=bones['Palm.L']
    sword=bones['SwordSocket']
    pivot=palm.matrix@localPivot
    # The socket follows a separate world-space path, returning by the handle.
    lift=ease(t,151,163)*(1-ease(t,197,209))
    hover=ease(t,160,168)*(1-ease(t,188,201))
    shoot=ease(t,174,181)*(1-ease(t,186,197))
    delta=Vector((.26*lift+.08*hover*sin(.31*t)-.39*shoot,
                  -.13*lift-.51*shoot,.21*lift+.044*hover*cos(.31*t)-.15*shoot))
    turn=rot(Z,-12*lift-8*shoot)@rot(X,-24*lift+54*shoot)
    sword.matrix=Matrix.Translation(pivot+delta)@turn.to_matrix().to_4x4()@Matrix.Translation(-pivot)@sword.matrix
