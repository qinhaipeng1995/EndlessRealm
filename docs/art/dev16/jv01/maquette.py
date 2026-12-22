"""JV01 R1 static clay study. Run with Blender from the project directory."""
import bpy as b
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
import sys

root=Path(__file__).resolve().parent
b.ops.wm.open_mainfile(filepath=str(Path('build/jade_volume/jade.blend').resolve()))
scene=b.context.scene
scene.frame_set(1)
objects=b.data.objects
def pos(x,y,z):
    return Vector((x-470,-z,753-y+(z-105)*20/113))/2.412

def sweep(name,points,guide=(0,1,0),grooves=0):
    # Spline with parallel transport to avoid twisted sections at a curl.
    samples=[]
    controls=[Vector(row[:3]) for row in points]
    def cross(k):
        i=max(0,min(k,len(points)-1))
        return [*controls[i],*points[i][3:]]
    for k in range(len(points)-1):
        for j in range(6):
            t=j/6
            samples.append([m+.5*t*((n-l)+t*((2*l-5*m+4*n-r)+t*(3*(m-n)+r-l))) for l,m,n,r in zip(*map(cross,range(k-1,k+3)))])
    samples.append(cross(len(points)-1))
    path=[pos(*p[:3]) for p in samples]
    v=Vector(guide)
    count=32 if grooves else 16
    verts=[]
    faces=[]
    for i,p in enumerate(path):
        tangent=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
        u=v.cross(tangent).normalized()
        v=tangent.cross(u).normalized()
        h,w=samples[i][3:]
        for j in range(count):
            a=2*pi*j/count
            scallop=1+grooves*cos(7*a+.021*i)
            verts.append(p+(u*max(.2,h)*cos(a)+v*max(.2,w)*sin(a))*scallop/2.412)
            if i:
                q=(i-1)*count
                left=q+j
                right=q+(j+1)%count
                faces.append((left,right,right+count,left+count))
    faces.extend([tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))])
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    for poly in mesh.polygons:poly.use_smooth=True
    item=objects.new(name,mesh)
    scene.collection.objects.link(item)

def pebble(name,x,y,z,sx,sy,sz):
    b.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=24,location=pos(x,y,z))
    ob=b.context.object
    ob.name=name
    ob.scale=Vector((sx,sz,sy))/2.412
    for p in ob.data.polygons:p.use_smooth=True

def expression():
    face=objects['Face']
    inv=face.matrix_world.inverted()
    def surface(x,y):
        ok,hit,_,_=face.ray_cast(inv@pos(x,y,185),(pos(x,y,0)-pos(x,y,185)).normalized())
        assert ok,(x,y)
        return -(face.matrix_world@hit).y*2.412
    def raised(name,pts,offset=0):
        sweep(name,[(x,y,surface(x,y)+offset,r,r) for x,y,r in pts])
    for cx,cy,rx in [(456,382,16),(521,379,13)]:
        # Shallow convex inset follows the cheek instead of a floating sphere.
        verts=[pos(cx,cy,surface(cx,cy)+3)]
        faces=[]
        for k in range(1,10):
            r=k/9
            for j in range(36):
                a=2*pi*j/36
                x,y=cx+rx*r*cos(a),cy-16*r*sin(a)
                verts.append(pos(x,y,surface(x,y)+3*(1-r*r)-.35*r))
                q=1+(k-1)*36+j
                q1=1+(k-1)*36+(j+1)%36
                faces.append((0,q,q1) if k==1 else (q-36,q,q1,q1-36))
        mesh=b.data.meshes.new('Lens')
        mesh.from_pydata(verts,[],faces)
        for p in mesh.polygons:p.use_smooth=True
        scene.collection.objects.link(objects.new('Lens',mesh))
        raised('Lash',[(cx+rx*cos(a*pi/10),cy-15*sin(a*pi/10),.4+1.65*sin(a*pi/10)) for a in range(11)],.45)
    raised('Brow',[(435,352,.5),(443,350,3),(454,352,4),(468,358,3),(471,359,.6)])
    raised('Brow',[(507,357,.6),(510,355,3),(524,348,4),(531,349,2),(534,351,.4)])
    raised('Smile',[(481,408,.2),(485,411,1),(494,412,1.1),(501,410,1),(504,407,.2)])

