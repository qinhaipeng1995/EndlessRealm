import bpy as b
s=b.context.scene
for o in s.objects:
    if o.type=='MESH':
        print(o.name,len(o.data.vertices),o.parent.name,o.parent_bone,[k.name for k in o.data.shape_keys.key_blocks] if o.data.shape_keys else [],[m.name for m in o.data.materials][:10])
rig=s.objects['Jade']
for p in rig.pose.bones:
    print(p.name,p.parent.name if p.parent else '-',tuple(round(x,3) for x in p.bone.head_local))
for name in ('SilkLocks','HairFace','Boots'):
    o=s.objects[name]
    print(name,rig.matrix_world.inverted()@o.matrix_world,[(m.type,m.name) for m in o.modifiers])
    print('box',list(map(tuple,o.bound_box))[:7])
for i in [0,3,6,9,11,13,15,17,18,20,22,24,27,30,33,36,39,42,45,48,51,54]:
    s.frame_set(302+i)
    print(i,*[n+' '+str(tuple(round(x,3) for x in rig.pose.bones[n].head)) for n in ['Root','Boot.L','Boot.R','Head','Arm.L','Elbow.L','Hand.L']])
