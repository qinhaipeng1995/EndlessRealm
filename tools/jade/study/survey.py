import bpy as b
import numpy as np
from pathlib import Path

obj=b.data.objects['output_unwrapped']
points=np.array([tuple(obj.matrix_world@v.co) for v in obj.data.vertices])
print(obj.matrix_world, len(points))
for z in [.83,.62,.33,.24,.16,.11,.06,.0,-.05,-.1,-.15,-.2,-.25,-.3,-.35,-.4,-.45,-.50,-.56,-.60,-.66,-.71,-.78,-.86,-.93]:
    band=points[np.abs(points[:,2]-z)<.008]
    band=band[np.argsort(band[:,0])]
    slices=np.split(band,np.where(np.diff(band[:,0])>.026)[0]+1)
    print(z,' '.join('%.3f..%.3f/%.3f..%.3f'%(p[0,0],p[-1,0],p[:,1].min(),p[:,1].max()) for p in slices if len(p)>2))
with b.data.libraries.load(str(Path(b.data.filepath).parents[1]/'r7/armed/jade_figure.blend')) as (src,dst):
    print(src.collections)

# UV seams can duplicate vertices without breaking the surface.
_,idx=np.unique(points.round(5),axis=0,return_inverse=True)
idx=idx.flatten()
edges=np.empty(len(obj.data.edges)*2,dtype=np.int32)
obj.data.edges.foreach_get('vertices',edges)
for ceiling in (-.13,-.17,-.23,-.37,-.48,-.52,-.557):
    parent=list(range(len(points)))
    def find(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for i,j in edges.reshape(-1,2):
        if max(points[i,2],points[j,2])<ceiling:parent[find(idx[i])]=find(idx[j])
    islands={}
    for i in np.where(points[:,2]<ceiling)[0]:
        islands.setdefault(find(idx[i]),[]).append(i)
    print('CUT',ceiling,[(len(a),points[a].min(0).round(2).tolist(),points[a].max(0).round(2).tolist()) for a in sorted(islands.values(),key=len,reverse=True)[:5]])
