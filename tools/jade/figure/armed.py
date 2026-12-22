from mathutils import Matrix
b.context.view_layer.update()
for ob in list(scene.objects):
    part_id=int(ob.users_collection[0].name[:2])
    if part_id==8:
        b.data.objects.remove(ob,do_unlink=True)
        continue
    if part_id<=3:
        if part_id==3 and ob.name.startswith('Lock'):
            for v in ob.data.vertices:
                v.co.x+=max(0,-v.co.x-11)*.157
        if hero_pose:
            if part_id==3 and ob.name.startswith('Lock'):
                for v in ob.data.vertices:
                    x,d,y=v.co.x*scale,-v.co.y*scale,829-v.co.z*scale
                    v.co.x+=12*max(0,min(1,(-x-56)/150))/scale
                    v.co.z-=max(0,min(1,(-d-93)/110))*12/scale
            ob.matrix_world=(Matrix.Translation(point(423,372,3))@Matrix.Rotation(.258,4,'Z')
                @Matrix.Rotation(-.046,4,'X')@Matrix.Rotation(-.032,4,'Y')
                @Matrix.Scale(1.09,4)@Matrix.Translation(-point(427,337,0))@ob.matrix_world)
        else:
            ob.matrix_world=Matrix.Translation(point(421,372,0))@Matrix.Rotation(.21,4,'Z')@Matrix.Scale(1.09,4)@Matrix.Translation(-point(427,337,0))@ob.matrix_world
        continue
    mw=ob.matrix_world.copy()
    inv=mw.inverted()
    for v in ob.data.vertices:
        p=mw@v.co
        x,d,y=p.x*scale,-p.y*scale,829-p.z*scale
        a=.5
        if hero_pose and part_id in (4,5,6):a=.63
        if part_id==9:
            s=1 if x>0 else -1
            stride=max(0,min(1,(y-610)/150))
            a-=.16*stride
            x+=s*stride*24
            d-=s*stride*42
        if ob.name.startswith(('Upper','Lower')):
            a=.14
            f=max(0,min(1,(-x-57)/255))
            x+=12*f
            y-=f*(31 if ob.name=='Lower' else 13)
            if ob.name=='Upper':
                y-=32*exp(-((x+223)/71)**2)
                y+=13*exp(-((x+111)/47)**2)
            if hero_pose:
                x-=15*f
                y+=f*((36 if ob.name=='Upper' else 18)*exp(-((x+235)/106)**2)+8)
        dy=min(34,max(0,(815-y)*.09))
        if part_id==5:dy+=max(0,y-496)*.046
        if hero_pose and part_id==5:
            dy+=max(0,y-496)*.068
            dy+=6*exp(-((y-478)/45)**2)
            x*=1+.087*min(1,max(0,(y-514)/110))
        if hero_pose and part_id in (4,6):
            dy+=(8 if part_id==6 else 4)*exp(-((y-459)/66)**2)
            if part_id==6:
                dy+=max(0,min(19,(y-482)*.22))
                x-=8
            x+=6*exp(-((y-465)/75)**2)
        if hero_pose and part_id==7 and not ob.name.startswith(('Upper','Lower')):
            dy+=5
        if hero_pose and part_id==9:
            dy+=14*max(0,1-abs(y-690)/95)
            x+=3*max(0,1-abs(y-818)/94)
        if part_id==9:dy-=19*max(0,1-abs(y-693)/125)
        v.co=inv@point(421+x*cos(a)+d*sin(a),y+dy,d*cos(a)-x*sin(a))

part('08 Arms posed')
def tube(name,mat,rows):
    stroke(name,mat,[(*p,r,r) for *p,r in rows],n=24,steps=3)
def cuff(start,end):
    a,z=Vector(start),Vector(end)
    def ring(t,r):return (*a.lerp(z,t),r)
    tube('Bracer',leather,[ring(0,30),ring(.5,26),ring(1,23)])
    for t in [.03,.17,.86,1]:
        r=33-7*t
        tube('Welt',gold,[ring(t-.05,r-3),ring(t,r),ring(t+.05,r-3)])
tube('Sleeve',cream,[(369,409,28,22),(355,425,44,33),(334,447,56,31),(325,463,64,38),(322,471,66,32)])
cuff((324,466,65),(302,522,88))
line('Scroll',gold,[(298,498,111),(304,485,102),(318,484,102),(321,493,106),(313,496,109),(312,490,106)],3)
if hero_pose:
    line('Scroll tail',gold,[(307,487,104),(303,481,99),(297,482,94),(293,490,93),(297,497,109),(309,503,114),(318,502,108),(322,498,105)],2.7)
tube('Wrist',skin,[(305,515,87,18),(300,539,101,20),(302,556,113,23)])
ball('Fist',skin,303,552,112,32,27,24)
for j in range(4):
    x=281+14*j
    tube('Knuckle',skin,[(x,549,119,7),(x,563,122,9),(x+5,573-abs(j-1)*3,115,8),(x+7,570,103,5)])
