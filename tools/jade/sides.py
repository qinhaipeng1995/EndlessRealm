# Separate lateral unwrap for both sides. The profile reference has a relaxed pose.
def lateral(name,base,rows,across,t,f,sign):
    # f runs from the camera-facing seam to the rear seam.
    y=t
    tone=np.broadcast_to((base if name not in ('SleeveNear','SleeveFar') else np.array([1,.89,.76])),(*t.shape,3)).copy()
    shade=.79+.18*np.sin(f*np.pi)+.04*np.sin(t*.23+f*3)
    if name=='Belt':
        yy=np.interp(t,[500,505,530,534],[437,446,473,480])
        tone=rear[yy.astype(int),(1360+f*48).astype(int)]
    elif name=='Hair':
        yy=np.interp(t,[239,295,343,397,425],[106,165,206,278,315])
        xx=np.interp(t,[239,290,355,425],[919,989,970,910])-f*105
        tone=rear[yy.astype(int),xx.astype(int)]
    elif name in ('Ponytail','LowerCurl','Wisp','Curl','Fringe','Bangs','Temple'):
        s=np.clip((t-rows[0,0])/(rows[-1,0]-rows[0,0]),0,1)
        xx=701+122*s
        yy=185-76*s*s+f*48+np.sin(s*np.pi*2)*11
        tone=rear[yy.astype(int),xx.astype(int)]
    elif name in ('TieBase','SideLockFar'):
        yy=np.interp(t,[210,280,312,406],[106,182,199,290])
        tone=rear[yy.astype(int),(941-76*f).astype(int)]
    elif name.startswith('Boot'):
        yy=np.interp(t,[rows[0,0],rows[-1,0]],[691,825])
        xx=np.interp(yy,[691,750,790,825],[991,983,1012,1014])-f*np.interp(yy,[691,750,790,825],[69,55,93,90])
        tone=rear[yy.astype(int),xx.astype(int)]
    elif name in ('Tunic','Hem','Coat','Lapels'):
        yy=np.interp(t,[440,500,512,536,622,665],[380,432,455,481,602,643])
        xx=1386+sign*(.23+.38*f)*np.interp(yy,[380,450,490,620,643],[58,58,65,141,109])
        tone=rear[yy.astype(int),xx.astype(int)]
    elif name in ('Scarf','Streamer','Collar'):
        shade=.76+.36*np.sin(3*f+.03*t)**2
    elif name in ('GuardFar','GuardNear'):
        tone=rear[(455+58*(t-rows[0,0])/(rows[-1,0]-rows[0,0])).astype(int),(948-42*f).astype(int)]
    elif name.startswith('Pants'):
        tone=np.broadcast_to(np.array([.345,.239,.174]),tone.shape)
    elif name.startswith('Sleeve'):
        shade=.88+.11*np.sin(f*5+t*.21)+.08*np.cos(f*4)
    elif name.startswith('Hand') or name=='Face':
        shade=.78+.19*np.cos(f*2)
    return tone*shade[:,:,None]

