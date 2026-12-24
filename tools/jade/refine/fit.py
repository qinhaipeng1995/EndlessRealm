"""R2 study. Edit a private copy, keeping the 24 fps source timeline intact."""
from pathlib import Path
import bpy as b
from mathutils import Vector
from math import sin,pi
src=Path(b.data.filepath)
assert src.parent.parent.name=='polish' and src.name=='wardrobe.blend'
out=Path('build/dev16/JV01-C2').resolve()/src.parent.name
out.mkdir(parents=True,exist_ok=True)
scene=b.context.scene
rig=scene.objects['Jade']
def smooth(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)
# Taper only the part hidden under the belt. The loose version used when
# the robe is removed has separate HipL/R meshes and stays untouched.
leg=scene.objects['Trousers']
for v in leg.data.vertices:
    x,y,z=v.co
    t=smooth((z+.493)/.105)
    v.co.x-=.105*t*(x-.101)
    v.co.y-=.20*t*(y+.165)
leg.data.update()
# Earlier deployment of the cloth during acceleration leaves room for the knee.
drape=scene.objects['Robe'].data.shape_keys.key_blocks['StrideDrape']
for f,value in [(49,0),(50,.52),(51,.95),(52,1)]:
    drape.value=value
    drape.keyframe_insert('value',frame=f)
# Settle a very small inward seam on the leading knee.
for p in drape.data:
    x,y,z=p.co
    p.co.y-=.017*smooth((-y-.216)/.15)*smooth((-.32-z)/.1)*smooth((z+.595)/.082)
# Soften the arch across the top of the hand as it swings into the light.
# The four finger chains remain open outside the run, including all grip frames.
from mathutils import Quaternion
from math import radians
for f in range(49,74):
    scene.frame_set(f)
    gain=smooth((f-49)/5)
    for digit in ('Index','Middle','Ring','Little'):
        for j,amount in [(2,-16),(3,-15)]:
            p=rig.pose.bones[digit+str(j)+'.L']
            rest=p.bone.matrix_local.to_quaternion()
            p.rotation_quaternion=p.rotation_quaternion@(rest.inverted()@Quaternion((.436,0,.9),radians(amount*gain))@rest)
            p.keyframe_insert('rotation_quaternion',frame=f)
# Sample all poses before adding any keys. A changed Bezier handle must not
# alter the next measurement. Only compensate actual supporting intervals.
root=rig.pose.bones['Root']
local=root.bone.matrix_local.to_3x3().inverted()
corrections=[]
for i in range(98,147):
    f=i/2
    if not (f<=51 or (f>=55 and (f-55)%9<=5)):continue
    scene.frame_set(int(f),subframe=f%1)
    boot=scene.objects['Boots'].evaluated_get(b.context.evaluated_depsgraph_get())
    ground=min((boot.matrix_world@v.co).z for v in boot.data.vertices)+.95
    corrections.append((f,root.location.copy()+local@Vector((0,0,-ground))))
for f,pos in corrections:
    root.location=pos
    root.keyframe_insert('location',frame=f)
for curve in rig.animation_data.action.fcurves:
    if curve.data_path==root.path_from_id('location'):
        for pt in curve.keyframe_points:
            if pt.co.x>=49:pt.interpolation='LINEAR'
scene.frame_set(49)
scene.render.filepath=str(out/'pose_')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'wardrobe.blend'))
