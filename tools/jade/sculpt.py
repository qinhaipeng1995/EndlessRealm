import bpy as b, math, os
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
out=os.path.abspath('build/jade_studio/')
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
mats={}
for name,h in zip('skin pink hair chestnut edge black white amber honey gold jade sea silk mint robe boot pants ice sky'.split(),'ffbf8c f68a73 331c21 492628 623531 23101a fffaf3 81310e ffad32 ffbf46 42dc96 007c80 09c5bc 94bca2 fff0db 542d21 47312a 81f6ff 0bbff6'.split()):
    m=mats[name]=b.data.materials.new(name)
    m.use_nodes=True
    c=tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
    m.diffuse_color=c
    n=m.node_tree.nodes['Principled BSDF'].inputs
    n['Base Color'].default_value=c
    n['Metallic'].default_value=.62 if name=='gold' else .05
    n['Roughness'].default_value=.24 if name in ['gold','jade','ice','black','amber'] else .46
    if name in ('sky','ice'):
        n['Emission Color'].default_value=c
        n['Emission Strength'].default_value=.55
def obj(name,data=None):
    o=b.data.objects.new(name,data)
    S.collection.objects.link(o)
    return o
def group(name,p=(0,0,0)):
    global parent
    parent=obj(name)
    parent.location=p
def finish(o,m,p=(0,0,0)):
    o.parent=parent
    o.location=V(p)-parent.location
    o.data.materials.append(mats[m])
    if o.type=='MESH':
        for f in o.data.polygons:f.use_smooth=True
    return o
