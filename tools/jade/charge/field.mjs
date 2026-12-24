import * as T from 'three';
import {soleShade} from './sole.mjs';

// Render a soft focal falloff in the landscape while keeping the hero and its shadow crisp.
function meadow(){
    const c=document.createElement('canvas');
    c.width=1000;c.height=1400;
    const g=c.getContext('2d');
    let seed=7753;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function ellipse(x,y,a,b,fill,r=0){
        g.fillStyle=fill;
        g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();
    }
    function light(x,y,r,rgb,alpha){
        const glow=g.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,'rgba('+rgb+','+alpha+')');
        glow.addColorStop(1,'rgba('+rgb+',0)');
        ellipse(x,y,r,r,glow);
    }
    const color=g.createLinearGradient(100,0,490,1400);
    ['#859f4d','#c7d773','#c9da6e','#a4bc4d','#adc448','#789840'].forEach((s,i)=>color.addColorStop(i/5,s));
    g.fillStyle=color;g.fillRect(0,0,1000,1400);
    for(let j=0;j<470;j++){
        light(rand()*1100-50,rand()*1440,rand()*118+40,rand()>.49?'255,235,126':'67,119,35',.1+rand()*.25);
    }
    for(let j=0;j<140000;j++){
        const x=rand()*1000,y=rand()*1400,h=(2+rand()*11)*(.55+y/2100);
        g.globalAlpha=.07+rand()*.32;
        g.fillStyle=['#83a82c','#f7f6aa','#627824','#ffffaf','#597123','#c5da5f'][j%6];
        g.beginPath();g.moveTo(x,y);g.lineTo(x+1+rand()*1.2,y);
        g.lineTo(x+(rand()-.45)*h,y-h);g.fill();
    }
    g.globalAlpha=1;
    ellipse(980,54,408,93,'#7fb4a0',.16);
    ellipse(996,37,408,98,'#51a5ac',.16);
    for(let j=0;j<480;j++){
        const x=650+rand()*370,y=rand()*91+.13*(x-650);
        ellipse(x,y,rand()*22,rand()*1.6,'#ccf7e688',-.06);
        if(j%10===0)light(x,y,6+rand()*9,'255,255,235',.9);
    }
    function rock(x,y,w){
        ellipse(x+w*.25,y+w*.07,w*1.13,w*.26,'#43552e6e');
        const r=g.createLinearGradient(x-w*.36,y-w*.52,x,y+w*.13);
        r.addColorStop(0,'#fff1ce');r.addColorStop(.38,'#e1cfae');r.addColorStop(1,'#988575');
        ellipse(x,y-w*.15,w,w*.43,r,-.12);
        ellipse(x-w*.1,y-w*.35,w*.64,w*.22,'#f7e2c27a',-.12);
    }
    for(let i=0;i<12;i++)rock(489+rand()*404,40+rand()*39,20+rand()*44);
    rock(148,123,83);rock(85,149,41);rock(961,1345,123);rock(829,1373,51);
    function bush(x,y,r){
        light(x,y,1.32*r,'39,73,31',.63);
        for(let i=0;i<36;i++){
            const a=rand()*6.28,d=rand()*r*.73,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
            const grad=g.createLinearGradient(u-r*.25,v-r*.25,u,v+r*.25);
            grad.addColorStop(0,rand()>.5?'#dbec71':'#abce4d');grad.addColorStop(1,'#366939');
            ellipse(u,v,r*.27,r*.15,grad,a);
        }
    }
    for(let i=0;i<7;i++)bush(i*106-30,rand()*50-24,110);
    bush(34,1385,184);bush(162,1415,100);bush(1034,1288,114);
    for(const [x,y] of [[59,1214],[111,1264],[893,214],[947,196],[615,1297],[759,1345],[239,173],[314,96],[912,1000],[68,852]]){
        for(let j=0;j<5;j++){
            const a=1.257*j;
            ellipse(x+Math.cos(a)*10,y+Math.sin(a)*7,9,6,'#fff5d9',a);
        }
        ellipse(x,y,6,5,'#ffc04a');
    }
    light(20,72,450,'255,234,158',.64);
    light(780,215,280,'255,255,204',.23);
    const b=document.createElement('canvas');
    b.width=1000;b.height=1400;
    const pen=b.getContext('2d');
    pen.filter='blur(1px)';pen.drawImage(c,0,0);
    pen.filter='blur(6px)';
    for(let i=0;i<14;i++){
        pen.globalAlpha=Math.max(0,Math.min(1,(6-i)/4,(14-i)/2),Math.min(1,(i-10)/3));
        if(!pen.globalAlpha)continue;
        pen.save();pen.beginPath();pen.rect(0,i*100,1000,100);pen.clip();pen.drawImage(c,0,0);pen.restore();
    }
    const tex=new T.CanvasTexture(b);
    tex.colorSpace=T.SRGBColorSpace;
    return tex;
}