def locks():
    for s in [-1,1]:
        def tuft(points):
            sweep('Layer',[(470+s*x,y,z,h,w) for x,y,z,h,w in points],(s,0,0),.032)
        tuft([(27,248,-66,8,6),(52,258,-51,26,18),(71,277,-12,27,15),
              (77,296,32,19,14),(70,298,62,.5,.5)])
        tuft([(50,261,-64,5,4),(69,280,-53,21,12),(83,305,-23,26,16),
              (86,322,19,19,15),(77,319,52,2,2)])
        tuft([(77,315,60,3,4),(81,339,35,17,13),(86,349,-2,19,16),
              (88,349,-39,14,12),(92,333,-76,.4,.4)])
        tuft([(69,340,29,5,5),(76,368,4,15,11),(74,383,-22,15,14),
              (70,384,-57,12,10),(73,369,-84,.3,.3)])
        tuft([(55,287,-57,6,6),(58,315,-78,20,15),(52,345,-95,22,16),
              (51,371,-98,13,12),(47,381,-94,.5,.5)])
        tuft([(52,369,-44,8,7),(54,394,-53,13,11),(50,403,-71,11,10),(59,397,-87,.5,.5)])
        tuft([(64,342,54,6,7),(66,365,53,14,11),(62,389,50,11,9),(53,405,58,.4,.4)])
        cx=470+s*77
        pebble('Concha',cx,385,16,11,18,13)
        sweep('Helix',[(cx+s*10,397,21,2,2),(cx+s*12,391,14,4,4),(cx+s*11,379,9,5,4),
             (cx+s*9,373,19,5,5),(cx+s*8,380,28,3,3),(cx+s*8,387,26,.4,.4)],(s,0,0))
    for x in [-43,-17,12,40]:
        s=1 if x>0 else -1
        drift=abs(x)*.42
        sweep('Nape',[(448+x*.36,257,-68,7,9),(463+x*.78,295,-111+drift,19,16),
             (472+x*1.12,338,-125+drift,24,21),(467+x*1.28,376,-112+drift,19,15),
             (469+x*1.12,398,-89+drift,11,13),(477+x,425-drift,-73+drift,.6,.6)],(0,1,0),.03)
    sweep('Cowlick',[(440,243,-80,5,7),(428,279,-108,17,15),(445,314,-128,19,15),
        (477,343,-138,16,10),(492,365,-132,9,7),(489,384,-122,.3,.3)],grooves=.036)

def mould(name,rings):
    n=36
    vertices=[]
    faces=[]
    for i,ring in enumerate(rings):
        for j in range(n):
            vertices.append(ring(j*2*pi/n))
            if i:
                l=(i-1)*n+j
                r=(i-1)*n+(j+1)%n
                faces.append((l,r,r+n,l+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(vertices)-n,len(vertices)))])
    data=b.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    for poly in data.polygons:poly.use_smooth=True
    obj=objects.new(name,data)
    scene.collection.objects.link(obj)
    bevel=obj.modifiers.new('Roundover','BEVEL')
    bevel.width=.44
    bevel.segments=3

def cuff(start,end,radius):
    p,q=pos(*start),pos(*end)
    axis=(q-p).normalized()
    u=axis.cross(Vector((1,0,0))).normalized()
    v=axis.cross(u)
    rings=[]
    for t,r in [(0,1.05),(.025,1.14),(.10,1.14),(.14,1.045),(.8,.88),(.85,1),(.97,1),(1,.89)]:
        rings.append(lambda a,t=t,r=r:p.lerp(q,t)+(u*cos(a)+v*sin(a))*radius*r/2.412)
    mould('Bracer',rings)

def trim():
    # Long silk ribbons with a changing local cross-section and thin edges.
    sweep('SilkUpper',[(448,435,-40,12,4),(406,451,-61,17,5),(372,454,-89,21,6),
          (338,438,-119,26,7),(293,416,-155,28,8),(254,423,-186,30,8),
          (232,443,-209,24,6),(226,449,-220,22,4),(225,452,-224,19,2)],grooves=.022)
    sweep('SilkLower',[(444,440,-45,9,3),(396,462,-85,14,5),(348,478,-118,20,6),
          (314,500,-156,34,6),(273,498,-194,24,7),(246,514,-213,26,6),
          (233,524,-221,22,4),(230,527,-224,21,2)],grooves=.025)
    def band(name,center,axis,ra,rb,thick,tilt=0):
        n=Vector(axis).normalized()
        u=n.cross(Vector((0,0,1))).normalized()
        v=n.cross(u)
        rows=[]
        for k in range(33):
            a=k*pi/16
            p=Vector(center)+ra*cos(a)*u+rb*sin(a)*v+n*tilt*sin(2*a)
            rows.append((*p,thick,thick))
        sweep(name,rows)
    band('CollarFold',(472,450,1),(0,1,0),54,51,10,7)
    band('Sash',(490,516,4),(0,1,0),47,55,4,2)
    band('TieCord',(440,234,-70),(.59,.40,.70),31,34,5)
    cuff((411,504,43),(393,544,74),23)
    cuff((552,494,53),(579,493,123),21)
    for x,z,rx,rz in [(400,64,26,45),(542,-36,40,33)]:
        rings=[]
        for y,r in [(0,.92),(1.4,1),(7,1),(9,.97),(10,.89)]:
            rings.append(lambda a,y=y,r=r:Vector((x-470+rx*cos(a)*r,-z+rz*sin(a)*r,y))/2.412)
        mould('Sole',rings)
    for x,y,z in [(417,680,36),(520,675,-35)]:
        band('BootTrim',(x,y,z),(0,1,-.177),25,26,3)
    coat=objects['Coat']
    fold=coat.modifiers.new('Hem thickness','SOLIDIFY')
    fold.thickness=1.55
    fold.offset=-1
    bevel=coat.modifiers.new('Pressed edge','BEVEL')
    bevel.width=.55
    bevel.segments=3

