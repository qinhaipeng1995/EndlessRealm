import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { GEAR } from '../configs/equipment.ts';
import { bagSize } from '../shared/equipment.ts';
import { spawnDrops } from '../shared/drops.ts';
import { settings } from './eq01-scenes.mjs';
import { createParty } from '../shared/party.ts';
import { enterTraveler, splitTraveler } from '../server/traveler.mjs';

let bag=0, fill=0, upgrades=0, scrap=0, white=0;
for (let n=0;n<96;n++){
    let seed=20261223+n;
    const rng=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const b=new Battle('剑士',782);
    b.level=23;
    b.job=Object.keys(GEAR.mastery)[n%6];
    const s=b.inventory;
    settings(b,'salvage',true);
    for(let i=0;i<40;i++){
        const start=s.next;
        while(s.next===start)spawnDrops(b.drops,s,b.level,false,b.player.x,b.player.y,0,rng);
        b.effects=[];
        const before=s.stones;
        b.settle(50,0);
        const fx=b.effects.find(f=>f.kind==='loot'&&f.pieceId===start);
        assert.ok(fx);
        if(fx.automatic==='salvage'){
            assert.equal(s.stones,before+1);
            assert.ok(!s.items.some(p=>p.id===start));
            scrap++;
        }else if(fx.automatic==='fill'||fx.automatic==='upgrade'){
            assert.ok(s.worn.includes(start));
            if(fx.automatic==='fill')fill++;
            else upgrades++;
            if(s.items.find(p=>p.id===start).quality===0)white++;
        }
        assert.equal(new Set(s.items.map(p=>p.id)).size,s.items.length);
        assert.equal(Object.keys(b.drops.cells).length,0);
    }
    bag+=bagSize(s);
    const {hero,visit}=splitTraveler(b);
    const next=enterTraveler(createParty(879),1,b.isMage?'法师':'剑士',hero,undefined);
    assert.deepEqual(next.inventory,s);
    const back=enterTraveler(createParty(782),1,b.isMage?'法师':'剑士',splitTraveler(next).hero,visit);
    assert.deepEqual(back.inventory,s);
}
console.log({bag,fill,upgrades,scrap,white});
assert.deepEqual({bag,fill,upgrades,scrap,white},{bag:2587,fill:767,upgrades:292,scrap:486,white:395});
