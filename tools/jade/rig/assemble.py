"""Build JV01 A from the approved A2, never save to the input file."""
import bpy as b
from mathutils import Matrix, Quaternion, Vector as V
from math import radians, sin, cos, pi, asin
from pathlib import Path
import numpy as np
import json, sys

src = Path(b.data.filepath)
assert src.parent.name == 'a2' and src.name == 'study.blend'
out = src.parents[1] / 'rig'
out.mkdir(exist_ok=True)
s = b.context.scene
s.frame_set(5)
body = s.objects['output_unwrapped']
arm = s.objects['A1 Pose']
prop = s.objects['Grip study']
rig = arm.data
view = b.context.view_layer
I = Matrix.Identity(4)
cx = .101
cy = -.165
T = Matrix.Translation
W = V((.459,-.18,-.215))
def rot(axis,angle):
    return Quaternion(V(axis),radians(angle))
X,Y,Z = (1,0,0),(0,1,0),(0,0,1)
def ease(u):
    t = min(1,max(0,u))
    return t*t*(3-2*t)
def activate(obj):
    b.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    view.objects.active = obj
def surface(name,rgba):
    m = b.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*rgba,1)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = m.diffuse_color
    p.inputs['Roughness'].default_value = .58
    return m
def into(o,parts):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    parts.objects.link(o)
def collection(name):
    c = b.data.collections.new(name)
    s.collection.children.link(c)
    return c
core,wear,spare = [collection(k) for k in ['01 Body','02 Jade','03 Underlayers']]
def bind(o):
    m = o.modifiers.new('Jade skin','ARMATURE')
    m.object = arm
    o.parent = arm
    o.matrix_parent_inverse = I
    # Linear blend keeps the Blender and glTF joint behavior consistent.
    m.use_deform_preserve_volume = False
def set_weights(o,rows):
    groups = {}
    for i,row in enumerate(rows):
        for label,value in row.items():
            if value<1e-6: continue
            if label not in groups:
                groups[label] = o.vertex_groups.new(name=label)
            groups[label].add([i],float(value),'REPLACE')
def blend(a,z,t):
    return {a:1-t,z:t}
def mesh(name,verts,faces,mat,group):
    data = b.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.materials.append(mat)
    data.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    data.update()
    o = b.data.objects.new(name,data)
    group.objects.link(o)
    return o

# Read the approved rotations before clearing the study's camera poses.
sources = {}
for f in (1,5,7):
    s.frame_set(f)
    sources[f] = {p.name:p.rotation_quaternion.copy() for p in arm.pose.bones}
s.frame_set(5)
s.timeline_markers.clear()
arm.animation_data_clear()
arm.name = 'Jade'
rig.name = 'Jade'
for p in arm.pose.bones:
    p.matrix_basis = I
view.update()
activate(arm)
b.ops.object.mode_set(mode='EDIT')
def bone(name,start,end,parent):
    e = rig.edit_bones.new(name)
    e.head,e.tail,e.parent = start,end,rig.edit_bones[parent]
    return e
bone('Palm.L',W,W+V((.037,-.097,.019)),'Hand.L')
bone('SwordSocket',W,W+V((.045,-.129,-.015)),'Palm.L')
for side in ['L','R']:
    pt = rig.edit_bones['Boot.'+side].head.copy()
    pt.z = -.95
    bone('Sole.'+side,pt,pt+V((0,-.13,0)),'Boot.'+side)
    p = V((cx+(.15 if side=='L' else -.15),cy,-.32))
    bone('Skirt.'+side,p,p+V((0,0,-.2)),'Root')
digits = {}
for j,name in enumerate(['Grip finger','Grip finger.001','Grip finger.002','Grip finger.003','Thumb.001']):
    o = s.objects[name]
    pts = np.array([(o.matrix_local@v.co)[:] for v in o.data.vertices])
    centers = pts.reshape(-1,24,3).mean(1)
    js = [0,4,8,12] if j<4 else [0,5,11]
    names = []
    for k,(a,z) in enumerate(zip(js,js[1:])):
        label = ('Index','Middle','Ring','Little','Thumb')[j]+str(k+1)+'.L'
        bone(label,W+V(centers[a]),W+V(centers[z]),names[-1] if names else 'Palm.L')
        names.append(label)
    digits[name] = (names,js)
b.ops.object.mode_set(mode='OBJECT')

