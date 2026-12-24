import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {costume,fitted} from '../client/costume.ts';
import {wearRole} from '../client/wearRole.ts';
import {drawWearPose,drawPeerWear} from '../client/mini/wear.ts';
import {appearance} from '../shared/appearance.ts';
import {makeHero} from '../client/models.ts';
const jobs = ['剑士','血怒战士','御剑使','法师','元素术士','星界召唤师'];
const pose = Object.freeze([315,220,380,200,190,80,190,230,235,275,85,340,290,335,235,235,140,280,160,265]);
const HD={width:864,height:864}, SD={width:324,height:324};
const mix = Object.freeze([1,2,0,0,2,0,1,2]);
function track(){
    const draws=[], call=[];
    const pen = new Proxy({drawImage(sheet,...args){
        const s=sheet.width/9;
        assert(args.every(Number.isFinite));
        assert(args[0]>=0 && args[0]+args[2]<=sheet.width && args[1]>=0 && args[1]+args[3]<=sheet.height);
        draws.push([args[0]/s,args[1]/s,...args.slice(4)]);
    }},{get(o,k){return o[k]??((...a)=>{call.push([k,...a])})}});
    return {pen,draws,call};
}
test('JV07 基础与高清图集为不同档，旧图或未下载不误用新裁片',()=>{
    for(const [dir,w] of [['mini/assets',324],['assets',864]]){
        const f=readFileSync('client/'+dir+'/cloth_fit.webp');
        assert.equal(f.toString('ascii',8,16),'WEBPVP8X');
        assert.equal(f.readUIntLE(24,3)+1,w);assert.equal(f.readUIntLE(27,3)+1,w);
        assert(fitted({width:w,height:w}));
    }
    for(const img of [null,{width:576,height:576},{width:864,height:324},{width:0,height:0}])assert(!fitted(img));
});
for(const [r,job] of jobs.entries()){
    const mage=r>=3;
    test('JV07 '+job+' 每套均用本职业衣身、武器，档位和队友读取一致',()=>{
        assert.equal(wearRole(job,mage),r);
        for(const set of [0,1,2]){
            const look=Object.freeze({sets:Object.freeze(Array(8).fill(set)),glow:11});
            const high=track(),low=track();
            costume(high.pen,HD,job,mage,pose,look,100,80);
            drawPeerWear(low.pen,look,pose,mage,SD,100,80,job);
            assert.deepEqual(high.draws,low.draws);
            assert.deepEqual(high.call,low.call);
            assert(high.draws.some(([x,y])=>x===r&&y===set));
            assert(high.draws.some(([x,y])=>x===r&&y===set+3));
            assert.equal(high.call.filter(c=>c[0]==='save').length,high.call.filter(c=>c[0]==='restore').length);
        }
    });
    test('JV07 '+job+' 八槽独立预览、替换和卸下，无背包副作用',()=>{
        const items=mix.map((set,slot)=>({id:slot+1,slot,set,quality:2,plus:0}));
        const b={isMage:mage,job,inventory:{items,worn:items.map(i=>i.id),revision:10}};
        const before=structuredClone(b);
        for(const item of items){
            const e=track(),a=track();
            drawWearPose(a.pen,b,0,item,pose,HD);
            const look=appearance(b.inventory,true);
            look.sets[item.slot]=-1;
            costume(e.pen,HD,job,mage,pose,look);
            assert.deepEqual(a.draws,e.draws);
            const single=track();
            costume(single.pen,HD,job,mage,pose,{sets:mix.map((s,i)=>i===item.slot?s:-1),glow:0});
            assert(single.draws.length>0);
        }
        assert.deepEqual(b,before);
        const replacement={...items[0],set:2,id:11};
        items.push(replacement);
        const preview=track(), live=track();
        drawWearPose(preview.pen,b,0,replacement,pose,HD);
        b.inventory.worn[0]=11; b.inventory.revision++;
        drawWearPose(live.pen,b,0,undefined,pose,HD);
        assert.deepEqual(live.draws,preview.draws);
        assert(live.draws.some(([x,y])=>x===r&&y===5));
        b.inventory.worn.fill(0); b.inventory.revision++;
        const empty=track();
        drawWearPose(empty.pen,b,0,undefined,pose,HD);assert.equal(empty.draws.length,0);
    });
}
test('JV07 忽略旧快照缺失的品质、未知套号和缺失外观',()=>{
    const p=track();
    for(const look of [undefined,{}, {sets:[NaN,-1,3,.5,undefined,8,91,null]}])
        drawPeerWear(p.pen,look,pose,false,HD,0,0,'剑士');
    assert.equal(p.draws.length,0);
    drawPeerWear(p.pen,{sets:[0]},pose,false,HD,0,0,'剑士');
    assert.equal(p.draws.length,1);
});
test('JV07 立体换职业重建穿戴，不重复分配相同网格，卸装恢复原几何',()=>{
    for(const mage of [false,true]){
        const h=makeHero(mage,true);
        const base=h.body.geometry, scarf=h.ribbon.geometry, hat=h.tail.geometry;
        const look={sets:mix,glow:0};
        let last;
        for(const job of jobs.slice(mage?3:0,mage?6:3)){
            h.dress(look,job);
            const g=h.body.geometry;
            assert.notEqual(last,g);
            assert.notEqual(base,g);
            h.dress({...look,glow:10},job);
            assert.equal(h.body.geometry,g);
            const withoutRing=[...mix];withoutRing[6]=-1;
            h.dress({sets:withoutRing,glow:0},job);
            assert.equal(h.body.geometry,g);
            h.shine(0.5);
            last=g;
        }
        h.dress({sets:Array(8).fill(-1),glow:0},mage?'法师':'剑士');
        assert.equal(h.body.geometry,base);assert.equal(h.ribbon.geometry,scarf);assert.equal(h.tail.geometry,hat);
    }
});
