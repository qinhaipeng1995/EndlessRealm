scene.render.engine='CYCLES'
scene.cycles.samples=8
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - High Contrast'
scene.view_settings.exposure=-.50
scene.world=b.data.worlds.new('Studio')
scene.world.color=(.37,.32,.34)
run('finish')
def light(name,xyz,power,size,tone):
    data=b.data.lights.new(name,type='AREA')
    data.energy=power
    data.color=tone
    data.shape='DISK'
    data.size=size
    ob=b.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz
    ob.rotation_euler=(Vector((0,0,140))-ob.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-260,-300,470),4600000,230,(1,.87,.75))
light('Rim',(120,225,370),5800000,165,(1,.83,.68))
light('Fill',(310,-160,250),2400000,230,(.83,.89,1))
light('Eye light',(0,-245,80),270000,120,(1,.75,.61))
if refine:
    light('Warm edge',(-210,170,290),2450000,118,(1,.66,.38))
    light('Crown',(-40,26,485),1050000,132,(1,.83,.69))
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
def camera(name,angle,center,span):
    cam=b.data.objects.new(name,b.data.cameras.new(name))
    scene.collection.objects.link(cam)
    cam.data.type='ORTHO'
    cam.data.clip_end=2000
    cam.data.ortho_scale=span/scale
    cam.location=center+Vector((-sin(angle),-cos(angle),0))*700
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    return cam
cams=[camera('Turn%03d'%(i*45),i*pi/4,point(427,427,0),887) for i in range(8)]
scene.camera=cams[0]
scene.render.resolution_x=scene.render.resolution_y=960
b.context.preferences.filepaths.save_version=0
def shot(cam,name,px):
    scene.camera=cam
    scene.render.resolution_x=scene.render.resolution_y=px
    scene.render.filepath=str(out/(name+'.png'))
    b.ops.render.render(write_still=True)
for i in range(8):
    if 'head' in args and i in (0,1,2,4,6):
        cam=camera('Study',i*pi/4,point(391,183,-65),705)
        shot(cam,'head_'+str(i),650)
        b.data.objects.remove(cam,do_unlink=True)
    if str(i) in args or 'all' in args:
        shot(cams[i],'view_'+str(i),960)
scene.camera=cams[0]
scene.render.resolution_x=scene.render.resolution_y=960
scene.render.filepath='//view_'
for i,cam in enumerate(cams):scene.timeline_markers.new(cam.name,frame=i+1).camera=cam
scene.frame_end=8
for screen in b.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        view=area.spaces.active
        view.region_3d.view_location=point(427,427,0)
        view.region_3d.view_rotation=(.70710678,.70710678,0,0)
        view.region_3d.view_distance=375
        view.region_3d.view_perspective='ORTHO'
        view.overlay.show_overlays=False
        view.shading.type='SOLID'
        view.shading.color_type='MATERIAL'
        view.shading.show_cavity=True
        view.clip_end=3000
b.ops.wm.save_as_mainfile(filepath=str(out/'jade_figure.blend'))
run('export')
