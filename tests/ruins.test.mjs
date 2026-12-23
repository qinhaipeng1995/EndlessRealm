import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { ruinAt, ruinStage, ruinTarget, advanceRuin } from '../shared/ruins.ts';
import { createWorld, regionAt, explore } from '../shared/world.ts';
import { playerOpen,isWalkable, movePlayer } from '../shared/navigation.ts';
import { navigator } from '../shared/route.ts';
import { mapPins } from '../client/worldMap.ts';
import {
    createParty,
    addMember,
    tickParty,
    restoreParty,
} from '../shared/party.ts';

function setup() {
    const b = new Battle();
    b.started = true;
    b.level = 5;
    b.world = createWorld(93);
    return b;
}
test('地域种子和负坐标反查，地标领取及跨区不改变石碑、星印、秘匣的位置', () => {
    for (let seed = 0; seed < 60; seed++) {
        const w = createWorld(seed);
        for (const x of [-13, -5, -1, 1, 5, 13])
            for (const y of [-8, -4, 0, 4, 8]) {
                const r = ruinAt(w, x, y);
                for (const p of [r.clue, r.west, r.east, r.gate]) {
                    assert.ok(isWalkable(w, p));
                    const { cx, cy } = regionAt(w, p);
                    assert.equal(ruinAt(w, cx, cy)?.key, r.key);
                    (w.claimed ??= {})[cx + ',' + cy] = true;
                }
                assert.deepEqual(ruinAt(w, x, y), r);
            }
    }
});
test('5 级开放营地传闻，石碑前不揭示秘匣和遗迹坐标，完成后隐藏目标', () => {
    const b = setup(),
        w = b.world,
        r = ruinAt(w, -1, 0);
    const pins = (level) =>
        mapPins(w, b.lost, level).filter((i) => i.kind === 'ruin');
    assert.equal(pins(4).length, 0);
    assert.equal(pins(5).length, 2);
    assert.ok(pins(5).every((x) => x.label === '星纹石碑'));
    b.player = { ...r.clue };
    b.level = 4;
    assert.equal(advanceRuin(b), undefined);
    b.level = 5;
    b.player = { ...r.west };
    assert.equal(advanceRuin(b), undefined);
    b.player = { ...r.clue };
    advanceRuin(b);
    assert.deepEqual(w.waypoint, r.west);
    assert.equal(pins(5)[0].label, '星辉遗迹');
    b.player = { ...r.east };
    advanceRuin(b);
    assert.equal(ruinStage(w, r), 5);
    assert.equal(advanceRuin(b), undefined);
    assert.equal(pins(5)[0].label, '星印 1/2');
    b.player = { ...r.west };
    advanceRuin(b);
    assert.equal(pins(5)[0].label, '星辉秘匣');
    b.player = { ...r.gate };
    advanceRuin(b);
    assert.equal(w.waypoint, undefined);
    assert.equal(pins(5).length, 1);
});
test('读档、死亡和再次靠近不重复发奖，保留已有导航', () => {
    const b = setup(),
        r = ruinAt(b.world, -1, 0);
    b.world.waypoint = { x: 17, y: 99 };
    const { gold, stones, revision } = b.inventory;
    for (const pt of [r.clue, r.west, r.east]) {
        b.player = { ...pt };
        advanceRuin(b);
        b.world = JSON.parse(JSON.stringify(b.world));
    }
    b.player = { ...r.gate };
    b.hp = 0;
    assert.equal(advanceRuin(b), undefined);
    b.hp = 70;
    assert.match(advanceRuin(b), /秘匣/);
    b.world = JSON.parse(JSON.stringify(b.world));
    assert.equal(advanceRuin(b), undefined);
    assert.deepEqual(b.world.waypoint, { x: 17, y: 99 });
    assert.equal(b.inventory.gold, gold + r.gold);
    assert.equal(b.inventory.stones, stones + r.stones);
    assert.equal(b.inventory.revision, revision + 1);
});
test('从出生地按箭头绕障碍过桥完成双向遗迹，全程可行走', () => {
    for (const seed of [93, 782, 2026, 41, 12, 907])
        for (const x of [-1, 1]) {
            const b = setup(),
                w = (b.world = createWorld(seed)),
                r = ruinAt(w, x, 0),
                guide = navigator();
            w.waypoint = { ...r.clue };
            for (let i = 0; i < 900 && ruinStage(w, r) !== 8; i++) {
                const t = guide(w, b.player, w.waypoint),
                    dx = t.x - b.player.x,
                    dy = t.y - b.player.y;
                const f = Math.min(1, 7.9 / Math.hypot(dx, dy));
                movePlayer(w, b.player, dx * f, dy * f);
                explore(w, b.player);
                advanceRuin(b);
                assert.ok(playerOpen(w, b.player));
            }
            assert.equal(
                ruinTarget(w, r),
                undefined,
                JSON.stringify({
                    seed,
                    x,
                    p: b.player,
                    stage: ruinStage(w, r),
                }),
            );
        }
});
test('好友同一世界各自解谜，创建者退出后重入保留进度与独立奖励', () => {
    const party = createParty(93),
        a = addMember(party, 1, '剑士'),
        b = addMember(party, 2, '法师');
    const r = ruinAt(a.world, -1, 0),
        idle = { x: 0, y: 0 };
    a.level = b.level = 5;
    a.attack = b.attack = 10000;
    const start = a.inventory.gold;
    for (const p of [r.clue, r.west]) {
        a.player = { ...p };
        b.player = { ...p };
        tickParty(party, 50, { 1: idle, 2: idle });
    }
    a.player = { ...r.east };
    b.player = { ...r.east };
    tickParty(party, 50, { 2: idle });
    assert.equal(ruinStage(a.world, r), 3);
    assert.equal(ruinStage(b.world, r), 7);
    const back = restoreParty(JSON.parse(JSON.stringify(party)));
    const peer = back.members[2];
    peer.player = { ...r.gate };
    tickParty(back, 100, { 2: idle });
    assert.equal(peer.inventory.gold, start + r.gold);
    assert.equal(back.members[1].inventory.gold, start);
    assert.equal(ruinStage(back.members[1].world, r), 3);
});
