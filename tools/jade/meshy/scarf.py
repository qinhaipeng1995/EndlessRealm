"""Fit our two independent R7 silk meshes on an inspection copy."""
import bpy as b
from pathlib import Path
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree

out=Path(b.data.filepath).parent
s=b.context.scene
body=next(o for o in s.objects if o.type=='MESH')
assert Path(b.data.filepath).name=='quad.blend'
with b.data.libraries.load(str(out.parent/'r7/jade_figure.blend')) as (src,dst):
    dst.objects=['Upper','Lower']
cloth=b.data.materials.new('Jade silk')
cloth.use_nodes=True
bsdf=cloth.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value=(.006,.39,.39,1)
bsdf.inputs['Roughness'].default_value=.48
for ob in dst.objects:
    s.collection.objects.link(ob)
    ob.matrix_world=Matrix.Translation(Vector((.094,-.175,-.95)))@Matrix.Scale(3.47*1.9/815,4)@ob.matrix_world
    ob.data.materials.clear()
    ob.data.materials.append(cloth)
b.context.view_layer.update()
def tree(o):
    return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
base=tree(body)
for ob in dst.objects:
    hits=base.overlap(tree(ob))
    print('CONTACT',ob.name,len(hits),[tuple(round(v,3) for v in (body.matrix_world@body.data.polygons[i].center)) for i,j in hits[::max(1,len(hits)//5)]])
s.render.filepath='//silk_'
# Suppress turquoise texture spill only on the high, outer ponytail.
tree_mat=body.data.materials[0].node_tree
nodes=tree_mat.nodes
wire=tree_mat.links.new
color=next(n for n in nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color']
source=color.links[0].from_socket
pos=nodes.new('ShaderNodeSeparateXYZ')
wire(nodes.new('ShaderNodeNewGeometry').outputs['Position'],pos.inputs[0])
rgb=nodes.new('ShaderNodeSeparateXYZ')
wire(source,rgb.inputs[0])
def math_node(op,x,y):
    node=nodes.new('ShaderNodeMath')
    node.operation=op
    wire(x,node.inputs[0])
    if isinstance(y,float):node.inputs[1].default_value=y
    else:wire(y,node.inputs[1])
    return node.outputs[0]
region=math_node('MULTIPLY',math_node('LESS_THAN',pos.outputs[0],-.12),math_node('GREATER_THAN',pos.outputs[2],.28))
green=math_node('GREATER_THAN',rgb.outputs[1],rgb.outputs[0])
mix=nodes.new('ShaderNodeMixRGB')
wire(math_node('MULTIPLY',region,green),mix.inputs[0])
wire(source,mix.inputs[1])
mix.inputs[2].default_value=(.074,.035,.024,1)
wire(mix.outputs[0],color)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'silk.blend'))
