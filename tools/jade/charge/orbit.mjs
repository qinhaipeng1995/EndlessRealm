import * as T from 'three';
const tau=Math.PI*2;
const V=T.Vector3;
const frame=new T.Matrix4();
const flight=new V(),tangent=new V(),cross=new V(),normal=new V(),start=new V();
const focus=48*Math.PI/180;
const right=new V(Math.cos(focus),0,Math.sin(focus));
const near=new V(-Math.sin(focus),0,Math.cos(focus));
function arc(a,target){
    const h=Math.sin(a),side=Math.cos(a);
    const clearance=Math.max(0,-side)**4;
    return target.set(.101,.135+.49*h-.24*Math.min(h,0)**2+(R5?.436:.345)*clearance,.165).addScaledVector(right,.91*side+.116-.064*clearance)
        .addScaledVector(near,-.68*h);
}
export function orbit(scene,hero){
    const base=hero.getObjectByName('Sword');
    const group=new T.Group();
    scene.add(group);
    const count=18;
    const pieces=Array.from({length:3},()=>{
        const item=new T.Group(),pivot=new T.Group();
        const guard=hero.getObjectByName('LotusGuard');
        for(const {geometry,material} of guard?[...base.children,guard]:base.children){
            const mesh=new T.Mesh(geometry,material);
            const scale=guard&&geometry===guard.geometry?1.32:1;
            mesh.scale.setScalar(scale);
            mesh.position.set(-.577,.077,-.309).multiplyScalar(scale);
            pivot.add(mesh);
        }
        pivot.rotation.z=-Math.atan2(.9,.436);
        item.add(pivot);
        group.add(item);
        const trail=new T.BufferGeometry();
        const pos=new T.BufferAttribute(new Float32Array((count+1)*6),3);
        const color=[],idx=[];
        for(let k=0;k<=count;k++){
            const alpha=Math.pow(1-k/count,1.1);
            color.push(.62,1,.98,(guard?.88:.69)*alpha,.12,.95,.84,(guard?.29:.15)*alpha);
            const j=k*2;
            if(k<count)idx.push(j,j+1,j+2,j+2,j+1,j+3);
        }
        trail.setAttribute('position',pos);
        trail.setAttribute('color',new T.Float32BufferAttribute(color,4));
        trail.setIndex(idx);
        const mesh=new T.Mesh(trail,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
        mesh.frustumCulled=false;
        group.add(mesh);
        return {item,pos};
    });
    return (t,enabled)=>{
        group.visible=enabled;
        if(!enabled)return;
        pieces.forEach(({item,pos},i)=>{
            const time=(t-17)*tau/54;
            const a=[1.02,2.77,5.37][i]-time+.78*Math.sin(time);
            arc(a,item.position);
            const sign=Math.sin(a);
            item.scale.setScalar((R4?.294:.271)-.034*sign);
            tangent.copy(right).multiplyScalar(.84).addScaledVector(near,-.3*Math.cos(a));
            tangent.y=-.48*Math.cos(a)-.24*sign;
            if(i===1)tangent.y=-.27+.14*Math.cos(a);
            if(i===2)tangent.y=.40+.06*Math.sin(a);
            tangent.normalize();
            cross.crossVectors(near,tangent).normalize();
            normal.crossVectors(tangent,cross).normalize();
            item.quaternion.setFromRotationMatrix(frame.makeBasis(tangent,cross,normal));
            for(let j=0;j<=count;j++){
                const u=j/count;
                arc(a+.51*u,flight);
                start.copy(item.position).addScaledVector(tangent,-.074-.31*u);
                flight.lerp(start,1-u*.42);
                const w=(R4?.021:.015)*(1-u);
                pos.setXYZ(j*2,flight.x,flight.y+w,flight.z);
                pos.setXYZ(j*2+1,flight.x,flight.y-w,flight.z);
            }
            pos.needsUpdate=true;
        });
    };
}
