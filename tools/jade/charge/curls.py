"""Build tapered hair locks in the posed model and bind them to the ponytail joint."""
import bpy as b
import json
from mathutils import Vector as V, Matrix
from math import sin,cos,radians,pi
from pathlib import Path
s=b.context.scene
folder=Path(b.data.filepath).parent
assert folder.name=='JV01-E02-R3'
s.frame_set(319)
rig=s.objects['Jade']
joint=rig.pose.bones['Ponytail']
a=radians(48)
e=radians(12)
right=V((cos(a),0,sin(a)))
near=V((-sin(a)*cos(e),sin(e),cos(a)*cos(e)))
up=near.cross(right)
center=V((.101,-.07,.165))+right*(.11*sin(a)/.86)
local=(rig.matrix_world@joint.matrix).inverted()
# Landmarks on the outer surface of the fanned hair. Depth is along the view normal.
paths=[
    [(284,278,.04,4),(268,251,.045,19),(228,226,.0,23),(192,240,-.057,22),(161,243,-.126,18),(138,227,-.19,10),(138,209,-.22,4),(147,199,-.24,.25)],
    [(267,271,.04,5),(243,250,.04,18),(216,248,.015,21),(179,267,-.066,24),(137,259,-.158,20),(110,263,-.237,15),(95,283,-.295,9),(96,305,-.315,3),(103,312,-.309,.24)],
    [(261,271,.045,6),(236,269,.008,14),(205,286,-.044,20),(170,292,-.113,19),(139,285,-.185,16),(119,293,-.244,12),(115,310,-.258,7),(124,323,-.24,3),(137,325,-.233,.24)],
    [(268,287,.00,5),(237,299,-.115,11),(211,311,-.174,14),(185,319,-.205,12),(158,315,-.238,9),(146,302,-.25,3),(145,293,-.25,.24)]
]
def point(k):
    x,y,d,w=k
    v=center+right*((x-291.5)/213)+up*((474-y)/213)+near*d
    return V((v.x,v.y,v.z,w/213))
def spline(pts,t):
    i=min(len(pts)-2,int(t))
    t-=i
    p,q,r,w=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
    return q+((r-p)*t+(2*p-5*q+4*r-w)*t*t+(-p+3*q-3*r+w)*t*t*t)*.5
def convert(v):
    return local@V((v.x,-v.z,v.y))
def shape(div,around):
    vs,faces,colors=[],[],[]
    for strand,path in enumerate(paths):
        pts=list(map(point,path))
        count=(len(pts)-1)*div
        start=len(vs)
        for i in range(count+1):
            t=i/div
            curve=spline(pts,t)
            p=curve.xyz
            tangent=(spline(pts,min(t+.02,len(pts)-1))-spline(pts,max(t-.02,0))).xyz.normalized()
            w=near.cross(tangent).normalized()
            h=tangent.cross(w).normalized()
            r=curve.w
            for j in range(around):
                theta=2*pi*j/around
                flute=cos(6*theta+.47*sin(t*1.16))
                wide=cos(theta)
                depth=sin(theta)*.90
                v=p+(w*wide+h*depth)*r*(1+.049*flute)
                vs.append(list(convert(v)))
                shade=(.89+.11*flute+.07*cos(3*theta))*(1.04-.06*strand)
                colors.append([shade*.068,shade*.026,shade*.021])
                if i:
                    q=start+i*around+j
                    u=start+i*around+(j+1)%around
                    faces.extend([(q-around,u-around,q),(u-around,u,q)])
        for j in range(1,around-1):
            faces.append((start,start+j+1,start+j))
            end=start+count*around
            faces.append((end,end+j,end+j+1))
    # The rig is mirrored. Restore outward winding after converting to joint space.
    if local.to_3x3().determinant()<0:
        faces=[(i,k,j) for i,j,k in faces]
    return {'points':vs,'triangles':faces,'colors':colors}
tiers={key:shape(div,around) for key,div,around in [('high',7,32),('low',5,18),('battle',3,12)]}
(folder/'curls.json').write_text(json.dumps(tiers,separators=(',',':')))
mesh=b.data.meshes.new('SilkLocks')
asset=tiers['high']
mesh.from_pydata(asset['points'],[],asset['triangles'])
mesh.update()
for f in mesh.polygons:f.use_smooth=True
mat=b.data.materials.new('Chestnut')
mat.diffuse_color=(.068,.026,.021,1)
mat.use_nodes=True
node=mat.node_tree.nodes.get('Principled BSDF')
node.inputs['Base Color'].default_value=mat.diffuse_color
node.inputs['Roughness'].default_value=.51
mesh.materials.append(mat)
o=s.objects.get('SilkLocks')
if o is None:
    o=b.data.objects.new('SilkLocks',mesh)
    s.collection.objects.link(o)
else:o.data=mesh
o.parent=rig
o.parent_type='BONE'
o.parent_bone='Ponytail'
o.matrix_parent_inverse=Matrix.Identity(4)
o.location=(0,-joint.bone.length,0)
b.context.view_layer.update()
assert max(abs((o.matrix_world-rig.matrix_world@joint.matrix)[i][j]) for i in range(4) for j in range(4))<.0001
print('SilkLocks',[(key,len(data['triangles'])) for key,data in tiers.items()])
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(folder/'charge.blend'))
