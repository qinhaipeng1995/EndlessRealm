"""Sleeves, hip and knee loops for a closed removable cloth foundation."""
def shell(name,rows,material,group=spare,n=32):
    # Center, two local cross-section radii and influence set at each section.
    verts,faces,rowskin = [],[],[]
    for i,(center,u,v,influences) in enumerate(rows):
        p = V(center)
        for j in range(n):
            a = j*2*pi/n
            verts.append(p + V(u)*cos(a) + V(v)*sin(a))
            rowskin.append(influences)
            if i:
                a0,a1 = n*i+j,n*i+(j+1)%n
                faces.append((a0-n,a1-n,a1,a0))
    faces.extend((tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))))
    o = mesh(name,verts,faces,material,group)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    set_weights(o,rowskin)
    bind(o)
    return o

def trunk(name,sections,mat):
    rows = []
    for z,rx,ry in sections:
        w = blend('Root','Chest',ease((z+.164)/.119))
        if z>.145: w = blend('Chest','Head',ease((z-.145)/.075))
        rows.append(((cx,cy,z),(rx,0,0),(0,ry,0),w))
    return shell(name,rows,mat,n=48)

trunk('UnderTunic',[(.202,.084,.084),(.17,.099,.097),(.145,.106,.104),
    (.11,.12,.118),(.082,.15,.126),(.058,.18,.129),(.024,.184,.133),
    (-.02,.17,.128),(-.055,.159,.12),(-.103,.146,.115),(-.147,.14,.11),
    (-.20,.176,.148),(-.256,.217,.165),(-.30,.243,.179)],cotton)
trunk('Collar',[(.174,.107,.108),(.162,.12,.12),(.126,.127,.127),(.112,.124,.125),
    (.097,.141,.129),(.082,.153,.132)],linen)
trunk('Sash', [(-.104,.149,.119),(-.112,.152,.12),(-.144,.148,.117),
    (-.177,.159,.123),(-.182,.16,.123)],linen)
trunk('Hem', [(-.28,.239,.178),(-.295,.248,.182),(-.31,.253,.184)],linen)
trunk('Waist', [(-.229,.147,.121),(-.28,.192,.141),(-.31,.203,.137),
    (-.355,.198,.128),(-.393,.181,.113),(-.418,.139,.096)],twill)
for side,sign in [('L',1),('R',-1)]:
    upper,fore = 'Arm.'+side,'Elbow.'+side
    rows = []
    for d,z,r in [(.102,.054,.059),(.149,.039,.075),(.176,.020,.077),(.203,-.008,.072),
                   (.231,-.04,.068),(.25,-.07,.068),(.262,-.086,.069),(.27,-.098,.074),
                   (.28,-.111,.078),(.291,-.124,.071),(.297,-.132,.059)]:
        w = blend(upper,fore,ease((.6*(d-.271)-.8*(z+.097)+.05)/.10))
        if d<.19:w=blend('Chest',upper,ease((d-.11)/.08))
        rows.append(((cx+sign*d,cy,z),(.8*sign*r,0,.6*r),(0,r,0),w))
    shell('Sleeve'+side,rows,cotton)
    # Interior at the knee and hip carries continuous loops even when
    # the outer garment has not yet been equipped.
    rows = []
    for d,z,r,ry in [(.078,-.238,.073,.085),(.101,-.29,.092,.102),(.111,-.33,.101,.106),
                   (.124,-.37,.115,.119),(.134,-.40,.121,.122),(.14,-.439,.125,.127),
                   (.144,-.485,.12,.12),(.144,-.52,.114,.112),(.144,-.545,.108,.109),
                   (.144,-.568,.104,.105),(.144,-.59,.094,.099),(.145,-.615,.085,.088),
                   (.149,-.66,.077,.081),(.153,-.68,.069,.072)]:
        hip = ease((-.34-z)/.16)
        knee = ease((-.52-z)/.13)
        w = {'Root':1-hip,'Thigh.'+side:hip*(1-knee),'Shin.'+side:hip*knee}
        rows.append(((cx+sign*d,cy,z),(r,0,0),(0,ry,0),w))
    # The imported pants are open under the belt. Use a continuous cut
    # with a gathered knee and contrasting ankle binding under the tunic.
    gathered = []
    for center,u,v,w in rows:
        z = center[2]
        factor = 1+.35*ease((-.385-z)/.19)-.33*ease((-.565-z)/.07)
        gathered.append((center,(u[0]*factor,0,0),(0,v[1]*factor,0),w))
    leg = shell('Hip'+side,gathered,twill)
    for vertex in leg.data.vertices:
        x,y,z = vertex.co
        fold = sin(vertex.index*2*pi/32*8+z*14)*ease((-.43-z)/.15)*.045
        vertex.co.y += (y-cy)*fold
        vertex.co.x += (x-cx-sign*.144)*fold
    shell('InnerLeg'+side,rows,twill)
    rows = []
    for z,r in [(-.605,.092),(-.625,.112),(-.651,.113),(-.67,.105),(-.68,.088)]:
        rows.append(((cx+.15*sign,cy,z),(r,0,0),(0,r,0),{'Shin.'+side:1}))
    shell('Ankle'+side,rows,linen)
    shell('Binding'+side,rows,cotton)

# Overlap the inside of the cuff and the fleshy base of the palm. Bind the
# first ring to the forearm, then let the remaining rings follow wrist roll.
axis = V((.037,-.098,.019)).normalized()
across = axis.cross(V(Z)).normalized()
rows = []
for length,radius,amount in [(-.029,.044,0),(-.014,.053,.05),(0,.056,.25),
        (.019,.053,.67),(.045,.048,.96),(.071,.052,1),(.095,.053,1)]:
    rows.append((W+axis*length,across*radius,axis.cross(across)*radius,
                 blend('Elbow.L','Palm.L',amount)))
shell('WristL',rows,b.data.materials['Peach'],core)

for o in spare.objects:
    o.hide_render = True
    o.hide_set(True)
