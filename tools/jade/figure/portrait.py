part('01 Portrait')
# Smooth cheek profile, corresponding to the right-facing view centred at x=934.
profiles=spline([(139,1,13,1),(163,54,14,51),(205,88,18,78),(243,98,19,86),
    (267,99,19,89),(290,96,20,89),(305,89,24,82),(318,75,28,71),
    (329,50,35,55),(335,25,43,34),(337,3,48,5)],8)
if head_revision:
    profiles=spline([(139,1,13,1),(163,54,14,51),(205,88,18,78),(243,98,19,86),
        (267,99,20,88),(290,97,21,88),(305,92,24,82),(318,80,27,71),
        (329,58,31,55),(335,31,37,33),(337,3,40,4)],8)
def cheek(x,y):
    w,d,h=[np.interp(y,profiles[:,0],p) for p in profiles.T[1:]]
    return d+h*sqrt(max(0,1-((x-427)/w)**2))
face=loft('Face',skin,[(y,427,d,w,h) for y,w,d,h in profiles],112)
# Warm blush fades over the cheek and nose in local object space.
blush=skin.copy()
blush.name='Blush'
face.data.materials[0]=blush
tints=face.data.color_attributes.new(name='Peach',type='FLOAT_COLOR',domain='POINT')
for i,vtx in enumerate(face.data.vertices):
    dx,ny,z=vtx.co*scale
    y=829-z
    tone=(.72*exp(-((abs(dx)-62)/24)**2-((y-298)/12)**2)+.22*exp(-((y-293)/10)**2-(dx/16)**2))*min(1,max(0,-ny/57))
    tints.data[i].color=tuple(a+(c-a)*tone for a,c in zip(rgb('ffaf79'),rgb('fc6253')))