# Transform each former prop into rest space. A single animated palm is
# present for both open and closed poses. The socket inherits the wrist.
pieces = []
sword = []
for o in list(prop.children):
    name = o.name
    transform = T(W)@o.matrix_local
    o.parent = None
    o.matrix_world = I
    o.data = o.data.copy()
    o.data.transform(transform)
    if name in digits:
        names,js = digits[name]
        weights = []
        for v in o.data.vertices:
            r = v.index//24
            row = {names[0]:1}
            for k,pivot in enumerate(js[1:-1]):
                if r>=pivot-2:
                    row = blend(names[k],names[k+1],ease((r-pivot+2)/4))
            weights.append(row)
        set_weights(o,weights)
    elif name.startswith('Wrist'):
        b.data.objects.remove(o,do_unlink=True)
        continue
    elif name=='Palm':
        set_weights(o,[{'Palm.L':1}]*len(o.data.vertices))
    else:
        sword.append(o)
        continue
    pieces.append(o)
def join(objects,name,group):
    activate(objects[0])
    for obj in objects: obj.select_set(True)
    b.ops.object.convert(target='MESH')
    b.ops.object.join()
    o = view.objects.active
    o.name = name
    into(o,group)
    bind(o)
    return o
join(pieces,'HandL',core)
blade = join(sword,'Sword',wear)
blade.vertex_groups.new(name='SwordSocket').add(list(range(len(blade.data.vertices))),1,'REPLACE')
b.data.objects.remove(prop,do_unlink=True)

# Topology-aware classification: use welded connectivity for hidden trouser
# surfaces. UV seams are left in the final mesh for texture continuity.
data = body.data
pts = np.array([v.co[:] for v in data.vertices])
idx = np.empty(len(data.loops),np.int32)
data.loops.foreach_get('vertex_index',idx)
assert len(idx)==3*len(data.polygons)
faces = idx.reshape(-1,3)
uv = np.empty((len(idx),2),np.float32)
data.uv_layers.active.data.foreach_get('uv',uv.ravel())
normal = np.array([v.normal[:] for v in data.vertices])
mat = data.materials[0]
image = mat.node_tree.nodes['Image Texture.003'].image
w,h = image.size
pixels = np.empty(w*h*4,np.float32)
image.pixels.foreach_get(pixels)
colors = pixels.reshape(h,w,4)[(uv[:,1]*h).astype(int)%h,(uv[:,0]*w).astype(int)%w,:3]
del pixels
r,g,blue = colors.reshape(-1,3,3).mean(1).T
x,y,z = pts[faces].mean(1).T
d = abs(x-cx)
along = .6*(d-.271)-.8*(z+.097)
names = list(body.vertex_groups.keys())
weights = np.zeros((len(pts),len(names)),np.float32)
for v in data.vertices:
    for gr in v.groups: weights[v.index,gr.group] = gr.weight
armw = weights[:,[j for j,n in enumerate(names) if n.startswith(('Arm','Hand','Elbow'))]].sum(1)
is_arm = armw[faces].mean(1)>.5
head = (z>.218)|((z>.146)&(g<r*1.05)&((y<-.092)|(z>.175)|(d>.14)))
crown = (z>.607)&(z<.825)&(y>-.146)&(y<.116)&(x>-.075)&(x<.185)&((g>r*1.03)|((r>.72)&(g>.39)&(blue<.52)))
# Grow one triangle to capture the narrow baked gold border.
def expand(mask):
    _,inv = np.unique(pts.round(5),axis=0,return_inverse=True)
    connected = inv.ravel()[faces]
    return np.isin(connected,connected[mask]).any(1)
crown = expand(crown)&head
_,labels = np.unique(pts.round(5),axis=0,return_inverse=True)
labels = labels.ravel()
parent = list(range(len(pts)))
def find(i):
    while parent[i]!=i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i
for i,j,k in labels[faces[(z<-.37)&(~is_arm)]]:
    parent[find(i)] = parent[find(j)] = find(k)
low = np.array([find(i) for i in labels[faces[:,0]]])
legs = np.isin(low,low[z<-.82])&(z<-.37)&~is_arm
legs &= (z<-.604)|((r<.57)&(r>g*1.034)&(y>-.332)&(y<-.012))
boots = legs&(z<-.652)
hand = is_arm&(along>.157)
guard = is_arm&(along>.015)&~hand
masks = {'HairFace':head&~crown,'Crown':crown,'Trousers':legs&~boots,'Boots':boots,
         'Bracers':guard,'HandR':hand&(x<cx),'Retired':hand&(x>=cx)}
