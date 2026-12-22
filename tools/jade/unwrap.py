from pathlib import Path
exec(Path('tools/jade/volume.py').read_text('utf8'))
exec(Path('tools/jade/sides.py').read_text('utf8'))
exec(Path('tools/jade/contour.py').read_text('utf8'))
parts=[p for p in parts if p[0] not in ('Coat','Hem','Lapels')]
# Front and back UV charts share the local cross-section parameterization.
size=2048
atlas=np.zeros((size,size,4),np.float32)
atlas[:,:,3]=1
surface=np.full(art.shape[:2],-999.)
charts=[]
left=top=row=4
def geometry(rows,across,t,u):
    a,b,d,r=profile(rows,t)
    v=(a+b)/2+(b-a)/2*np.sin(u)
    return (t,v,d+r*np.cos(u)) if across else (v,t,d+r*np.cos(u))
def pixels(x,y):
    return np.clip(np.rint(y).astype(int),0,art.shape[0]-1),np.clip(np.rint(x).astype(int),0,art.shape[1]-1)
for name,base,rows,across,back in parts:
    x0,x1=rows[:,1].min(),rows[:,2].max()
    y0,y1=rows[0,0],rows[-1,0]
    if across:x0,x1,y0,y1=y0,y1,x0,x1
    w=int(x1-x0+9)
    h=int(y1-y0+9)
    if left+2*w+4>=size:
        left=4
        top+=row+6
        row=0
    assert top+h<size,(top,h)
    row=max(row,h)
    x,y=np.meshgrid(x0-4+np.arange(w),y0-4+np.arange(h))
    t,v=(x,y) if across else (y,x)
    a,c,d,r=profile(rows,t)
    ratio=(2*v-a-c)/(c-a)
    inside=(abs(ratio)<=1)&(t>=rows[0,0])&(t<=rows[-1,0])
    z=skin_surface(name,x,y,d+r*np.sqrt(np.clip(1-ratio**2,0,1)),np.arcsin(np.clip(ratio,-1,1)),t,r)
    np.maximum.at(surface,pixels(x[inside],y[inside]),z[inside])
    charts.append((left,top,x,y,z,ratio,inside))
    left+=2*w+6
