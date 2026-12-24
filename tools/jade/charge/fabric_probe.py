import bpy as b
import numpy as np
s=b.context.scene
for n in ['Upper','Lower','Boots','Robe']:
    o=s.objects[n]
    print(n,o.matrix_basis,o.hide_render)
    p=np.array([tuple(v.co) for v in o.data.vertices])
    print('bounds',p.min(0),p.max(0))
    if n in ('Upper','Lower'):
        for i in np.linspace(p[:,0].min(),p[:,0].max(),9):
            q=p[abs(p[:,0]-i)<.05]
            if len(q):print(i.round(2),q.min(0).round(3),q.max(0).round(3))
