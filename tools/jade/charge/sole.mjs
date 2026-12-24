import * as T from 'three';

// Track both heel and toe from the deformed mesh. Anchors are in mirrored Y-up space.
export function soleShade(scene,map,track){
    const plane=new T.PlaneGeometry(1,1);
    const shadows=Array.from({length:4},(_,id)=>{
        const material=new T.MeshBasicMaterial({map,color:0xead0a4,depthWrite:false,transparent:true,toneMapped:false});
        const obj=new T.Mesh(plane,material);
        obj.rotation.x=-Math.PI/2;
        obj.renderOrder=2;
        scene.add(obj);
        return obj;
    });
    const positions=Array.from({length:4},()=>new T.Vector3());
    function sample(target,i,t){
        const p=Math.min(t*2,108),n=Math.floor(p);
        const a=track[n].sole[i],b=track[Math.min(108,n+1)].sole[i],u=p-n;
        return target.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u);
    }
    return (tick,white)=>{
        for(let i=0;i<4;i++)sample(positions[i],i,tick);
        shadows.forEach((obj,i)=>{
            const p=positions[i],q=positions[i^1],toe=(i&1)!==0;
            const h=Math.max(0,p.y+.95);
            obj.visible=!white&&h<.28;
            obj.position.set(p.x,-.9507,p.z);
            obj.rotation.z=Math.atan2(q.x-p.x,q.z-p.z);
            obj.scale.set(.34+1.25*h,(toe?.47:.39)+h,1);
            obj.material.opacity=.90*Math.exp(-h*13);
        });
    };
}
