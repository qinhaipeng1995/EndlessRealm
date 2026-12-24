import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../shared/world.ts';
import { stepWaves, createWaves } from '../shared/waves.ts';
import { movePlayer, playerOpen, isWalkable, bridgeSlope, bridgeY, riverX, safePoint } from '../shared/navigation.ts';
import { drawBridges } from '../client/bridges.ts';

test('双向上桥会车，精英近身普攻仍能命中，玩家移动时两种新招均不堵桥',()=>{
    for (const d of [-1,1]) for (const affix of ['ring','sweep']) {
        const world=createWorld(2026);
        const player={x:331+55*d, y:90-28-.67*55*d};
        const e={x:331-22*d,y:90+.67*22*d,id:1,kind:'guard',elite:true,affix,
            flash:0, depth:0, hp:220,max:220,cooldown:0};
        const a={world,wave:1,waves:{...createWaves(),wave:1,batch:99},enemies:[e],player};
        let hit=0;
        for(let n=0;n<130;n++) {
            if(n>=74)movePlayer(world, player,-2*d,1.34*d);
            hit+=stepWaves(a,40);
            assert.ok(playerOpen(world,player)&&isWalkable(world,e));
            assert.ok(!e.warning);
        }
        assert.ok(hit>0);
        assert.ok((player.x-331)*d<-42);
    }
});
