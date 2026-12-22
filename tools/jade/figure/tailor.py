# Shoulder to knee, front view reference landmarks in source pixels.
part('04 Jacket')
loft('Neck',skin,[(308,427,0,32,33),(365,427,0,33,34)])
loft('Jacket',cream,[(341,427,0,42,39),(359,427,1,72,59),(382,427,0,88,68),
    (411,427,0,77,67),(447,427,1,61,60),(478,427,1,59,54)],steps=5)
for s in [-1,1]:
    stroke('ShoulderBinding',lining,[(427+s*x,y,z,w,6) for x,y,z,w in
        [(52,446,28,8),(52,407,54,9),(65,376,42,10),(78,373,12,11),
        (79,378,-24,10),(63,399,-53,9),(53,435,-32,8)]],(0,0,1))
    stroke('Lapel',lining,[(427+s*x,y,z,w,4) for x,y,z,w in
        [(44,369,45,9),(29,393,63,8),(5,419,67,8),(-16,443,57,7)]])
line('Lapel piping',gold,[(473,375,49),(459,393,64),(440,416,72),(417,441,63)],3)
if refine:
    stroke('Brocade',gold,[(x,y,d,w,3) for x,y,d,w in
        [(467,377,55,6),(453,393,68,8),(436,414,72,8),(415,437,64,7)]])
    line('Lapel seam',trim,[(462,374,57),(447,389,68),(431,411,73),(411,433,64)],1.3)
loft('Waist',leather,[(434,427,0,63,60),(438,427,0,67,64),(472,427,0,66,63),
      (479,427,0,69,64),(482,427,0,63,60)],bevel=2)
for j in range(2):
    loft('Cord',silk,[(451+6*j+y,427,0,r,r-2) for y,r in [(-4,66),(-2,69),(2,69),(4,66)]],bevel=1)
part('05 Robe')
if refine:
    loft('Seat',pants,[(494,427,0,48,42),(552,427,0,76,54),(583,427,0,71,46),(608,427,0,43,28)],steps=4)
    for side in [-1,1]:
        vs=[]
        fs=[]
        for k in range(17):
            t=k/16
            for j in range(41):
                a=.205*t*t+(pi-.205*t*t)*j/40
                depth=54+31*t
                radius=53+77*t**1.55
                offset=(18-10*t)*max(0,cos(a))**2-10*t*sin(a)**2
                vs.append(point(427+side*radius*sin(a)+offset,477+168*t-38*t*sin(a)**2,depth*cos(a)+(10*sin(pi*t) if sculpt else 0)))
                q=len(vs)-1
                if k*j:
                    f=(q-42,q-1,q,q-41)
                    fs.append(f if side>0 else f[::-1])
        panel=mesh('Undercoat',lining,vs,fs)
        panel.modifiers.new('Fold','SOLIDIFY').thickness=3/scale
        hem=panel.modifiers.new('Selvedge','BEVEL')
        hem.width=1.25/scale
        hem.segments=2
else:
    loft('Undercoat',lining,[(473,427,0,59,56),(548,427,0,87,73),(625,427,0,112,85)],bevel=2)
def coat(s,t,a,d=0):
    if refine:
        # Carry the folds into the piping and embroidery on the same surface.
        d+=min(1,t*4)*(1-.62*t)*(3.6*cos(13*a+.9*t)+1.7*sin(21*a-1.7*t)+1.1*sin(7*a+4*t))
    r=66+103*t**1.45+3*t*cos(9*a+t)+d
    offset=(21-10*t)*max(0,cos(a))**2-11*t*sin(a)**2
    if sculpt:
        # Raise the side arch and roll its lip inwards, carrying the gold trim with it.
        flare=sin(a)**4
        radius=r+flare*(8*t**3-22*max(0,(t-.89)/.11)**2)
        y=477+t*(148+37*cos(a)**2)-3*t**4*flare+10*t**8*flare
        if hero_pose:
            y-=(35 if s<0 else 11)*t**3*sin(a)**3
            radius+=t**2*(5*cos(8*a+.7*t)+2*sin(14*a-2*t))
        return (427+offset+s*radius*sin(a),y,(66+49*t+d)*cos(a)+10*sin(pi*t))
    return (427+offset+s*r*sin(a),477+t*(148+40*cos(a)**2),(66+49*t+d)*cos(a))
