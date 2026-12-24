import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    createWaves,
    stepTeamWaves,
    stepWaves,
    enemyXp,
} from '../shared/waves.ts';
import {
    createParty,
    addMember,
    tickParty,
    restoreParty,
} from '../shared/party.ts';
import { WAVES } from '../configs/waves.ts';
import { ELITES } from '../configs/elites.ts';

function arena(wave) {
    const a = {
        wave,
        waves: createWaves(),
        player: { x: 195, y: 345 },
        enemies: [],
    };
    stepWaves(a, 0);
    return a;
}
function attack(a, affix) {
    const e = a.enemies[0];
    a.enemies.splice(1);
    Object.assign(e, {
        arrival: 0,
        affix,
        elite: true,
        kind: 'guard',
        id: 1,
        x: affix === 'sweep' ? 95 : 70,
        y: 345,
        hp: 999,
        max: 999,
        cooldown: 0,
        flash: 0,
    });
    return e;
}
function advance(a, ms) {
    let hit = 0;
    while (ms > 0) {
        hit += stepWaves(a, Math.min(ms, 50));
        ms -= 50;
    }
    return hit;
}
test('第 4 波起只强化近战精英，每区最多同时一只，首领波和地域机制不叠加', () => {
    const seen = new Set();
    for (let wave = 1; wave <= 20; wave++) {
        const a = arena(wave);
        let last = -Infinity;
        for (let t = 0; t < 30000; t += 50) {
            const marked = a.enemies.filter((e) => e.affix);
            assert.ok(marked.length <= 1);
            for (const e of marked) {
                assert.ok(
                    wave >= 4 &&
                        wave % 5 !== 0 &&
                        e.elite &&
                        !e.variant &&
                        !e.boss,
                );
                assert.ok(t - last >= ELITES.spacingMs);
                last = t;
                seen.add(e.affix);
                assert.equal(enemyXp(e), 2);
            }
            if (wave % 5) a.enemies.length = 0;
            stepWaves(a, 50);
        }
        if (wave % 5) assert.equal(a.waves.phase, 'rest');
    }
    assert.deepEqual(seen, new Set(ELITES.rotation));
});
test('精英五招锁定原落点，提前走开免伤，击杀取消攻击，存档恢复剩余读条', () => {
    for (const key of ELITES.rotation) {
        const a = arena(7),
            e = attack(a, key);
        stepWaves(a, 50);
        const { radius, warning } = ELITES.moves[key];
        assert.equal(e.warning.radius, radius);
        assert.equal(e.warning.left, warning);
        assert.equal(advance(a, warning - 50), 0);
        const stayed = structuredClone(a),
            cancelled = structuredClone(a);
        a.player.x += 100;
        assert.equal(stepWaves(a, 50), 0);
        assert.ok(stepWaves(stayed, 50) > 0);
        cancelled.enemies.length = 0;
        assert.equal(stepWaves(cancelled, 50), 0);
    }
});
test('双星分别判断两处落点，四人各结算一次，离圈玩家无伤', () => {
    const a = arena(6),
        e = attack(a, 'twin');
    const players = [
        a.player,
        { x: 195, y: 439 },
        { x: 310, y: 330 },
        { x: 198, y: 340 },
    ];
    stepTeamWaves(a, 50, players);
    assert.deepEqual(e.warning.extras, [players[1]]);
    let hits;
    for (let t = 0; t < ELITES.moves.twin.warning; t += 50)
        hits = stepTeamWaves(a, 50, players);
    assert.ok(hits[0] > 0);
    assert.deepEqual(hits, [hits[0], hits[0], 0, hits[0]]);
});
test('好友房读档和创建者离线后保留双星两处落点，空房冻结倒计时', () => {
    const p = createParty(93),
        a = addMember(p, 1, '剑士'),
        b = addMember(p, 2, '法师');
    const e = attack(a, 'twin');
    a.player = { x: 195, y: 345 };
    b.player = { x: 195, y: 439 };
    a.attack = b.attack = 6000;
    const idle = { x: 0, y: 0 };
    tickParty(p, 50, { 1: idle, 2: idle });
    assert.equal(e.warning.extras.length, 1);
    const restored = restoreParty(JSON.parse(JSON.stringify(p)));
    const peer = restored.members[2];
    const before = peer.hp;
    tickParty(restored, 500, {});
    assert.deepEqual(peer.enemies[0].warning, e.warning);
    tickParty(restored, e.warning.left, { 2: idle });
    assert.ok(peer.hp < before);
    assert.equal(peer.enemies[0].warning, undefined);
});
for (const affix of ['sweep','ring']) {
    test(affix+' · 房主离线后预警冻结，四席恢复按锁定点结算，内外安全区不受伤', () => {
        const p = createParty(93);
        const players = [1,2,3,4].map(i=>addMember(p,i,i%2?'剑士':'法师'));
        const e = attack(players[0], affix);
        e.x = 95; e.y = 393;
        const coords = [[195,393],[180,393],[95,233],[95,453]];
        const idle = {x:0,y:0};
        for(const [j,b] of players.entries()){
            b.attack=6000;
            b.player={x:coords[j][0], y:coords[j][1]};
        }
        tickParty(p, 50, {1:idle,2:idle,3:idle});
        assert.equal(e.warning.type,affix);
        const restored=restoreParty(JSON.parse(JSON.stringify(p)));
        tickParty(restored,500,{});
        assert.deepEqual(restored.members[2].enemies[0].warning,e.warning);
        const first=restored.members[2].hp;
        tickParty(restored,e.warning.left,{2:idle,3:idle,4:idle});
        assert.ok(restored.members[2].hp<first);
        for (const j of [3,4])
            assert.equal(restored.members[j].hp,players[j-1].hp);
        assert.ok(!restored.members[2].enemies[0].warning);
        const after=restored.members[2].hp;
        tickParty(restored,170,{1:idle,2:idle,3:idle,4:idle});
        assert.equal(restored.members[2].hp,after);
    });
}
test('第二波分批投放，存档恢复不重复，清场补怪不超过上限，时钟保持 30 秒', () => {
    const a = arena(2);
    const first = a.enemies.length;
    advance(a, 100);
    assert.equal(a.enemies.length, first);
    advance(a, 50);
    assert.equal(a.enemies.length, first + 2);
    assert.equal(a.waves.splitSize, 3);
    const copy = JSON.parse(JSON.stringify(a));
    advance(a, 1500);
    advance(copy, 1500);
    assert.deepEqual(JSON.stringify(a), JSON.stringify(copy));
    assert.equal(a.enemies.length, first + 3);
    assert.equal(a.waves.splitSize, undefined);
    for (let t = 1650; t < 30000; t += 50) {
        a.enemies.length = 0;
        stepWaves(a, 50);
    }
    assert.equal(a.waves.extrasSent, WAVES.extraLimit);
    assert.equal(a.waves.serial, first + 11 * 3 + WAVES.extraLimit);
    assert.equal(a.waves.phase, 'rest');
    advance(a, 2000);
    assert.equal(a.wave, 3);
    assert.equal(a.waves.extrasSent, undefined);
});
