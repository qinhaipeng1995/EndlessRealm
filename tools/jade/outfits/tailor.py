"""Material layers from approved B01-B03, saved separately from the design scene."""
from pathlib import Path
from math import pi, sin, cos
from mathutils import Vector as V
import bpy as b
import sys

src=Path(b.data.filepath)
assert src.parent.name=='rig' and src.name=='jade.blend'
out=src.parents[1]/'outfits'/('wind','star','jade')[int(sys.argv[-1])]
out.mkdir(exist_ok=True,parents=True)
s=b.context.scene
s.frame_set(13)
s.cycles.samples=6
i=int(sys.argv[-1])
color=[(.105,.29,.69),(.23,.075,.46),(.145,.355,.117)][i]
dark=[(.024,.086,.25),(.065,.021,.128),(.042,.155,.052)][i]
light=[(.74,.88,1),(.64,.30,.93),(.49,.78,.127)][i]
gem=[(.025,.58,1),(.19,.53,1),(.022,.70,.36)][i]
def material(name,c,metal=.06):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=.32
    p.inputs['Metallic'].default_value=metal
    return m
gold=material('Filigree',(.96,.50,.086),.61)
jewel=material('Gem',gem,.32)
pale=material('Highlight',light)
mid=material('Main',color)
shadow=material('Deep',dark)
cream=material('Ivory',(.97,.89,.74))
def paint(obj):
    m=obj.data.materials[0].copy()
    obj.data.materials[0]=m
    tree=m.node_tree
    p=tree.nodes['Principled BSDF']
    base=p.inputs['Base Color']
    src=base.links[0].from_socket
    def wire(v,sock):
        if isinstance(v,tuple):sock.default_value=(*v,1)
        elif isinstance(v,float):sock.default_value=v
        else:tree.links.new(v,sock)
    def op(mode,a,c):
        node=tree.nodes.new('ShaderNodeMath')
        node.operation=mode
        wire(a,node.inputs[0])
        wire(c,node.inputs[1])
        return node.outputs[0]
    def mix(t,a,c):
        node=tree.nodes.new('ShaderNodeMixRGB')
        for k,v in enumerate([t,a,c]):wire(v,node.inputs[k])
        return node.outputs[0]
    rgb=tree.nodes.new('ShaderNodeSeparateXYZ')
    wire(src,rgb.inputs[0])
    r,g,blue=rgb.outputs
    cool=op('GREATER_THAN',g,op('MULTIPLY',r,1.06))
    ivory=op('GREATER_THAN',blue,.37)
    accent=mix(g,dark,light)
    dyed=mix(cool,src,accent)
    if obj.name=='Robe':
        cloth=[(.24,.45,.88),(.097,.047,.177),(.871,.792,.576)][i]
        dyed=mix(cool,mix(ivory,src,cloth),accent)
    if obj.name=='Trousers':
        dyed=mix(op('LESS_THAN',r,.27),src,[(.76,.70,.59),(.08,.04,.115),(.82,.72,.5)][i])
    if obj.name in ['Bracers','Boots']:
        dyed=mix(op('LESS_THAN',r,.22),src,[(.115,.056,.032),(.078,.043,.105),(.081,.118,.035)][i])
    wire(dyed,base)
for name in ('Robe','Crown','Trousers','Boots','Bracers'):
    paint(s.objects[name])
for name in ('HipL','HipR'):
    s.objects[name].data.materials[0]=material('Pleated '+name,[(.76,.70,.59),(.08,.04,.115),(.82,.72,.5)][i])
for name in ('Upper','Lower'):
    o=s.objects[name]
    o.data.materials[0]=mid if name=='Upper' else shadow
    for v in o.data.vertices:
        x,y,z=o.matrix_world@v.co
        t=min(1,max(0,-x/.54))
        if i==1:v.co.z+=(-.10 if name=='Lower' else .02)*t/.0081
        if i==2:v.co.z+=(-.052 if name=='Lower' else -.02)*t/.0081
for m in s.objects['Sword'].data.materials:
    if m.name in ('Azure','Crystal','Frost','Jade'):
        c=gem if m.name=='Jade' else (light if m.name=='Frost' else color)
        bs=m.node_tree.nodes['Principled BSDF']
        bs.inputs['Base Color'].default_value=(*c,1)
        bs.inputs['Emission Color'].default_value=(*c,1)
        bs.inputs['Emission Strength'].default_value=.52

