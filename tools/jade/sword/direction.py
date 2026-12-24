"""D2. Use the real grip line as the roll axis, not the wrist pivot."""
import bpy
from math import radians,cos,sin
from mathutils import Vector as V,Matrix,Quaternion as Q

def ramp(t,a,b):
    k=max(0,min(1,(t-a)/(b-a)))
    return k*k*(3-2*k)

def prepare(scene,bones,art=None):
    obj=scene.objects['Sword'].evaluated_get(bpy.context.evaluated_depsgraph_get())
    leather=[obj.matrix_world@obj.data.vertices[i].co for p in obj.data.polygons
             if obj.data.materials[p.material_index].name=='Leather' for i in p.vertices]
    pivot=V([(max(v[k] for v in leather)+min(v[k] for v in leather))*.5 for k in range(3)])
    # Bind construction in figure/armed.py. Tangent to the cutting edge is perpendicular to the shaft.
    axis=V((.436,0,.90)).normalized()
    across=V((.90,0,-.436)).normalized()
    palm=bones['Palm.L']
    socket=bones['SwordSocket']
    roll=Q(axis,radians(-91))
    delta=Matrix.Translation(pivot)@roll.to_matrix().to_4x4()@Matrix.Translation(-pivot)
    newBasis=socket.matrix.inverted()@delta@socket.matrix@socket.matrix_basis
    offset,spin,size=newBasis.decompose()
    if art:
        art['release'].__globals__['localPivot']=palm.matrix.inverted()@pivot
    localBasis=Matrix((axis,roll@across,axis.cross(roll@across))).transposed().to_quaternion().inverted()@palm.matrix.to_quaternion()
    def aim(name,dir):
        p=bones[name]
        q=p.matrix.to_quaternion()
        result=p.vector.normalized().rotation_difference(dir.normalized())@q
        p.rotation_quaternion=p.rotation_quaternion@q.inverted()@result
        bpy.context.view_layer.update()

    def solve(hit,weight,sway,recoil,breath,t):
        # Start lifting the elbow before the cut, then follow through below the horizon.
        wind=ramp(hit,1,5.5)*(1-ramp(hit,5.5,10.5))
        cut=ramp(hit,5.5,10.5)*(1-ramp(hit,11,17))
        push=ramp(hit,3.5,7.8)*(1-ramp(hit,8.5,15))
        attack=wind+cut
        pitch=radians((44-13*weight+2*sway+6*recoil-2*breath)*(1-attack)+87*wind-12*cut)
        yaw=radians((10+2*weight-2*sway)*(1-attack)-9*attack)
        tilt=radians(10+5*attack)
        height=(-.62+.25*weight-.07*sway+.10*recoil)*(1-attack)+.24*wind-.17*cut+.31*push
        lateral=(.55+.12*weight-.04*sway)*(1-attack)+.91*wind+.40*cut-.17*push
        depth=max(.04,1-height*height-lateral*lateral)**.5-.28*wind*(1-ramp(hit,5.5,7.75))
        bend=-27+25*wind-8*cut+3*weight
        if art and t>96:
            pitch,yaw,tilt,lateral,depth,height,bend=art['strike'](t)
        forward=V((sin(yaw),-cos(yaw),0))
        up=V((cos(yaw)*sin(tilt),sin(yaw)*sin(tilt),cos(tilt)))
        blade=cos(pitch)*forward+sin(pitch)*up
        edge=sin(pitch)*forward-cos(pitch)*up
        target=Matrix((blade,edge,blade.cross(edge))).transposed().to_quaternion()@localBasis
        # Orient the forearm toward the fist. The upper arm leads the blade.
        aim('Arm.L',V((lateral,-depth,height)))
        hand=target@V((0,1,0))
        fore=Q(blade.cross(edge),radians(bend))@hand
        aim('Elbow.L',fore)
        socket.location=offset
        socket.rotation_quaternion=spin
        return target
    return solve
