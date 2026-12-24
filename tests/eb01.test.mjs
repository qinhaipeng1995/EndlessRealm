import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../shared/world.ts';
import { createWaves, stepTeamWaves, stepWaves } from '../shared/waves.ts';
import { ELITES } from '../configs/elites.ts';
import { Battle } from '../shared/battle.ts';
import { PartyLink } from '../client/partyLink.ts';
import { GuideDrill } from '../client/mini/guideDrill.ts';
import * as nav from '../shared/navigation.ts';

const point = (x,y) => ({x,y});
function duel(affix, x=95, y=345, distance=100) {
    const e = {id:1, kind:'guard', hp:200, max:200, age:5000, cooldown:0,
        depth:0, flash:0, elite:true, affix, x, y};
    return {wave:1, waves:{...createWaves(),wave:1,batch:80}, enemies:[e], player:point(x+distance,y)};
}
function advance(a, players, ms) {
    const hits = [];
    while (ms>0) {
        const d=stepTeamWaves(a, Math.min(ms,50), players);
        if (d.some(n=>n>0)) hits.push(d.map(n=>n>0));
        ms-=50;
    }
    return hits;
}

test('1,824 处原桥位按旧河号保留一半，旧岸走廊、坡度、桥面宽度和地图岸线一致',()=>{
    let seen=0, kept=0;
    for (const seed of [0,17,51,206,2026,4294967295]) {
        const w=createWorld(seed);
        for (let i=-8;i<8;i++) for (let k=-9;k<=9;k++) {
            const y=90+640*k-i*1170, x=nav.riverX(w.seed,i,y);
            assert.equal(nav.bridgeY(i,k),y);
            assert.equal(nav.bridgeBand(i,y),k);
            assert.equal(nav.bridgeSlope(i,k),!i&&!k?-.67:-.26);
            assert.ok(nav.isWalkable(w,{x,y}));
            seen++;
            if (i%2) {
                assert.ok(nav.retiredBridge(x));
                assert.equal(nav.surface(w,x,y),0);
                assert.equal(nav.surface(w,nav.riverX(w.seed,i,y+165),y+165),0);
            } else {
                kept++;
                assert.ok(nav.riverIndex(x)===i);
                for (const sign of [-1,1]) {
                    assert.ok(nav.deck(w.seed,x,y+66*sign));
                    assert.ok(!nav.deck(w.seed,x,y+66.1*sign));
                    for (const u of [-54,54]) {
                        const v=y+nav.bridgeSlope(i,k)*u;
                        assert.ok(nav.deck(w.seed,x+u,v+81*sign));
                        assert.ok(!nav.deck(w.seed,x+u,v+82*sign));
                    }
                }
            }
        }
    }
    assert.deepEqual([seen,kept],[1824,912]);
});
test('引道、桥上、招式与桥相交、寻桥和临水时均不启动新招，旧桥目标自动失效',()=>{
    for (const affix of ['sweep','ring']) {
        for (const [x,y,dx] of [[296,110,95],[331,90,100],[180,165,-100],[446,445,96],[95,345,95]]) {
            const a=duel(affix,x,y,dx);
            a.world=createWorld(2026);
            if (x===95) a.enemies[0].via=point(261,137);
            stepWaves(a,20);
            assert.ok(!a.enemies[0].warning);
        }
        const a=duel(affix);
        a.world=createWorld(2026);
        a.enemies[0].via=point(1560,200);
        stepWaves(a,20);
        assert.equal(a.enemies[0].via,undefined);
        assert.equal(a.enemies[0].warning.type,affix);
    }
});
test('横扫按最近目标锁向，含两条扇边与外缘，转向、跑出和读档后均无二次追踪',()=>{
    const a=duel('sweep'), e=a.enemies[0];
    const players=[point(95,460),a.player,point(95,228),point(-40,345)];
    stepTeamWaves(a,20,players);
    assert.equal(e.warning.heading,0);
    assert.deepEqual(advance(a,players,1100),[]);
    const end=[point(175,425),point(175,265),point(227,345),point(175,425.5)];
    assert.deepEqual(advance(JSON.parse(JSON.stringify(a)),end,300),[[true,true,true,false]]);
    assert.deepEqual(advance(a,[point(227.1,345),point(5,345),point(95,245),point(95,445)],300),[]);
});
test('雷环内侧安全、两条边均命中，预警中断线重入剩余 50 毫秒，四人各判一次',()=>{
    const a=duel('ring');
    stepWaves(a,20);
    assert.deepEqual(advance(a,[a.player],1300),[]);
    const b=JSON.parse(JSON.stringify(a));
    assert.equal(b.enemies[0].warning.left,50);
    const end=[69.9,70,140,140.1].map(r=>point(95,345+r));
    assert.deepEqual(advance(b,end,350),[[false,true,true,false]]);
    a.enemies[0].hp=0;
    assert.deepEqual(advance(a,end,350),[]);
});
test('新招起手距离两端均包含，超出边界不施放',()=>{
    for (const [key,min,max] of [['sweep',37,116],['ring',80,130]]) {
        for (const d of [min,min-1,max,max+1]) {
            const a=duel(key,95,345,d);
            stepWaves(a,10);
            const e=a.enemies[0];
            // 36 的重叠输入会先由玩家与精英的实体碰撞推回 37。
            if (d<37) assert.ok(Math.hypot(e.x-a.player.x,e.y-a.player.y)>=37);
            assert.equal(!!e.warning,Math.max(37,d)>=min&&d<=max,key+' '+d);
        }
    }
});
test('剑士和法师练习横扫、雷环，原地受击、侧移、向内和向外均可复现',()=>{
    for (const job of ['剑士','法师']) for (const i of [3,4]) {
        for (const dx of i===3?[0,1]:[0,-1,1]) {
            const d=new GuideDrill(job,true,i);
            d.replay(true);
            d.begin(1,110,360);
            if (dx) d.move(1,i===3?110:110+80*dx,i===3?270:360);
            for(let t=0;t<=2300;t+=20) {
                if(t===660)d.release(1);
                d.update(t);
            }
            assert.ok(d.resolved);
            assert.equal(d.hit,dx===0,[job,i,dx].join('/'));
        }
    }
});
test('新客户端遇到旧服务端主动离席并提示更新，避免无警示伤害',async()=>{
    const calls=[];
    let error='';
    const link=new PartyLink({job:'剑士',platform:'wx',seat:1,room:'123456'},()=>point(0,0),()=>assert.fail(),s=>error=s,{
        async request(o) {
            calls.push(o.op);
            if(o.op==='join')assert.equal(o.eliteVersion,ELITES.version);
            return {statusCode:200,data:{battle:new Battle(),ticket:'old',peers:[]}};
        },
    });
    await link.join();
    assert.match(error,/版本不同/);
    assert.deepEqual(calls,['join','leave']);
});
