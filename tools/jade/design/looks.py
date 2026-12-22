"""JV01 B1. Three one-camera Blender concept studies, not wearable assets."""
from pathlib import Path
from math import pi, sin, cos
from mathutils import Vector as V
import bpy as b
import sys

src=Path(b.data.filepath)
assert src.parent.name=='rig' and src.name=='jade.blend'
out=src.parents[1]/'b1'
out.mkdir(exist_ok=True)
s=b.context.scene
s.frame_set(13)
s.cycles.samples=12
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
# Orthographic coordinates in the approved 780 x 930 framing.
def at(x,y,d):
    return V((.097+(x-390)*2.42/930,-d,(465-y)*2.42/930))
def bead(x,y,d,r,mat,ry=1):
    b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=at(x,y,d))
    o=b.context.object
    o.scale=V((r,.58*r,r*ry))*2.42/930
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
def thread(points,mat,width):
    data=b.data.curves.new('Inlay','CURVE')
    data.dimensions='3D'
    data.bevel_depth=width*2.42/930
    data.bevel_resolution=3
    curve=data.splines.new('BEZIER')
    curve.bezier_points.add(len(points)-1)
    for j,(p,xyz) in enumerate(zip(curve.bezier_points,points)):
        p.co=at(*xyz)
        if width>5:p.radius=[.08,.68,1.18,1.13,.68,.08][j]
        p.handle_left_type='AUTO'
        p.handle_right_type='AUTO'
    obj=b.data.objects.new('Inlay',data)
    s.collection.objects.link(obj)
    data.materials.append(mat)
def leaf(x,y,d,u,v,width,mat,bow=0):
    length=(u*u+v*v)**.5
    def pos(t,w):
        a=sin(t*pi)
        side=(width*w+bow)*a
        return x+u*t-side*v/length,y+v*t+side*u/length,d+.024*(1-abs(w))*a
    vertices,faces=[],[]
    for j in range(17):
        t=.005+.99*j/16
        for k in range(7):
            vertices.append(at(*pos(t,k/3-1)))
            if j and k:
                n=len(vertices)-1
                faces.append((n-8,n-7,n,n-1))
    data=b.data.meshes.new('Fold')
    data.from_pydata(vertices,[],faces)
    data.materials.append(mat)
    obj=b.data.objects.new('Fold',data)
    s.collection.objects.link(obj)
    for p in data.polygons:p.use_smooth=True
    obj.modifiers.new('Rounded edge','SOLIDIFY').thickness=.008
    thread([pos(t,-.93) for t in (.04,.24,.5,.76,.96)],gold,1.15)
def setting(x,y,d,r):
    bead(x,y,d,r,gold)
    bead(x,y,d+.015,r*.74,jewel)
    bead(x-r*.18,y-r*.24,d+.015+r*.0012,r*.13,cream)
def star(x,y,d,r):
    for u,v in [(0,r),(-r*.81,0),(r*.81,0),(0,-r)]:
        leaf(x,y,d,u,v,r*.22,gold)
    setting(x,y,d+.014,r*.39)
# Collar, ring, sash and a distinct head and shoulder silhouette for each suit.
thread([(366,425,.365),(388,446,.373),(413,425,.366)],gold,1.5)
setting(389,446,.388,8)
thread([(541,487,.513),(548,490,.516),(556,494,.512)],gold,2.5)
setting(549,490,.523,4.1)
if i==0:
    for j in range(3):
        leaf(323,425,.32+j*.012,-66+j*7,-31+j*22,11,cream if j==0 else pale,7)
    setting(323,422,.38,14)
    for j in range(3):
        leaf(329,196,.225+j*.014,-30+j*12,-43+j*5,8,pale,-4)
    setting(329,197,.275,10)
    leaf(400,514,.45,-42,116,24,mid,8)
    leaf(400,514,.46,34,87,17,shadow,-5)
    setting(400,511,.51,18)
    for x in (331,458):
        for j in (0,1):
            leaf(x,751,.272,-21+6*j,-13+14*j,5,pale,1)
        setting(x,751,.30,6)
elif i==1:
    for j in range(2):
        leaf(321,421,.305+j*.024,-64+j*8,18+j*20,20,mid if j else shadow,14)
    star(318,420,.39,20)
    arc=[(322+28*cos(t),166+28*sin(t),.22) for t in [4.22,3.52,2.58,1.75,.92,.28]]
    thread(arc,gold,5.8)
    star(335,165,.243,14)
    star(306,197,.272,11)
    for u,v,w,m in [(-89,136,28,mid),(82,141,31,mid),(-26,169,29,shadow),(33,125,22,pale)]:
        leaf(401,514,.47,u,v,w,m,7)
    star(400,514,.53,32)
    coords=[(99,535,.05),(135,513,.07),(159,526,.10),(199,495,.108),(236,480,.13)]
    thread(coords,pale,.9)
    for j,p in enumerate(coords):star(*p,8 if j%2 else 5)
    for x in (331,458):
        star(x,750,.28,12)
else:
    for j,(u,v) in enumerate([(-37,-32),(-3,-52),(26,-39)]):
        leaf(324,191,.206+j*.015,u,v,10,pale if j==1 else mid,-5)
    setting(324,192,.27,12)
    thread([(318,198,.24),(313,213,.244),(309,225,.25)],gold,2)
    bead(309,227,.26,4,jewel,1.6)
    for j in range(3):
        leaf(325,420,.321+j*.014,-57+j*12,-11+20*j,13,pale if j==1 else mid,6)
    setting(325,420,.38,10)
    for j,(u,v) in enumerate([(-123,118),(104,130),(-63,157),(51,129),(-8,154)]):
        leaf(400,514,.435+j*.013,u,v,23 if j!=4 else 19,[mid,mid,shadow,shadow,mid][j],9)
    setting(400,509,.53,22)
    thread([(400,523,.541),(405,552,.54),(401,574,.54)],gold,3)
    bead(401,577,.545,7,cream,1.8)
    for x in (331,458):
        for j in (0,1):
            leaf(x,753,.284,-18+j*26,-13-6*j,6,pale if j else mid)
        setting(x,753,.305,5)
s.render.filepath=str(out/('look_'+str(i)+'.png'))
b.ops.render.render(write_still=True)
