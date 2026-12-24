import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import { drawVanguard, swordCell, vanguardReady } from '../client/vanguard.ts';
import { FEET, POSES, BLADES } from '../client/vanguardFrames.ts';
import { MOTION } from '../configs/motion.ts';
import { Hd } from '../client/mini/hd.ts';

const atlas = { width:1280, height:1776 };
const jobs=['剑士','血怒战士'];
function capture(job, armed=false, phase=-1, swing, pending=false, third=false, fit=false, face=1){
    const draws=[],shadows=[];
    const pen = {globalAlpha:1,save(){},restore(){},scale(){},translate(){},
        createRadialGradient(){return {addColorStop(){}}},fillRect(...args){shadows.push(args)},rotate(){},beginPath(){},lineTo(){},fill(){},
        drawImage(img,x,y,w,h,...dest){
            assert.equal(img,atlas);
            assert(x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height);
            draws.push({x,y,w,h,dest});
        }};
    const anchors=drawVanguard(pen,atlas,job,armed,phase,swing,pending,third,fit,face);
    const body=draws.find(d=>d.w===320);
    return {draws,shadows,anchors,cell:body?body.y/60+body.x/320:-1};
}
test('JV02 两职业独占图集，尺寸异常与其他职业走原有路径',()=>{
    for(const job of jobs){
        assert(vanguardReady(atlas,job));
        assert(!vanguardReady(undefined,job));
        assert(!vanguardReady({...atlas,height:1775},job));
    }
    for(const job of ['御剑使','法师','元素术士','星界召唤师',''])assert.equal(capture(job).draws.length,0);
    assert.equal(POSES.length,18);
    assert.equal(BLADES.length,12);
    assert.equal(FEET.length,12);
});
for(const [index,job] of jobs.entries()){
    test('JV02 '+job+' 左右跑各 12 步，脚底、鞋子和原刃同步',()=>{
        const before=JSON.stringify(POSES);
        for(const face of [1,-1]) for(let n=0;n<12;n++){
            const phase=(n+.5)*MOTION.stepMs/3;
            const {draws,cell,anchors,shadows}=capture(job,false,phase,undefined,false,false,false,face);
            assert.equal(cell,12+4*index+Number(face===-1));
            assert.equal(draws.length,3);
            const [leg,body,edge]=draws;
            assert.equal((leg.y-1488)/12+leg.x/160,n+12*index);
            const dy=body.dest[1]+44;
            assert.equal(edge.dest[1],BLADES[index*6+1+Number(face===-1)][1]+dy);
            const y=leg.dest[1]+38;
            assert.equal(Math.max(y+FEET[n][3],y+FEET[n][7]+10),n%6===5?391:400);
            assert.equal(shadows.length>0,n%6!==5);
            for(const j of [0,4])assert.deepEqual(anchors.slice(10+j/2,12+j/2),[222+FEET[n][j],y+FEET[n][j+1]]);
        }
        assert.equal(JSON.stringify(POSES),before);
    });
    test('JV02 '+job+' 试衣和战场分开取姿，所有动作换装只隐藏原刃',()=>{
        assert.equal(capture(job).cell,index*6);
        assert.equal(capture(job,false,-1,undefined,false,false,true).cell,5+index*6);
        for(const phase of [-1,125]) for(const stage of [1,2,3]) for(const t of [0,75,140,199,203])for(const pending of [false,true]){
            const args=[phase,{time:t,stage},pending,stage===3];
            const a=capture(job,false,...args),b=capture(job,true,...args);
            assert.deepEqual(a.anchors,b.anchors);
            assert.equal(a.anchors.length,20);
            assert(a.anchors.every(Number.isFinite));
            assert.deepEqual(a.draws.slice(0,-1),b.draws);
            assert.equal(b.draws.filter(d=>d.y>=1200&&d.y<1488).length,0);
        }
    });
}
test('JV02 重击由第三段驱动，压身期间双脚落地，收招后恢复跑步',()=>{
    for(const phase of [-1,56]){
        assert.equal(swordCell(true,phase,true,undefined,true),9);
        assert.notEqual(swordCell(true,phase,true,undefined,false),9);
        assert.notEqual(swordCell(false,phase,true,undefined,true),9);
        for(const stage of [1,2])assert.notEqual(swordCell(true,phase,false,{time:19,stage}),10);
        const hit=capture('血怒战士',false,phase,{time:149,stage:3});
        assert.equal(hit.cell,10);
        assert.equal(hit.shadows.length,2);
        assert.equal(hit.draws.length,2);
        assert.notEqual(swordCell(true,phase,false,{time:150,stage:3}),10);
    }
});
for(const platform of ['wx','tt'])test('JV02 '+platform+' 队友同屏按需取图鉴包，切职业释放图集',async()=>{
    const {vanguard}=JSON.parse(read('build/subpackages/qiniu/manifest.json'));
    assert.equal(vanguard.group,'guide');
    assert.deepEqual([vanguard.w,vanguard.h],[atlas.width,atlas.height]);
    const groups=[],images={};
    const host={
        getNetworkType({success}){success({networkType:'wifi'})},getStorageSync(){return ''},setStorageSync(){},
        createImage(){return {...atlas,set src(p){this.onload()}}},
        loadSubpackage({name,success}){groups.push(name);success()}
    };
    const hd=new Hd(host,{files:{vanguard},music:[],base:''},platform,()=>{},()=>{});
    hd.attach(images);
    const visit=async(job,peers=[],scene='field')=>{
        hd.update(scene,job==='法师',undefined,peers,[],job); await tick();
    };
    await visit('法师');
    assert(!images.vanguard);
    await visit('法师',[{job:'血怒战士'}]);
    assert(vanguardReady(images.vanguard,'血怒战士'));
    await visit('御剑使');
    assert(!images.vanguard);
    await visit('剑士',[],'bag');
    assert(vanguardReady(images.vanguard,'剑士'));
    await visit('血怒战士');
    assert(vanguardReady(images.vanguard,'血怒战士'));
    assert.deepEqual(groups,['guide']);
});
