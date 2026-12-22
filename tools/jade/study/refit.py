"""JV01 A R2. Build only from the saved R1 posing study. Blender 4.5."""
from pathlib import Path
from math import sin, cos, pi, radians
import bpy as b
import numpy as np
from mathutils import Quaternion, Vector

src = Path(b.data.filepath)
assert src.name == 'study.blend' and src.parent.name == 'a1'
out = src.parents[1] / 'a2'
out.mkdir(exist_ok=True)
s = b.context.scene
s.frame_set(1)
body = s.objects['output_unwrapped']
arm = s.objects['A1 Pose']

def ease(x):
    t = np.clip(x, 0, 1)
    return t*t*(3-2*t)

def array(vertices):
    data = np.empty(3*len(vertices), dtype=np.float32)
    vertices.foreach_get('co', data)
    return data.reshape(-1,3)

# Move matching UV-seam vertices and all three shape keys by identical offsets.
base = array(body.data.shape_keys.key_blocks[0].data)
x, y, z = base.T
dx, dy, dz = np.zeros_like(base.T)
distance = abs(x-.101)
def falloff(a, width):
    return np.exp(-(a/width)**2)

# Preserve the hair tie. Lift the upper hook, push the arc behind the
# crown, then open the concavity of the lower lock in both projections.
outer = ease((y-.11)/.17)*ease((-.13-x)/.14)
hook = outer*ease((z-.58)/.17)
dz += hook*(.066+.024*ease((y-.29)/.09))
dy += hook*(.027-.035*ease((z-.709)/.07))
dx -= hook*.058
# Isolate the free tip through UV seams. Keep the neighboring thick lock
# still, otherwise the two curls look joined in side and rear projections.
unique, labels = np.unique(base.round(5),axis=0,return_inverse=True)
labels = labels.ravel()
edges = np.empty(len(body.data.edges)*2,dtype=np.int32)
body.data.edges.foreach_get('vertices',edges)
edges = labels[edges].reshape(-1,2)
region = (unique[:,2]<.66)&(unique[:,2]>.51)&(unique[:,1]>.415)
edges = edges[region[edges].all(axis=1)]
tip = np.zeros(len(unique),dtype=bool)
tip[np.argmax(unique[:,1]*region*(unique[:,2]>.648))] = True
while True:
    count = tip.sum()
    tip[edges[tip[edges].any(axis=1)]] = True
    if tip.sum()==count:
        break
assert 100<count<130
lift = tip[labels]*ease((.66-z)/.075)
dy += lift*(.008-.048*lift)
dz += lift*.083
dx += lift*.025
curl = outer*ease((.66-z)/.12)*ease((z-.245)/.11)
dx -= curl*(.061*ease((-.266-x)/.20)-.020*ease((.424-z)/.065))
dy += curl*(.058*ease((y-.20)/.23)-.016*ease((.40-z)/.05))
dz -= curl*(.031*ease((.49-z)/.13)+.008*falloff(y-.265,.054))
nape = ease((y-.008)/.154)*ease((.325-z)/.1)*ease((z-.145)/.081)
dy += .029*nape
# Bring the scarf up over the neck and support the lower cheek.
collar = ease((.204-z)/.095)*ease((z-.022)/.10)*ease((.219-distance)/.084)
dz += .022*collar
dy += (y+.167)*.062*collar
chin = ease((-y-.24)/.10)*falloff(z-.222,.068)*falloff(distance,.128)
dz += .005*chin
dy -= .009*chin
dx += .014*chin*(x-.101)/.105
# Roll the ear rim inward, and keep the pupils level while opening the eyes.
ear = ease((distance-.163)/.056)*falloff(z-.303,.061)*falloff(y+.182,.075)
dx -= np.sign(x-.101)*ear*.009
eye = falloff(distance-.097,.063)*falloff(z-.343,.063)*ease((-y-.282)/.075)
dz += eye*(.18*(z-.343)-.006)
dx += eye*.12*(distance-.097)*np.sign(x-.101)
# Slightly flare the lower skirt in profile. Keep the knee-clearance shape.
skirt = ease((-.32-z)/.22)*ease((z+.63)/.086)*ease((abs(y+.16)-.071)/.091)
dy += .075*(y+.16)*skirt
dz += .014*skirt+.012*skirt*ease((y-.002)/.086)
delta = np.column_stack([dx,dy,dz])
for key in body.data.shape_keys.key_blocks:
    key.data.foreach_set('co', (array(key.data)+delta).ravel())
body.data.vertices.foreach_set('co', (base+delta).ravel())
body.data.update()

# Shift only the relaxed pose back at the shoulder. The armed frames
# keep their original grip anchors and sword clearance.
for frame in range(1,5):
    s.frame_set(frame)
    for side, sign in [('L',1),('R',-1)]:
        bone = arm.pose.bones['Arm.'+side]
        rest = bone.bone.matrix_local.to_quaternion()
        q = Quaternion((1,0,0), radians(10)) @ Quaternion((0,1,0), radians(-3*sign))
        bone.rotation_quaternion = rest.inverted() @ q @ rest
        bone.keyframe_insert('rotation_quaternion', frame=frame)
s.frame_set(1)

# Section center and half-width vector in front elevation, depth in pixels.
# Two continuous rolled ends bend away from the near edge at the tips.
upper = [
    (403,354,-28, 0,13,-5), (355,365,-9, -4,14,-6),
    (292,373,11, -8,16,-10), (236,358,21, -8,30,-17),
    (181,335,32, -9,29,-19), (143,341,42, 6,18,-21),
    (116,353,55, 16,8,-22), (104,368,70, 22,-5,-21),
    (114,382,82, 24,-19,-13), (129,389,91, 22,-28,0)]
