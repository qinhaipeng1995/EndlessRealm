import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapPins } from '../client/worldMap.ts';
import { createWorld, centerOf, explore, regionAt } from '../shared/world.ts';
import { createLost } from '../shared/lost.ts';
import { landmarkAt, collectLandmark } from '../shared/landmarks.ts';
import { bridgeY, riverX, isWalkable } from '../shared/navigation.ts';
import { campAt } from '../shared/camps.ts';
test('迷雾内可导航到已接委托的坐标，不提前展示地标', () => {
    const w = createWorld(12);
    w.patrol = { home: '0,0', stage: 0, kills: 0 };
    const start = mapPins(w);
    const marker = start.find((p) => p.kind === 'patrol');
    assert.ok(marker);
    assert.ok(!start.some((p) => p.kind === 'chest' || p.kind === 'spring'));
    const r = regionAt(w, marker);
    assert.equal(w.explored[r.cx + ',' + r.cy], undefined);
    w.patrol.stage = 2;
    w.patrol.kills = 200;
    const end = mapPins(w).find((p) => p.kind === 'patrol');
    const home = campAt(w, 0, 0);
    assert.deepEqual([end.x, end.y], [home.x, home.y]);
    assert.match(end.label, /交付/);
});
test('出生标记和营地分别定位，未知区块不泄露战利品和桥位', () => {
    const w = createWorld(42);
    const lost = createLost();
    lost.chests.push({ id: 1, items: [], stones: 1, ...centerOf(2, 0) });
    assert.deepEqual(
        mapPins(w, lost)
            .map((i) => i.kind)
            .sort(),
        ['camp', 'origin'],
    );
    explore(w, centerOf(2, 0));
    const pins = mapPins(w, lost);
    assert.equal(pins.filter((i) => i.kind === 'lost').length, 1);
    assert.ok(pins.some((i) => i.kind === 'camp' && i.x === campAt(w, 2, 0).x));
    lost.chests = [];
    assert.ok(!mapPins(w, lost).some((i) => i.kind === 'lost'));
});
test('地图只显示未领取的林间宝箱与治愈泉', () => {
    const w = createWorld(11);
    for (const [cx, cy] of [
        [-1, 0],
        [0, 1],
    ]) {
        const item = landmarkAt(w, cx, cy);
        const hasPin = () =>
            mapPins(w).some(
                (i) => i.kind === item.kind && i.x === item.x && i.y === item.y,
            );
        assert.ok(!hasPin());
        explore(w, item);
        assert.ok(hasPin());
        assert.ok(collectLandmark(w, item));
        assert.ok(!hasPin());
    }
});
test('负区块与地图边界桥梁唯一、坐标与通行判定一致', () => {
    const w = createWorld(160);
    for (let i = -3; i <= 3; i++)
        for (let k = -3; k <= 3; k++) {
            const y = bridgeY(i, k),
                x = riverX(w.seed, i, y),
                r = regionAt(w, { x, y });
            for (let j = -1; j <= 1; j++) explore(w, centerOf(r.cx + j, r.cy));
            const matches = mapPins(w).filter(
                (p) => p.kind === 'bridge' && p.x === x && p.y === y,
            );
            assert.equal(matches.length, i % 2 ? 0 : 1);
            assert.ok(isWalkable(w, {x,y}));
        }
});
