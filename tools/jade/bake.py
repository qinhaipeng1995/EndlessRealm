from pathlib import Path
exec(Path('tools/jade/volume.py').read_text('utf8'))
import math
from mathutils import Vector
# Front and back UV charts share the local cross-section parameterization.
size=2048
atlas=np.zeros((size,size,4),np.float32)
atlas[:,:,3]=1
surface=np.full(art.shape[:2],-999.)
charts=[]
left=top=row=4
def geometry(rows,across,t,u):
    a,b,d,r=[np.interp(t,rows[:,0],col) for col in rows.T[1:]]
    v=(a+b)/2+(b-a)/2*np.sin(u)
    return (t,v,d+r*np.cos(u)) if across else (v,t,d+r*np.cos(u))
def pixels(x,y):
    return np.clip(np.rint(y).astype(int),0,art.shape[0]-1),np.clip(np.rint(x).astype(int),0,art.shape[1]-1)
for name,base,rows,across,back in parts:
    w=int((rows[:,2]-rows[:,1]).max()*2.2)+6
    h=int(rows[-1,0]-rows[0,0])*2+4
    if left+w+4>=size:
        left=4
        top+=row+6
        row=0
    assert top+h<size,(top,h)
    row=max(row,h)
    t,u=np.meshgrid(np.linspace(*rows[[0,-1],0],h),np.linspace(-np.pi/2,np.pi*1.5,w),indexing='ij')
    x,y,z=geometry(rows,across,t,u)
    near=np.cos(u)>0
    np.maximum.at(surface,pixels(x[near],y[near]),z[near])
    charts.append((left,top,x,y,z,u,near))
    left+=w+6
print('Atlas',top+row)
mat=b.data.materials.new('Jade')
mat.use_nodes=True
nodes=mat.node_tree.nodes
image=b.data.images.new('JadeWeave',width=size,height=size,alpha=False)
tex=nodes.new('ShaderNodeTexImage')
tex.image=image
shader=nodes['Principled BSDF']
mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.52
for (name,base,rows,across,back),(left,top,x,y,z,u,near) in zip(parts,charts):
    h,w=x.shape
    j,i=pixels(x,y)
    lit=(z>=surface[j,i]-5)&near
    albedo=art[j,i]
    # Discard green garden and blue sky texels around the silhouettes.
    red,green,blue=albedo.transpose(2,0,1)
    if name in ('PantsNear','PantsFar','BootNear','BootFar','HandNear','HandFar','EarFar','EarNear'):
        lit&=(red+.025>green)&(red+.05>blue)
    if name in ('Scarf','Streamer','Collar'):
        lit&=(blue>red*.78)&(green>red*.78)
    if name in ('Hair','Ponytail','Wisp','Curl','Temple','Bangs','Fringe'):
        lit&=(red+.012>green)|(blue>green)
    palette=base[None,None,:]**2.2*(.81+.16*abs(np.cos(u))+.09*np.sin(u))[:,:,None]
    if back:
        a,c,r=[np.interp(y,np.array(back)[:,0],col) for col in np.array(back).T[1:]]
        sample=rear[a.astype(int),(c-r*np.sin(u)*.94).astype(int)]
        weight=np.clip(-np.cos(u)*4,0,1)[:,:,None]
        palette=palette*(1-weight)+weight*sample
    if not back and name not in ('Face','Neck'):
        # Use the matching side of each part for continuation around the rim.
        mirror=np.flip(albedo,axis=1)
        valid=np.flip(lit,axis=1)
        palette=np.where(valid[:,:,None],mirror*(.79+.12*np.cos(u)[:,:,None]),palette)
    colors=np.where(lit[:,:,None],albedo,palette)
    # Propagate boundary colours over hidden texels and pad the island gutters.
    for step in [12,8,5,3,2,1,1,1]:
        smooth=sum(np.roll(colors,k,axis=ax) for k in [-step,step] for ax in (0,1))/4
        colors=np.where(lit[:,:,None],colors,.75*smooth+.25*palette)
    atlas[top-2:top+h+2,left-2:left+w+2,:3]=np.pad(colors,((2,2),(2,2),(0,0)),mode='edge')
    n=48 if w>180 else 28
    steps=np.unique(np.r_[rows[:,0],np.linspace(*rows[[0,-1],0],max(4,h//13))])
    ts,us=np.meshgrid(steps,np.linspace(-np.pi/2,np.pi*1.5,n,endpoint=False),indexing='ij')
    X,Y,Z=geometry(rows,across,ts,us)
    vs=np.stack([X-470,-Z,753-Y],axis=-1).reshape(-1,3)/2.412
    center=vs.mean(axis=0)
    if name in ('Scarf','Streamer','Ponytail'):center=vs[-n:].mean(axis=0)
    fs=[]
    uv=[]
    def point(k,j):
        return ((left+.5+j/n*(w-1))/size,1-(top+.5+(steps[k]-steps[0])/(steps[-1]-steps[0])*(h-1))/size)
    for k in range(len(steps)-1):
        for j in range(n):
            ring=[(k,j),(k+1,j),(k+1,j+1),(k,j+1)]
            if across:ring.reverse()
            fs.append([a*n+l%n for a,l in ring])
            uv.extend(point(a,l) for a,l in ring)
    for k in (0,len(steps)-1):
        ids=list(range(n))
        if (k==0)!=across:ids.reverse()
        fs.append([k*n+j for j in ids])
        uv.extend(point(k,j) for j in ids)
    mesh=b.data.meshes.new(name)
    mesh.from_pydata((vs-center).tolist(),[],fs)
    mesh.uv_layers.new().data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    mesh.materials.append(mat)
    for poly in mesh.polygons:poly.use_smooth=True
    for poly in mesh.polygons[-2:]:poly.use_smooth=False
    ob=b.data.objects.new(name,mesh)
    ob.location=center
    b.context.scene.collection.objects.link(ob)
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
b.ops.export_scene.gltf(filepath=out+'jade.glb',export_format='GLB')
