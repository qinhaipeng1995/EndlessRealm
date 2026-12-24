"""Export the dressed model and alternatives. Run on the isolated rig."""
from pathlib import Path
import bpy as b
s=b.context.scene
out=Path(b.data.filepath).parent
assert out.name=='rig' or (out.name=='original' and out.parent.name in ('polish','JV01-C2'))
s.frame_set(s.frame_start)
for o in s.objects:
    o.hide_set(False)
    if o.type=='MESH': o['alternative']=o.hide_render
    o.hide_render=False
    o.select_set(o.type in ['ARMATURE','MESH'])
tree=s.objects['HairFace'].data.materials[0].node_tree
p=tree.nodes['Principled BSDF']
tree.links.new(tree.nodes['Image Texture.003'].outputs['Color'],p.inputs['Base Color'])
for target in [2048,512]:
    for node in tree.nodes:
        if node.type=='TEX_IMAGE':
            img=node.image
            if img.size[0]>target:
                img.scale(target,target)
                img.pack()
    if target==512:
        for label in ['Normal','Metallic','Roughness']:
            for link in list(p.inputs[label].links):tree.links.remove(link)
        p.inputs['Roughness'].default_value=.51
        p.inputs['Metallic'].default_value=.03
    b.ops.export_scene.gltf(filepath=str(out/('raw%d.glb'%target)),use_selection=True,
        export_format='GLB',export_extras=True,export_skins=True,export_animations=True,
        export_animation_mode='SCENE',export_anim_scene_split_object=False,
        export_frame_range=True,export_morph=True,export_morph_normal=False,
        export_force_sampling=True,export_rest_position_armature=True,
        export_image_format='JPEG',export_jpeg_quality=93)
