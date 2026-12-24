import { requestService } from '../shared/services.ts';
import { atCamp } from './fbFixtures.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scene, ring } from './eq01-scenes.mjs';
import { garden } from './eq02-scenes.mjs';
import { applyGear } from '../client/mini/gearCommand.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { applyVault, emptyVault, vaultPreview } from '../shared/vault.ts';
import { onDeath } from '../shared/lost.ts';
import { swapView, swapIssue } from '../shared/swap.ts';
import { recycleList, quickPreview } from '../shared/loadout.ts';
import { bagSize, gearStats, restoreGear, salvagePreview, transact } from '../shared/equipment.ts';

function recycle(b,include=[],confirmedOld=false) {
    return {type:'quick',mode:'recycle',rare:false,slot:-1,include,confirmedOld,
        preview:quickPreview(b.inventory,b.level,b.job,'recycle',false,-1,-1,include)};
}
const view = b => swapView(b.inventory,b.level,b.job,19);

test('EQ02 R1 补空不留旧件，旧存档无历史，拒绝伪造记录',()=>{
    const b=scene('fill');
    b.settle(50,0);
    assert.equal(restoreGear(b.inventory).swaps,undefined);
    const s=garden('bag').inventory;
    assert.deepEqual(restoreGear(s).swaps,[{slot:6,old:19,current:20}]);
    for (const swaps of [[...s.swaps,...s.swaps], [{slot:0,old:19,current:1}],
        [{slot:6,old:20,current:20}],[{slot:6,old:19,current:42}], [null]]) {
        assert.throws(()=>restoreGear({...s,swaps}),/换装/);
    }
    delete s.swaps;
    assert.equal(restoreGear(s).swaps,undefined);
});

test('EQ02 R1 真实掉落、满包原位换回、属性与精通一致、保留升级点、回执不重放',()=>{
    const b=garden('full'), s=b.inventory, v=view(b);
    const snapshot=structuredClone(s.items);
    b.points=3;
    assert.deepEqual(v.before,{attack:59,defense:44,hp:121});
    assert.deepEqual(v.after,{attack:54,defense:44,hp:121});
    assert.match(v.trained,/轻甲精通 3\/4 不变/);
    assert.equal(v.bonus,'套装奖励不变');
    assert.equal(bagSize(s),40);
    b.hp=17;
    s.gold+=20;
    s.revision++;
    assert.equal(applyPartyAction(b,v.command),'');
    assert.deepEqual(gearStats(s,b.job),v.after);
    assert.equal(b.hp,17);
    assert.equal(b.points,3);
    assert.equal(bagSize(s),40);
    assert.equal(s.worn[6],19);
    assert.deepEqual(s.items,snapshot);
    assert.equal(s.swaps,undefined);
    assert.match(applyPartyAction(b,v.command),/失效/);
    b.settle(50,0);
    assert.equal(s.worn[6],19);
});

test('EQ02 R1 手动改穿使原配对永久失效，旧件仍默认保护，穿上旧件后清除',()=>{
    const b=garden('bag'),s=b.inventory,command=view(b).command;
    for (const id of [20,20]) {
        assert.ok(transact(s,23,s.revision,id,'toggle').ok);
        assert.equal(s.swaps[0].current,0);
        assert.equal(view(b),undefined);
        assert.match(applyPartyAction(b,command),/失效/);
    }
    assert.ok(!recycleList(s,23,b.job,false,-1).some(p=>p.id===19));
    assert.ok(transact(s,23,s.revision,19,'toggle').ok);
    assert.equal(s.swaps,undefined);
});

test('EQ02 R1 后续明确提升只移动对应部位的盾，不复制或删除旧物',()=>{
    const b=garden('bag'),s=b.inventory;
    ring(b,{slot:5,quality:5});
    b.settle(50,0);
    assert.equal(s.swaps.length,2);
    ring(b,{quality:5});
    b.settle(50,0);
    assert.deepEqual(s.swaps.find(p=>p.slot===6),{slot:6,old:20,current:22});
    assert.equal(s.swaps.find(p=>p.slot===5).old,6);
    assert.equal(s.items.filter(p=>p.id===19).length,1);
    assert.ok(recycleList(s,23,b.job,false,-1).some(p=>p.id===19));
    assert.equal(applyPartyAction(b,swapView(s,23,b.job,20).command),'');
    assert.deepEqual(s.swaps.map(p=>p.slot),[5]);
});

