# Undo the orthographic elevation baked into the drawing before rigging.
# Do this after projecting the texture, including the eyelid shape keys.
pitch=20/113
def elevation(z):
    return pitch*(z-105)

for obj in b.context.scene.objects:
    if obj.type!='MESH':continue
    data=obj.data
    groups=[data.vertices]
    if data.shape_keys:groups.extend(k.data for k in data.shape_keys.key_blocks)
    for group in groups:
        for vertex in group:
            depth=-(vertex.co.y+obj.location.y)*2.412
            vertex.co.z+=elevation(depth)/2.412
            if obj.name.startswith('Boot'):
                height=(vertex.co.z+obj.location.z)*2.412
                if height<.001:
                    vertex.co.z=-obj.location.z
    data.update()
    if obj.name.startswith('Boot'):
        floor=[v for v in data.vertices if abs(v.co.z+obj.location.z)<.0001]
        assert len(floor)>=20
        print(obj.name,'ground vertices',len(floor))