export function field(scene,renderer){
    const bg=meadow();
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const sun=new T.DirectionalLight(0xfff2ce,.28);
    sun.position.set(-1.6,6,-2.6);
    sun.castShadow=true;
    const resolution=R5?1024:512;
    sun.shadow.mapSize.set(resolution,resolution);
    sun.shadow.radius=3.5;
    Object.assign(sun.shadow.camera,{left:-1.8,right:1.8,top:1.8,bottom:-1.8,near:.1,far:15});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00016;
    scene.add(sun);
    const floor=new T.Mesh(new T.PlaneGeometry(24,24),new T.ShadowMaterial({color:R5?0x44351e:0x30511f,opacity:R5?.29:.36}));
    floor.rotation.x=-Math.PI/2;
    floor.position.y=-.952;
    floor.receiveShadow=true;
    scene.add(floor);
    const shadow=document.createElement('canvas');
    shadow.width=shadow.height=96;
    const pen=shadow.getContext('2d'),spot=pen.createRadialGradient(48,48,0,48,48,48);
    spot.addColorStop(0,'#352819bc');
    spot.addColorStop(.4,'#46331668');
    spot.addColorStop(1,'#59662900');
    pen.fillStyle=spot;pen.fillRect(0,0,96,96);
    const map=new T.CanvasTexture(shadow);
    const contact=R5?soleShade(scene,map,window.track):null;
    const feet=(R5?[]:['BootL','BootR']).map(name=>{
        const mesh=new T.Mesh(new T.PlaneGeometry(.54,.68),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
        mesh.rotation.x=-Math.PI/2;
        scene.add(mesh);
        return {name,mesh};
    });
    const blade=new T.IcosahedronGeometry(1,0);
    const specks=Array.from({length:21},(_,i)=>{
        const m=new T.Mesh(blade,new T.MeshBasicMaterial({color:[0xe5ec64,0xffdf80,0x91ad2a][i%3]}));
        scene.add(m);
        return m;
    });
    return (tick,white,angle)=>{
        scene.background=white?null:bg;
        if(contact)contact(tick,white);
        floor.visible=!white;
        for(const foot of feet){
            foot.mesh.visible=!white;
            if(!foot.bone)foot.bone=scene.getObjectByName(foot.name);
            if(!foot.bone)continue;
            foot.bone.getWorldPosition(foot.mesh.position);
            const p=foot.mesh.position;
            foot.mesh.material.opacity=Math.min(.9,Math.max(.10,1-(p.y+.81)*4));
            p.y=-.951;
            p.z+=.04;
        }
        specks.forEach((m,i)=>{
            const t=((tick+3+i*.203)%9)/9;
            const size=Math.sin(Math.PI*t)*(.008+.006*Math.sin(i));
            m.visible=!white;
            m.position.set(.101+.17*Math.sin(i*3.33),-.946+(.06+.13*(i%6)/5)*4*t*(1-t),-.02-.81*t+.082*Math.cos(i));
            m.scale.set(size*.52,size*.36,size*1.7);
            m.rotation.set(i+6*t,i+5*t,i);
        });
    };
}
