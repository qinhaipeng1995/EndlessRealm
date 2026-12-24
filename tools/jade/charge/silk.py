"""Bind a reusable, seamless comb pattern to the four joint-space locks."""
from pathlib import Path
import bpy as b
from math import cos,sin,pi
import numpy as np
out=Path(b.data.filepath).parent
assert out.name=='JV01-E02-R4'
hair=b.context.scene.objects['SilkLocks']
mesh=hair.data
uv=mesh.uv_layers.get('SilkFlow') or mesh.uv_layers.new(name='SilkFlow')
coords=[]
for spans in [7,8,8,6]:
    for j in range(spans*7+1):
        for k in range(32):
            coords.append((min(k,32-k)/16,1-j/(spans*7)))
assert len(coords)==len(mesh.vertices)
for loop in mesh.loops:uv.data[loop.index].uv=coords[loop.vertex_index]
w,h=512,128
v,u=np.mgrid[0:h,0:w]
t=1-(v+.5)/h
a=(u+.5)*pi/w
phase=a+.047*np.sin(10*t+.67*np.cos(3*a))+.02*np.cos(4*t+np.sin(8*a))
shade=.775+.061*np.cos(36*phase)+.074*np.cos(68*phase+.53*np.sin(11*t))+.043*np.sin(121*phase)+.038*np.cos(10*a)
rgba=np.ones((h,w,4),np.float32)
rgba[:,:,:3]=shade[:,:,None]
tex=b.data.images.new('ChestnutFlow',width=w,height=h,alpha=False,float_buffer=True)
tex.pixels.foreach_set(rgba.ravel())
tex.filepath_raw=str(out/'chestnut_flow.png')
tex.file_format='PNG'
tex.save()
tex.pack()
mat=mesh.materials[0]
tree=mat.node_tree
bsdf=tree.nodes.get('Principled BSDF')
link=tree.nodes.new('ShaderNodeTexImage')
link.image=tex
link.extension='EXTEND'
mix=tree.nodes.new('ShaderNodeMixRGB')
mix.blend_type='MULTIPLY'
mix.inputs[0].default_value=1
mix.inputs[1].default_value=(.088,.034,.027,1)
tree.links.new(link.outputs['Color'],mix.inputs[2])
tree.links.new(mix.outputs['Color'],bsdf.inputs['Base Color'])
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'charge.blend'))
print('Hair UVs',len(coords),'map',(out/'chestnut_flow.png').stat().st_size)