def sculpt():
    for name in ('Ponytail','Wisp','Curl','LowerCurl','HandFar','HandNear','Temple','SideLockFar','EarNear','EarFar','Scarf','Streamer','GuardNear','GuardFar'):
        objects.remove(objects[name],do_unlink=True)
    expression()
    locks()
    trim()
    sweep('CrownWave',[(454,237,-58,16,15),(441,215,-88,32,29),(405,204,-122,29,35),
          (366,212,-158,27,33),(340,236,-178,18,22),(311,250,-200,13,16),
          (292,243,-214,8,9),(294,220,-221,.4,.4)],grooves=.036)
    sweep('Cascade',[(445,240,-52,22,21),(420,218,-74,35,44),(378,236,-107,40,46),
          (349,275,-141,39,43),(322,304,-174,32,34),(292,309,-197,24,24),
          (264,301,-219,16,17),(242,315,-238,11,13),(244,340,-245,6,6),(260,349,-240,.4,.4)],grooves=.043)
    sweep('Forelock',[(442,236,-48,13,14),(407,211,-46,18,19),(372,224,-71,21,22),
          (346,256,-105,20,21),(319,284,-133,17,17),(294,288,-161,12,14),
          (264,277,-189,8,10),(242,282,-213,5,6),(231,301,-227,.4,.4)],grooves=.025)
    sweep('InsideWave',[(445,245,-79,18,21),(414,246,-111,32,32),(391,274,-146,32,33),
          (363,320,-177,25,27),(337,347,-195,14,16),(306,351,-211,8,9),(286,332,-220,.4,.4)],grooves=.04)
    sweep('BackWave',[(450,224,-77,13,16),(423,207,-129,23,22),(395,229,-167,27,31),
          (364,265,-191,29,25),(332,298,-213,22,22),(294,307,-235,14,14),
          (271,294,-252,9,9),(266,277,-251,.5,.5)],grooves=.03)
    pebble('Palm',586,492,129,16,20,17)
    for i in range(4):
        x,y=594-4*i,478+10*i
        r=[6.9,7,6.6,5.8][i]
        sweep('Finger'+str(i),[(x-8,y+3,123,3,4),(x+6,y+5,124,r,r),
            (x+12,y+7,135,r,r),(x+10,y+6,146,r,r),(x+3,y+3,153,r,r),
            (x-5,y,154,r*.82,r*.8),(x-9,y,151,.4,.5)])
    sweep('Thumb',[(574,492,132,5,6),(577,480,141,8,9),(582,476,151,8,8),
            (585,483,156,7,7),(584,490,156,.4,.4)])
    pebble('FreePalm',392,559,81,22,17,20)
    for i in range(4):
        x,y=373+i*9.6,565+i*2.2
        sweep('Knuckle'+str(i),[(x+3,y-10,81,4,5),(x,y-4,91,7,6),(x+2,y+4,97,7,6),
              (x+6,y+7,91,6,6),(x+9,y+4,83,3,3)],(1,0,0))
    sweep('FreeThumb',[(408,549,83,4,4),(411,556,91,8,8),(409,563,96,8,8),
          (403,568,95,6,7),(400,566,91,.5,.5)])

def light(name,xyz,power,size):
    data=b.data.lights.new(name,type='AREA')
    data.energy=power
    data.shape='DISK'
    data.size=size
    ob=objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz
    ob.rotation_euler=(Vector((0,0,130))-ob.location).to_track_quat('-Z','Y').to_euler()