from mathutils.bvhtree import BVHTree
from mathutils import Matrix
import bmesh

arm=s.objects['Jade']
b.context.view_layer.update()
graph=b.context.evaluated_depsgraph_get()
deform={p.name:p.matrix@p.bone.matrix_local.inverted() for p in arm.pose.bones}
unit=2.42/930
def point(x,y,d):
    return V((.097+(x-390)*unit,-d,(465-y)*unit))

def depth(obj,x,y):
    o=s.objects[obj].evaluated_get(graph)
    mesh=o.data
    surface=BVHTree.FromPolygons([o.matrix_world@v.co for v in mesh.vertices],
        [tuple(f.vertices) for f in mesh.polygons])
    p=surface.ray_cast(point(x,y,2),V((0,1,0)))[0]
    if not p:raise ValueError((obj,x,y))
    return -p.y

# Bake each in-pose point back to its bind position, including the local
# weights on cloth. Blender and glTF use the same linear skinning equation.
class Part:
    def __init__(self,name,slot):
        self.name,self.slot=name,slot
        self.vertices,self.faces,self.materials,self.groups=[],[],[],[]
        self.indices=[]
    def vertex(self,p):
        weights=self.joint(p) if callable(self.joint) else {self.joint:1.0}
        matrix=Matrix(((0,)*4,)*4)
        for key,t in weights.items():matrix+=deform[key]*t
        self.vertices.append(matrix.inverted()@p)
        self.groups.append(weights)
        return len(self.vertices)-1
    def poly(self,ids,mat):
        if mat not in self.materials:self.materials.append(mat)
        self.faces.append(ids)
        self.indices.append(self.materials.index(mat))
    def surface(self,rings,mat,loop=False):
        ids=[[self.vertex(p) for p in ring] for ring in rings]
        for a,c in zip(ids,ids[1:]+([ids[0]] if loop else [])):
            for j in range(len(a)):
                self.poly((a[j-1],a[j],c[j],c[j-1]),mat)
        if not loop:
            self.poly(ids[0][::-1],mat)
            self.poly(ids[-1],mat)
    def finish(self):
        mesh=b.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices,[],self.faces)
        for mat in self.materials:mesh.materials.append(mat)
        for p,k in zip(mesh.polygons,self.indices):
            p.material_index=k
            p.use_smooth=True
        # Recalculate only face orientation. Keep the vertex order used by the weights.
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        bm.to_mesh(mesh)
        bm.free()
        o=b.data.objects.new(self.name,mesh)
        b.data.collections['02 Jade'].objects.link(o)
        o.parent=arm
        o['slot']=self.slot
        o['outfit']=i
        groups={}
        for j,weights in enumerate(self.groups):
            for key,t in weights.items():
                if t<1e-6:continue
                if key not in groups:groups[key]=o.vertex_groups.new(name=key)
                groups[key].add([j],t,'REPLACE')
        o.modifiers.new('Jade skin','ARMATURE').object=arm
        return o

def ball(center,r,mat,scale=(1,.68,1)):
    rx,ry,rz=[n*r*unit for n in scale]
    part.surface([[center+V((rx*cos(a)*cos(t),ry*sin(a)*cos(t),rz*sin(t)))
          for a in [j*pi/7 for j in range(14)]]
          for t in [-1.54+k*3.08/8 for k in range(9)]],mat)

def wire(pts,mat,width,loop=False):
    rings=[]
    previous=None
    for j,p in enumerate(pts):
        before=pts[j-1] if j or loop else p
        after=pts[(j+1)%len(pts)] if j<len(pts)-1 or loop else p
        axis=(after-before).normalized()
        if previous is None:
            previous=axis.orthogonal().normalized()
        v=axis.cross(previous).normalized()
        u=v.cross(axis).normalized()
        previous=u
        radius=(width(j/(len(pts)-1)) if callable(width) else width)*unit
        rings.append([p+(u*cos(a*pi/4)+v*sin(a*pi/4))*radius for a in range(8)])
    part.surface(rings,mat,loop)

