"""One-time correction for existing D3 bakes. Full re-bakes already include this curve."""
import bpy as b
from pathlib import Path
import json,runpy
src=Path(b.data.filepath)
base=src.parent
assert base.parent.name=='JV01-D3'
report=base/'contacts.json'
assert report.stat().st_mtime>=src.stat().st_mtime
prior=json.loads(report.read_text())['records']
clip=base/'motion.json'
rows=json.loads(clip.read_text())
assert len(rows)==len(prior)==433
s=b.context.scene
art=runpy.run_path(str(Path(__file__).with_name('mastery.py')))
remap=art['clearance']
key=s.objects['Robe'].data.shape_keys.key_blocks['Clearance']
edited=set()
for i,row in enumerate(rows):
    old=row['Robe']['weights'][0]
    if i<=96 or not 0<old<.20:continue
    s.frame_set(74+i//2,subframe=(i%2)*.5)
    assert abs(key.value-old)<.00001
    key.value=remap(min(.96,art['stance'](i/2)[0]**.5*5.7))
    key.keyframe_insert('value',frame=74+i/2)
    row['Robe']['weights'][0]=key.value
    edited.update((i-1,i,i+1))
for curve in key.id_data.animation_data.action.fcurves:
    for point in curve.keyframe_points:
        if point.co.x>=74:point.interpolation='LINEAR'
assert edited
s['hemCurve']=True
s.frame_set(74)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(src))
clip.write_text(json.dumps(rows,separators=(',',':')))
print('Rechecking',len(edited),'samples')
runpy.run_path(str(Path(__file__).with_name('check.py')),init_globals={'edited':edited,'prior':prior})