def dress_study():
    mould('Doublet',[lambda a,y=y,r=r:Vector((9+r*cos(a),(r-3)*sin(a),753-y))/2.412
        for y,r in [(424,36),(437,52),(451,56),(465,54),(487,46),(500,44)]])
    for s in [-1,1]:
        sweep('Lapels',[(479+s*32,445,35,6,5),(479+s*21,453,48,5,4),
                         (479+s*7,463,52,5,4),(479-s*11,481,49,4,4)])
    for s in [-1,1]:
        verts=[]
        faces=[]
        for k in range(31):
            t=k/30
            for j in range(65):
                a=(.04+.30*t)*(1-j/64)+(pi-.03-.10*t)*j/64
                fold=t*(2*cos(8*a+.8*t)+2*sin(13*a))
                x=479+s*(48+70*t**1.3+fold)*sin(a)
                z=(53+28*t+fold)*cos(a)
                y=511+t*(120+19*cos(a)**2)
                verts.append(Vector((x-470,-z,753-y))/2.412)
                if j*k:
                    n=len(verts)-1
                    f=(n-66,n-1,n,n-65)
                    faces.append(f if s>0 else f[::-1])
        mesh=b.data.meshes.new('Robe')
        mesh.from_pydata(verts,[],faces)
        for p in mesh.polygons:p.use_smooth=True
        item=objects.new('Robe',mesh)
        scene.collection.objects.link(item)
        item.modifiers.new('Lining','SOLIDIFY').thickness=2.25
        bev=item.modifiers.new('BoundEdge','BEVEL')
        bev.width=.85
        bev.segments=3
        for ids in [list(range(65*30,65*31,4)),list(range(0,31*65,130))]:
            pts=[]
            for idx in ids:
                xx,zz,yy=verts[idx]*2.412
                pts.append((xx+470,753-yy+(-zz-105)*20/113,-zz,2,2))
            sweep('Binding',pts)
    rings=[]
    for y,r,z in [(506,42,45),(570,59,52),(634,77,61)]:
        rings.append(lambda a,y=y,r=r,z=z:Vector((9+r*cos(a),z*sin(a),753-y))/2.412)
    mould('Inner',rings)
    mould('BeltStudy',[lambda a,y=y,r=r:Vector((9+r*cos(a),(r+5)*sin(a),753-y))/2.412
        for y,r in [(481,48),(484,52),(491,52),(493,54),(501,54),(503,52),(510,52),(515,48)]])
    for j in range(4):
        pebble('JadeFlower',479+12*cos(pi*j/2),490+11*sin(pi*j/2),60,10,10,8)
    pebble('Centre',479,491,68,9,9,7)
    sweep('Pendant',[(479,503,66,4,4),(479,513,68,6,6),(479,520,70,5,5),
          (479,530,75,8,8),(479,562,82,15,14),(479,567,83,14,13)],grooves=.055)

def neutral():
    # Separate neutral pose maquette. No game rig or textures are retargeted.
    for ob in list(scene.objects):
        if ob.name.startswith(('Tunic','Coat','Buckle','Tassel','Belt','Sash','Palm','Finger','Knuckle','Free','Thumb','Bracer','Sleeve',
                               'Boot','Sole','Pants','Grip','Blade','Hilt')):
            objects.remove(ob,do_unlink=True)
    from mathutils import Matrix
    for ob in list(scene.objects):
        if ob.type!='MESH':continue
        if ob.name.startswith(('Hair','Face','Lids','Bangs','Fringe','Concha','Helix','Layer','Lens','Brow','Smile','Lash','Nape','Cowlick')):
            ob.matrix_world=Matrix.Translation((3,0,0))@Matrix.Rotation(-.176,4,'Z')@ob.matrix_world
    dress_study()
    for s in (-1,1):
        x=479+55*s
        def coords(t,y,z):
            return (479+s*t,y,z)
        def arm(t,y,z):
            return pos(*coords(t,y,z))
        shoulder=arm(44,457,0)
        elbow=arm(82,502,5)
        u=(elbow-shoulder).normalized()
        v=u.cross(Vector((0,1,0))).normalized()
        w=u.cross(v)
        rings=[]
        for t,r in [(-.35,4),(-.25,15),(-.12,21),(0,23),(.09,24),(.14,26),(.2,26),(.26,23),(.5,20),(.77,24),(.9,26),(1,25),(1.04,23)]:
            rings.append(lambda a,r=r,t=t:shoulder.lerp(elbow,t)+(v*cos(a)+w*sin(a))*r*(1+.035*cos(7*a+t))/2.412)
        mould('SleeveStudy',rings)
        cuff(coords(81,502,5),coords(107,544,10),21)
        pebble('Wrist',*coords(109,548,11),12,13,12)
        pebble('OpenPalm',*coords(117,558,13),11,15,14)
        for j,h in enumerate([16,20,18,13]):
            z=23-j*6.4
            sweep('Digit',[(*coords(119,557,z),4,4),(*coords(122,564,z),4.1,4),
                (*coords(123,561+h,z+1),3.7,3.6),(*coords(120,566+h,z+2),.3,.3)])
        sweep('OpenThumb',[(*coords(111,551,18),4,5),(*coords(108,560,23),5,5),
                         (*coords(105,568,24),4,4),(*coords(105,572,23),.4,.4)])
        def leg(name,rows):
            bins=[]
            for y,offset,z,rx,rz in rows:
                def section(a,y=y,offset=offset,z=z,rx=rx,rz=rz):
                    dx,dz=rx*cos(a),rz*sin(a)
                    return Vector((x+s*offset-470+dx*.958-s*dz*.287,-z+dz*.958+s*dx*.287,753-y))/2.412
                bins.append(section)
            mould(name,bins)
        leg('Trouser',[(570,-22,0,28,29),(612,-13,1,32,35),(638,-9,1,35,36),
                         (656,-6,2,32,33),(666,-6,3,26,24)])
        leg('BootStudy',[(653,-6,0,26,26),(656,-6,0,30,30),(669,-5,0,31,30),
                          (673,-5,0,26,28),(675,-5,0,25,25),(680,-5,0,25,25),
                          (682,-5,0,23,23),(708,-3,0,20,21),(712,-3,0,22,23),(716,-3,1,22,23),
                          (718,-3,1,20,23),(722,-2,6,22,28),(726,0,14,24,36),(732,1,18,25,41),
                          (741,1,19,26,43),(744,1,19,26,44),(746,1,19,27,45),(752,1,19,27,45),
                          (753,1,19,26,44)])

