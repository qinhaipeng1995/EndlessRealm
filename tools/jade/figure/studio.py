"""JV01. Coordinate system of jade_turnaround.png: X front, Y down, depth along right profile."""
import bpy as b
import bmesh
from math import cos,sin,pi,exp,sqrt,copysign
from mathutils import Vector
from pathlib import Path
import sys
import numpy as np
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
root=Path(__file__).resolve().parent
out=Path('build/dev16/JV01').resolve()
out.mkdir(parents=True,exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
head_revision='r7' in args
if head_revision:args.append('r6')
hero_pose='r6' in args and 'armed' in args
tailored='r4' in args or 'r6' in args
sculpt='r3' in args or tailored
refine='r2' in args or sculpt
if refine:
    out=out/('r7' if head_revision else 'r6' if 'r6' in args else 'r4' if tailored else 'r3' if sculpt else 'r2')
    out.mkdir(exist_ok=True)
scale=3.47
def point(x,y,z):
    return Vector((x-427,-z,829-y))/scale
def rgb(h):
    return tuple(((v/255+.055)/1.055)**2.4 for v in bytes.fromhex(h))+(1,)
def paint(name,h,rough=.45,metal=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value=m.diffuse_color=rgb(h)
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Metallic'].default_value=metal
    return m
hair=paint('Espresso','351b20',.40)
chestnut=paint('Chestnut','402525',.40)
dark=paint('Shade','251219',.48)
skin=paint('Peach','ffbf93',.51)
gold=paint('Sunlit gold','ffc14d',.26,.66)
trim=paint('Antique','d28425',.37,.48)
silk=paint('Silk','039e9e',.39)
jade=paint('Jade','21bb85',.20,.18)
cream=paint('Ivory','fff3df')
lining=paint('Celadon','9bc6a6')
leather=paint('Leather','49261d',.4)
pants=paint('Twill','4c3425')
ink=paint('Ink','240e11',.53)
pearl=paint('Pearl','fff8ed',.39)
glint=paint('Catchlight','ffffff',.22)
glint.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,1,1,1)
glint.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1.4
def part(name):
    global group
    group=b.data.collections.new(name)
    scene.collection.children.link(group)
def mesh(name,mat,vs,fs,bevel=0):
    data=b.data.meshes.new(name)
    data.from_pydata(vs,[],fs)
    data.materials.append(mat)
    for poly in data.polygons:poly.use_smooth=True
    ob=b.data.objects.new(name,data)
    group.objects.link(ob)
    if bevel:
        mod=ob.modifiers.new('Rounded edge','BEVEL')
        mod.width=bevel/scale
        mod.segments=3
        mod.angle_limit=.55
        mod.harden_normals=True
    return ob
def ball(name,mat,x,y,z,rx,ry,rz,n=32):
    data=b.data.meshes.new(name)
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=1)
    bm.to_mesh(data)
    bm.free()
    data.materials.append(mat)
    ob=b.data.objects.new(name,data)
    group.objects.link(ob)
    ob.location=point(x,y,z)
    ob.scale=Vector((rx,rz,ry))/scale
    for p in data.polygons:p.use_smooth=True
    return ob
def spline(rows,steps=4):
    c=np.array(rows,dtype=float)
    p=np.vstack((c[0],c,c[-1]))
    t=np.arange(steps)[:,None]/steps
    a,m,n,r=[p[i:i+len(c)-1,None,:] for i in range(4)]
    result=m+.5*t*((n-a)+t*(2*a-5*m+4*n-r+t*(3*(m-n)+r-a)))
    return np.vstack((result.reshape(-1,c.shape[1]),c[-1]))
def shell(name,mat,rings,bevel=0,reverse=False,loop=False):
    k,n=len(rings),len(rings[0])
    fs=[]
    for i in range(k if loop else k-1):
        p=i*n
        q=((i+1)%k)*n
        for j in range(n):
            l=(j+1)%n
            fs.append((p+j,p+l,q+l,q+j))
    if not loop:fs.extend([tuple(reversed(range(n))),tuple(range((k-1)*n,k*n))])
    if reverse:fs=[f[::-1] for f in fs]
    ob=mesh(name,mat,[v for ring in rings for v in ring],fs,bevel)
    if not loop:
        for p in ob.data.polygons[-2:]:p.use_smooth=False
    return ob
def loft(name,mat,rows,n=48,bevel=0,steps=1,distort=None):
    rings=[]
    for y,x,d,w,h in spline(rows,steps):
        ring=[]
        for j in range(n):
            a=j*2*pi/n
            xyz=x+w*sin(a),y,d+h*cos(a)
            ring.append(point(*(distort(*xyz,a) if distort else xyz)))
        rings.append(ring)
    return shell(name,mat,rings,bevel,True)
def stroke(name,mat,rows,guide=(0,1,0),n=16,steps=4,ridges=0,loop=False):
    if loop:
        control=[rows[-1],*rows,rows[0],rows[1]]
        samples=spline(control,steps)[steps:-steps-1]
    else:samples=spline(rows,steps)
    path=[point(*r[:3]) for r in samples]
    rings=[]
    v=Vector(guide)
    for i,p in enumerate(path):
        t=(path[(i+1)%len(path) if loop else min(len(path)-1,i+1)]-path[i-1 if loop else max(0,i-1)]).normalized()
        u=v.cross(t).normalized()
        v=t.cross(u).normalized()
        h,w=np.maximum(.08,samples[i,3:])
        def vertex(a):
            relief=ridges*cos(7*a+.04*i)
            if refine and name=='Lock':
                phase=a+.003*i
                relief=.035*cos(5*phase)+.018*cos(9*phase+1.1)+.009*cos(13*phase-.8)
                if head_revision:relief*=.34
            if refine and name=='Sleeve':
                t=i/(len(path)-1)
                relief+=.052*cos(11*t+2*sin(a))+.064*cos(20*t+3*cos(a))*t+.029*cos(6*a+t)
            return p+(u*h*cos(a)+v*w*sin(a))*((1+relief)/scale)
        rings.append([vertex(j*2*pi/n) for j in range(n)])
    return shell(name,mat,rings,loop=loop)
def line(name,mat,rows,r,**kw):
    return stroke(name,mat,[(*p,r,r) for p in rows],**kw)
def run(name):
    exec((root/(name+'.py')).read_text('utf8'),globals())
run('portrait')
run('tailor')
if tailored:run('silhouette')
if 'armed' in args:
    out=out/'armed'
    out.mkdir(exist_ok=True)
    run('armed')
run('render')
