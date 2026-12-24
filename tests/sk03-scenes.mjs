import { Battle } from '../shared/battle.ts';
import { example } from './sk02-scenes.mjs';
import assert from 'node:assert/strict';

export function switching(job='剑士',risk=false) {
    const b=example(job,9);
    const ref=new Battle(job,2026);
    for(const [i,k] of [0,0,2,8,1,3,8].entries()){
        ref.level=i+2;ref.points=1;
        assert.ok(ref.offers.includes(k));
        ref.learn(k);
    }
    b.ranks=ref.ranks;b.extras=ref.extras;b.frost=ref.frost;b.formation=ref.formation;
    assert.equal(b.activeGroup,2);
    assert.deepEqual(b.offers,[2,3,5]);
    if(risk){
        const e=b.enemies[3];
        e.kind='ram';
        e.warning={type:'dash',x:b.player.x+23,y:b.player.y-24,left:810,total:850,radius:44};
    }
    return b;
}
