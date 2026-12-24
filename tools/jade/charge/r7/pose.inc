        if(n>=7&&n<24){
            const legs=sk.bones.filter(b=>!upper.includes(b));
            const feetPose=legs.map(extract);
            const active=[13,16,18,19,20.5,25,16.5,18.5,19.5,21,26,17,18,19,21.5,25,30];
            pose(model,active[n-7]);
            legs.forEach((bone,i)=>copy(bone,feetPose[i]));
            for(const key of ['Robe','GiltHem']){
                const k=byName(key).morphTargetInfluences;
                k[0]=k[1]=0;k[2]=.12;
            }
        }
        const expression=byName('HairFace').morphTargetInfluences;
        if(n<24){
            const intent=n<4?[.14,.91]:n===7?[.86,.16]:n>7?(n%5===2||n%5===1?[.38,.75]:[.97,.35]):null;
            if(intent){expression[0]=intent[0];expression[1]=intent[1]}
        }
        if(n>=36){
            const weights=byName('SilkLocks').morphTargetInfluences;
            const beat=(n%12)*Math.PI/6-.42;
            weights[0]=.72*weights[0]+.28*Math.cos(beat);
            weights[1]=.72*weights[1]+.28*Math.sin(beat);
        }
        model.obj.updateMatrixWorld(true);
        const boots=byName('Boots'),bp=boots.geometry.attributes.position;
        const soles=Array(4).fill(null);
        const patches7=Array.from({length:4},()=>new T.Vector3());
        const count7=[0,0,0,0];
        for(let k=0;k<bp.count;k++){
            if(bp.getY(k)>-.89)continue;
            const q=boots.getVertexPosition(k,new T.Vector3()).applyMatrix4(boots.matrixWorld);
            const id=(bp.getX(k)>.101?0:2)+(bp.getZ(k)>.229?1:0);
            if(!soles[id]||q.y<soles[id].y)soles[id]=q;
            if(bp.getY(k)<-.932){patches7[id].add(q);count7[id]++}
        }
        for(let k=0;k<4;k++){
            if(!count7[k])throw Error('missing sole '+k);
            patches7[k].divideScalar(count7[k]);
            soles[k].x=patches7[k].x;
            soles[k].z=patches7[k].z;
        }
        if(n<24){
            const delta=-.95-Math.min(...soles.map(p=>p.y));
            const root=byName('Root');
            root.position.y+=delta;
            for(const p of soles)p.y+=delta;
            model.obj.updateMatrixWorld(true);
        }
