import test from 'node:test';
import assert from 'node:assert/strict';
import {casterRow, casterReady, casterView, casterIcon, drawCaster, casterTip} from '../client/casters.ts';
import { MOTION } from '../configs/motion.ts';
import { drawStarShot } from '../client/mini/starArt.ts';
import { drawHeading } from '../client/heading.ts';

const jobs=['法师','元素术士','星界召唤师'];
const hd={width:2400,height:720},base={width:1080,height:324};
const ctx=()=>({
    calls:[],depth:0,save(){this.depth++},restore(){this.depth--},
    scale(){},translate(){},rotate(a){assert.ok(Number.isFinite(a))},
    drawImage(img,...args){
        assert.equal(args.length,8);assert.ok(args.every(Number.isFinite));
        const [x,y,w,h]=args;
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=img.width+1e-6&&y+h<=img.height+1e-6);
        this.calls.push(args);
    },
});
test('JV03 三职业专用图集在高低档、缺图和非本职业下正确分流',()=>{
    const g=ctx();
    for(const job of jobs) {
        for(const img of [hd,base]) {
            assert.ok(casterReady(img,job));assert.ok(casterIcon(g,img,job,0,0,85,true));
            assert.ok(casterIcon(g,img,job,0,0,85));assert.equal(g.depth,0);
        }
        for(const img of [undefined,{width:2400,height:710},{width:1080,height:0},{width:2304,height:1368}])
            assert.equal(drawCaster(g,img,job,false,-1,undefined,false,0,1,0),undefined);
    }
    for(const job of ['剑士','血怒战士','御剑使','']) {
        assert.equal(casterRow(job),-1);assert.equal(casterIcon(g,hd,job,0,0,64),false);
        assert.equal(casterTip(job,{time:0},1,0),undefined);
    }
    assert.deepEqual([0,.6,1.6,3.14].map(casterView),[4,7,5,6]);
});
test('JV03 杖头发射点随出手方向锁定，反向举杖与收招同队友使用相同坐标',()=>{
    for(const job of jobs)for(const face of [-1,1])for(const dir of [-1,1]){
        const g=ctx(),shot={x:340,path:[{x:340+dir*63}],castFacing:face,time:10};
        const a=drawCaster(g,hd,job,false,-1,shot,false,0,-face,777);
        const p=casterTip(job,shot,-face,777);
        assert.equal(g.calls.at(-2)[0],dir===face?0:240);
        assert.equal(p.x,(a[2]-222)*106/444*face);assert.equal(p.y,(a[3]-404)*106/444+28);
        assert.deepEqual(casterTip(job,shot,face,340),p);
        assert.equal(Math.sign(p.x),face);
        const recovery=drawCaster(g,hd,job,true,-1,{...shot,time:105},false,0,face,340);
        assert.equal(g.calls.at(-1)[0],480);assert.notDeepEqual(recovery.slice(0,4),a.slice(0,4));
        drawCaster(g,hd,job,true,-1,{...shot,time:240},false,43,face,340);
        assert.equal(g.calls.at(-1)[0],720);
        drawCaster(g,hd,job,true,-1,undefined,false,151,face,340);
        assert.equal(g.calls.at(-1)[0],1680);
        assert.equal(g.depth,0);
    }
});
test('JV03 换杖只移除原杖头，正侧背、受击和施法的八槽挂点不变',()=>{
    for(const job of jobs)for(const img of [hd,base])for(let col=0;col<8;col++){
        const g=ctx(),w=img.width/10;
        const render=armed=>drawCaster(g,img,job,armed,-1,undefined,false,0,1,0,col);
        const pose=render(false);assert.equal(pose.length,20);assert.ok(pose.every(Number.isFinite));
        assert.equal(g.calls.at(-2)[0],col*w);assert.equal(g.calls.at(-2)[1],casterRow(job)*w);
        assert.ok(g.calls.at(-1)[0]>=8*w);assert.equal(g.calls.at(-1)[2],w/3);
        const n=g.calls.length;assert.deepEqual(render(true),pose);assert.equal(g.calls.length,n*2-1);
        assert.equal(g.depth,0);
    }
});
test('JV03 十二步相各自移动两只靴子，双档持杖点和角色坐标相同',()=>{
    for(const job of jobs){
        const trace=new Set();
        for(let i=0;i<12;i++){
            const g=ctx(),draw=img=>drawCaster(g,img,job,false,(i+.2)*MOTION.stepMs/3,undefined,false,800,1,0);
            const a=draw(hd).slice();assert.deepEqual(draw(base),a);
            assert.equal(g.depth,0);assert.equal(g.calls.length,12);
            trace.add(a.slice(10,14).join(','));
        }
        assert.equal(trace.size,12);
    }
});
test('JV03 移动中反向瞄准的第一段尾迹跟随杖心，命中位置保留世界坐标',()=>{
    for(const job of jobs)for(const face of [-1,1]){
        const b={job,player:{x:115,y:238},facing:-face};
        const f={kind:'star',x:106,y:242,rank:1,amount:31,castFacing:face,time:40,path:[{x:106-120*face,y:198}]};
        const tip=casterTip(job,f,b.facing,b.player.x);
        const moves=[],translations=[];
        const g=new Proxy({moveTo:(x,y)=>moves.push([x,y]),translate:(x,y)=>translations.push([x,y])},
            {get:(o,k)=>o[k]??(()=>{})});
        drawStarShot(g,b,f,.1,true,undefined,true);
        assert.deepEqual(moves[0],[tip.x+9,tip.y-4]);
        const before=translations.length;
        drawStarShot(g,b,{...f,time:105},.22,true,undefined,true);
        const [x,y]=translations[before];
        assert.ok(Math.abs(x+120*face)<1e-8&&Math.abs(y+44)<1e-8);
    }
});
test('JV03 箭头避让杖珠与星兽，扇区角度和标线长度不变',()=>{
    for(const [isMage,pets,r] of [[false,0,45],[true,0,60],[true,1,82],[true,3,82]]){
        const arcs=[],starts=[];
        const b={isMage,pets,player:{x:0,y:0},hp:1,started:true,heading:.5,cone:120};
        const g=new Proxy({moveTo:(x,y)=>starts.push([x,y]),arc:(x,y,r,s,t)=>arcs.push([r,s,t])},
            {get:(o,k)=>o[k]??(()=>{})});
        drawHeading(g,b,false);
        assert.equal(starts[0][0],r);assert.equal(arcs.length,2);
        assert.equal(arcs[0][1],-Math.PI/3);assert.equal(arcs[1][2],Math.PI/3);
        for(const [d,s,t] of arcs)assert.ok(Math.abs(d*(t-s)-9.9)<1e-6);
    }
});
