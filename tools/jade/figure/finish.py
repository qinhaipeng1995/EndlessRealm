# Directional grain follows each lock's arclength. Shared shader, independent coordinates.
for ob in scene.objects:
    if ob.name.split('.')[0]!='Lock':continue
    data=ob.data
    n=56
    total=len(data.vertices)//n
    layer=data.uv_layers.new(name='Comb')
    uv=[]
    for p in data.polygons:
        wrap=any(i%n==0 for i in p.vertices)
        for i in p.vertices:
            u=(i%n)/n
            if wrap and u>.5:u-=1
            uv.extend((u,(i//n)/(total-1)))
    layer.data.foreach_set('uv',np.asarray(uv,dtype=np.float32))
if refine:
    silk.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.23
    for mat,h in [(hair,'452825'),(chestnut,'53332e'),(dark,'301b1b'),(pants,'634331'),(leather,'633d2a')]:
        mat.diffuse_color=mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=rgb(h)
for mat in hair,chestnut,dark:
    if sculpt:
        mat.diffuse_color=tuple(v*f for v,f in zip(mat.diffuse_color,(.72,.79,.96,1)))
    nodes=mat.node_tree.nodes
    wire=mat.node_tree.links.new
    base=nodes['Principled BSDF']
    coords=nodes.new('ShaderNodeTexCoord')
    mapping=nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value=(103,1.7,1)
    wire(coords.outputs['UV'],mapping.inputs['Vector'])
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=1
    noise.inputs['Detail'].default_value=2.5
    wire(mapping.outputs[0],noise.inputs[0])
    ramp=nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=.23
    ramp.color_ramp.elements[1].position=.78
    for j,f in enumerate((.48,1.76)):
        ramp.color_ramp.elements[j].color=tuple(v*f for v in mat.diffuse_color[:3])+(1,)
    wire(noise.outputs[0],ramp.inputs[0])
    wire(ramp.outputs[0],base.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.26
    bump.inputs['Distance'].default_value=.058
    wire(noise.outputs[0],bump.inputs['Height'])
    wire(bump.outputs[0],base.inputs['Normal'])
    base.inputs['Specular IOR Level'].default_value=.32
    if refine:
        base.inputs['Roughness'].default_value=.35
        base.inputs['Anisotropic'].default_value=.27 if sculpt else .42
        if sculpt:base.inputs['Specular IOR Level'].default_value=.24
        bump.inputs['Distance'].default_value=.104
        mapping.inputs['Scale'].default_value=(73,1.1,1)
for m in skin,blush,ear:
    m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.22
for m in iris,honey,ink:
    m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.14
# Use a constant camera backdrop, leaving indirect energy unchanged.
scene.world.use_nodes=True
tree=scene.world.node_tree
camera_only=tree.nodes.new('ShaderNodeLightPath')
mix=tree.nodes.new('ShaderNodeMixRGB')
mix.inputs[1].default_value=(.37,.32,.34,1)
mix.inputs[2].default_value=(1.2,1.02,.98,1)
tree.links.new(camera_only.outputs['Is Camera Ray'],mix.inputs[0])
tree.links.new(mix.outputs[0],tree.nodes['Background'].inputs['Color'])
