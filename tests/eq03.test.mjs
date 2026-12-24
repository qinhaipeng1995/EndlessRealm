import { requestService } from '../shared/services.ts';
import { atCamp, legacyDrop } from './fbFixtures.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outfit } from './eq03-scenes.mjs';
import { ring, settings } from './eq01-scenes.mjs';
import { GEAR } from '../configs/equipment.ts';
import { Battle } from '../shared/battle.ts';
import { restoreGear, gearStats, bagSize, comparePiece, transact } from '../shared/equipment.ts';
import { load, drag, weight, weigh, moveSpeed, lighter } from '../shared/weight.ts';
import { loadView, swapView } from '../shared/swap.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { applyGear } from '../client/mini/gearCommand.ts';
import { isUpgrade } from '../client/gearUpgrade.ts';
import { recycleList, quickPreview } from '../shared/loadout.ts';
import { spawnDrops, nearbyDrops } from '../shared/drops.ts';
import { protectionOption } from '../shared/survival.ts';
import { createParty, addMember, restoreParty, tickParty } from '../shared/party.ts';

const settle = b=>b.settle(50,0);
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);
test('EQ03 256 种防具、六职业、七档轻步与旧防具',()=>{
    const s=outfit('empty').inventory;
    const masses=[[2,4,3,1],[3,6,4,2],[4,8,5,3],[6,12,9,5]];
    for(let code=0;code<256;code++){
        let expected=8;
        for(let j=0;j<4;j++){
            const kind=(code>>(2*j))&3;
            s.items[j+1].armor=Object.keys(GEAR.armor)[kind];
            expected+=masses[kind][j];
        }
        assert.equal(load(s),expected);
        for(const job of Object.keys(GEAR.mastery))for(let k=0;k<=6;k++){
            const d=Math.max(0,expected-(job==='血怒战士'?35:32));
            close(moveSpeed(load(s),job,k),158*(1+k*.05-d*.01));
        }
    }
    assert.equal(drag(200,'法师'),8);
    for(const p of s.items){delete p.armor;p.plus=10;p.enchant='attack';p.quality=5;}
    assert.equal(load(restoreGear(s)),28);
    assert.equal(weight(),0);
    assert.equal(load(s,s.worn.map(()=>0)),0);
});
test('EQ03 实际直行、斜行、半摇杆、硬直和换职业，背包实例变化刷新',()=>{
    const b=outfit('heavy');
    close(b.moveSpeed,145.36);
    const walk=(x,y,n)=>{
        const p={...b.player};
        b.advanceActor(50,{x,y});
        close(Math.hypot(b.player.x-p.x,b.player.y-p.y),n*.05);
    };
    walk(1,0,145.36);walk(1,1,145.36);walk(.5,0,72.68);
    b.staggerMs=25;walk(1,0,72.68);
    b.job='血怒战士';walk(1,0,150.1);
    b.extras[3]=1;walk(1,0,158);
    const s=outfit('empty').inventory;
    s.revision=b.inventory.revision;
    b.inventory=s;walk(1,0,165.9);
    s.worn[2]=0;s.revision++;walk(0,1,165.9);
});
test('EQ03 30→34 留包对比、手动确认、旧装不误标记、重试不重复',()=>{
    const b=outfit(), s=b.inventory;
    settle(b);
    const p=s.items.at(-1);
    assert.equal(p.id,20);
    assert.equal(load(s),30);
    assert.equal(b.effects.find(f=>f.pieceId===20).automatic,'keep');
    assert.equal(isUpgrade(s,p,b.job),false);
    assert.notEqual(protectionOption(s,b.level,b.job)?.piece.id,p.id);
    assert.match(comparePiece(s,p,b.job),/防御 \+6.*移速 -2%/);
    assert.deepEqual(gearStats(s,b.job),{attack:70,defense:55,hp:134});
    const v=loadView(s,23,b.job,20);
    assert.equal(v.command.type,'gear');
    assert.equal(v.loss,2);
    assert.match(v.weight,/158 → 154.8/);
    assert.equal(applyPartyAction(b,v.command),'');
    assert.equal(s.swaps,undefined);
    assert.equal(b.stats.defense,61);
    close(b.moveSpeed,154.84);
    assert.ok(applyPartyAction(b,v.command));
    assert.equal(load(s),34);
    assert.equal(applyPartyAction(b,loadView(s,23,b.job,3).command),'');
    close(b.moveSpeed,158);
});
test('EQ03 三个空首饰预留，不计实重，不阻止手动确认',()=>{
    const b=outfit('reserve');
    settle(b);
    assert.equal(load(b.inventory),27);
    const v=loadView(b.inventory,23,b.job,20);
    assert.equal(v.held,3);
    assert.equal(v.loss,0);
    assert.match(b.effects.find(f=>f.pieceId===20).delta,/穿后余 1 点，空槽预留 3 点/);
    assert.equal(applyPartyAction(b,v.command),'');
    assert.equal(b.moveSpeed,158);
});
test('EQ03 同批不同槽顺序试算，竞争同槽跳过降速高分件',()=>{
    const b=outfit('empty'),s=b.inventory;
    // 选择非轻甲精通职业，避免原有四件精通保护先于负重筛选。
    b.job='元素术士';
    s.items[1].armor='light';
    const drop=(slot,armor,quality=4)=>ring(b,{slot,armor,quality,set:s.items[slot].set,affix:s.items[slot].affix,amount:4}).piece;
    const a=drop(2,'heavy'), c=drop(3,'heavy'), d=drop(3,'light');
    settle(b);
    assert.equal(s.worn[2],a.id);
    assert.equal(s.worn[3],d.id);
    assert.ok(s.items.includes(c));
    assert.equal(load(s),32);
    assert.equal(b.moveSpeed,158);
    assert.equal(s.swaps.length,2);
});
test('EQ03 四人同帧各自计重，重连保留职业和轻步，不保存派生速度',()=>{
    const party=createParty(782), inputs={};
    const modes=['empty','heavy','tank','heavy'];
    for(let i=0;i<4;i++){
        const b=addMember(party,i+1,'剑士'), preset=outfit(modes[i]);
        b.level=23;b.job=preset.job;b.inventory=preset.inventory;
        b.extras[3]=i===3?2:0;
        inputs[i+1]={x:1,y:0};
    }
    const run=p=>{
        const team=Object.values(p.members), xs=team.map(b=>b.player.x);
        tickParty(p,50,inputs);
        team.forEach((b,i)=>close(b.player.x-xs[i],[158,145.36,150.1,161.16][i]*.05));
    };
    run(party);
    const json=JSON.stringify(party);
    assert.doesNotMatch(json,/"(moveSpeed|weight)":/);
    run(restoreParty(JSON.parse(json)));
});
test('EQ03 满包危险装备留地，安全空槽可直接穿，旧装不会丢失',()=>{
    const b=outfit('full'), s=b.inventory;
    settle(b);
    assert.equal(bagSize(s),40);
    assert.equal(s.worn[2],3);
    assert.equal(nearbyDrops(b.drops,b.player).filter(d=>d.piece).length,1);
    assert.ok(b.effects.some(f=>f.label?.includes('背包已满')));
    s.items=s.items.filter(p=>p.slot!==6||p.id!==s.worn[6]);
    s.worn[6]=0;s.revision++;
    const id=ring(b,{quality:5}).piece.id;
    settle(b);
    assert.equal(s.worn[6],id);
    assert.equal(bagSize(s),40);
});
test('EQ03 提速白装免自动拆、快捷跳过、明确例外确认才能分解',()=>{
    const b=outfit('heavy'),s=b.inventory;
    settings(b,'salvage',true);
    const p=ring(b,{slot:2,quality:0,armor:'cloth',affix:'defense',amount:1}).piece;
    settle(b);
    assert.ok(s.items.includes(p));
    assert.ok(lighter(s,p,b.job));
    assert.ok(!recycleList(s,23,b.job,false,-1).includes(p));
    const include=[p.id];
    const c={type:'quick',mode:'recycle',rare:false,slot:-1,include,
        preview:quickPreview(s,23,b.job,'recycle',false,-1,-1,include)};
    assert.ok(applyPartyAction(b,c));
    assert.ok(applyPartyAction(b,{...c,confirmedOld:true}));
    atCamp(b);
    const one={verb:'dismantle',ids:[p.id]};
    assert.ok(applyPartyAction(b,requestService(b,one)));
    assert.ok(b.inventory.items.some(t=>t.id===p.id));
    assert.equal(applyPartyAction(b,requestService(b,{...one,confirmedSingle:true})),'');
    assert.ok(!b.inventory.items.some(t=>t.id===p.id));
    assert.equal(b.inventory.workshop.essence,11);
});
test('EQ03 轻步、其他槽位变化拒绝过期确认，保存失败回滚，EQ02 旧装可手动换回',()=>{
    const b=outfit('bag'),s=b.inventory;
    const v=loadView(s,23,b.job,20);
    b.extras[3]=1;
    assert.match(applyPartyAction(b,v.command),/移速/);
    b.extras[3]=0;
    const cmd={action:'toggle',id:20,revision:s.revision,context:v.command.context,preview:v.command.preview};
    assert.match(applyGear(b,cmd,()=>false),/保存失败/);
    assert.equal(b.inventory,s);
    close(b.moveSpeed,158);
    assert.ok(transact(s,23,s.revision,8,'toggle').ok);
    assert.match(applyPartyAction(b,v.command),/变化/);
    assert.ok(transact(s,23,s.revision,8,'toggle').ok);
    s.swaps=[{old:20,slot:2,current:3}];
    const back=swapView(s,23,b.job,20);
    assert.match(back.weight,/154.8/);
    assert.equal(applyPartyAction(b,back.command),'');
    close(b.moveSpeed,154.84);
    assert.equal(s.swaps,undefined);
});
for(const legacy of [true,false]) test('EQ03 96 组拾取不自动降速，'+(legacy?'原掉落重放':'神器起改掉装备胚'),()=>{
    let count=0,items=0,blanks=0;
    for(let n=0;n<96;n++){
        let seed=20261223+n;
        const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
        const b=new Battle('剑士',782);
        b.level=23;b.job=Object.keys(GEAR.mastery)[n%6];
        const s=b.inventory;
        settings(b,'salvage',true);
        for(let i=0;i<40;i++) {
            const id=s.next;
            while(s.next===id) (legacy?legacyDrop:spawnDrops)(b.drops,s,23,false,b.player.x,b.player.y,0,random);
            b.effects=[];
            settle(b);
            assert.equal(b.moveSpeed,158);
        }
        count+=+s.worn.every(Boolean);
        items+=bagSize(s);
        blanks+=s.workshop?.blanks.reduce((a,v)=>a+v,0)??0;
    }
    assert.deepEqual([count,items],legacy?[93,2604]:[92,2479]);
    assert.equal(blanks>0,!legacy);
});
