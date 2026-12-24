import { Battle } from '../shared/battle.ts';
import { ring, prepare } from './eq01-scenes.mjs';

export function outfit(mode='field') {
    const b = new Battle('剑士',782);
    Object.assign(b,{started:true,job:'御剑使',level:23,shield:15000});
    const s=b.inventory;
    for (let slot=0;slot<8;slot++){
        const p={id:s.next++,slot,level:23,set:slot===2?1:0,quality:3,plus:0,fail:0,
            affix:slot===2?'defense':'attack',amount:2,enchant:null};
        if(slot>=1 && slot<=4) p.armor=slot===1?'heavy':'light';
        s.items.push(p);
        s.worn[slot]=p.id;
    }
    if (mode==='reserve') s.worn.fill(0,5);
    if (mode==='tank'||mode==='heavy'||mode==='protect') {
        if (mode==='tank') b.job='血怒战士';
        for(const p of s.items) if(p.armor)p.armor='heavy';
    }
    s.revision++;
    b.hp=b.maxHealth;
    if(mode==='empty')return b;
    if(mode==='protect'){
        prepare(b,{slot:2,set:1,quality:0,armor:'cloth',affix:'defense'},false);
        return b;
    }
    for (const [slot,quality,set,armor] of [
        [6,5,2],[4,5,2,'light'],[1,0,2,'light'],[2,0,2,'leather'],[0,1,2],[4,2,1,'light'],
        [2,0,2,'cloth'],[3,0,0,'light'],[7,1,0],[0,5,0],[5,4,1],
    ]) prepare(b,{slot,quality,set,armor},false);
    if (mode==='full') while(s.items.length<48)prepare(b,{quality:2},false);
    if(mode==='tank'||mode==='heavy')return b;
    ring(b, {slot:2,armor:'heavy',quality:3,set:2,affix:'defense',amount:2});
    if(mode!=='field'&&mode!=='reserve'&&mode!=='full')b.settle(50,0);
    return b;
}