lower = [
    (404,379,-23, 1,9,-5), (355,385,-3, 3,10,-7),
    (302,403,24, 9,15,-11), (246,432,48, 19,32,-18),
    (188,449,68, 18,46,-24), (149,448,81, 18,29,-27),
    (124,457,95, 20,15,-28), (113,475,111, 24,0,-27),
    (118,488,123, 25,-16,-16), (134,496,132, 23,-25,0)]

def drape(name, keys):
    ob = s.objects[name]
    inv = ob.matrix_world.inverted()
    p = np.array([keys[0], *keys, keys[-1]], dtype=float)
    a,m,n,r = [p[i:i+len(keys)-1,None,:] for i in range(4)]
    t = np.arange(10)[None,:,None]/10
    samples = m+.5*t*((n-a)+t*(2*a-5*m+4*n-r+t*(3*(m-n)+r-a)))
    rows = np.vstack((samples.reshape(-1,6),p[-1]))
    verts, faces, weights = [], [], []
    count = 48
    for i,(u,v,d,du,dv,dd) in enumerate(rows):
        center = Vector((u-383,d,421-v))
        width = Vector((du,dd,-dv))
        tu,tv,td = rows[min(i+1,len(rows)-1),:3]-rows[max(i-1,0),:3]
        normal = Vector((tu,td,-tv)).cross(width).normalized()
        amount = min(1,i/25)
        for j in range(count):
            phase = j*2*pi/count
            w = sin(phase)
            bend = amount*(4.3*(1-w*w)+1.9*sin(w*pi+i*.064))
            tip = max(0,1-(len(rows)-1-i)/9)**2
            rounded = Vector((tu,td,-tv)).normalized()*(tip*(5-10*w**6))
            pt = (center + width*w + rounded + normal*(bend+3.25*cos(phase)))/430
            verts.append(inv @ pt)
            weights.append(float(ease((-.16-pt.x)/.26)))
            if i:
                j0, j1 = i*count+j, i*count+(j+1)%count
                faces.append((j0-count,j1-count,j1,j0))
    # Close each curved hem with a strip of quads across its thickness.
    for end in [0,len(verts)-count]:
        def corner(j):
            return end + (j-count//4)%count
        for j in range(count//2):
            cap = tuple(dict.fromkeys(corner(k) for k in (j,j+1,-j-1,-j)))
            faces.append(cap if end else cap[::-1])
    mesh = b.data.meshes.new(name+' folded silk')
    mesh.from_pydata(verts,[],[face[::-1] for face in faces])
    mesh.materials.append(ob.data.materials[0])
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    ob.data = mesh
    for group in (name,name+'End'):
        ob.vertex_groups.new(name=group)
    ob.modifiers.remove(ob.modifiers['Rounded edge'])
    for i,weight in enumerate(weights):
        ob.vertex_groups[name].add([i],1-weight,'REPLACE')
        ob.vertex_groups[name+'End'].add([i],weight,'REPLACE')
    mesh.update()
drape('Upper',upper)
drape('Lower',lower)
silk = s.objects['Upper'].data.materials[0].node_tree.nodes['Principled BSDF']
silk.inputs['Base Color'].default_value = (.006,.369,.408,1)
silk.inputs['Roughness'].default_value = .425
silk.inputs['Sheen Weight'].default_value = .14

# Keep the original albedo, normal and roughness maps. Roll off the white
# and gold highlights so the embroidery remains legible from behind.
tree = body.data.materials[0].node_tree
bsdf = tree.nodes['Principled BSDF']
color = bsdf.inputs['Base Color']
grade = tree.nodes.new('ShaderNodeHueSaturation')
grade.inputs['Saturation'].default_value = .98
tree.links.new(color.links[0].from_socket,grade.inputs['Color'])
# Weight by rest coordinates so chestnut highlights stay on the high locks
# through head turns. The jade band, eyes and skin retain their original color.
mask = body.data.attributes.new('Chestnut', 'FLOAT', 'POINT')
mask.data.foreach_set('value',(ease((z-.409)/.103)*(1-ease((z-.67)/.055)*
        ease((.154-abs(x-.04))/.06)*ease((.12-y)/.07))).astype(np.float32))
attribute = tree.nodes.new('ShaderNodeAttribute')
attribute.attribute_name = mask.name
tint = tree.nodes.new('ShaderNodeMixRGB')
tint.blend_type = 'MULTIPLY'
tint.inputs[2].default_value = (.69,.75,.90,1)
tree.links.new(attribute.outputs['Fac'],tint.inputs[0])
tree.links.new(grade.outputs[0],tint.inputs[1])
tree.links.new(tint.outputs[0],color)
s.world.color = (.40,.35,.38)
s.objects['Key'].data.energy = 415
s.objects['Key'].data.color = (1,.93,.915)
s.objects['Rim'].data.energy = 385
s.objects['Rim'].data.size = 1.9
s.objects['Fill'].data.energy = 175
s.objects['Amber edge'].data.energy = 104
s.objects['Amber edge'].data.size = .85
b.ops.object.light_add(type='AREA',location=(1.3,1.1,1.7))
strip = b.context.object
strip.name = 'Silk edge'
strip.data.shape = 'RECTANGLE'
strip.data.size = .36
strip.data.size_y = 1.75
strip.data.energy = 68
strip.data.color = (1,.79,.65)
strip.rotation_euler = (Vector((0,0,.5))-strip.location).to_track_quat('-Z','Y').to_euler()
s.view_settings.view_transform = 'Khronos PBR Neutral'
s.view_settings.exposure = -.47
s.cycles.samples = 12
s.render.filepath = str(out/'pose_')
b.context.preferences.filepaths.save_version = 0
b.ops.wm.save_as_mainfile(filepath=str(out/'study.blend'))