for s in [-1,1]:
    vs=[]
    fs=[]
    def angle(t,u):
        return (.02+.407*t)*(1-u)+(pi-.086*t)*u
    for k in range(33):
        t=k/32
        for j in range(81):
            a=angle(t,j/80)
            vs.append(point(*coat(s,t,a)))
            q=len(vs)-1
            if j*k:
                corners=(q-82,q-1,q,q-81)
                fs.append(corners if s>0 else corners[::-1])
    item=mesh('Wrap',cream,vs,fs)
    if sculpt:
        item.data.materials.append(gold)
        for poly in item.data.polygons:
            k,j=divmod(poly.index,80)
            if k>=30 or j in (0,79):poly.material_index=1
    mod=item.modifiers.new('Turn in','SOLIDIFY')
    mod.thickness=4/scale
    mod.offset=-1
    bevel=item.modifiers.new('Stitch','BEVEL')
    bevel.width=1.35/scale
    bevel.segments=3
    for t,r in ([(.998,2.1),(.9375,1.2)] if sculpt else [(.985,5.3),(.944,1)]):
        line('Hem',gold,[coat(s,t,angle(t,j/48),.5) for j in range(49)],r,steps=2)
    for u in [0,1]:
        line('Roll',gold,[coat(s,t,angle(t,u),.5) for t in np.linspace(0,1,21)],5 if not u else 3.2,steps=2)
    for f in [1,-1]:
        for motif in [[(0,1),(-10,2),(-14,-5),(-8,-10),(2,-9),(7,-2),(3,6),(-9,8),(-20,3),
                   (-23,-7),(-18,-16),(-5,-21),(7,-19),(17,-12),(21,-1),(30,4),(41,2),(33,10),(18,11),(9,8)],
                   [(0,8),(-10,14),(-25,14),(-36,9),(-30,6),(-26,1),(-20,0)]]:
            curve=[]
            for dx,dy in motif:
                a=.74+.0085*dx
                curve.append(coat(s,.83+dy/170,a if f>0 else pi-a,1.8))
            line('Cloud',gold,curve,2.6)
path=[]
for a in np.arange(80)*pi/40:
    h=7+22*(1-cos(a))-13*sin(a)
    for j in range(24):
        phi=j*pi/12
        y=477+h+10*cos(phi)
        t=max(0,(y-477)/(148+40*cos(a)**2))
        _,_,z=coat(1,t,a)
        radius=3.3+4*sin(phi)
        x=427+(21-10*t)*max(0,cos(a))**2-11*t*sin(a)**2+sin(a)*(66+103*t**1.45+3*t*cos(9*a+t)+radius)
        if refine:
            x,_,z=coat(1 if a<=pi else -1,t,min(a,2*pi-a),radius)
            z-=radius*cos(a)
        path.append(point(x,y,z+radius*cos(a)))
shell('Braid',silk,[path[i:i+24] for i in range(0,len(path),24)],loop=True,reverse=True)
part('06 Jade ornament')
for j in range(4):
    a=j*pi/2
    x,y=427+14*cos(a),459+14*sin(a)
    ball('Setting',gold,x,y,77,13,13,9)
    ball('Petal',jade,x,y,82,11,11,8)
    if refine:
        line('Filigree',gold,[(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z) for u,v,z in
            [(-6,3,88),(1,6,89),(6,3,89),(6,-2,89),(2,-4,90),(0,-1,90)]],1.55,n=10,steps=2)
ball('Hub',gold,427,459,90,10,10,6)
ball('Gem',jade,427,459,94,7,7,5)
line('Thread',gold,[(427,479,80),(427,495,87),(427,520,99)],3)
for y,z,mat,r in [(487,85,gold,6),(501,93,jade,10),(513,99,gold,10)]:
    ball('Bead',mat,427,y,z,r,r,r)
loft('Tassel',gold,[(513,427,99,10,9),(533,427,104,13,10),(572,427,115,23,16)],80,1,
     distort=lambda x,y,z,a:(x+1.15*sin(a)*cos(26*a),y+sin(7*a),z+1.2*cos(a)*cos(26*a)))
for obj in group.objects:
    obj.location.x+=21/scale
    obj.location.y+=(3 if obj.name.startswith('Tassel') else 5)/scale

part('07 Collar')
loft('Lining',silk,[(342,427,0,61,55),(355,427,0,70,62),(376,427,0,67,59)],bevel=4)
for j in [-1,1]:
    rows=[]
    for a in np.arange(24)*pi/12:
        rows.append((427+69*sin(a),361+10*j+9*sin(2*a+j*.84),65*cos(a)+(24*max(0,-cos(a))-4*max(0,cos(a)) if refine else 0),15,15))
    stroke('Scarf',silk,rows,(0,0,1),24,4,loop=True)