tube('Thumb',skin,[(317,541,121,9),(329,550,123,11),(332,561,117,9),(330,563,112,4)])
for ob in group.objects:
    for v in ob.data.vertices:
        t=min(1,max(0,(829-ob.location.z*scale-v.co.z*ob.scale.z*scale-421)/120))
        v.co.x+=t*(3 if hero_pose else 7)/(ob.scale.x*scale)
if hero_pose:
    tube('Sleeve',cream,[(466,405,-35,25),(488,423,-28,31),(504,449,-6,30),(522,462,24,34),(527,462,38,29)])
    cuff((518,462,27),(560,451,99))
    tube('Wrist',skin,[(553,453,88,17),(567,449,115,19),(580,447,129,20)])
else:
    tube('Sleeve',cream,[(473,411,-29,26),(492,431,-26,32),(505,457,-8,30),(520,468,23,36),(525,468,37,29)])
    cuff((516,468,26),(558,464,99))
    tube('Wrist',skin,[(551,466,88,17),(565,463,115,19),(578,462,129,20)])

# Local sword coordinates, distance along blade and across the cutting edges.
def sword(u,t,d=0):
    return ((612 if hero_pose else 610)+.9*u+.436*t,(390 if hero_pose else 405)+.436*u-.9*t,156+d)
ball('Palm',skin,*sword(-9,-63,-14),26,29,16)
for j in range(4):
    t=-43-j*13
    tube('Grip finger',skin,[(*sword(x,t+dy,z),r) for x,dy,z,r in
        [(6,0,-18,7),(18,0,-7,8),(17,0,9,8),(7,0,16,8),(-7,0,16,7),(-11,-1,13,4)]])
tube('Thumb',skin,[(*sword(u,t,d),r) for u,t,d,r in
    [(-26,-58,-12,9),(-26,-46,2,11),(-19,-40,13,10),(-12,-45,20,8),(-10,-49,20,4)]])
part('10 Sword')
def shaft(name,mat,rows):
    tube(name,mat,[(*sword(0,t),r) for t,r in rows])
shaft('Grip',leather,[(-133,12),(-98,12),(-20,12)])
for t in range(-120,-23,12):
    shaft('Binding',pants,[(t-2,12),(t,13),(t+2,12)])
shaft('Pommel',gold,[(-152,7),(-148,17),(-138,19),(-133,14),(-128,13)] if hero_pose else
    [(-146,7),(-141,17),(-131,19),(-127,14),(-124,13)])
shaft('Ferrule',gold,[(-32,15),(-23,17),(-12,16)])
for s in [-1,1]:
    stroke('Quillon',gold,[(*sword(s*u,t),r,10) for u,t,r in
        [(7,0,15),(29,-3,11),(44,-3,10),(53,4,9),(56,16,1)]])
    line('Engraving',trim,[sword(s*u,t,10) for u,t in [(23,-4),(40,-6),(50,-2),(54,6)]],2)
def gem(name,mat,w,z,h):
    verts=[point(*sword(u,t,d)) for d in (z-h,z+h) for u,t in [(0,w),(-w,0),(0,-w),(w,0)]]
    mesh(name,mat,verts,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],3)
gem('Guard',gold,39,0,14)
gem('Bezel',trim,26,0,16)
gem('Setting',gold,22,0,18)
for s in [-1,1]:ball('Jewel',jade,*sword(0,0,s*18),11,11,6)
blue=paint('Crystal','42c9ff',.2,.28)
azure=paint('Azure','4075df',.24,.22)
edge=paint('Frost','a3fcff',.18,.28)
for m in (blue,azure,edge):
    bs=m.node_tree.nodes['Principled BSDF']
    bs.inputs['Emission Color'].default_value=m.diffuse_color
    bs.inputs['Emission Strength'].default_value=.52
for s in [-1,1]:
    for face in [-1,1]:
        rows=[(0,23,10),(210,30,11),(279,.1,.1)]
        verts=[point(*sword(u*s,t,d*face)) for t,w,h in rows for u,d in [(0,h),(.72*w,.55*h),(w,0)]]
        ob=mesh('Blade',blue if face*s<0 else azure,verts,[(i,i+1,i+4,i+3) for i in [0,1,3,4]])
        ob.data.materials.append(edge)
        for i,p in enumerate(ob.data.polygons):
            p.use_smooth=False
            p.material_index=i%2
            if face*s<0:p.flip()
        if face==1:line('Edge',glint,[sword(s*w,t,0) for t,w,h in rows],1.35,steps=1,n=8)
        if s==1:line('Spine',glint,[sword(0,t,h*face) for t,w,h in rows],1,steps=1,n=8)
        line('Facet',glint,[sword(0,188,face*11),sword(s*21,210,face*6),sword(0,256,face*4)],1,steps=1,n=8)
