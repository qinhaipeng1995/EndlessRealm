import { mapPins } from '../client/worldMap.ts';
import { explore } from '../shared/world.ts';
import { landmarkAt, collectLandmark } from '../shared/landmarks.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { biomeSprite, BIOME_CROPS } from '../client/biomeArt.ts';
import { propAt, isWalkable } from '../shared/navigation.ts';
import { createWorld, regionAt } from '../shared/world.ts';
test('图集 24 个带透明边的取样框互不相交且位于源图内', () => {
    const boxes = [];
    for (const [l, t, r, b] of BIOME_CROPS.flat()) {
        assert.ok(l >= 4 && t >= 4 && r <= 1532 && b <= 1020);
        for (const [x, y, u, v] of boxes)
            assert.ok(r + 8 <= x || l >= u + 8 || b + 8 <= y || t >= v + 8);
        boxes.push([l, t, r, b]);
    }
    assert.equal(boxes.length, 24);
});
test('负坐标与正坐标各生态按障碍位置稳定选图，首区沿用原始景物', () => {
    const world = createWorld(93),
        original = structuredClone(world);
    const seen = new Set();
    for (let i = -54; i <= 54; i++)
        for (let j = -54; j <= 54; j++) {
            const piece = propAt(world, i, j);
            if (!piece) continue;
            const sprite = biomeSprite(world, piece);
            const biome = regionAt(world, piece).index;
            if (!biome) {
                assert.equal(sprite, undefined);
                continue;
            }
            assert.deepEqual(biomeSprite(world, { ...piece }), sprite);
            assert.equal(sprite.region, biome);
            assert.equal(sprite.row < 2, piece.radius > 0);
            if (piece.radius) assert.ok(!isWalkable(world, piece));
            assert.ok(sprite.height < 150 && sprite.width >= piece.radius * 2);
            seen.add(sprite.row + ',' + sprite.region);
        }
    assert.equal(seen.size, 24);
    assert.deepEqual(world, original);
});
test('七区宝箱名与地图、奖励一致，恢复存档后不会重复领取', () => {
    const world = createWorld(93);
    const labels = [
        '林间宝箱',
        '藤叶宝箱',
        '遗迹宝箱',
        '冰晶宝箱',
        '熔火宝箱',
        '龙骨宝箱',
        '深渊宝箱',
    ];
    const seen = new Set();
    for (let x = -13; x <= 13; x++)
        for (let y = -13; y <= 13; y++) {
            const item = landmarkAt(world, x, y);
            if (item?.kind !== 'chest') continue;
            const index = regionAt(world, item).index;
            if (seen.has(index)) continue;
            seen.add(index);
            const matches = (pin) =>
                pin.kind === 'chest' && pin.x === item.x && pin.y === item.y;
            assert.ok(!mapPins(world).some(matches));
            explore(world, item);
            assert.equal(mapPins(world).find(matches)?.label, labels[index]);
            const reward = collectLandmark(world, item);
            assert.equal(reward.label, labels[index]);
            const resume = JSON.parse(JSON.stringify(world));
            assert.equal(collectLandmark(resume, item), undefined);
            assert.ok(!mapPins(resume).some(matches));
        }
    assert.equal(seen.size, 7);
});