# A double-curved silk surface retains thickness as it turns edge on.
def ribbon(name,controls):
    if sculpt:
        controls=controls[:2]+([
            (291,365,-116,21,20,-7,5),(216,333,-138,26,27,-10,10),
            (161,337,-155,25,33,7,12),(121,356,-174,15,39,21,10),
            (105,377,-197,5,40,26,5),(111,396,-217,-5,39,27,3),
            (129,408,-237,-14,35,25,1)] if name=='Upper' else [
            (277,402,-121,24,23,15,5),(211,444,-150,48,27,24,5),
            (160,449,-165,34,36,26,10),(125,460,-184,17,39,28,8),
            (112,478,-206,4,38,27,3),(118,495,-225,-6,34,24,2),
            (133,505,-239,-14,29,21,1)])
    if 'r6' in args and not hero_pose:
        # Flow sideways behind the shoulder, then curl toward the elbow plane.
        depths=([-63,-71,-76,-53,-28,-19,-20,-28,-44] if name=='Upper'
            else [-64,-75,-78,-58,-32,-20,-21,-30,-45])
        controls=[(x,y,d,yw,zw*.57,dx,dy) for (x,y,_,yw,zw,dx,dy),d in zip(controls,depths,strict=True)]
    rings=[]
    samples=spline(controls,8)
    for i,(x,y,z,yw,zw,dx,dy) in enumerate(samples):
        if sculpt:
            tangent=Vector(samples[min(i+1,len(samples)-1),:3]-samples[max(0,i-1),:3])
            normal=Vector((dx,yw,zw)).cross(tangent).normalized()
        ring=[]
        for j in range(40):
            a=j*pi/20
            v=sin(a)
            k=cos(a)
            root_offset=18*max(0,(x-345)/63) if refine else 0
            if sculpt:
                p=Vector((x,y,z+root_offset))+Vector((dx,yw,zw))*v+normal*(4.5*k-5*v*v)
                ring.append(point(*p))
                continue
            ring.append(point(x+dx*v,y+yw*v+dy*v*v-4.7*k*zw/37,z+root_offset+zw*v+4.7*k*yw/37+9*v*v))
        rings.append(ring)
    return shell(name,silk,rings,1.4,reverse=True)
ribbon('Upper',[(407,352,-63,12,7,2,0),(345,371,-91,16,14,-6,0),(291,354,-120,22,21,-9,7),
    (218,331,-150,24,28,-16,10),(158,338,-177,19,35,-23,16),(106,359,-199,8,43,-21,11),
    (86,392,-205,-13,39,-11,6),(90,409,-205,-11,32,-8,1)])
ribbon('Lower',[(408,358,-64,10,9,2,0),(343,384,-100,18,11,0,0),(280,401,-128,25,20,18,6),
    (216,432,-158,43,21,24,8),(162,467,-193,46,29,23,11),(115,475,-205,24,40,7,8),
    (92,489,-210,-10,33,-8,8),(96,508,-217,-9,26,-8,2)])

part('08 Arms')
for s in [-1,1]:
    def arm(name,mat,rows):
        return stroke(name,mat,[(427+s*x,y,z,r,r) for x,y,z,r in rows],n=36,steps=3)
    if refine:
        arm('Sleeve',cream,[(62,378,0,20),(73,389,0,29),(91,409,0,27),(103,423,1,34),
            (109,431,2,33),(115,441,2,35),(119,447,2,29)])
    else:
        arm('Sleeve',cream,[(61,380,0,23),(76,388,0,31),(96,417,0,28),(110,426,1,33),
            (113,435,2,33),(117,443,2,34),(120,447,2,29)])
    arm('Bracer',leather,[(113,440,3,29),(122,457,4,29),(134,478,7,24),(143,499,10,23)])
    for x,y,z,r in [(117,446,3,33),(122,455,5,30),(141,489,9,26),(144,498,10,27)]:
        arm('Welt',gold,[(x-2,y-3,z,r-2),(x,y,z,r),(x+2,y+3,z,r-2)])
    line('Bracer scroll',gold,[(427+s*x,y,z) for x,y,z in [(148,470,21),(145,461,25),(135,459,32),
        (129,465,33),(132,470,33),(139,469,32),(137,479,32),(123,483,29),(117,479,26)]],3.1)
    if tailored:
        line('Bracer reverse',gold,[(427+s*x,y,z) for x,y,z in [(147,475,-15),(148,465,-16),
            (140,459,-22),(132,463,-22),(132,469,-20),(138,469,-21),(138,478,-18),
            (130,481,-17),(122,477,-16)]],3,n=10,steps=3)
    arm('Wrist',skin,[(144,495,10,17),(152,513,11,16),(165,533,12,18)])
    ball('Palm',skin,427+s*165,531,11,18,23,19)
    for j,h in enumerate([21,27,25,19]):
        z=25-j*9
        dx=(j-1.5)*5
        arm('Finger',skin,[(165+dx*.6,530,z,5),(174+dx,541,z,6.4),(174+dx,538+h,z,5.7),
            (171+dx,543+h,z+1,4.8),(168+dx,545+h,z+1,.6)])
    arm('Thumb',skin,[(157,517,20,6),(149,526,26,7),(145,537,26,6.2),(146,543,25,4.7),(148,545,24,.4)])
