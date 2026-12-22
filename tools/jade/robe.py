# A continuous open wrap with a higher back hem and a turned gold edge.
def wrap(s,t):
    left=0.54*(1-t)-.125*t
    right=.92*(1-t)+.83*t
    angle=left*(1-s)+(right-2*np.pi)*s
    wave=np.cos(10*angle+.68*t)
    hem=np.interp(s,[0,.08,.19,.26,.41,.54,.69,.82,.89,.95,1],
                    [664,651,649,631,645,650,645,638,642,648,663])
    y=524+(hem-524)*t+1.8*wave*t-9*np.maximum(0,-np.cos(angle))*(1-t)**4
    # Width follows the two flared panels independently.
    a=np.interp(y,[524,536,553,579,606,628,664],[448,440,424,400,371,347,349])
    c=np.interp(y,[524,536,553,579,606,628,664],[536,544,557,575,597,593,572])
    x=(a+c)/2+(c-a)/2*np.sin(angle)
    z=1+(48+36*t+wave*4*t)*np.cos(angle)+9*t
    z-=np.maximum(0,-np.cos(angle))*(4+12*t)
    return x,y,z,angle

# One UV strip across the entire panel. The rear reference has a different
# hem length, so register its hem and sash separately.
anchor=size-356
assert top_axis+row+4<anchor or (left_axis<850 and top_axis>anchor)
X0=895
W,H=1120,212
S,T=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H))
X,Y,Z,A=wrap(S,T)
yy,xx=pixels(X,Y)
rgb=art[yy,xx]
rear_width=60+96*T
rear_x=1387-rear_width*np.sin(A)*.96
rear_y=465+T*(194-32*abs(np.sin(A)))
other=rear[rear_y.astype(int),rear_x.astype(int)]
# Smooth the side fabric without projecting either arm or the scenery.
fold=.93+.059*np.cos(10*A+.68*T)+.033*np.cos(17*A)
side=np.array([.985,.925,.861])*fold[:,:,None]
band=np.clip((T-.90)*48,0,1)[:,:,None]
side=side*(1-band)+np.array([.96,.716,.345])*band
sash=np.clip(((.224+.006*np.sin(A))-T)*42,0,1)[:,:,None]
side=side*(1-sash)+sash*np.array([.048,.621,.605])*fold[:,:,None]
front=np.clip((np.cos(A)-.03)*5.4,0,1)
front[(rgb[:,:,1]>rgb[:,:,0]+.045)&(rgb[:,:,2]<rgb[:,:,1]*.73)]=0
front[(X<418)&(Y<581)]=0
front[((Y>568)&(rgb[:,:,1]>rgb[:,:,0]))|((X>545)&(Y>623)&(rgb[:,:,1]>.93*rgb[:,:,0])&(rgb[:,:,2]<.7*rgb[:,:,1]))]=0
front[(Y<608)&(X>511)&(X<551)&(Z<87)&(S>.88)]=0
back=np.clip((-np.cos(A)-.19)*2.35,0,1)
colors=side+(rgb-side)*front[:,:,None]+(other-side)*back[:,:,None]
# Continue sash only across the side seams.
join=(1-np.clip((abs(np.cos(A))-.24)*2.4,0,1))[:,:,None]
clean=side.copy()
sash_line=np.clip((.24-.04*np.sin(A)-T)*45,0,1)[:,:,None]
clean=np.where((T<.35)[:,:,None],clean*(1-sash_line)+np.array([.06,.58,.55])*sash_line*fold[:,:,None],clean)
blend=join*np.clip((.5-T)*9,0,1)[:,:,None]
colors=colors*(1-blend)+blend*clean
atlas[anchor-3:anchor+H+3,X0-3:X0+W+3,:3]=np.pad(colors,((3,3),(3,3),(0,0)),mode='edge')
n,m=80,20
s,t=np.meshgrid(np.linspace(0,1,n+1),np.linspace(0,1,m+1))
x,y,z,a=wrap(s,t)
pts=np.stack([x-470,-z,753-y],axis=-1).reshape(-1,3)/2.412
uv=np.stack([(X0+.5+s*(W-1))/size,1-(anchor+.5+t*(H-1))/size],axis=-1).reshape(-1,2)
faces=[]
for k in range(m):
    for j in range(n):
        i=k*(n+1)+j
        faces.append((i,i+1,i+n+2,i+n+1))
# Fold the free edges inwards to avoid paper-thin silhouettes.
border=list(range(n+1, (m+1)*(n+1), n+1))[::-1]+[0]
border=border[::-1]+list(range(m*(n+1)+1,(m+1)*(n+1)))+[k*(n+1)+n for k in range(m-1,-1,-1)]
inner=pts[border].copy()
inner[:,0]=inner[:,0]*.96
inner[:,1]*=.95
inner[:,2]+=.56
offset=len(pts)
for j in range(len(border)-1):
    faces.append((border[j],border[j+1],offset+j+1,offset+j))
pts=np.vstack([pts,inner])
uv=np.vstack([uv,uv[border]])
# A continuous teal lining behind the front opening hides the back of the
# far panel and still leaves both legs visible below the split.
lining_uv=[]
lining_pts=[]
begin=len(pts)
for k in range(14):
    v=k/13
    for j in range(25):
        a=(j/24-.5)*2.82
        x=486+(41+53*v)*np.sin(a)
        y=531+v*(120-15*abs(np.sin(a)))
        z=(43+23*v)*np.cos(a)-2
        lining_pts.append(((x-470)/2.412,-z/2.412,(753-y)/2.412))
        lining_uv.append(((195+j*3)/size,1-(size-110+k*6)/size))
        if j<24 and k<13:
            q=begin+25*k+j
            faces.append((q,q+25,q+26,q+1))
pts=np.vstack([pts,lining_pts])
uv=np.vstack([uv,lining_uv])
v,u=np.mgrid[:93,:85]
fold=.9+.06*np.cos(.3*u+.02*v)
innerAngle=(np.clip((u-5)/72,0,1)-.5)*2.82
innerV=np.clip((v-6)/78,0,1)
innerX=486+(41+53*innerV)*np.sin(innerAngle)
innerY=531+innerV*(120-15*abs(np.sin(innerAngle)))
innerColor=fold[:,:,None]*np.array([.385,.286,.199])
innerLight=np.clip(1-.4*np.cos(7*innerAngle+innerV*1.2),.6,1.15)
innerColor*=innerLight[:,:,None]
sourceColor=art[innerY.astype(int),innerX.astype(int)]
# Inner facing is jade only at the folded edge of the left flap.
visible=(innerX>503-44*innerV)&(innerX<527+37*innerV)&(innerY>549)
innerColor[visible]=sourceColor[visible]
atlas[size-116:size-23,190:275,:3]=innerColor
mesh=b.data.meshes.new('Coat')
mesh.from_pydata(pts.tolist(),[],faces)
mesh.uv_layers.new().data.foreach_set('uv',np.array([uv[l.vertex_index] for l in mesh.loops],np.float32).ravel())
mesh.materials.append(mat)
for poly in mesh.polygons:poly.use_smooth=True
ob=b.data.objects.new('Coat',mesh)
b.context.scene.collection.objects.link(ob)