test('EQ02 R1 普通分解与快捷清单跳过旧件，例外需逐件确认，撤销无损',()=>{
    const b=garden('bag'),s=b.inventory;
    assert.ok(!salvagePreview(s).some(p=>p.id===19));
    assert.deepEqual(recycleList(s,23,b.job,false,-1).map(p=>p.id).sort(),[17,18]);
    const before=structuredClone(s);
    for(const cmd of [recycle(b,[19]),recycle(b,[19,19],true),recycle(b,[17],true),
        {...recycle(b),include:[19],confirmedOld:true},{...recycle(b),include:null}]) {
        assert.ok(applyPartyAction(b,cmd));
        assert.deepEqual(s,before);
    }
    const chosen=recycle(b,[19],true);
    assert.ok(applyPartyAction(b,chosen));
    atCamp(b);
    const one = {verb:'dismantle',ids:[19]};
    assert.ok(applyPartyAction(b,requestService(b,one)));
    assert.ok(applyPartyAction(b,requestService(b,{...one,ids:[17,19],confirmedSingle:true})));
    const confirmed = requestService(b,{...one, confirmedSingle:true});
    assert.equal(applyPartyAction(b,confirmed),'');
    const after=b.inventory;
    assert.equal(after.stones,before.stones);
    assert.equal(after.swaps,undefined);
    assert.equal(after.worn[6],20);
    assert.equal(after.items.length,before.items.length-1);
    assert.ok(after.workshop.essence>10);
    const bulk=requestService(b,{verb:'dismantle',ids:[17,18]});
    assert.equal(applyPartyAction(b,bulk),'');
    assert.equal(b.inventory.items.length,17);
    assert.ok(applyPartyAction(b,confirmed));
    assert.equal(b.inventory.stones,before.stones);
});

test('EQ02 R1 锁定、养成、品质和整套推荐保护不可被本次选中绕过',()=>{
    for (const change of [{locked:true},{plus:1},{enchant:'attack'},{fail:1},{quality:2},{amount:100}]) {
        const b=garden('bag'),s=b.inventory;
        Object.assign(s.items.find(p=>p.id===19),change);
        const before=structuredClone(s);
        assert.ok(applyPartyAction(b,recycle(b,[19],true)),JSON.stringify(change));
        assert.deepEqual(s,before);
    }
});

test('EQ02 R1 版本过期、职业、等级、已锁当前件、死亡拒绝提交',()=>{
    const b=garden('bag'),s=b.inventory,v=view(b);
    assert.match(swapIssue(s,23,'剑士',v.command),/失效/);
    assert.match(swapIssue(s,22,b.job,v.command),/失效/);
    b.level=22;
    assert.match(applyPartyAction(b,view(b).command),/等级/);
    b.level=23;
    s.items.find(p=>p.id===20).locked=true;
    assert.match(applyPartyAction(b,v.command),/失效/);
    assert.match(applyPartyAction(b,view(b).command),/解锁/);
    b.hp=0;
    assert.match(applyPartyAction(b,view(b).command),/救援/);
    assert.equal(s.worn[6],20);
});

test('EQ02 R1 单机保存失败完整回滚，留点可重试，重复不扣物',()=>{
    const b=garden('bag'),s=b.inventory,v=view(b);
    b.points=1;
    const before=structuredClone(s);
    assert.match(applyGear(b,v.command,()=>{throw Error('故障')}),/保存失败/);
    assert.deepEqual(b.inventory,before);
    assert.equal(applyGear(b,v.command,()=>true),'已换回');
    assert.equal(b.inventory.worn[6],19);
    assert.equal(b.points,1);
    assert.match(applyGear(b,v.command,()=>true),/失效/);
});

test('EQ02 R1 单件分解、仓库取走、死亡遗失清理记录',()=>{
    for (const op of ['deposit','loss','salvage']) {
        const b=garden('bag'),s=b.inventory,p=view(b).old;
        if(op==='deposit'){
            const vault=emptyVault();
            assert.equal(applyVault(b,vault,{type:'deposit',id:p.id,revision:0,preview:vaultPreview(p)}),'');
            assert.equal(vault.items.length,1);
        } else if(op==='loss') {
            onDeath(b.lost,s,b.player,()=>0);
            assert.ok(b.lost.chests[0].items.some(q=>q.id===19));
        } else assert.ok(transact(s,23,s.revision,19,'salvage').ok);
        assert.ok(!s.items.some(q=>q.id===19));
        assert.equal(restoreGear(s).swaps,undefined);
    }
});

import { MiniSave } from '../client/mini/save.ts';
test('EQ02 R1 换回存档写入报错时回读核对，外部改写与坏档不能覆盖',()=>{
    for(const mode of ['before','after','concurrent','bad']){
        let raw=mode==='bad'?'not-json':JSON.stringify({version:1,platform:'wx',battle:garden('bag')});
        let writes=0;
        const store=new MiniSave({getStorageSync:()=>raw,setStorageSync:(_,v)=>{
            writes++;
            if(mode==='before' && writes===1)throw Error('空间不足');
            if(mode==='concurrent')raw='other';
            else raw=v;
            if(mode==='after')throw Error('回执丢失');
        }},'wx');
        const b=store.load();
        if(mode==='bad'){
            assert.equal(store.save(b,true),false);
            assert.equal(writes,0);
            continue;
        }
        const cmd=view(b).command;
        const attempt=()=>applyGear(b,cmd,()=>store.save(b,true));
        if(mode==='concurrent'){
            assert.match(attempt(),/保存失败/);
            assert.equal(store.writable,false);
            assert.match(attempt(),/保存失败/);
            assert.equal(raw,'other');
            assert.equal(writes,1);
            continue;
        }
        if(mode==='before'){
            assert.match(attempt(),/保存失败/);
            assert.equal(store.writable,true);
            assert.equal(b.inventory.worn[6],20);
        }
        assert.equal(attempt(),'已换回');
        assert.equal(JSON.parse(raw).battle.inventory.worn[6],19);
    }
});