top+=row+8
left=4
row=0
mat=b.data.materials.new('Jade')
mat.use_nodes=True
nodes=mat.node_tree.nodes
image=b.data.images.new('JadeWeave',width=size,height=size,alpha=False)
tex=nodes.new('ShaderNodeTexImage')
tex.image=image
shader=nodes['Principled BSDF']
mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.52
left_axis,top_axis=left,top
for (name,base,rows,across,back),(left,top,x,y,z,u,near) in zip(parts,charts):
    h,w=x.shape
    j,i=pixels(x,y)
    lit=(z>=surface[j,i]-3)&near
    albedo=art[j,i]
    red,green,blue=albedo.transpose(2,0,1)
    # Reject contaminated background at contour boundaries only.
    edge=near.copy()
    for k in [-2,2]:
        for ax in [0,1]:edge&=np.roll(near,k,axis=ax)
    if name not in ('Blade','Buckle','Knot','Collar','Scarf','Streamer','Belt','Tunic','Coat'):
        lit&=(red+.008>=green)|(blue>green)
    if name in ('Scarf','Streamer'):
        lit&=(blue>red*.7)&(green>red*.7)&(blue>green*.57)
    if name in ('Hair','Ponytail','Wisp','Curl','Temple','Bangs','Fringe'):
        lit&=(red+.013>=green)|(blue>green)
    if name in ('Hair','Ponytail','Wisp','Curl','Temple','Bangs','Fringe'):
        lit&=(red>=green*.95)&((red<.65)|(green<.6)|(red>green*1.12))
    if name in ('Tunic','Coat','Hem','Lapels'):
        lit&=(red>=green*.97)|(blue>green*.75)
    palette=np.broadcast_to(base,albedo.shape).copy()
    if name=='Hair':
        yy=np.interp(y,[239,280,340,425],[104,140,220,339])
        xx=1383+np.clip(u,-1,1)*np.interp(y,[239,280,340,425],[12,100,120,53])
        palette=rear[yy.astype(int),xx.astype(int)]
    colors=np.where(lit[:,:,None],albedo,palette)
    seen=lit.copy()
    for step in [1,1,1,1,1,1,2,3,5]:
        acc=np.zeros_like(colors)
        count=np.zeros_like(x)
        for ax in [0,1]:
            for k in [-step,step]:
                valid=np.roll(seen,k,axis=ax)
                acc+=np.roll(colors,k,axis=ax)*valid[:,:,None]
                count+=valid
        fill=(~seen)&(count>0)
        colors[fill]=acc[fill]/count[fill,None]
        seen=seen|fill
    # Keep occluded parts clean when the viewing angle reveals them.
    depth=np.sqrt(np.clip(1-u*u,0,1))[:,:,None]

    lateral_fill=lateral(name,base,rows,across,x if across else y,depth[:,:,0]*.5,-1)
    if name in ('Hair','Ponytail','Bangs','Fringe','Curl','Wisp','Temple','TieBase','SideLockFar','LowerCurl','Coat','Lapels','Tunic','Hem','GuardNear','GuardFar','Face','HandNear','HandFar','PantsNear','PantsFar','SleeveNear','SleeveFar','Collar','Scarf','Streamer'):
        weight=lit.astype(float)
        for _ in range(5):
            weight=(weight*4+sum(np.roll(weight,k,axis=ax) for ax in (0,1) for k in [-1,1]))/8
        weight=np.clip(weight*3.6,0,1)[:,:,None]
        colors=weight*colors+(1-weight)*lateral_fill
    reverse=colors*(.94-.12*depth)
    if name in ('Face','Neck','HandNear','HandFar'):
        reverse=palette*(.73+.2*depth)
    if back:
        a,c,r=[np.interp(y,np.array(back)[:,0],col) for col in np.array(back).T[1:]]
        reverse=rear[a.astype(int),(c-r*np.clip(u,-1,1)*.92).astype(int)]
    if name in ('TieBase','SideLockFar','Coat','Lapels','Belt','SleeveNear','SleeveFar','GuardFar','GuardNear','PantsNear','PantsFar','HandNear','HandFar','Neck','Face'):
        reverse=lateral(name,base,rows,across,x if across else y,np.clip(u*.5+.5,0,1),1)
    if name in ('PantsNear','PantsFar'):
        reverse=np.broadcast_to(np.array([.315,.217,.158]),reverse.shape)
    if name=='Ponytail':
        rx=np.interp(x,[231,300,365,425,484],[1672,1631,1553,1480,1419])
        ry=np.interp(x,[231,300,365,425,484],[209,197,154,93,78])+np.clip(u,-1,1)*np.interp(x,[231,300,365,425,484],[7,45,73,64,18])
        reverse=rear[ry.astype(int),rx.astype(int)]
    if name.startswith('Boot'):
        ry=np.interp(y,[645,679,729,753],[689,736,809,826])
        rx=(1452 if name=='BootNear' else 1304)-np.clip(u,-1,1)*38
        reverse=rear[ry.astype(int),rx.astype(int)]
    if name.startswith('Boot'):
        reverse=np.where((reverse[:,:,2]>reverse[:,:,0]*.74)[:,:,None],colors,reverse)
    if name in ('Ponytail','Hair','Fringe','Bangs','Wisp','Temple'):
        reverse=np.where((reverse[:,:,2]>reverse[:,:,0]*.88)[:,:,None],np.broadcast_to(base,reverse.shape),reverse)
    if name in ('SleeveNear','SleeveFar','Coat','Hem','Lapels','Tunic'):
        bad=(green>red*1.1)&(blue<green*.6)
        colors[bad]=palette[bad]
    if name in ('Hair','Ponytail','Wisp','Curl','LowerCurl','Temple','Bangs','Fringe'):
        reverse=np.maximum(reverse,[.145,.082,.067])
    if name in ('Coat','Hem','Lapels','Tunic'):
        # One continuous wrap along the flanks, independent of overlapping panels.
        tint=rear[np.interp(y,[440,490,535,559,620,665],[382,429,483,514,592,639]).astype(int),
                  (1413+17*np.clip(u,-1,1)).astype(int)]
        flank=np.clip((abs(u)-.74)*5,0,1)[:,:,None]
        if name in ('Coat','Lapels'):
            reverse=tint
        colors=colors*(1-flank*(~lit)[:,:,None])+tint*flank*(~lit)[:,:,None]
    if name=='Belt':
        colors=np.where(lit[:,:,None],colors,reverse)
    mix=np.clip(depth*3.6,0,1)
    atlas[top:top+h,left:left+w,:3]=colors
    atlas[top:top+h,left+w:left+2*w,:3]=reverse*mix+colors*(1-mix)
    n=56 if w>120 else (24 if name in ('TieBase','SideLockFar','EarNear','EarFar','Grip','Tassel') else 32)
    steps=np.unique(np.r_[rows[:,0],np.linspace(*rows[[0,-1],0],max(5,h//7))])
    if name=='Face':
        steps=np.unique(np.r_[steps[steps<349],np.arange(349,417,2.5),steps[steps>=417]])
    if name.startswith('Hand'):
        n=40
        steps=np.linspace(rows[0,0],rows[-1,0],21)
    ts,us=np.meshgrid(steps,np.linspace(-np.pi/2,np.pi*1.5,n,endpoint=False),indexing='ij')
    X,Y,Z=geometry(rows,across,ts,us)
    if name=='Blade':
        # Flat facets, with the ridge sitting just right of the centreline.
        a,c,d,r=profile(rows,ts)
        span=(np.sin(us)+1)*.5
        Z=d+np.sign(np.cos(us))*r*np.interp(span,[0,.18,.58,.88,1],[0,.36,1,.45,0])
    if name not in ('Face','HandNear','HandFar'):
        Z=skin_surface(name,X,Y,Z,us,ts,profile(rows,ts)[3])
    # Relax abrupt changes in section curvature along the limb. Retain the
    # terminal rings, the UV lattice and all sharp decorative parts.
    if name.startswith(('Hand','Guard','Sleeve','Ear','Boot','Pants')) or name in ('Hair','Tunic','Collar','Face','Bangs','Fringe','Temple','Scarf','Streamer'):
        strength=.14 if name in ('Face','Hair','BootNear','BootFar') else .23
        for axis in (X,Y,Z):
            for iteration in range(3):
                axis[1:-1]+=strength*(axis[:-2]+axis[2:]-2*axis[1:-1])
    if name in ('Face','HandNear','HandFar'):
        Z=skin_surface(name,X,Y,Z,us,ts,profile(rows,ts)[3])
    chartY=Y
    if name in ('Belt','Collar'):
        Y=Y+(20/113)*np.minimum(0,Z-30)*(.56 if name=='Belt' else .8)
    if name.startswith('Boot'):
        end=rows[-1,0]
        # Flat outsole, rounding up towards the ankle. Project its rings
        # before baking, so the visible heel samples the correct leather.
        blend=np.clip(1-(end-Y)/27,0,1)
        Y=Y+blend*(20/113)*(Z-(105 if name=='BootNear' else -8))
    vs=np.stack([X-470,-Z,753-Y],axis=-1).reshape(-1,3)/2.412
    center=vs.mean(axis=0)
    if name in ('Scarf','Streamer','Ponytail'):center=vs[-n:].mean(axis=0)
    fs=[]
    uv=[]
    split=round(n*.10)
    arc=2*np.pi*split/n
    side_w=int(rows[:,4].max()*1.35)+14
    side_h=int(rows[-1,0]-rows[0,0])+9
    if left_axis+2*side_w>=size:
        left_axis=4
        top_axis+=row+6
        row=0
    assert top_axis+side_h<size,(top_axis,side_h)
    row=max(row,side_h)
    along=np.clip(np.arange(side_h)-4,0,rows[-1,0]-rows[0,0])+rows[0,0]
    T,F=np.meshgrid(along,np.clip((np.arange(side_w)-4)/(side_w-9),0,1),indexing='ij')
    for idx,sign in enumerate([-1,1]):
        sx,sy,sz=geometry(rows,across,T,sign*(np.pi/2-arc+2*arc*F))
        jj=np.clip(np.rint(sy-y[0,0]).astype(int),0,h-1)
        ii=np.clip(np.rint(sx-x[0,0]).astype(int),0,w-1)
        edge_colors=np.where((F<.5)[:,:,None],colors[jj,ii],reverse[jj,ii])
        fade=(np.clip((F-.32)*4.9,0,1)*np.clip((1-F)*5,0,1))[:,:,None]
        fade=fade*fade*(3-2*fade)
        strip=lateral(name,base,rows,across,T,F,sign)
        if name in ('Blade','Hilt','Grip','Tassel','Buckle'):
            strip=edge_colors
        start=left_axis+idx*side_w
        atlas[top_axis:top_axis+side_h,start:start+side_w,:3]=strip*fade+edge_colors*(1-fade)
    def point(k,j,rear_side=False,side=None):
        if side is not None:
            f=.5+(j-n/2)/(split*2) if side else .5-((j+n/2)%n-n/2)/(split*2)
            return ((left_axis+side*side_w+4.5+f*(side_w-9))/size,1-(top_axis+4.5+steps[k]-steps[0])/size)
        xi=X[k,j%n]-x[0,0]-.5
        yi=chartY[k,j%n]-y[0,0]-.5
        return ((left+.5+xi+w*int(rear_side))/size,1-(top+.5+yi)/size)
    for k in range(len(steps)-1):
        for j in range(n):
            ring=[(k,j),(k+1,j),(k+1,j+1),(k,j+1)]
            if across:ring.reverse()
            fs.append([a*n+l%n for a,l in ring])
            edge=0 if j<split or j>=n-split else (1 if n//2-split<=j<n//2+split else None)
            uv.extend(point(a,l,j>=n//2,edge) for a,l in ring)
    left_axis+=2*side_w+6
    for k in (0,len(steps)-1):
        ids=list(range(n))
        if (k==0)!=across:ids.reverse()
        fs.append([k*n+j for j in ids])
        # A planar cut perpendicular to the chart has zero projected area.
        # Sample a local patch instead of collapsing every cap UV to a line.
        for j in ids:
            du,dv=np.sin(us[k,j]),np.cos(us[k,j])
            uv.append(((left_axis-1.5-side_w*.52+du*3)/size,1-(top_axis+side_h*.5+dv*3)/size))
    mesh=b.data.meshes.new(name)
    mesh.from_pydata((vs-center).tolist(),[],fs)
    mesh.uv_layers.new().data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    mesh.materials.append(mat)
    for poly in mesh.polygons:poly.use_smooth=name!='Blade'
    for poly in mesh.polygons[-2:]:poly.use_smooth=False
    ob=b.data.objects.new(name,mesh)
    ob.location=center
    b.context.scene.collection.objects.link(ob)
exec(Path('tools/jade/robe.py').read_text('utf8'))
exec(Path('tools/jade/visibility.py').read_text('utf8'))
exec(Path('tools/jade/lids.py').read_text('utf8'))
exec(Path('tools/jade/ground.py').read_text('utf8'))
exec(Path('tools/jade/bind.py').read_text('utf8'))
image.pixels.foreach_set(atlas[::-1].copy().ravel())
image.filepath_raw=out+'jade_weave.png'
image.file_format='PNG'
image.save()
image.pack()
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_location=(0,0,120)
        sp.region_3d.view_distance=380
        sp.region_3d.view_rotation=(.7071,.7071,0,0)
        sp.region_3d.view_perspective='ORTHO'
        sp.shading.color_type='TEXTURE'
        sp.overlay.show_overlays=False
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=out+'jade.blend')
b.ops.export_scene.gltf(filepath=out+'jade.glb',export_format='GLB',export_animation_mode='SCENE',export_anim_slide_to_zero=True)