def setting(x,y,d,r):
    ball(point(x,y,d),r,gold,(1,.54,1))
    ball(point(x,y,d+r*.00125),r*.74,jewel)
    ball(point(x-.18*r,y-.24*r,d+r*.00242),r*.12,cream)

def leaf(x,y,d,u,v,w,mat,bow=0,drop=0):
    length=(u*u+v*v)**.5
    edge=[]
    rings=[]
    for k in range(16):
        t=.014+.972*k/15
        f=sin(pi*t)
        def pos(a):
            side=(bow+w*cos(a))*f
            return point(x+u*t-side*v/length,y+v*t+side*u/length,
                d+drop*t+(.016*(1-abs(cos(a)))+.005*sin(a))*f)
        rings.append([pos(a*pi/6) for a in range(12)])
        edge.append(pos(pi))
    part.surface(rings,mat)
    wire(edge,gold,min(1.18,w*.15))

def star(x,y,d,r):
    for u,v in [(0,r),(-r*.81,0),(r*.81,0),(0,-r)]:
        leaf(x,y,d,u,v,r*.22,gold)
    setting(x,y,d+.008,r*.39)

# The hair pin pierces the tie, with its front following the bangs.
part=Part('HairPin',1)
part.joint='Head'
wire([point(344,173,.11),point(330,181,.146),point(325,192,.195),point(326,198,.274)],gold,3.4)
if i==0:
    for j in range(3):leaf(329,198,.278+j*.005,-30+j*12,-43+j*5,8,pale,-4,-.13)
    setting(329,198,.29,10)
elif i==1:
    wire([point(322+28*cos(t),166+28*sin(t),.161+.074*sin(t)) for t in
        [4.22-j*3.94/24 for j in range(25)]],gold,lambda t:.6+5.7*sin(pi*t)**.7)
    wire([point(334,164,.131),point(334,164,.16)],gold,2)
    star(334,164,.149,14)
    star(307,191,.225,10)
else:
    for j,(u,v) in enumerate([(-37,-32),(-3,-52),(26,-39)]):
        leaf(325,193,.266+j*.009,u,v,10,pale if j==1 else mid,-5,-.12)
    setting(325,193,.283,12)
    wire([point(318,198,.29),point(313,213,.34),point(309,225,.355)],gold,1.8)
    ball(point(309,227,.357),4,jewel,(1,1,1.6))
part.finish()

part=Part('Shoulder',2)
part.joint='Chest'
d=depth('Robe',323,422)
wire([point(334,424,d-.021),point(323,422,d+.023)],gold,5)
if i==0:
    for j in range(3):leaf(323,425,d+.012+j*.009,-66+j*7,-31+j*22,11,cream if j==0 else pale,7,-.063)
    setting(323,422,d+.053,14)
elif i==1:
    for j in range(2):leaf(321,421,d+.01+j*.014,-64+j*8,18+j*20,20,mid if j else shadow,14,-.038)
    star(318,420,d+.047,20)
else:
    for j in range(3):leaf(325,420,d+.014+j*.009,-57+j*12,-11+20*j,13,pale if j==1 else mid,6,-.043)
    setting(325,420,d+.05,10)
part.finish()

def panels(p):
    a=min(1,max(0,(-p.z-.17)/.23))
    a=a*a*(3-2*a)
    left=min(1,max(0,(p.x+.012)/.23))
    return {'Root':1-a,'Skirt.L':a*left,'Skirt.R':a*(1-left)}
part=Part('SashTabs',2)
part.joint=panels
d=depth('Robe',400,511)
wire([point(400,511,d-.026),point(400,511,d+.044)],gold,6.2)
if i==0:
    leaf(400,514,d+.008,-42,116,24,mid,8,.056)
    leaf(400,514,d+.018,34,87,17,shadow,-5,.041)
    setting(400,511,d+.028,18)
elif i==1:
    for j,(u,v,w,m) in enumerate([(-89,136,28,mid),(82,141,31,mid),(-26,169,29,shadow),(33,125,22,pale)]):
        leaf(401,514,d+.009+j*.007,u,v,w,m,7,.084)
    star(400,514,d+.044,32)
