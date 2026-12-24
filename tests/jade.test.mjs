import test from 'node:test';
import assert from 'node:assert/strict';
import { drawJade } from '../client/jade.ts';
import { JADE, EDGES, SOLES } from '../client/jadeAnchors.ts';
import { readFileSync } from 'node:fs';
import { webJade } from '../client/jadeWeb.ts';
import { MOTION } from '../configs/motion.ts';
import { careerOrbit } from '../client/careerArt.ts';
import { CAREERS } from '../configs/careers.ts';

const atlas = {width:2304,height:1368};

test('R7 三剑按原相位运行，整条剑轴避开指向、眉眼、持剑手和靴子',()=>{
    const TAU=2*Math.PI;
    assert.equal(CAREERS.blades,3);
    const b={job:'御剑使',hp:1,player:{x:0,y:0}};
    const visible=new Set();
    let x,y,angle,alpha;
    const g={
        globalAlpha:1,
        save(){alpha=this.globalAlpha},restore(){this.globalAlpha=alpha},
        translate(a,b){x=a;y=b},rotate(a){angle=a},
        scale(size){
            assert(this.globalAlpha>0&&this.globalAlpha<=1);
            const dx=Math.sin(angle),dy=-Math.cos(angle);
            for(const [px,py,r] of [[49*Math.cos(b.heading),49*Math.sin(b.heading),14],
                [0,-22,36],[0,19,26],[18,18,21],[-18,18,21],[18,-3,17],[-18,-3,17]]){
                for(let k=-8;k<=26;k+=2)
                    assert(Math.hypot(x+k*size*dx-px,y+k*size*dy-py)>=r-1e-6);
            }
            const a=Math.atan2((y-8)/56,x/63);
            const i=((a-b.timer/420)*3/TAU+6)%3;
            assert(Math.abs(i-Math.round(i))<1e-6);
            visible.add(Math.round(i)%3);
        },
        createLinearGradient(){return {addColorStop(){}}},
        beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},
    };
    for(let h=0;h<16;h++){
        visible.clear();
        b.heading=h*TAU/16;
        for(let i=0;i<180;i++){
            b.timer=i*420*TAU/180;
            careerOrbit(g,b,false);
            assert.equal(g.globalAlpha,1);
        }
        assert.equal(visible.size,3);
    }
    visible.clear();
    careerOrbit(g,b,true);
    assert.equal(visible.size,0);
});
function context(){
    const draws=[], feet=[];
    let balance=0;
    return {
        draws, feet, drawImage(_, ...args){draws.push(args)},
        translate(){},scale(){},save(){balance++},restore(){assert.ok(--balance>=0)},
        createRadialGradient(){return {addColorStop(){}}},
        fillRect(...args){feet.push(args)},check(){assert.equal(balance,0)}
    };
}

test('御剑使 12 步相在走攻起手、命中、收招保持同一对脚，换剑隐藏原刃', () => {
    const g = context();
    assert.equal(JADE.length, 72);
    for (const row of JADE) assert.equal(row.length,20);
    for (let i=0; i<12; i++) {
        const phase=(i+.1)*MOTION.stepMs/3;
        let feet;
        for(const [k, arc] of [undefined, undefined, {time:0}, {time:115}].entries()) {
            for(const armed of [false,true]) {
                g.draws.length=0;
                const pose=drawJade(g, atlas, '御剑使', armed, phase, arc, k===1, Infinity, 0);
                assert.equal(g.draws.length,armed?1:2);
                assert.deepEqual(g.draws[0].slice(0,4),[192*i,(k+2)*180,192,180]);
                if(!armed)assert.ok(g.draws[1][1]>=1081);
                g.check();
                feet ??=pose.slice(10,14);
                assert.deepEqual(pose.slice(10,14),feet);
            }
        }
    }
    for(let stage=1;stage<=3;stage++) {
        g.draws.length=0;
        drawJade(g, atlas, '御剑使', false, -1, {stage,time:0},false,Infinity,0);
        assert.equal(g.draws[0][0]/192+g.draws[0][1]/15,8+(stage-1)*5);
    }
    assert.equal(drawJade(g, atlas, '剑士',false,-1,undefined,false,0,0),undefined);
    assert.equal(drawJade(g, undefined, '御剑使',false,-1,undefined,false,0,0),undefined);
});

test('R7 图集尺寸、72 个原剑裁片与换装挂点逐一匹配',()=>{
    const image=readFileSync('client/assets/jade.webp');
    assert.deepEqual([image.readUIntLE(24,3)+1,image.readUIntLE(27,3)+1],[2304,1368]);
    assert.equal(EDGES.length,288);
    assert.equal(SOLES.length,36*12);
    for(let n=0;n<72;n++){
        const [x,y,w,h]=Array.from(EDGES.slice(n*4,n*4+4),c=>c.charCodeAt(0)-33);
        assert.ok(w>0&&h>0&&w<=94&&h<=94&&x+w<=240&&y+h<=180);
        if(n===23)continue; // 静止攻击三段各五格，下一格留空。
        const g=context(), stage=1+Math.floor((n-8)/5);
        const arc=n>=8&&n<=22?{stage,time:52*((n-8)%5)}:n>=48?{time:n>=60?95:0}:undefined;
        const pose=drawJade(g,atlas,'御剑使',false,n>=24?(n%12+.1)*MOTION.stepMs/3:-1,
            arc,n===7||n>=36&&n<48,n>=4&&n<=6?(n-4)*50:Infinity,n*180);
        const [body,sword]=g.draws;
        assert.deepEqual(body.slice(0,4),[n%12*192,Math.floor(n/12)*180,192,180]);
        assert.deepEqual(pose,Array.from(JADE[n],c=>(c.charCodeAt(0)-32)*5));
        assert.deepEqual(sword.slice(0,4),[n%24*96+1,1081+Math.floor(n/24)*96,w,h]);
        assert.ok(g.feet.length>0);
        g.check();
    }
});

test('未加载、旧图集与残缺图集都允许回退，网页主角与队友共用新裁片',()=>{
    const g=context();
    for(const img of [undefined,{width:1920,height:1440},{width:2304,height:1367}]){
        assert.equal(drawJade(g,img,'御剑使',false,0,undefined,false,0,0),undefined);
    }
    assert.equal(g.draws.length,0);
    webJade(g,atlas,undefined,0,undefined,true,0,0);
    assert.equal(g.draws.length,2);
    assert.equal(g.draws[0][1],540);
});
