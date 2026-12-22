# Orthographic depth in concept pixels. Keep raised forearm and hilt in the
# same coordinate system. The free ends trail behind the shoulder.
def refine(name, rows):
    rows=rows.copy()
    t=rows[:,0]
    def depth(keys,values):
        rows[:,3]=np.interp(t,keys,values)
    if name in ('Ponytail','Curl','Wisp','LowerCurl'):
        depth([230,278,330,380,426,484],[-219,-198,-160,-132,-95,-58])
        rows[:,4]*=1.18
    elif name=='SleeveFar':
        depth([516,529,549,563],[-16,5,41,76])
        rows[:,4]*=1.5
    elif name=='GuardFar':
        depth([550,571,585],[55,96,123])
        rows[:,4]*=1.55
    elif name in ('Blade','Hilt','Grip','HandFar'):
        rows[:,3]+=120
    elif name in ('Scarf','Streamer'):
        depth([215,250,300,335,380,420,460],[-180,-161,-136,-124,-90,-60,-25])
        if name=='Streamer':rows[:,3]-=24
        rows[:,4]*=.72
    elif name=='Hair':
        depth([239,266,296,334,372,403,425],[-8,0,-2,-12,-19,-29,-33])
        rows[:,4]=[6,53,87,104,102,87,63,33,5]
    elif name=='Face':
        # Carry the forehead up beneath the fringe and round into the jaw.
        rows[:,3]=[36,38,36,34,34,33,32,32]
        rows[:,4]=[28,61,69,70,65,54,36,10]
    elif name in ('EarNear','EarFar'):
        rows[:,3]+=6
        rows[:,4]*=1.16
    elif name=='Bangs':
        depth([356,398,440,491,526,546],[43,61,75,82,76,57])
        rows[:,4]*=1.22
    elif name=='Fringe':
        depth([505,526,549,562,586],[85,81,62,46,35])
        rows[:,4]*=1.22
    elif name=='PantsFar':
        depth([549,582,623,649,674],[-7,-7,-13,-33,-38])
        rows[:,4]=[17,28,33,28,27,12]
    elif name=='PantsNear':
        depth([548,607,629,653,680],[3,8,13,26,34])
        rows[:,4]*=.87
    elif name=='SleeveNear':
        depth([448,464,480,498,510,529,539],[9,17,26,36,42,49,55])
    elif name=='GuardNear':
        depth([495,503,519,536,543,553],[39,45,54,65,70,76])
        rows[:,4]=[9,21,24,23,21,17]
    elif name=='HandNear':
        depth([539,548,562,582],[72,77,83,85])
        rows[:,4]=[10,20,23,22,16,5]
    elif name=='Temple':
        rows[:,3]+=3
    elif name=='Collar':
        rows[:,3]-=13
        rows[:,4]=[22,53,61,57,40,10]
    elif name=='BootNear':
        rows[:,3]=[24,32,37,48,62,65,65]
        rows[:,4]=[25,32,28,34,47,47,40]
    elif name=='BootFar':
        rows[:,3]=[-30,-32,-38,-38,-34,-35,-36]
        rows[:,4]=[25,32,27,30,38,34,28]
    elif name=='Buckle':
        rows[:,3]=[59,54,54,57,63,67]
        rows[:,4]=[6,14,19,19,11,6]
    elif name=='Tassel':
        rows[:,3]=[68,74,81,88,88]
        rows[:,4]=[6,10,8,14,4]
    elif name=='Hem':
        rows[:,3]-=1
        rows[:,4]*=1.01
        rows[0,4]=29
        rows[0,3]=0
    elif name=='Coat':
        rows[:,3]+=7
        rows[:,4]*=.76
    elif name=='Tunic':
        rows[:,3]=[0,1,2,3,4,4,4,0,-3]
        rows[:,4]=[48,54,52,47,43,41,37,31,20]
    elif name=='Belt':
        rows[:,3]=[3,4,4,4]
        rows[:,4]=[49,55,54,46]
    return rows

# Monotone cubic interpolation rounds corners without overshooting the
# control curve at extrema such as the crown and the chin.
def profile(rows,t):
    x=rows[:,0]
    k=np.clip(np.searchsorted(x,t)-1,0,len(x)-2)
    width=x[k+1]-x[k]
    a=np.clip((t-x[k])/width,0,1)
    result=[]
    for v in rows.T[1:]:
        slope=np.diff(v)/np.diff(x)
        l,r=slope[:-1],slope[1:]
        d=np.r_[slope[0],np.divide(2*l*r,l+r,out=np.zeros_like(l),where=l*r>0),slope[-1]]
        result.append(v[k]+(v[k+1]-v[k])*a*a*(3-2*a)+width*a*(1-a)*((1-a)*d[k]-a*d[k+1]))
    return result

def skin_surface(name,x,y,z,u,t,r):
    facing=np.maximum(0,np.cos(u))
    if name.startswith('Ear'):
        inner=np.exp(-((y-389)/9)**2-((np.sin(u)+.11)/.45)**2)
        z-=6*inner*facing
    if name=='Face':
        def bump(cx,cy,w,h):return np.exp(-((x-cx)/w)**2-((y-cy)/h)**2)
        z+=facing*(6*bump(495,392,7,7)+3*bump(496,404,24,15)
                   +4*bump(442,394,20,14)+4*bump(531,392,18,15)
                   +3*bump(457,357,20,8)+3*bump(518,356,17,8)
                   -3*bump(454,378,16,12)-3*bump(521,377,15,12))
        for cx,cy,rx in [(455,382,18),(522,379,15)]:
            q=(x-cx)/rx
            v=(y-cy)/16
            radius=q*q+v*v
            arch=cy-23+np.sign(cx-490)*(-5*q)+4*q*q
            z+=facing*(6*np.exp(-1.35*radius)-1.9*np.exp(-((radius-1)/.32)**2)
                       +3*np.exp(-((y-arch)/3.4)**2-q**4))
        lip=y-411+.024*(x-494)**2
        z+=facing*np.exp(-((x-494)/14)**4)*(1.8*np.exp(-((lip-3)/3)**2)-2*np.exp(-(lip/2.2)**2))
    if name=='HandFar':
        # Four bent fingers wrap around the palm, with the thumb crossing them.
        z+=facing*(2.6*np.cos((y-.32*(x-593)-479)*np.pi/5.1)*np.exp(-((x-593)/19)**4)
                   +6*np.exp(-((x-604)/8)**2-((y-486)/12)**2))
    if name=='HandNear':
        z+=facing*(2*np.cos((x+.4*(y-568)-383)*np.pi/5.5)*np.exp(-((y-570)/10)**2)
                   +6*np.exp(-((x-406)/8)**2-((y-562)/10)**2))
    if name in ('Ponytail','Bangs','Temple','Fringe','Hair'):
        phase=8*u+.027*t+np.sin(t*.04)
        z+=np.cos(u)*r*.065*np.cos(phase)
    if name in ('Coat','Lapels','Hem','SleeveNear','SleeveFar'):
        z+=np.cos(u)*r*.054*np.sin(10*u+.013*t)
    return z

parts=[(n,c,refine(n,rows),a,back) for n,c,rows,a,back in parts]