for obj in group.objects:
    for v in obj.data.vertices:
        y=829-(obj.location.z+v.co.z*obj.scale.z)*scale
        v.co.y+=min(26,max(0,(y-378)*.21))/scale/obj.scale.y
part('09 Legs')
for s in (-1,1):
    def shoe(name,mat,rows,bevel=0,steps=1):
        def turn(x,y,z,a):
            if sculpt and name=='Trousers':
                fold=exp(-((y-675)/14)**2)*(2.2*cos(11*a+y*.09)+1.7*sin(7*a-y*.12))
                x+=fold*sin(a)
                z+=fold*cos(a)
            if sculpt and y>796:
                y-=5*exp(-((z-10)/20)**2)*min(1,(y-796)/23)
            return x+s*z*.28,y,z-(x-427-s*78)*s*.28
        return loft(name,mat,[(y,427+s*x,z,w,h) for y,x,z,w,h in rows],48,bevel,steps,turn)
    shoe('Trousers',pants,[(555,45,1,41,42),(607,54,0,48,51),(663,65,0,49,49),
        (684,69,0,40,44),(698,71,0,35,36)],steps=4)
    shoe('Turnover',cream,[(685,68,1,33,37),(690,70,1,41,43),(704,72,0,43,42),
        (714,73,1,37,37),(718,73,1,31,32)],steps=4)
    if sculpt:
        shoe('Boot',leather,[(712,72,1,33,33),(727,74,0,33,33),(759,79,0,28,29),
            (767,80,3,29,33),(774,81,9,30,40),(781,82,21,32,52),
            (790,84,27,34,58),(799,85,30,35,62),(809,85,30,35,64),(818,85,30,35,64)],steps=3)
    else:shoe('Boot',leather,[(712,72,1,33,33),(727,74,0,33,33),(759,79,0,28,29),
        (777,81,5,29,36),(784,82,16,32,47),(792,84,28,34,60),
        (805,85,30,35,64),(818,85,30,35,64)],steps=4)
    for y,x,z,w,h in [(720,73,0,36,36),(817,85,30,36,65)]:
        shoe('Edge',gold,[(y-5,x,z,w-2,h-2),(y-3,x,z,w,h),(y+4,x,z,w,h),
            (y+6,x,z,w-1,h-1)],1.3)
    shoe('Outsole',pants,[(822,85,30,35,64),(829,85,30,34,63)],2)
    def bootline(pts,r):
        line('Boot piping',gold,[(427+s*(x+z*.28),y,z-(x-78)*.28) for x,y,z in pts],r)
    for k in [1,-1]:
        bootline([(77,742,32),(78+k*10,731,31),(78+k*22,723,23),(78+k*29,722,13)],3.5)
        if sculpt:
            bootline([(80,764,34),(80+k*16,767,32),(81+k*27,774,25),
                (82+k*32,785,16),(83+k*32,788,5),(84+k*27,784,-9),(84+k*17,778,-23),(84,776,-31)],3.6)
        else:bootline([(81,770,33),(81+k*18,775,32),(83+k*31,787,24),(85+k*35,806,19),(85+k*34,816,18)],4)
    bootline([(114,784,10),(116,787,-6),(111,781,-16),(108,772,-12),
        (110,767,-4),(111,769,4),(111,776,1)],3.6)
    if refine:
        bootline([(77,738,32),(77,751,32),(80,767,34)],3)
        for k in [-1,1]:
            bootline([(77,747,34),(77+k*8,741,33),(77+k*13,742,31),(77+k*14,747,30),(77+k*10,749,32)],2.2)
for obj in group.objects:
    for v in obj.data.vertices:
        y=829-v.co.z*scale
        v.co.y+=min(18,max(0,(y-559)*.132))/scale
        v.co.x-=min(10,max(0,(y-559)*.082))/scale
