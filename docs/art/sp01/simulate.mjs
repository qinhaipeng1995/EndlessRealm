// SP01 R1 只读归档的数值试算。使用 Node 24 在项目根目录运行。
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Battle } from '../../../build/integration_16_0_6/shared/battle.ts';
import { MINI } from '../../../build/integration_16_0_6/configs/mini.ts';
import { RULES } from '../../../build/integration_16_0_6/configs/battle.ts';
import { WAVES } from '../../../build/integration_16_0_6/configs/waves.ts';
import { CONTACT } from '../../../build/integration_16_0_6/configs/contact.ts';

const seeds = [0, 17, 51, 206, 2026, 4294967295];
const turns = [{x:1,y:0}, {x:0,y:1}, {x:-1,y:0}, {x:0,y:-1}];
const rates = [1, 2, 3];
const hz = Math.round(1000 / MINI.frameMs);
assert.equal(hz, 60);
const seconds = 60;

function sample(job, seed, rate, coarse) {
    const random = Math.random;
    let n = seed;
    Math.random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
    try {
        const b = new Battle(job);
        let deaths = 0;
        const frames = [];
        // 所有组按同一战斗时间轴每秒转向，避免把操作频率混入步长差异。
        for (let t = 0; t < seconds; t++) {
            const input = turns[t % turns.length];
            for (let frame = 0; frame < hz / rate; frame++) {
                for (let i = 0; i < (coarse ? 1 : rate); i++) {
                    if (!b.hp) b.revive();
                    b.step(MINI.frameMs * (coarse ? rate : 1), input);
                    if (!b.hp) deaths++;
                    while (b.points) b.learn(b.offers[0]);
                }
            }
            frames.push({
                wave:b.wave, kills:b.kills, level:b.level, xp:b.xp, hp:b.hp, deaths,
                items:b.inventory.items.length, enemies:b.enemies.length,
                x:Math.round(b.player.x*100)/100, y:Math.round(b.player.y*100)/100,
            });
        }
        return frames;
    } finally {
        Math.random = random;
    }
}

const rows = [];
for (const job of ['剑士', '法师']) {
    for (const seed of seeds) {
        const baseline = sample(job, seed, 1, false);
        for (const rate of [2, 3]) {
            const split = sample(job, seed, rate, false);
            assert.deepEqual(split, baseline);
            const large = sample(job, seed, rate, true);
            const changed = Object.keys(baseline[0]).filter(k => large.some((f,i) => f[k] !== baseline[i][k]));
            rows.push({job,seed,rate,changed,baseline:baseline.at(-1),split:split.at(-1),large:large.at(-1)});
        }
    }
}
const summary = [2,3].map(rate => {
    const group = rows.filter(r => r.rate === rate);
    return {rate, cases:group.length, sameSplit:group.length,
        changedLarge:group.filter(r => r.changed.length).length,
        changedKills:group.filter(r => r.baseline.kills !== r.large.kills).length,
        changedHealth:group.filter(r => r.baseline.hp !== r.large.hp).length};
});
const round = n => Math.round(n*1000)/1000;
const trials = rates.map(rate => ({
    rate, fightSeconds: WAVES.fightMs/1000/rate, restSeconds: round(CONTACT.rest/1000/rate),
    slamMs:round(RULES.slam.warning/rate),
    // 假设从圆心直线满速离开，判定恰好在边线上仍命中。
    startBeforeMs: round((RULES.slam.warning - RULES.slam.radius / RULES.speed * 1000)/rate),
    bounceMs:round(CONTACT.bounce.warning/rate),
    flameMs:round(RULES.fireDelay/rate), shieldMs:round(RULES.shieldTime/rate),
    steps:rate*hz
}));
const limits = [60,45,36,30,24,20,15].map(fps => ({
    fps, oldMax:round(MINI.catchup*fps/hz), proposedMax:round(6*fps/hz)
}));
const result = {hz,seconds,summary,trials,limits,rows};
writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(result,null,4)+'\n');
console.log(JSON.stringify({summary,trials,limits,examples:rows.slice(0,2)},null,2));
