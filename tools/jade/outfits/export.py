"""Bake the five garment materials into a shared color atlas. Export in memory."""
from pathlib import Path
import bpy as b
s=b.context.scene
out=Path(b.data.filepath).parent
assert out.name in ['wind','star','jade']
s.frame_set(s.frame_start)
b.ops.object.select_all(action='DESELECT')
targets=[s.objects[k] for k in ('Robe','Bracers','Crown','Trousers','Boots')]
atlas=b.data.images.new('Outfit_'+out.name,2048,2048,alpha=False)
for o in targets:
    o.select_set(True)
    tree=o.data.materials[0].node_tree
    dst=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
    base=tree.nodes['Principled BSDF'].inputs['Base Color']
    emission=tree.nodes.new('ShaderNodeEmission')
    tree.links.new(base.links[0].from_socket,emission.inputs[0])
    tree.links.new(emission.outputs[0],dst.inputs[0])
    img=tree.nodes.new('ShaderNodeTexImage')
    img.image=atlas
    tree.nodes.active=img
b.context.view_layer.objects.active=targets[0]
s.cycles.samples=1
b.ops.object.bake(type='EMIT',margin=6,margin_type='EXTEND')
atlas.pack()
base=s.objects['HairFace'].data.materials[0]
tree=base.node_tree
tree.links.new(tree.nodes['Image Texture.003'].outputs['Color'],tree.nodes['Principled BSDF'].inputs['Base Color'])
cloth=base.copy()
cloth.name='Outfit_'+out.name
cloth.node_tree.nodes['Image Texture.003'].image=atlas
for o in targets:o.data.materials[0]=cloth
for o in s.objects:
    o.hide_set(False)
    if o.type=='MESH':o['alternative']=o.hide_render
    o.hide_render=False
    o.select_set(o.type in ('MESH','ARMATURE'))
for size in (2048,512):
    for mat in (base,cloth):
        for node in mat.node_tree.nodes:
            if node.type=='TEX_IMAGE' and node.image.size[0]>size:
                node.image.scale(size,size)
                node.image.pack()
        if size==512:
            p=mat.node_tree.nodes['Principled BSDF']
            for label in ('Normal','Metallic','Roughness'):
                for link in list(p.inputs[label].links):mat.node_tree.links.remove(link)
            p.inputs['Roughness'].default_value=.51
            p.inputs['Metallic'].default_value=.03
    b.ops.export_scene.gltf(filepath=str(out/('raw%d.glb'%size)),use_selection=True,
        export_format='GLB',export_extras=True,export_skins=True,export_animations=True,
        export_animation_mode='SCENE',export_anim_scene_split_object=False,
        export_frame_range=True,export_morph=True,export_morph_normal=False,
        export_force_sampling=True,export_rest_position_armature=True,
        export_image_format='JPEG',export_jpeg_quality=94)
