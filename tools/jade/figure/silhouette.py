# Keep the same geometry across all orthographic views. The reference sheets
# disagree on scarf length, so split the discrepancy between the two outlines.
b.context.view_layer.update()
for ob in list(scene.objects):
    section=int(ob.users_collection[0].name[:2])
    if section not in (2,3,4,5,7,8):continue
    mw=ob.matrix_world.copy()
    inv=mw.inverted()
    for v in ob.data.vertices:
        p=mw@v.co
        x,d,y=p.x*scale,-p.y*scale,829-p.z*scale
        if section==2:
            x*=1-.106*exp(-((y-134)/61)**2)
            d-=15*exp(-((y-106)/36)**2)*min(1,max(0,d/60))
            y+=16*exp(-((y-83)/39)**2)
            x-=12*exp(-((y-279)/37)**2)*min(1,max(0,(x-72)/35))
            if ob.name.startswith('Lock'):
                x-=7*exp(-((y-273)/24)**2)*min(1,max(0,-x/115))
        elif section==3 and ob.name.startswith('Lock'):
            x-=14*exp(-((y-50)/39)**2)*min(1,max(0,(-d-90)/40))
        elif section==4:
            x*=1-.118*exp(-((y-385)/40)**2)
            d+=17*exp(-((y-393)/61)**2)*min(1,max(0,-d/40))
        elif section==5:
            d+=9*exp(-((y-508)/51)**2)*min(1,max(0,-d/40))
        elif section==7:
            if ob.name in ('Upper','Lower'):
                f=min(1,max(0,(-x-145)/150))
                x+=f*(10-8*exp(-((y-314)/36)**2))
                y+=f*(2 if ob.name=='Upper' else 6)
            else:
                x*=.91
        elif section==8:
            x*=1-.183*exp(-((y-389)/58)**2)
            d+=8*exp(-((y-409)/34)**2)
            y+=3*min(1,max(0,(y-508)/60))
        v.co=inv@point(427+x,y,d)
