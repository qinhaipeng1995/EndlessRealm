// WR01 只读复现。仅创建内存战斗，直接执行不读写任何玩家存档。
import assert from 'node:assert/strict';

const version = process.argv[2] ?? '12';
if (!/^\d{1,3}$/.test(version)) throw Error('请传入归档末位版本号');
const source = (file) => import(`../../../build/integration_16_0_${version}/${file}.ts`);
const { Battle } = await source('shared/battle');
const { createWaves, stepWaves } = await source('shared/waves');
const { createParty, addMember, tickParty } = await source('shared/party');
const { safety } = await source('shared/boundaries');
const { FRONT_SIZE, frontKey } = await source('shared/fronts');
const { WAVES } = await source('configs/waves');
const { CONTACT } = await source('configs/contact');
const { waveBonus } = await source('configs/ranged');
const idle = { x: 0, y: 0 };
const dt = 50;

function start(wave, job = '剑士') {
    let seed = 782;
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
    const b = new Battle(job, 782);
    Object.assign(b, { started: true, wave, enemies: [], waves: createWaves(), player: { x: 195, y: 345 } });
    stepWaves(b, 0);
    assert(!safety(b));
    return b;
}

function wait(b, ms) {
    for (let t = 0; t < ms; t += dt) b.step(dt, idle);
}

function replay(job, inCamp) {
    const b = start(14, job);
    // 固定早期存活条件，构造波尾残怪。没有模拟前 13 波养成和死亡时的物品结算。
    b.shield = 100000;
    wait(b, 28000);
    const prior = new Set(b.enemies.map((e) => e.id));
    b.shield = b.hurt = 0;
    b.takeHit(999999);
    assert.equal(b.hp, 0);
    wait(b, 15000);
    assert.equal(b.waves.left, 2000);
    b.revive();
    assert(safety(b));
    assert.equal(b.shield, 8000);
    wait(b, inCamp);
    assert.equal(b.waves.left, 2000);
    const shield = b.shield;
    let outside = 0;
    for (let t = 0; b.hp && b.wave < 15 && t < 12000; t += dt) {
        b.step(dt, safety(b) ? { x: 1, y: 1 } : idle);
        if (!safety(b)) outside += dt;
    }
    assert.deepEqual([b.wave, b.waves.phase, outside], [15, 'boss', 4000]);
    assert(b.enemies.some((e) => e.boss));
    const remaining = b.enemies.filter((e) => prior.has(e.id)).length;
    return { job, inCamp, shield, outside, prior: prior.size, remaining, hp: b.hp };
}

// 从第 14 波直接开场。首次无额外保护，后续使用游戏原有的回营和护盾。
function consecutive(job) {
    const b = start(14, job);
    let field = 0;
    const intervals = [];
    const marks = [];
    for (let i = 0; i < 2400 && b.wave === 14; i++) {
        if (!b.hp) b.revive();
        b.step(dt, safety(b) ? { x: 1, y: 1 } : idle);
        if (!safety(b)) field += dt;
        if (!b.hp || b.wave === 15) {
            intervals.push(field);
            marks.push([b.wave, b.waves.phase, b.waves.left]);
            field = 0;
        }
    }
    assert.equal(b.wave, 15);
    assert.equal(intervals.reduce((sum, ms) => sum + ms, 0), WAVES.fightMs + CONTACT.rest);
    console.log(job, '各段野外时间', intervals, '每段结束阶段', marks);
}

function opening(wave, job) {
    const b = start(wave, job);
    b.shield = 8000; // 独立压力样本，假设出营时还有完整复活保护。
    let field = 0;
    while (b.hp && b.wave === wave && field < 32000) {
        b.step(dt, idle);
        field += dt;
    }
    return { wave, job, field, kills: b.kills, hp: b.hp, next: b.wave };
}

function checkBoundaries() {
    const b = start(15);
    const boss = b.enemies.find((e) => e.boss);
    const hp = boss.hp = Math.round(boss.max / 5);
    b.takeHit(999999);
    b.revive();
    wait(b, 10000);
    assert(b.enemies.includes(boss));
    assert.equal(boss.hp, hp);
    assert.equal(b.wave, 15);
    console.log('首领复活前后生命', hp, boss.hp, '上限', boss.max);

    const d = start(14);
    d.front = frontKey(d.player);
    d.player = { x: 195 + FRONT_SIZE, y: 345 };
    d.step(dt, idle);
    d.wave = d.waves.wave = 18;
    d.waves.left = 7000;
    d.hp = 0;
    d.revive();
    const far = d.resting['1,0'];
    assert.deepEqual([d.front, d.wave, far.wave, far.waves.left], ['0,0', 14, 18, 7000]);
    console.log('回城后出生战区', d.wave, '原战区', far.wave, far.waves.left);

    const party = createParty(782);
    const a = addMember(party, 1, '剑士');
    const m = addMember(party, 2, '法师');
    a.hp = 0;
    a.downMs = 15000;
    m.player = { x: 195, y: 345 };
    m.shield = 10000;
    const inputs = { 1: idle, 2: idle };
    tickParty(party, 3000, inputs);
    assert.equal(m.waves.left, 27000);
    m.hp = 0;
    tickParty(party, 3000, inputs);
    assert.equal(m.waves.left, 27000);
    console.log('同区有队友战斗 3 秒后剩 27 秒，全倒再过 3 秒仍剩', m.waves.left);
}

function compare() {
    // 只比较波头与时间下限，不估计玩家胜率。
    const rows = [12, 14, 26, 28, 46, 48].map((wave) => {
        const b = start(wave);
        const jelly = b.enemies.find((e) => e.kind === 'jelly' && !e.elite && !e.ranged && !e.variant);
        const attack = Math.round(WAVES.monsters.jelly.attack * (1 + .04 * (wave - 1) + waveBonus(wave)));
        return { wave, first: b.enemies.length + (b.waves.waiting?.length ?? 0), hp: jelly.max, attack };
    });
    console.table(rows);
    const cycle = WAVES.fightMs + CONTACT.rest;
    console.log('剩 2 秒时续打、原波重打、回退两普通波至下一首领的毫秒数',
        2000 + CONTACT.rest, cycle, cycle * 3);
    const high = start(99);
    high.waves.left = dt;
    wait(high, dt + CONTACT.rest);
    assert.equal(high.waves.phase, 'boss');
    for (const e of high.enemies) if (e.boss) e.hp = 0;
    high.shield = 10000;
    wait(high, dt + WAVES.restMs);
    assert.equal(high.wave, 101);
    console.log('模拟移除第 100 波首领后进入', high.wave);
}

const original = Math.random;
try {
    console.log('dev.16.0.' + version, '时间单位为毫秒');
    console.table(['剑士', '法师'].flatMap((job) => [0, 10000].map((t) => replay(job, t))));
    for (const job of ['剑士', '法师']) consecutive(job);
    console.table(['剑士', '法师'].flatMap((job) => [12, 14].map((wave) => opening(wave, job))));
    checkBoundaries();
    compare();
} finally {
    Math.random = original;
}
