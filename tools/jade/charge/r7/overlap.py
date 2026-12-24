from pathlib import Path
import bpy as b
src=Path(b.data.filepath).parent
assert src.name=='JV01-E02-R7'
test=Path(__file__).parent.parent.joinpath('contact.py').read_text()
# HairFace also includes the existing ponytail core. Test the facial region
# separately so the intended overlap at the root is not treated as an error.
test=test.replace("('JV01-E02-R4','JV01-E02-R5')","('JV01-E02-R7',)").replace("folder=src.parent/'JV01-E02-R5'","folder=src").replace("endswith('R5')","endswith('R7')")
test=test.replace("names=set", """checks.extend([('SilkLocks','Collar'),('SilkLocks','Robe'),('SilkLocks','FaceOnly'),('Sword','Boots'),('LotusGuard','Boots')])
base=s.objects['HairFace'].data
facets=[tuple(f.vertices) for f in base.polygons if all(base.vertices[i].co.y<-.24 and base.vertices[i].co.z<.46 for i in f.vertices)]
print('Face triangles',len(facets))
names=set""").replace('ob=s.objects[name].evaluated_get(dg)',"""if name=='FaceOnly':
            ob=s.objects['HairFace'].evaluated_get(dg)
            m=reference@ob.matrix_world
            models[name]=BVHTree.FromPolygons([m@v.co for v in ob.data.vertices],facets)
            continue
        ob=s.objects[name].evaluated_get(dg)""")
exec(test)
