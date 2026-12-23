import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import {
    awardGear,
    salvageBatch,
    salvagePreview,
} from '../shared/equipment.ts';
import { nearbyDrops } from '../shared/drops.ts';
import { landmarkAt } from '../shared/landmarks.ts';
const idle = { x: 0, y: 0 };
test('实际战斗先蓄力，击杀掉落，远处不加经验，靠近才升级', () => {
    const b = new Battle();
    b.started = true;
    b.xp = b.goal - 1;
    b.enemies.length = 1;
    Object.assign(b.enemies[0], { x: b.player.x + 125, y: b.player.y, hp: 1 });
    b.step(50, idle);
    assert.ok(b.pending);
    assert.equal(b.kills, 0);
    for (let i = 0; i < 20; i++) b.step(50, idle);
    assert.equal(b.kills, 1);
    assert.equal(b.xp, b.goal - 1);
    assert.equal(b.level, 1);
    assert.equal(nearbyDrops(b.drops, b.player).length, 1);
    for (let i = 0; i < 12; i++) b.step(50, { x: 1, y: 0 });
    assert.equal(b.level, 2);
    assert.equal(b.wave, 1);
    assert.equal(b.points, 1);
});
test('批量分解保护穿戴、高品质和养成，旧请求无效', () => {
    const b = new Battle(),
        s = b.inventory;
    for (let i = 0; i < 6; i++) awardGear(s, 10, false, () => 0);
    s.worn[0] = 2;
    s.items[2].quality = 2;
    s.items[3].plus = 1;
    s.items[4].enchant = 'hp';
    assert.deepEqual(
        salvagePreview(s).map((p) => p.id),
        [6],
    );
    const revision = s.revision;
    assert.equal(salvageBatch(s, 10, revision), 1);
    assert.equal(salvageBatch(s, 10, revision), 0);
    assert.equal(s.items.length, 5);
});
test('远行、区块奖励与死亡回收进入战斗结算', () => {
    const b = new Battle();
    b.started = true;
    const loot = landmarkAt(b.world, -1, 0);
    b.player = { x: loot.x, y: loot.y };
    b.step(30, idle);
    const gold = b.inventory.gold;
    b.step(30, idle);
    assert.equal(gold, b.inventory.gold);
    assert.ok(gold > 0);
    for (let i = 0; i < 7; i++) awardGear(b.inventory, 10, false, () => 0);
    b.wear();
    assert.equal(b.inventory.worn[0], 0);
    b.level = 3;
    b.wear();
    b.hp = 1;
    Object.assign(b.enemies[0], b.player, { cooldown: 0,kind:"jelly",arrival:0,swing:{target:0,angle:Math.PI,left:50,total:260} });
    b.step(50, idle);
    assert.equal(b.hp, 0);
    assert.equal(b.lost.chests.length, 1);
    assert.equal(b.inventory.worn[0], 1);
    b.revive();
    b.player = { x: loot.x, y: loot.y };
    b.step(30, idle);
    assert.equal(b.lost.chests.length, 0);
    assert.equal(b.inventory.items.length, 7);
});
test('转职不可重复，觉醒到级且充满才生效', () => {
    for (const job of ['御剑使', '血怒战士']) {
        const b = new Battle();
        b.promote(job);
        assert.equal(b.job, '剑士');
        b.level = 15;
        b.promote(job);
        b.promote('御剑使');
        assert.equal(b.job, job);
        b.energy = 100;
        b.awaken();
        assert.equal(b.awakened, 0);
        b.level = 30;
        b.awaken();
        assert.equal(b.energy, 0);
        b.started = true;
        b.step(50, idle);
        assert.ok(
            job === '御剑使'
                ? b.effects.some((f) => f.kind === 'ring')
                : b.power > 40,
        );
    }
});