cam=objects.new('Camera',b.data.cameras.new('Ortho'))
scene.collection.objects.link(cam)
cam.data.type='ORTHO'
cam.data.clip_end=2000
scene.camera=cam
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.cycles.max_bounces=2
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.world=b.data.worlds.new('Softbox')
scene.world.color=(.19,.23,.25)
clay=b.data.materials.new('Ivory')
clay.diffuse_color=(.83,.76,.65,1)
clay.roughness=.55
scene.view_layers[0].material_override=clay
light('Window',(-300,-370,530),4300000,230)
light('Edge',(200,200,330),2400000,200)
light('Bounce',(260,-230,110),380000,270)
b.context.preferences.filepaths.save_version=0

def still(name,angle,point,width=288,px=540):
    cam.data.ortho_scale=width
    cam.location=point+Vector((-sin(angle),-cos(angle),0))*700
    cam.rotation_euler=(point-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=scene.render.resolution_y=px
    scene.render.filepath=str(root/(name+'.png'))
    b.ops.render.render(write_still=True)

args=sys.argv[sys.argv.index('--')+1:]
before='prior' in args
if not before:sculpt()
if 'turn' in args:neutral()
for ob in scene.objects:
    if ob.type=='MESH':
        ob.data.materials.clear()
        ob.data.materials.append(clay)
for name in ('Grip','Hilt','Blade'):
    if name in objects:objects[name].hide_render=True
if 'turn' in args:
    for ob in scene.objects:
        if ob.type=='ARMATURE':
            ob.animation_data_clear()
            ob.hide_set(True)
        if ob.type=='MESH' and ob.data.shape_keys:
            ob.data.shape_keys.animation_data_clear()
    cameras=[]
    for i in range(8):
        still('turn_%03d'%(45*i),i*pi/4,Vector((3,0,118)),304,768)
        view=cam.copy()
        view.name='JV01_%03d'%(45*i)
        scene.collection.objects.link(view)
        cameras.append(view)
    for frame,view in enumerate(cameras,1):
        scene.timeline_markers.new(view.name,frame=frame).camera=view
    scene.camera=cameras[0]
    scene.frame_end=8
    scene.render.filepath='//study_'
    b.ops.wm.save_as_mainfile(filepath=str(root/'eight_r1.blend'))
elif not before:b.ops.wm.save_as_mainfile(filepath=str(root/'jv01_r1.blend'))
for name,a in [('right',pi/2),('left',-pi/2),('front',0),('quarter',pi/4),('back',pi)]:
    if name in args:still(('prior_' if before else '')+name,a,Vector((0,0,124)))
if 'hair' in args:still('hair',1.08,pos(348,268,-150),147)
if 'hand' in args:
    for name in ('Grip','Hilt','Blade'):objects[name].hide_render=False
    still('hand',.34,pos(593,491,141),51)
