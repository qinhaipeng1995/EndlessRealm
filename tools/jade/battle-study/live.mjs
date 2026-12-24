// 独立造型审稿。按原始 GLB 节点名选择归属，避免 Hand.L 骨骼与 HandL 网格重名。
const slotNames=[
    ['Sword'],['Crown','HairPin'],['Robe','UpperRibbon','LowerRibbon','Shoulder','SashTabs','StarTrail'],
    ['Trousers'],['Boots','FootPins'],['Necklace'],['FingerRing'],['Bracers']
];
export function visibleParts(groups,sets){
    const selected={};
    for(const [index,parts] of groups.entries()){
        for(const [name,part] of Object.entries(parts)){
            const slot=slotNames.findIndex(names=>names.includes(name));
            const owner=slot<0?0:sets[slot]+1;
            part.visible=owner===index;
            if(part.visible)selected[name]=index;
        }
    }
    return selected;
}

export async function assemble(parse,scene,renderer,camera){
    const items=[];
    for(const key of ['original','wind','star','jade']){
        const asset=await parse(key,'high');
        items.push(asset);
        scene.add(asset.obj);
    }
    const rig=items[0].parts.HairFace.skeleton;
    for(const asset of items.slice(1))asset.obj.traverse(o=>{
        if(!o.isSkinnedMesh)return;
        if(o.skeleton.bones.some((b,j)=>b.name!==rig.bones[j].name))throw Error('骨骼不匹配');
        o.bind(rig,o.bindMatrix);
    });
    const groups=items.map(asset=>asset.parts);
    const upper=rig.bones.filter(b=>!/^Root|Thigh|Shin|Sole|Boot|Skirt/.test(b.name));
    const idle=[78,82,87,92,67,69,72,53,104,105,107,109,111,119.5,121,123,125,127,135,136,138,140,142,144];
    const a=28*Math.PI/180;
    camera.position.set(.101-5*Math.sin(a),0,.165+5*Math.cos(a));
    camera.lookAt(.101,0,.165);
    renderer.setSize(320,320,false);
    let last='',parts;
    return (sets,n)=>{
        const key=sets.join(',')+'/'+n;
        if(last!==key){
            parts=visibleParts(groups,sets);
            const phase=6+1.5*(n%12);
            const pose=n<24?idle[n]:[phase,29,33,36][Math.floor(n/12)-2];
            for(const item of items){
                item.action.paused=false;
                item.mixer.setTime(pose/24);
            }
            if(n>=36){
                const transforms=upper.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
                items[0].mixer.setTime(phase/24);
                upper.forEach((b,i)=>{
                    b.position.copy(transforms[i][0]);
                    b.quaternion.copy(transforms[i][1]);
                    b.scale.copy(transforms[i][2]);
                });
            }
            renderer.render(scene,camera);
            last=key;
        }
        return {canvas:renderer.domElement,parts};
    };
}