attr=blush.node_tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='Peach'
blush.node_tree.links.new(attr.outputs['Color'],blush.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
if refine:
    for v in face.data.vertices:
        x,ny,z=v.co*scale
        if ny<0:
            v.co.y-=(5.2*exp(-(x/7.3)**2-((829-z-293)/5.8)**2)+1.55*exp(-(x/5)**2-((829-z-286)/11)**2))/scale
else:ball('Nose',skin,427,293,108,5,4.9,6.5)
mouth=paint('Rosewood','812c23')
stroke('Smile',mouth,[(x,y,cheek(x,y)+.38,r,r) for x,y,r in [(408,308,.25),(413,312,1.2),(425,314.4,1.35),(438,313,1.25),(445,309,.25)]])
iris=paint('Amber','853b11',.31)
honey=paint('Honey','c46a1d',.32)
ear=paint('Ear','f18f65')
for s in (-1,1):
    x=427+s*98
    ball('Ear',skin,x,282,3,20,28,20)
    if head_revision:
        ball('EarShade',ear,x+s*12,282,10,13,18,15)
    else:ball('EarShade',ear,x+s*11,282,11,10,16,13)
    stroke('Helix',skin,[(x+s*p,y,z,r,r) for p,y,z,r in [(7,301,12,2),(18,296,6,5),
        (21,281,0,6),(17,266,7,6),(9,262,18,5),(1,272,21,2)]],(s,0,0))
    # Each pupil is a separate curved patch attached to the convex cheek.
    cx=427+s*(42 if refine else 45)
    cy=275
    def eye(x,y):
        return cheek(x,y)+max(-1,(4.4 if refine else 6.7)*(1-((x-cx)/22)**2-((y-cy)/21)**2))
    def patch(name,mat,mx,my,rx,ry,dz):
        points=[point(mx,my,eye(mx,my)+dz)]
        faces=[]
        for k in range(1,10):
            for j in range(48):
                a=2*pi*j/48
                x=mx+rx*k*cos(a)/9
                y=my-ry*k*sin(a)/9
                points.append(point(x,y,eye(x,y)+dz))
                p=(k-1)*48+1+j
                q=(k-1)*48+1+(j+1)%48
                faces.append((0,p,q) if k==1 else (p-48,p,q,q-48))
        mesh(name,mat,points,faces)
    patch('Sclera',pearl,cx,cy,21,20,0)
    mx=cx-2*s
    patch('Limbus',ink,mx,cy,15.7,19 if hero_pose else 20,.34)
    patch('Iris',iris,mx,cy+1,14,18,.64)
    patch('AmberLight',honey,mx,cy+8,12,10,.93)
    patch('Pupil',ink,mx,cy-2,8.8 if hero_pose else 9.3 if refine else 10.5,12 if hero_pose else 13 if refine else 14,1.22)
    for ox,oy,r in ([(5,-7,2.7),(-7,-3,1.35),(2,11,.65)] if refine else [(5,-7,3.7),(-7,-1,1.6),(2,11,.95)]):
        if head_revision:r*=1.32 if oy<0 else .65
        elif hero_pose:r*=1.22
        ball('Reflection',glint,mx+ox,cy+oy,eye(mx+ox,cy+oy)+1.7,r,r,1.6,20)
    stroke('UpperLid',ink,[(cx+s*off,y,eye(cx+s*off,y)+1.2,r,r) for off,y,r in
        [(-20,270,.5),(-15,260,2.1),(-4,255,3.1),(9,256,3.25),(19,263,2.85),(22,275,1.4),(20,284,.3)]])
    for j in range(1 if head_revision else 2):
        x=cx+s*(15+j*4)
        y=259+j*6
        stroke('Lash',ink,[(x,y,eye(x,y)+1,2,1.8),(x+s*5,y-3,eye(x,y)+1,1.3,1),
            (x+s*7,y-6,eye(x,y),.1,.1)])
    stroke('Brow',dark,[(427+s*x,y,cheek(427+s*x,y)+1.2,w,2 if refine else 3) for x,y,w in
        ([(21,257,1),(23,251,4.6),(40,240,5.9),(54,237,4.6),(64,243,.3)] if refine else
        [(20,251,1),(24,247,5),(41,238,6.5),(54,236,5),(65,242,.4)])])
    for j in range(2):
        x=427+s*(56+j*7)
        if not head_revision:ball('Fleck',pearl,x,299-j,cheek(x,299-j),1.25,1.2,1.25,12)
if refine:
    # Set the eyes deeper while keeping eyelid, cornea and cheek registered.
    for ob in group.objects:
        for v in ob.data.vertices:
            x,ny,z=(ob.location+Vector([v.co[i]*ob.scale[i] for i in range(3)]))*scale
            inset=(6*exp(-((abs(x)-49)/28)**2-((829-z-272)/26)**2)
                +13*exp(-((abs(x)-44)/46)**4-((829-z-266)/40)**4)
                *(1-exp(-(x/16)**2)))*min(1,max(0,-ny/58))
            if head_revision:inset*=.70
            v.co.y+=inset/(scale*ob.scale.y)
part('02 Hair')
ball('Cap',dark,427,208,-23,126,119,104,64)
def lock(rows,mat=hair,guide=(0,1,0)):
    return stroke('Lock',mat,rows,guide,56,6,.046)
if head_revision:run('hairline')
else:
    for s in [-1,1]:
        def layer(rows,mat=hair):
            lock([(427+s*x,y,z,w,h) for x,y,z,w,h in rows],mat,(s,0,0))
        if refine:
            layer([(76,148,32,4,4),(104,171,18,21,16),(119,190,-10,25,17),
                (123,199,-42,23,18),(115,192,-80,16,15),(105,172,-103,1,1)],hair)
            layer([(90,192,53,3,3),(111,207,25,14,13),(124,221,-5,16,15),
                (126,224,-43,14,13),(115,214,-79,10,9),(110,195,-96,.6,.6)],chestnut)
        layer([(19,112,-77,8,7),(61,122,-50,29,20),(93,141,-8,33,19),
            (103,167,37,26,18),(95,179,70,14,12),(82,183,82,2,2)],chestnut)
        layer([(57,122,-81,7,4),(90,149,-62,25,19),(111,179,-20,30,19),
            (113,194,23,22,16),(98,195,64,1,2)])
        layer([(78,188,65,4,5),(101,215,38,19,17),(113,231,2,21,20),
            (128,239,-42,16,13),(142,222,-80,.3,.3)],chestnut)
        layer([(79,213,43,6,4),(94,248,25,13,14),(86,281,32,12,11),(73,304,48,.4,.4)],dark)
        layer([(88,225,22,5,4),(104,254,-9,17,15),(107,263,-53,19,18),
            (111,255,-86,13,14),(127,236,-102,.4,.4)])
        layer([(48,151,-73,8,8),(72,185,-95,29,19),(74,226,-111,28,21),
            (94,257,-123,18,17),(131,253,-142,.5,.5)],chestnut)
        layer([(92,247,-15,5,6),(88,278,-40,17,14),(88,294,-72,19,18),(105,296,-104,9,11),
            (117,280,-127,.4,.4)],hair)
        layer([(49,263,-48,5,5),(61,299,-63,19,17),(76,315,-72,13,13),(91,310,-87,.3,.3)],dark)
        layer([(43,283,-28,6,5),(56,315,-32,15,14),(70,328,-45,.3,.3)],hair)
    for x in ([] if tailored else [-55,-25,9,44]):
        lock([(409+x*.55,115,-68,8,9),(425+x,160,-108,29,21),(425+x,223,-121,28,23),
              (419+x,281,-109,24,17),(426+x,310,-89,15,15),(428+x,333,-70,.4,.4)])
    if tailored:
        run('nape')
    else:lock([(404,107,-78,10,10),(398,172,-118,36,27),(420,222,-142,30,25),
          (451,252,-144,18,15),(462,291,-136,.5,.5)],chestnut)
    # Main curls are drawn from root to pointed tip in three dimensions.
    lock([(470,155,65,8,8),(451,123,68,37,29),(411,117,58,34,30),(367,135,43,34,26),
          (330,175,37,28,24),(304,186,32,18,15),(279,163,27,.4,.4)])
    lock([(466,152,96,7,7),(447,128,104,28,25),(405,145,101,35,28),(363,183,86,30,27),
          (320,203,59,21,17),(288,201,42,10,9),(273,179,33,.4,.4)],chestnut)
    lock([(456,150,86,11,11),(439,177,104,21,21),(421,204,101,21,22),
          (383,224,84,15,15),(349,235,69,10,11),(324,222,58,.5,.5)],dark)
    lock([(466,158,101,3,3),(454,148,114,20,16),(428,164,118,22,22),
          (398,201,100,21,19),(367,225,77,13,13),(340,220,66,.5,.5)],hair)
    lock([(463,160,86,7,8),(477,149,95,22,23),(504,164,91,25,23),
          (521,208,67,23,21),(541,227,49,12,12),(560,218,30,.35,.35)],hair)
    lock([(458,146,79,9,8),(481,132,79,18,18),(516,151,64,21,20),
          (534,184,48,19,18),(550,200,34,12,10),(563,188,17,.3,.3)],chestnut)
    lock([(469,151,101,6,5),(479,168,111,10,9),(494,205,91,11,10),
          (513,234,73,9,9),(533,245,58,5,5),(547,241,49,.3,.3)],dark)
    lock([(437,158,112,4,4),(423,177,126,8,8),(397,199,118,9,8),
          (367,213,97,9,9),(344,211,82,6,5),(329,199,71,.2,.2)],chestnut)
part('03 Ponytail')
if refine:
    lock([(400,65,-102,5,6),(375,47,-135,18,19),(335,59,-168,16,17),
        (329,85,-201,13,14),(321,79,-219,11,12),(325,59,-222,6,7),(339,38,-206,.4,.4)],hair)
lock([(436,85,-73,28,22),(415,56,-104,35,34),(380,50,-142,36,41),
      (340,70,-182,31,33),(299,111,-209,23,25),(238,126,-243,16,14),
      (204,111,-261,12,12),(203,78,-272,.4,.4)],chestnut)
lock([(424,89,-67,24,21),(392,61,-96,36,35),(348,73,-125,32,32),
      (313,115,-158,30,31),(278,165,-195,38,34),(231,181,-235,32,31),
      (185,164,-269,21,23),(150,177,-290,13,14),(135,207,-293,.3,.3)])
lock([(420,91,-69,16,17),(380,79,-83,22,23),(338,106,-114,30,27),
      (291,160,-158,30,30),(240,183,-186,23,23),(187,171,-225,23,22),
      (156,193,-255,16,15),(154,229,-266,11,12),(176,252,-265,.3,.3)],chestnut)
lock([(430,97,-99,15,16),(397,96,-138,31,31),(351,126,-182,38,39),
      (314,191,-202,39,36),(262,221,-223,29,29),(221,224,-236,14,14),(196,201,-245,.2,.2)],dark)
lock([(423,80,-90,13,15),(389,72,-146,29,29),(349,126,-198,30,31),
      (305,183,-236,34,34),(245,208,-259,27,26),(192,194,-277,16,17),
      (164,213,-291,9,10),(168,243,-292,.2,.2)])
lock([(401,72,-110,6,8),(363,48,-129,17,16),(322,74,-169,18,18),
      (284,123,-203,14,12),(248,144,-218,9,8),(216,135,-228,.4,.4)],hair)
lock([(332,169,-171,11,12),(286,225,-205,18,16),(241,251,-229,14,13),
      (210,248,-236,8,7),(198,232,-240,.3,.3)],hair)
if sculpt:
    for ob in list(group.objects):
        b.data.objects.remove(ob,do_unlink=True)
    run('ponytail')
stroke('Band',silk,[(429,109,-57,34,33),(426,99,-68,39,39),(419,82,-83,39,38),(417,78,-88,34,34)],(1,0,0),48)
for x,y,z in [(426,101,-65),(418,81,-84)]:
    stroke('Circlet',gold,[(x,y+2,z+2,41,41),(x,y,z,43,43),(x,y-2,z-2,41,41)],(1,0,0),56,2)
ball('Brooch',gold,422,77,-39,13,11,8)
ball('Stone',jade,422,77,-31,9,8,6)
