# The Blender source retains procedural shaders. Bake directional hair tone
# into vertex attributes for the separate real-time inspection GLB.
import json
from mathutils import noise
log={}
tot=0
for ob in scene.objects:
    if ob.type!='MESH':continue
    data=ob.data
    tot+=len(data.loop_triangles)
    xyz=np.array([tuple(ob.matrix_world@v.co) for v in data.vertices])*[scale,-scale,-scale]+[427,0,829]
    log[ob.name]=[np.round(xyz.min(axis=0),2).tolist(),np.round(xyz.max(axis=0),2).tolist()]
    if ob.name.startswith('Lock'):
        mat=data.materials[0]
        raw=mat.diffuse_color[:3]
        tones=data.color_attributes.new(name='Comb',type='FLOAT_COLOR',domain='POINT')
        for j,v in enumerate(data.vertices):
            a=(j%56)*pi/28
            u=(j//56)/len(data.vertices)*56
            value=.96+.14*cos(7*a+u)+.4*noise.noise(Vector((cos(a)*11,sin(a)*11,u*1.6)))
            tones.data[j].color=tuple(c*value for c in raw)+(1,)
        data.materials[0]=paint('HairVertex', 'ffffff',.42) if 'HairVertex' not in b.data.materials else b.data.materials['HairVertex']
    if ob.name=='Face':
        data.materials[0]=paint('FaceVertex','ffffff',.52)
    if data.materials[0]==dark:
        data.materials[0]=b.data.materials.get('DeepBrown') or paint('DeepBrown','251219',.48)
(out/'bounds.json').write_text(json.dumps(dict(total=tot,parts=log),indent=2),'utf8')
b.ops.export_scene.gltf(filepath=str(out/'jade_figure.glb'),export_format='GLB',
    export_animations=False,export_apply=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
