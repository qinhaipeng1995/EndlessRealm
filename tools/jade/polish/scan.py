import bpy as b
s=b.context.scene
s.frame_set(1)
arm=s.objects['Jade']
for p in arm.pose.bones:
    if p.name.startswith(('Thumb','Middle','Index','Ring','Little')):continue
    print(p.name,p.parent and p.parent.name,*(tuple(round(x,3) for x in a) for a in [p.bone.head_local,p.bone.tail_local]))
for key in ['Boots','Robe','HairFace','Trousers','Upper','Lower','SashTabs','HandR','HandL','WristL']:
    o=s.objects[key]
    print(key,tuple(round(i,4) for i in o.scale),o.location[:], set(o.vertex_groups[g.group].name for v in o.data.vertices for g in v.groups if g.weight>.001))
    pts=[o.matrix_world@v.co for v in o.data.vertices]
    for zone in [pts] if key!='Boots' else [[p for p in pts if p.x>.01 and p.z<-.935]]:
        print('MinMax',*(tuple(round(fn(p[k] for p in zone),3) for k in range(3)) for fn in [min,max]))
print('CYCLE')
for i in range(55,65):
    s.frame_set(i)
    print(i,*(tuple(round(x,3) for x in arm.pose.bones[key].head) for key in ('Root','Sole.L','Sole.R','Hand.L','Hand.R')))
