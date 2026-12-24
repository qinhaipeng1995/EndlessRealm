import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { ELITES } from '../configs/elites.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [];
    for (const [i, affix] of ELITES.rotation.entries()) {
        const b = new Battle();
        b.started = true;
        b.level = 9;
        b.attack = 5000;
        b.world.seed = 93;
        b.wave = b.waves.wave = [4, 6, 7, 8, 9][i];
        b.waves.phase = 'fight';
        b.waves.batch = 12;
        b.waves.left = 22000;
        b.enemies = [
            [affix === 'sweep' || affix === 'ring' ? -96 : 118, affix === 'sweep' || affix === 'ring' ? 0 : -61],
            [-140, 92],
            [-75, -136],
            [115, 122],
            [-145, -75],
            [27, -168],
            [-73, 153],
        ].map(([x, y], j) => ({
            ...b.enemies[0],
            id: j + 1,
            elite: j === 0,
            kind:
                j === 0
                    ? ['shell', 'guard', 'sprinter', 'shell', 'guard'][i]
                    : ['jelly', 'sprinter', 'shell'][j % 3],
            affix: j === 0 ? affix : undefined,
            max: 220,
            hp: 220,
            x: b.player.x + x,
            y: b.player.y + y,
            cooldown: j ? 2000 : 0,
        }));
        b.waves.serial = b.enemies.length;
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
            reducedMotion: i === 2 ? 'reduce' : 'no-preference',
        });
        p.setDefaultTimeout(8000);
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('requestfailed', (r) => errors.push(r.url()));
        await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
        await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
        await p.addInitScript((raw) => {
            if (!localStorage.getItem('endless-realm.preview.1'))
                localStorage.setItem('endless-realm.preview.1', raw);
            window.arcs = [];
            window.texts = [];
            const c = CanvasRenderingContext2D.prototype,
                arc = c.arc,
                fill = c.fillText;
            c.arc = function (...args) {
                if (this.canvas.width === 780)
                    window.arcs.push(args.slice(0, 3));
                return arc.apply(this, args);
            };
            c.fillText = function (...args) {
                window.texts.push(args[0]);
                return fill.apply(this, args);
            };
        }, JSON.stringify(b));
        await p.goto(pathToFileURL('index.html').href);
        const click = async (t) =>
            p
                .getByText(t)
                .first()
                .evaluate((e) => e.click());
        await click('继续冒险');
        await p.clock.runFor(560);
        await p.screenshot({ path: '.test-elite_' + affix + '.png' });
        await p.locator('#settings').evaluate((e) => e.click());
        const { arcs, texts, save } = await p.evaluate(() => ({
            arcs: window.arcs,
            texts: window.texts,
            save: JSON.parse(localStorage.getItem('endless-realm.preview.1')),
        }));
        const mark = save.enemies[0].warning;
        assert.equal(mark.type, ELITES.moves[affix].type);
        assert.ok(texts.some((s) => s.includes(ELITES.moves[affix].hint)));
        const points = [mark, ...(mark.extras ?? [])];
        assert.equal(points.length, affix === 'twin' ? 2 : 1);
        for (const q of points)
            assert.ok(
                arcs.some(
                    ([x, y, r]) =>
                        Math.abs(x - q.x) < 0.01 &&
                        Math.abs(y - q.y) < 0.01 &&
                        r === mark.radius,
                ),
            );
        await p.reload();
        await click('继续冒险');
        const resumed = await p.evaluate(
            () =>
                JSON.parse(localStorage.getItem('endless-realm.preview.1'))
                    .enemies[0].warning,
        );
        assert.deepEqual(resumed, mark);
        await p.clock.runFor(mark.left + 100);
        await p.locator('#settings').evaluate((e) => e.click());
        const after = await p.evaluate(() =>
            JSON.parse(localStorage.getItem('endless-realm.preview.1')),
        );
        assert.ok(after.hp < save.hp);
        assert.ok(!after.enemies[0].warning);
        await p.close();
        console.log(affix, '预警与结算坐标一致，重载后命中');
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