masks['Robe'] = ~np.logical_or.reduce(list(masks.values()))
assert np.all(np.sum(list(masks.values()),axis=0)==1)
chestnut = np.zeros(len(pts),np.float32)
data.attributes['Chestnut'].data.foreach_get('value',chestnut)
flare = np.array([k.co[:] for k in data.shape_keys.key_blocks['Knee clearance'].data])-pts
tie = surface('Hair tie',(.084,.028,.014))
cotton = surface('Linen',(.72,.61,.445))
linen = surface('Sleeve',(.34,.44,.38))
twill = surface('Twill underlayer',(.088,.061,.049))
shoe = surface('Soft leather',(.105,.049,.026))
# Preserve UVs, smooth normals and the four strongest influences at every seam.
ranking = np.argsort(-weights,axis=1)[:,:4]
lookup = []
for i,ids in enumerate(ranking):
    total = weights[i,ids].sum()
    assert total>.98
    lookup.append({names[k]:float(weights[i,k]/total) for k in ids if weights[i,k]>1e-6})
def cut(name,mask,group,material=mat):
    ids,new = np.unique(faces[mask],return_inverse=True)
    o = mesh(name,pts[ids].tolist(),new.reshape(-1,3).tolist(),material,group)
    m = o.data
    m.uv_layers.new().data.foreach_set('uv',uv.reshape(-1,3,2)[mask].ravel())
    if material==mat:
        m.normals_split_custom_set_from_vertices(normal[ids].tolist())
    else:
        # Anchor the sewing edge, relax the raised gold and jade relief on
        # the plain replacement. Weld only in the adjacency calculation.
        coords,rev = np.unique(pts[ids].round(6),axis=0,return_inverse=True)
        rev = rev.ravel()
        tri = rev[new.reshape(-1,3)]
        e = np.vstack([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]])
        e,cnt = np.unique(np.sort(e,axis=1),axis=0,return_counts=True)
        anchored = np.unique(e[cnt==1])
        a,h = np.vstack([e,e[:,::-1]]).T
        deg = np.bincount(a)
        for _ in range(14):
            avg = np.column_stack([np.bincount(a,weights=coords[h,j])/deg for j in range(3)])
            avg[anchored] = coords[anchored]
            coords += .48*(avg-coords)
        m.vertices.foreach_set('co',coords[rev].astype(np.float32).ravel())
        m.update()
    m.attributes.new('Chestnut','FLOAT','POINT').data.foreach_set('value',chestnut[ids])
    rows = [lookup[i] for i in ids]
    if name=='Robe':
        for j,(x,y,z) in enumerate(pts[ids]):
            t = ease((-.265-z)/.26)*ease((-.04-y)/.23)
            if t>0:
                left = ease((x+.02)/.24)
                rows[j] = {'Root':1-t,'Skirt.L':t*left,'Skirt.R':t*(1-left)}
    set_weights(o,rows)
    if name=='Robe':
        o.shape_key_add(name='Basis')
        lift = o.shape_key_add(name='Clearance')
        relaxed = pts[ids].copy()
        for j,(x,y,z) in enumerate(pts[ids]):
            t = ease((-.295-z)/.265)
            relaxed[j] += t*np.array([.046*(x-cx),.235*(y+.16),.022+.018*ease((x-.09)/.16)])
        lift.data.foreach_set('co',relaxed.astype(np.float32).ravel())
    bind(o)
    print('PART',name,len(ids),len(m.polygons),pts[ids].min(0).round(3),pts[ids].max(0).round(3))
    return o
for name,mask in masks.items():
    if name!='Retired':
        cut(name,mask,core if name in ('HairFace','HandR') else wear)
cut('PlainTie',crown,spare,tie)
cut('Gaiters',boots,spare,shoe)
cut('WristWrap',guard,spare,linen)
b.data.objects.remove(body,do_unlink=True)
for name in ['Upper','Lower']:
    o = s.objects[name]
    into(o,wear)
    world = o.matrix_world.copy()
    o.parent = arm
    o.matrix_world = world
    o.modifiers[-1].use_deform_preserve_volume = False

def run(file):
    path = Path(__file__).with_name(file)
    exec(compile(path.read_text(encoding='utf8'),str(path),'exec'),globals())
run('lining.py')
run('motion.py')
b.context.preferences.filepaths.save_version = 0
s.frame_set(1)
s.render.filepath = str(out/'check_')
s.cycles.samples = 6
b.ops.wm.save_as_mainfile(filepath=str(out/'jade.blend'))
