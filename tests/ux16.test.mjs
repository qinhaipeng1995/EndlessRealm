import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { compactShaders, packShaders } from '../tools/compact-shaders.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { journal, deal, defeatEnemy, total, victory } from '../shared/journal.ts';
import { createParty, addMember, tickParty, restoreParty } from '../shared/party.ts';
import { createGear, awardGear } from '../shared/equipment.ts';
import { spawnDrops, bossDrops } from '../shared/drops.ts';
import { BagFilters } from '../client/bagFilters.ts';
import { milestones } from '../client/mini/journal.ts';
import { Spoils } from '../client/mini/spoils.ts';
import { MiniSave } from '../client/mini/save.ts';

test('UX16 溢出、免疫和合招的有效伤害，最近首领单独统计', () => {
    const j = journal();
    deal(j, '', 0, 30, 18);
    deal(j, '1:3', 1, 50, 10);
    deal(j, '1:3', 14, 40, 150);
    deal(j, '1:3', 3, 50, 0);
    deal(j, '1:3', 3, -10, 80);
    victory(j, '1:3', 'king');
    assert.equal(total(j.damage), 68);
    assert.equal(total(j.last.damage), 50);
    assert.equal(j.last.damage[14], 40);
    deal(j, '2:3', 1, 7, 9);
    victory(j, '2:3', 'queen');
    assert.equal(total(j.last.damage), 7);
    victory(j, '2:4', 'elder');
    assert.equal(total(j.last.damage), 0);
});
test('UX16 连斩间隔和跨区清零，最高记录保留', () => {
    const j = journal();
    defeatEnemy(j, 'a');
    j.elapsed += 2999;
    defeatEnemy(j, 'a');
    j.elapsed += 3000;
    defeatEnemy(j, 'a');
    defeatEnemy(j, 'b');
    assert.deepEqual([j.chain, j.peak, j.kills], [1, 2, 4]);
});
test('UX16 四人共享首领只扣一份血，每人独立掉落，重连后领一次', (t) => {
    t.mock.method(Math, 'random', () => 0);
    const party = createParty(2026),
        input = {};
    for (let i = 1; i <= 4; i++) {
        const b = addMember(party, i, '剑士');
        b.wave = b.waves.wave = 5;
        b.waves.phase = 'boss';
        b.level = 12;
        b.ranks[0] = 3;
        b.player = { x: 195, y: 345 };
        b.inventory = createGear(true, true);
        input[i] = { x: 0, y: 0 };
    }
    const enemies = party.members[1].enemies;
    enemies.length = 1;
    Object.assign(enemies[0], {
        kind: 'king',
        boss: true,
        elite: true,
        hp: 1,
        max: 540,
        x: 195,
        y: 226,
        cooldown: 1000,
    });
    tickParty(party, 50, input);
    const members = Object.values(party.members);
    assert.equal(total(members.map((b) => total(b.journal.damage))), 1);
    assert.equal(total(members.map((b) => total(b.journal.last.damage))), 1);
    for (const b of members)
        assert.deepEqual(
            [b.journal.gold, b.journal.stones, b.journal.shards, b.journal.stored],
            [120, 5, 3, 0],
        );
    const next = restoreParty(JSON.parse(JSON.stringify(party)));
    next.members[2].player = { x: 195, y: 226 };
    tickParty(next, 500, input);
    assert.equal(next.members[2].journal.stored + next.members[2].journal.worn, 1);
    assert.equal(next.members[1].journal.stored + next.members[1].journal.worn, 0);
    assert.equal(next.members[2].journal.shards, 3);
});
test('UX16 地面编号校验、到期与跨世界不补发', () => {
    const b = new Battle('剑士', 2026);
    b.level = 12;
    b.inventory = createGear(true, true);
    const ui = new Spoils();
    ui.observe(b, true, 0);
    b.timer = 50;
    const r = spawnDrops(b.drops, b.inventory, 12, true, 195, 227, 9, () => 0, 'king');
    b.effects.push({ kind: 'bounty', time: 0, receipt: r });
    ui.observe(b, false, 50);
    ui.show(true);
    const d = bossDrops(b.drops).get(r.pieceId);
    assert.equal(ui.destination, 'map');
    d.id++;
    ui.refresh(b);
    assert.equal(ui.destination, 'dismiss');
    b.drops.clockMs = d.expiresAt;
    ui.refresh(b);
    assert.match(ui.status, /已过期/);
    b.world.seed++;
    ui.refresh(b);
    assert(!ui.visible);
    assert.equal(b.inventory.items.length, 1);
});
test('UX16 材料与高阶装备胚有不同回执', (t) => {
    for (const level of [1, 12]) {
        const b = new Battle('剑士', 2026);
        b.level = level;
        b.inventory = createGear(true, true);
        b.wave = b.waves.wave = 5;
        b.waves.phase = 'boss';
        b.started = true;
        const e = b.enemies[0];
        Object.assign(e, { hp: 1, max: 300, boss: true, kind: 'king', x: 195, y: 316 });
        const old = Math.random;
        try {
            Math.random = () => 0.9999;
            b.strike(e, 100);
        } finally {
            Math.random = old;
        }
        const r = b.effects.find((f) => f.receipt).receipt;
        assert.equal(r.blank, level === 1 ? undefined : 5);
        assert.equal(r.pieceId, undefined);
        assert.equal(b.journal.blanks, level === 1 ? 0 : 1);
        assert.equal(r.set, 0);
    }
});
test('UX16 背包条件取交集，结果保序且不变更装备', () => {
    const f = new BagFilters(),
        s = createGear(true, true);
    for (let i = 0; i < 40; i++) awardGear(s, 12, true, () => 0);
    const before = structuredClone(s);
    f.values = [2, 0, 0];
    assert.equal(s.items.filter((p) => !s.worn.includes(p.id) && f.matches(p)).length, 40);
    f.values[2] = 2;
    assert(!s.items.some((p) => f.matches(p)));
    f.clear();
    assert.deepEqual(
        s.items.filter((p) => f.matches(p)),
        before.items,
    );
});
test('UX16 旧档不继承上局战报，七项足迹可逐项推断，首次觉醒不回退', () => {
    const b = new Battle('剑士', 2026);
    b.level = 30;
    b.started = true;
    b.inventory = createGear(true, true);
    b.ranks[0] = b.ranks[1] = 2;
    b.inventory.items[0].plus = 1;
    b.bossRecords.king.count++;
    b.job = '御剑使';
    b.energy = 100;
    b.awaken();
    b.awakened = 0;
    b.journal.kills = 66;
    const raw = JSON.stringify({ version: 1, platform: 'wx', battle: b });
    const c = new MiniSave({ getStorageSync: () => raw }, 'wx').load();
    assert.equal(c.journal.kills, 0);
    assert.deepEqual(milestones(c), Array(7).fill(true));
});

test('UX16 扩展词典逐字还原并减少实际 UTF-8 字节数', () => {
    const dir = dirname(createRequire(import.meta.url).resolve('three'));
    const raw = compactShaders(readFileSync(join(dir, 'three.module.js'), 'utf8'));
    const wide = packShaders(raw, true);
    assert(Buffer.byteLength(wide) < Buffer.byteLength(packShaders(raw)));
    const [header, ...body] = wide.split('\n');
    const words = JSON.parse(header.slice(header.indexOf('['), header.indexOf('];') + 1));
    let n = 0;
    const back = body.join('\n').replace(/\/\* @__PURE__ \*\/wrShader\(("[^"\r\n]*")\)/g, (_, s) => {
        n++;
        return JSON.stringify(JSON.parse(s).replace(/[Ā-߿]/g, (c) => words[c.charCodeAt(0) - 256]));
    });
    assert(n > 50);
    assert(back === raw);
});