def ball(m,p,r,a=0,N=16):
    b.ops.mesh.primitive_uv_sphere_add(segments=N,ring_count=N//2)
    o=finish(b.context.object,m,p)
    o.scale=r
    o.rotation_euler.y=a
    return o
def curve(m,r,*pts):
    d=b.data.curves.new(m,'CURVE')
    d.dimensions='3D'
    d.resolution_u=7 if m in ("hair","chestnut") else 3
    d.bevel_depth=r
    d.bevel_resolution=0 if r<.5 else 2
    d.use_fill_caps=True
    sp=d.splines.new('BEZIER')
    sp.bezier_points.add(len(pts)-1)
    for q,p in zip(sp.bezier_points,pts):
        q.co=p[:3]
        q.radius=p[3] if len(p)==4 else 1
        q.handle_left_type=q.handle_right_type='AUTO'
    return finish(obj(m,d),m)
def grid(m,n,k,fn):
    d=b.data.meshes.new(m)
    vs=[fn(i/n,j/k) for j in range(k+1) for i in range(n+1)]
    fs=[(l,l+1,l+n+2,l+n+1) for j in range(k) for i in range(n) for l in [j*(n+1)+i]]
    d.from_pydata(vs,[],fs)
    return finish(obj(m,d),m)
def loft(m,*rows):
    def point(u,v):
        z,x,y,w,h=rows[round(v*(len(rows)-1))]
        return x+w*sin(2*pi*u),y-h*cos(2*pi*u),z
    return grid(m,32,len(rows)-1,point)
group('Face',(0,0,166))
ball('skin',(0,0,166),(34,29,32),N=48)
ball('skin',(0,-26.3,153),(1.65,1.7,1.45))
curve('amber',.53,(-5,-25.1,151,.25),(-3,-25,149.8),(0,-24.9,149.3),(3,-25,149.8),(5,-25.1,151,.25))
for s in (-1,1):
    ball('skin',(s*32,0,153),(5.6,4,7))
    ball('pink',(s*33,-3,153),(3,1.5,4))
    curve('hair',1.7,(s*4,-29,166,.6),(s*13,-27.8,170),(s*19,-24.7,169,.12))
    group('Eye'+str(s),(s*12,-27,158))
    for m,y,z,w,h in [('white',-26,158,7,7.6),('amber',-27.7,158,5.6,7),('honey',-28.7,155,4,3.3),('black',-29.3,159,4.2,5.4),('white',-30.7,162,1.65,1.65),('white',-30.4,155,.68,.68)]:
        ball(m,(s*12+(-2 if z==162 else 0),-26+(y+26)*.68,z),(w,min(1.6,w),h),N=24)
    curve('black',1.1,(s*5,-28,160,.2),(s*10,-28,165),(s*16,-27,164.6),(s*19,-25,160),(s*21,-24,162,.08))
    group('Ears'+str(s))
group('Hair',(0,0,166))
ball('hair',(0,8,181),(36,30,30),N=32)
for s in [-1,1]:
    for i in range(5):
        curve('chestnut' if i%2 else 'hair',6,(0,17,202),(s*(20+i*3),20-i*7,187),(s*(23+i*2),20-i*7,165),(s*(30-i),18-i*8,143+i*2,.03))
    for j in range(3):
        w=1 if s==-1 else .68
        def bang(t):
            return [(10,-24,184+t,0.88),(9+s*14*w,-22+j*4,198+t-j*6),(9+s*37*w,-22+j*4,179+t-j*5),(s*(44-j*3),-9,186+t-j*8,.03)]
        curve(['hair','chestnut','hair'][j],8,*bang(0))
        for t in [-3,0,3]:
            curve('edge' if t==0 else 'hair',.39,*[(x,y-8*r,z,r) for x,y,z,r in [(*p,1) if len(p)==3 else p for p in bang(t)]])
for i in range(-3,4):
    curve('chestnut' if i%2 else 'hair',6,(-12,18,204),(i*9,35-1.3*i*i,187),(i*10,31-1.6*i*i,161),(i*11,26-i*i,140+abs(i)*3,.01))
group('Ponytail',(-12,17,204))
for j in range(4):
    curve(['hair','chestnut','hair','chestnut'][j],10,(-10,16,202),(-34,28+j*4,228-j*9,1.35),(-63,30+j*4,202-j*8,1.25),(-94+j*9,29-j*3,193-j*9,.73),(-99+j*14,23,176-j*5,.012))
for j in range(4):
    for k in range(3):
        curve('edge' if k==1 else 'hair',.38,(-14,11,204,.01),(-35,15+j*4,228-j*9+k*2),(-64,18+j*4,202-j*8+k*2),(-94+j*9,22-j*3,193-j*9+k,.5),(-99+j*14,23,176-j*5,.01))
for z,m in [(201,'gold'),(204,'sea'),(207,'gold')]:
    ball(m,(-13,13,z),(16,14,5),-.44)
group('Tunic',(0,0,99))
loft('robe',(90,0,0,16,13),(111,0,0,23,15),(123,0,0,19,13),(135,0,0,8,8))
for s in [-1,1]:
    curve('mint' if s==1 else 'gold',2.2,(s*13,-9,126),(s*5,-14,115),(-s*8,-14,99))
group('Coat',(0,0,99))
def coat(u,v):
    a=(1-u*2)*(pi-.42*(1-v))
    f=(1-v)*cos(12*a)
    return sin(a)*(49-33*v+2*f),cos(a)*(28-16*v+2*f),39+58*v+f*2
grid('robe',80,14,coat)
for s in [-1,1]:
    def embroidery(a):
        u=.5+s*(.393+.032*cos(a)*a/9)
        v=.2+.083*sin(a)*a/9
        x,y,z=coat(u,v)
        return x*1.017,y*1.022,z
    curve('gold',.89,*[embroidery(i*.36) for i in range(28)])
    curve('silk',2.5,*[coat(.5+s*(.5-i*.026),.99-.16*sin(i*.2)) for i in range(18)])
for u in [0,1]:
    curve('gold',1.8,*[coat(u,i/8) for i in range(9)])
for v in [0,.055]:
    curve('gold',1.3 if not v else .45,*[coat(i/64,v) for i in range(65)])
group('Belt',(0,0,98))
for z,m,w in [(97,'boot',7),(96,'sea',3.8),(98,'silk',1.8)]:
    loft(m,(z-w,0,0,19,15),(z,0,0,21,17),(z+w,0,0,20,16))
for i in range(4):
    x,z=5*sin(i*pi/2),97+5*cos(i*pi/2)
    ball('gold',(x,-18,z),(4,3,4))
    ball('jade',(x,-20,z),(3,2,3))
ball('sea',(0,-21,97),(3,2,3))
curve('gold',1.4,(0,-19,93),(4,-23,85))
ball('jade',(4,-23,85),(3,3,3))
for i in range(7):
    curve('gold',1.3,(4,-23,83),(5+(i-3)*1.6,-29,65))
group('Scarf',(0,0,129))
for i in range(3):
    curve('silk' if i%2==0 else 'sea',5,*[(18*sin(a*.314),-15*cos(a*.314),125+i*4+3*sin(a*.314+i)) for a in range(22)])
for j in range(2):
    def ribbon(u,v):
        return -9-109*u+9*sin(pi*v)*u,8+9*sin(7*u+j)+v*13,126+12*sin(8*u-5)*u-39*u*j+19*u*(v-.5)+v*5+9*sin(v*pi)*u
    grid('silk',36,8,ribbon)
    curve('mint',.55,*[ribbon(i/24,1) for i in range(25)])
for s in [-1,1]:
    x=s*32
    group('Leg'+str(s),(s*16,0,72))
    curve('pants',12,(s*12,0,73),(s*19,0,46),(x,0,28,.75))
    ball('robe',(x,0,32),(12,11,6))
    group('Boot'+str(s),(x,0,30))
    loft('boot',(5,x,0,10,10),(17,x,0,8,9),(29,x,0,10,10))
    ball('boot',(x,-6,8),(11,17,9))
    loft('gold',(1,x,-6,11,17),(4,x,-6,11,17))
    for z in [13,27]:
        loft('gold',(z,x,0,10.3,10.5),(z+2,x,0,10.3,10.5))
    curve('gold',1,(x-7,-7,27),(x,-10,22),(x+7,-7,27))
    curve('gold',1,(x,-10,23),(x,-11,14))
    curve('gold',1.1,(x-10,-9,8),(x,-14,15),(x+10,-9,8))
    group('Sleeve'+str(s),(s*18,0,116))
    p=V((s*18,0,115))
    h=V((s*42,-18,81 if s<0 else 108))
    q=V((s*34,-5,94))
    curve('robe',10,p,(p+q)*.5,q)
    def arm(t):return q.lerp(h,t)
    curve('boot',7.8,q,h)
    for t in [.04,.78]:curve('gold',8.4,arm(t),arm(t+.105))
    curve('gold',1,arm(.22)+V((0,-7.8,0)),arm(.4)+V((3,-7.6,0)),arm(.57)+V((0,-8,0)),arm(.4)+V((-2,-8,0)))
    ball('skin',h,(8,7,8))
    for k in range(4):
        ball('skin',h+V((s*2,-4,4.5-3*k)),(5,3.5,2.2),.24)
    ball('skin',h+V((-s*4,-5,2)),(3,3,5),s*.4)
group('Crystal',(42,-18,108))
curve('boot',3.1,(34,-18,88),(49,-18,124))
for z,x in [(88,34),(123,48)]:ball('gold',(x,-18,z),(5,5,4))
curve('gold',3.3,(33,-18,134,.42),(38,-18,127),(48,-18,123),(60,-18,119),(64,-18,124,.42))
ball('gold',(48,-18,123),(8,5,8))
ball('jade',(48,-22,123),(5,3,5))
for s in [-1,1]:
    def blade(u,v):
        return 49+35*v+u*s*7-5*u*v, -18-3*(1-u),126+74*v-13*u*v-3*s*u
    grid('ice' if s<0 else 'sky',1,1,blade)
    curve('white',.55,blade(1,0),blade(1,1))
    curve('white',.55,blade(1,1),blade(0,1))
curve('white',.6,blade(0,0),blade(0,1))
b.ops.object.select_all(action='DESELECT')
for o in list(S.objects):
    if o.type=='CURVE':o.select_set(True)
b.context.view_layer.objects.active=b.context.selected_objects[0]
b.ops.object.convert(target='MESH')
for p in [a for a in S.objects if a.type=='EMPTY']:
    if p.type!='EMPTY':continue
    for child in p.children:
        for f in child.data.polygons:f.use_smooth=True
    b.ops.object.select_all(action='DESELECT')
    for c in p.children:c.select_set(True)
    if not p.children:continue
    b.context.view_layer.objects.active=p.children[0]
    if len(p.children)>1:b.ops.object.join()
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    b.context.object.name=p.name+'_mesh'
for name in ['Face','Hair','Ears-1','Ears1','Eye-1','Eye1']:
    o=b.data.objects[name]
    o.location.z+=2
    if name.startswith('Eye'):
        o.rotation_euler.z=.29 if name=='Eye1' else -.29
        o.location.y+=.7
for s in [-1,1]:
    b.data.objects['Boot'+str(s)].rotation_euler.z=s*.4
    b.data.objects['Boot'+str(s)].location.y+=s*5
    b.data.objects['Leg'+str(s)].location.y+=s*3
b.data.objects['Ponytail'].location.x+=3
b.data.objects['Ponytail'].location.z+=1
S.render.fps=30
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_location=(0,0,120)
        sp.region_3d.view_distance=380
        sp.region_3d.view_rotation=(.7071,.7071,0,0)
        sp.shading.color_type='MATERIAL'
        sp.overlay.show_overlays=False
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=out+'/jade.blend')
b.ops.export_scene.gltf(filepath=out+'/jade.glb',export_format='GLB')


