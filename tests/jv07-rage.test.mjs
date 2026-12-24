import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeJadeFit} from '../client/jadeFitting.ts';
import {bindRage,drawRage} from '../client/rage.ts';
import {wornLook} from '../client/mini/wear.ts';
const read=n=>JSON.parse(fs.readFileSync('client/assets/rage-'+n+'.json'));
const parts=read('fit'), frames=read('moves');
const job='血怒战士';

test('JV07 血怒试衣所有顶点在完整转身时都不裁切，八槽逐件替换和还原',()=>{
    const a=makeJadeFit({parts,skin:{}});
    const sets=Array(8).fill(-1);
    a.pose({sets},0,0);
    let max=0;
    for(const m of a.center.children){
        const p=m.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
            const r=Math.hypot(p.getX(i)+a.center.position.x,p.getZ(i)+a.center.position.z);
            max=Math.max(max,r*a.root.scale.x);
            assert.ok(Math.abs((p.getY(i)+a.center.position.y)*43-42)+.13*r*43<50);
        }
    }
    assert(max<49);
    for(let i=0;i<8;i++)for(const k of [0,1,2,-1]){
        sets[i]=k;
        a.pose({sets},i,.35);
        const nodes=a.center.children;
        for(let n=0;n<nodes.length;n++){
            const tag=parts[n][0],id=+tag[1],code=id>=8?0:sets[id]<0?3:sets[id];
            if(tag.length===3)assert.equal(nodes[n].visible,+tag[2]===code);
            if(nodes[n].material.map)assert.equal(nodes[n].material.map.offset.x*2+nodes[n].material.map.offset.y*4,code);
        }
    }
    a.dispose();
});

test('JV07 战斗 38 帧边界及 65536 种穿戴组合，跑攻、空槽、队友与非法图集',()=>{
    const img={};let chosen=[],pen={drawImage(_,x,y){chosen.push(x+2048*y)}};
    assert.equal(drawRage(pen,img,job),false);
    assert.throws(()=>bindRage(img,frames.slice(1)));
    bindRage(img,frames);
    for(const a of frames)for(let i=0;i<33;i++){
        if(!a[i]){assert(i===27||i===31);continue}
        const [x,y,w,h]=a[i];
        assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=2048&&y+h<=1292);
    }
    const sets=Array(8);
    for(let n=0;n<65536;n++){
        for(let i=0;i<8;i++)sets[i]=(n>>(2*i)&3)-1;
        chosen=[];
        assert(drawRage(pen,img,job,{sets}));
        assert.deepEqual(chosen,[8,4,3,2,1,5,7,6,0].map(i=>frames[1][i===8?32:i*4+(sets[i]===-1?3:sets[i])]).filter(Boolean).map(([x,y])=>x+2048*y));
    }
    const seen=new Set();
    for(let phase=-1;phase<900;phase+=11)for(let stage of [1,2,3])for(let time of [0,60,135,221,-1]){
        chosen=[];assert(drawRage(pen,img,job,undefined,phase,{time,stage},time===-1));
        assert.equal(chosen.length,7);seen.add(chosen[0]);
    }
    assert.equal(seen.size,37);
    assert.equal(drawRage(pen,img,'剑士'),false);
});
test('JV07 试衣不落盘，混搭和换武器同帧刷新，旧外观不可污染新角色',()=>{
    const items=[{id:1,set:0,slot:0,plus:5},{id:2,set:2,slot:0,plus:10},{id:3,set:1,slot:2}];
    const inventory={items,worn:[1,0,3,0,0,0,0,0],revision:1};
    assert.equal(wornLook({inventory},items[0]).sets[0],-1);
    assert.equal(wornLook({inventory},items[1]).glow,10);
    assert.equal(wornLook({inventory}).glow,5);
    inventory.worn[0]=2;inventory.revision++;
    assert.deepEqual(wornLook({inventory}).sets,[2,-1,1,-1,-1,-1,-1,-1]);
    assert.equal(wornLook({inventory:{...inventory,worn:[]}}).sets[0],-1);
});
