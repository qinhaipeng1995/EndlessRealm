# Joint coordinates use the same reference space as the sections.
def pos(x,y,d):
    return ((x-470)/2.412,-d/2.412,(753-y+elevation(d))/2.412)

armature=b.data.armatures.new('JadeRig')
rig=b.data.objects.new('JadeRig',armature)
b.context.scene.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
rig.select_set(True)
b.ops.object.mode_set(mode='EDIT')
bones=armature.edit_bones
def bone(name,p,q,parent=None):
    j=bones.new(name)
    j.head=pos(*p)
    j.tail=pos(*q)
    if parent:j.parent=bones[parent]
bone('Root',(480,745,0),(480,688,0))
bone('Pelvis',(480,550,0),(480,510,0),'Root')
bone('Chest',(480,510,0),(477,440,0),'Pelvis')
bone('Skull',(477,440,0),(474,261,-3),'Chest')
bone('Tie',(451,229,-62),(351,241,-141),'Skull')
bone('Tip',(351,241,-141),(240,319,-210),'Tie')
for name,end in [('Silk',(231,436,-180)),('SilkLower',(240,523,-204))]:
    bone(name,(438,440,-40),end,'Chest')
for s,points in [('Near',[(432,463,27),(406,501,55),(390,545,76),(391,572,83)]),
                 ('Far',[(520,463,-16),(552,493,62),(578,493,130),(602,493,142)])]:
    for i,(n,parent) in enumerate([('Upper','Chest'),('Fore','Upper'+s),('Palm','Fore'+s)]):
        bone(n+s,points[i],points[i+1],parent)
    x,z=(411,37) if s=='Near' else (522,-44)
    bone('Thigh'+s,(454 if s=='Near' else 500,536,0),(x,655,z),'Pelvis')
    bone('Shin'+s,(x,655,z),(x,715,z),'Thigh'+s)
    bone('Foot'+s,(x,715,z),(x,736,z+40),'Shin'+s)
bone('GripJoint',(594,490,132),(691,280,130),'PalmFar')
b.ops.object.mode_set(mode='OBJECT')
armature.display_type='STICK'
def blend(a,b,u):
    u=max(0,min(1,u))
    return [(a,1-u),(b,u)]
def influences(name,x,y):
    if name in ('Hair','Face','Lids','TieBase','SideLockFar','Bangs','Fringe','Temple','EarNear','EarFar','Knot'):
        return [('Skull',1)]
    if name in ('Ponytail','Wisp','Curl','LowerCurl'):
        return blend('Skull','Tie',(454-x)/55) if x>390 else blend('Tie','Tip',(390-x)/89)
    if name in ('Streamer','Scarf'):
        return blend('Chest','Silk' if name=='Scarf' else 'SilkLower',(434-x)/160)
    if name in ('Blade','Grip','Hilt'):return [('GripJoint',1)]
    for s in ('Near','Far'):
        if name=='Sleeve'+s:return blend('Chest','Upper'+s,(y-446)/36 if s=='Near' else (x-515)/30)
        if name=='Guard'+s:return [('Fore'+s,1)]
        if name=='Hand'+s:return [('Palm'+s,1)]
        if name=='Pants'+s:return [('Thigh'+s,1)]
        if name=='Boot'+s:return blend('Shin'+s,'Foot'+s,(y-683)/29)
    return blend('Pelvis','Chest',(515-y)/60)
for ob in list(b.context.scene.objects):
    if ob.type!='MESH':continue
    ob.parent=rig
    mod=ob.modifiers.new('JadeSkin','ARMATURE')
    mod.object=rig
    for vertex in ob.data.vertices:
        p=vertex.co+ob.location
        for key,weight in influences(ob.name,p.x*2.412+470,753-p.z*2.412+elevation(-p.y*2.412)):
            if weight<=0:continue
            g=ob.vertex_groups.get(key) or ob.vertex_groups.new(name=key)
            g.add([vertex.index],weight,'REPLACE')
b.context.scene.render.fps=30
b.context.scene.frame_end=121
for frame in range(1,122,5):
    phase=(frame-1)*np.pi/60
    for key,amp,delay in [('Tie',.024,0),('Tip',.035,.56),('Silk',.049,.14),('SilkLower',.053,.65),('Skull',.012,.3)]:
        j=rig.pose.bones[key]
        j.rotation_mode='XYZ'
        j.rotation_euler.x=amp*np.sin(phase)*(1+.36*np.sin(phase-delay))
        j.rotation_euler.z=amp*.5*(np.cos(phase)-1)
        j.keyframe_insert(data_path='rotation_euler',frame=frame)
    j=rig.pose.bones['Chest']
    j.location.y=.52*np.sin(phase*2)
    j.keyframe_insert(data_path='location',frame=frame)
rig.animation_data.action.name='JadeIdle'
b.context.scene.frame_set(1)