else:
    for j,(u,v) in enumerate([(-123,118),(104,130),(-63,157),(51,129),(-8,154)]):
        leaf(400,514,d+.01+j*.007,u,v,23 if j!=4 else 19,[mid,mid,shadow,shadow,mid][j],9,.072)
    setting(400,509,d+.042,22)
    wire([point(400,523,d+.056),point(405,552,d+.073),point(401,574,d+.092)],gold,2.7)
    ball(point(401,577,d+.093),7,cream,(1,.8,1.8))
tabs=part.finish()
tabs.shape_key_add(name='Basis')
lift=tabs.shape_key_add(name='Clearance')
for p in lift.data:
    t=min(1,max(0,(-p.co.z-.24)/.255))
    p.co.y-=.085*t*t
    p.co.z+=.044*t*t
for f in range(1,74):
    s.frame_set(f)
    lift.value=s.objects['Robe'].data.shape_keys.key_blocks['Clearance'].value
    lift.keyframe_insert('value',frame=f)
s.frame_set(13)
graph=b.context.evaluated_depsgraph_get()
if i==1:
    part=Part('StarTrail',2)
    part.joint='LowerEnd'
    coords=[(100,533),(134,514),(158,526),(197,494),(234,479)]
    line=[]
    for j,(x,y) in enumerate(coords):
        z=depth('Lower',x,y)+.004
        line.append(point(x,y,z))
        star(x,y,z,6 if j%2 else 4)
    wire(line,pale,.95)
    part.finish()

# A continuous chain returns around the collar, including when the robe is off.
part=Part('Necklace',5)
part.joint='Chest'
p=point(389,446,.307)
path=[point(x,y,z) for x,y,z in [(389,446,.308),(378,438,.308),(366,425,.303),
    (354,404,.279),(346,392,.19),(350,394,.088),(367,397,.059),
    (393,399,.056),(420,397,.072),(436,393,.126),(439,392,.21),
    (428,407,.296),(413,425,.328),(401,438,.319),(389,446,.308)]]
wire(path,gold,1.75)
if i==1:star(389,446,.32,12)
else:
    setting(389,446,.317,8)
    if i==2:leaf(389,452,.319,1,13,4,mid,1)
part.finish()

# The ring encircles the actual middle phalanx. Keep the setting outside
# the grip even as the finger opens, closes and scales with the wrist.
part=Part('FingerRing',6)
part.joint='Middle3.L'
finger=arm.pose.bones[part.joint]
axis=(finger.tail-finger.head).normalized()
u=axis.cross(V((0,0,1))).normalized()
v=axis.cross(u)
center=finger.head.lerp(finger.tail,.50)
center.y-=.009
# Keep the inner half flush in the skin rather than extending into the
# leather wrapping of the handle. The outer half carries the setting.
ring=[]
for j in range(32):
    offset=.0168*(u*cos(j*pi/16)+v*sin(j*pi/16))
    if offset.y>0:offset.y*=.27
    else:offset.y*=.72
    ring.append(center+offset)
wire(ring,gold,2.0,True)
top=min(ring,key=lambda p:p.y)
ball(top,4.4,gold)
ball(top+V((0,-.006,0)),3.45,jewel,[(1,.78,1),(.9,.86,1.22),(1.23,.76,.81)][i])
part.finish()

part=Part('FootPins',4)
for x,side in [(331,'R'),(458,'L')]:
    part.joint='Shin.'+side
    d=depth('Boots',x,750)
    if i==1:star(x,750,d+.002,12)
    else:
        for j in (0,1):
            if i==0:leaf(x,751,d+.003,-21+6*j,-13+14*j,5,pale,1,-.004)
            else:leaf(x,753,d+.003,-18+j*26,-13-6*j,6,pale if j else mid)
        setting(x,751,d+.004,5)
part.finish()
for slot,items in enumerate([['Sword'],['Crown'],['Robe','Upper','Lower'],['Trousers','HipL','HipR'],
                              ['Boots'],[],[],['Bracers']]):
    for name in items:
        s.objects[name]['slot']=slot
        s.objects[name]['outfit']=i
s.frame_set(13)
s.render.filepath=str(out/'front_')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'wardrobe.blend'))
