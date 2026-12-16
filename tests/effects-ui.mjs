import { chromium } from 'playwright-core';
import { Battle } from '../shared/battle.ts';
import { SKILLS } from '../configs/skills.ts';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [];
    for (const [i, job] of Object.keys(SKILLS.branches).entries()) {
        const mage = i >= 2,
            b = new Battle(mage ? '法师' : '剑士');
        b.job = job;
        b.level = 48;
        b.world.seed = 93;
        b.started = true;
        b.energy = 100;
        b.attack = 550;
        b.wave = b.waves.wave = i === 1 ? 10 : 8;
        b.waves.phase = i === 1 ? 'boss' : 'fight';
        b.waves.left = 25000;
        b.waves.batch = 10;
        b.ranks = [i === 0 ? 5 : 0, i === 3 ? 5 : 0, 5];
        b.extras = [0, 1, 1, 1, 1];
        b.frost = i === 3 ? 5 : 0;
        b.enemies = Array.from({ length: i === 2 ? 38 : 12 }, (_, j) => {
            const a = j * 2.399963,
                r = 98 + (j % 5) * 17;
            const boss = i === 1 && j === 0;
            const max =
                (i === 0 && j < 10) || (i === 2 && j % 3 === 0) ? 1 : 1100;
            return {
                ...b.enemies[0],
                kind: boss
                    ? 'elder'
                    : ['jelly', 'sprinter', 'guard', 'shell'][j % 4],
                boss,
                elite: boss,
                id: j + 1,
                max,
                hp: max,
                cooldown: boss ? 0 : 4000,
                x: boss ? 195 : 195 + Math.cos(a) * r,
                y: boss ? 211 : 345 + Math.sin(a) * r * 1.15,
            };
        });
        b.waves.serial = b.enemies.length;
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
            reducedMotion: i === 1 ? 'reduce' : 'no-preference',
        });
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text());
        });
        p.setDefaultTimeout(7000);
        await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
        await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
        await p.addInitScript(
            ([state, mage]) => {
                localStorage.setItem(
                    'endless-realm.preview.1' + (mage ? '.mage' : ''),
                    state,
                );
                window.labels = [];
                const ctx = CanvasRenderingContext2D.prototype,
                    fill = ctx.fillText;
                ctx.fillText = function (...args) {
                    window.labels.push(String(args[0]));
                    return fill.apply(this, args);
                };
            },
            [JSON.stringify(b), mage],
        );
        await p.goto(
            pathToFileURL('index.html').href + (mage ? '?class=mage' : ''),
        );
        await p.getByText('继续冒险').evaluate((e) => e.click());
        await p.locator('#awaken').evaluate((e) => e.click());
        await p.evaluate(() => {
            window.labels = [];
        });
        await p.clock.runFor(i === 3 ? 112 : 176);
        assert.equal(await p.innerText('#toast'), SKILLS.branches[job][1]);
        const labels = await p.evaluate(() => window.labels);
        if (i !== 1) assert.ok(!labels.some((s) => s.includes('物防')));
        if (i === 0 || i === 2)
            assert.ok(labels.includes('连斩'), labels.slice(-15).join(','));
        if (i === 1)
            assert.ok(
                labels.some((s) => /\d\.\ds/.test(s)),
                labels.slice(-15).join(','),
            );
        await p.screenshot({
            path: '.test-' + ['rage', 'swords', 'meteor', 'summon'][i] + '.png',
        });
        await p.clock.runFor(688);
        if (i === 0 || i === 3)
            await p.screenshot({
                path: i === 0 ? '.test-sweep.png' : '.test-comet.png',
            });
        await p.close();
    }
    assert.deepEqual(errors, []);
    console.log('四职业觉醒、密集连斩、减弱动态和首领倒计时通过');
} finally {
    await browser.close();
}
