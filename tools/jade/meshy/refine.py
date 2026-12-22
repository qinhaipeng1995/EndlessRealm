"""Run on M1 silk.blend. Keep mesh and UVs, bake the color correction."""
import bpy as b
from math import exp
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import sys

src=Path(b.data.filepath)
assert src.name=='silk.blend'
out=src.parent.parent/'m2'
out.mkdir(exist_ok=True)
s=b.context.scene
body=next(o for o in s.objects if o.type=='MESH' and len(o.data.polygons)>100000)
tails=[s.objects[k] for k in ('Upper','Lower')]
def ease(x):
    u=max(0,min(1,x))
    return u*u*(3-2*u)

def shape(obj,transform):
    world=obj.matrix_world.copy()
    inverse=world.inverted()
    for v in obj.data.vertices:
        v.co=inverse@Vector(transform(*(world@v.co)))
    obj.data.update()

def hair(x,y,z):
    # Open the curl away from the nape without pulling the band or the bangs.
    a=ease((y-.105)/.24)*ease((z-.205)/.12)*ease((.71-z)/.24)
    end=ease((-x-.18)/.30)
    return x-.009*a*end,y+.062*a*(.42+end),z+.022*a*end
shape(body,hair)
for tail in tails:
    def flow(x,y,z):
        u=ease((.025-x)/.25)
        # Keep the root buried at the collar and swing both ends behind the arm.
        mid=-.027 if tail.name=='Upper' else -.014
        depth=mid+(y+.07)*.42+.018*exp(-((x+.25)/.11)**2)
        split=(.015 if tail.name=='Upper' else -.022)*(1-ease((-.14-x)/.20))
        return x+.019*u,y+(depth-y)*u,z+.014*u+split
    shape(tail,flow)
def tree(o):
    return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
base=tree(body)
for ob in tails:
    hits=base.overlap(tree(ob))
    points=[body.matrix_world@body.data.polygons[i].center for i,j in hits]
    print('CHECK',ob.name,len(hits),[(min(p[k] for p in points),max(p[k] for p in points)) for k in range(3)])
cross=tree(tails[0]).overlap(tree(tails[1]))
print('CHECK inter-tail',len(cross))
if cross:
    print('CHECK x range',sorted((tails[0].matrix_world@tails[0].data.polygons[i].center).x for i,j in cross)[::max(1,len(cross)//6)])
s.render.filepath=str(out/'jade_')
if 'draft' in sys.argv:
    for frame in (1,3,4,7):
        s.frame_set(frame)
        s.render.filepath=str(out/('draft%d.png'%frame))
        b.ops.render.render(write_still=True)
else:
    b.ops.object.select_all(action='DESELECT')
    body.select_set(True)
    b.context.view_layer.objects.active=body
    mat=body.data.materials[0].node_tree
    nodes=mat.nodes
    link=mat.links.new
    surface=next(n for n in nodes if n.type=='OUTPUT_MATERIAL').inputs['Surface']
    base_shader=surface.links[0].from_node
    color=base_shader.inputs['Base Color']
    emit=nodes.new('ShaderNodeEmission')
    link(color.links[0].from_socket,emit.inputs['Color'])
    link(emit.outputs[0],surface)
    tex=nodes.new('ShaderNodeTexImage')
    img=b.data.images.new('Jade_Albedo',width=4096,height=4096,alpha=False)
    tex.image=img
    nodes.active=tex
    s.cycles.samples=1
    b.ops.object.bake(type='EMIT',margin=5,margin_type='EXTEND')
    img.filepath_raw=str(out/'jade_base.png')
    img.file_format='PNG'
    img.save()
    img.pack()
    link(tex.outputs['Color'],color)
    link(base_shader.outputs[0],surface)
    keep=set()
    def visit(n):
        if n in keep:return
        keep.add(n)
        for socket in n.inputs:
            for edge in socket.links:visit(edge.from_node)
    visit(surface.node)
    for n in list(nodes):
        if n not in keep:nodes.remove(n)
    for ob in tails:ob.select_set(True)
    b.ops.export_scene.gltf(filepath=str(out/'jade.glb'),use_selection=True,export_format='GLB',export_animations=False)
    s.cycles.samples=4
    b.context.preferences.filepaths.save_version=0
    b.ops.wm.save_as_mainfile(filepath=str(out/'jade.blend'))
