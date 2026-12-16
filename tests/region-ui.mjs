import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { Battle } from '../shared/battle.ts';
import { explore } from '../shared/world.ts';
import { WAVES } from '../configs/waves.ts';
import { viewpoint } from './region-point.mjs';
import { regionHint } from '../client/regionForm.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [];
    for (let form = 1; form <= 7; form++) {
        const index = Math.min(6, form),
            spec = WAVES.regions[index];
        const b = new Battle();
        b.world.seed = 93;
        b.player = viewpoint(b.world, index);
        explore(b.world, b.player);
        b.level = 23;
        b.job = '御剑使';
        b.started = true;
        b.attack = 3000;
        b.waves.phase = 'fight';
        b.wave = b.waves.wave = 8;
        b.waves.batch = 9;
        b.waves.left = 24000;
        b.enemies = [
            [-78, -65],
            [118, -135],
            [93, 117],
            [-143, 88],
            [27, -180],
            [123, -11],
        ].map(([dx, dy], i) => ({
            ...b.enemies[0],
            x: b.player.x + dx,
            y: b.player.y + dy,
            id: i + 1,
            max: 200,
            hp: i === 0 && form === 7 ? 90 : i === 1 && index === 6 ? 100 : 200,
            kind: i < 3 ? spec.kind : ['jelly', 'sprinter', 'guard'][i - 3],
            variant: i < 3 ? index : undefined,
            elite: i === 0,
            cooldown: i ? 2700 : 0,
            flash: i === 2 ? 165 : 0,
        }));
        if (index === 4)
            Object.assign(b.enemies[0], {
                x: b.player.x - 39,
                y: b.player.y - 30,
            });
        b.waves.serial = b.enemies.length;
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
        });
        p.setDefaultTimeout(9000);
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('requestfailed', (r) => errors.push(r.url()));
        await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
        await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
        await p.addInitScript((state) => {
            localStorage.setItem('endless-realm.preview.1', state);
            window.poses = [];
            window.cues = [];
            const ctx = CanvasRenderingContext2D.prototype,
                draw = ctx.drawImage,
                fill = ctx.fillText;
            ctx.drawImage = function (img, ...args) {
                if (img.src?.endsWith('/waymarks.webp'))
                    window.lastLandmark = this.canvas.dataset.layer || 'main';
                if (img.src?.endsWith('/region_forms.webp'))
                    window.poses.push([args[1] / 160 + 1, args[0] / 160]);
                return draw.call(this, img, ...args);
            };
            ctx.fillText = function (...args) {
                window.cues.push(args[0]);
                return fill.apply(this, args);
            };
        }, JSON.stringify(b));
        await p.goto(pathToFileURL('index.html').href);
        const click = async (text) =>
            p
                .getByText(text)
                .first()
                .evaluate((e) => e.click());
        await click('继续冒险');
        await p.clock.runFor(16);
        for (let retry = 0; retry < 8; retry++) {
            await p.waitForTimeout(50);
            await p.clock.runFor(8);
            if (await p.evaluate(() => window.poses.length)) break;
        }
        await p.clock.runFor(48);
        const { poses, cues } = await p.evaluate(() => ({
            poses: window.poses,
            cues: window.cues,
        }));
        assert.ok(
            poses.some(([row]) => row === form),
            JSON.stringify(poses),
        );
        assert.ok(poses.some(([row, pose]) => row === index && pose === 3));
        if ([3, 4, 5].includes(index))
            assert.ok(poses.some(([row, pose]) => row === index && pose === 2));
        assert.ok(
            cues.some((t) => t.includes(spec.name)),
            cues.slice(-8).join(','),
        );
        assert.ok(
            cues.includes(
                regionHint({ ...b.enemies[0], followUp: index === 5 }),
            ),
            cues.slice(-8).join(','),
        );
        await p.screenshot({ path: '.test-region_' + form + '.png' });
        if (form === 7 || form === 3) {
            await p.locator('#settings').evaluate((e) => e.click());
            await click(/角色外观/);
            await click('继续冒险');
            await p.clock.runFor(48);
            assert.equal(
                await p.locator('html').getAttribute('data-renderer'),
                'webgl2',
            );
            await p.screenshot({ path: '.test-region_gl_' + form + '.png' });
            const layer = p.locator('canvas[data-layer="scenery"]');
            assert.equal(await layer.count(), 1);
            assert.ok(
                await layer.evaluate(
                    (c) => !!c.nextElementSibling?.getContext('webgl2'),
                ),
            );
            if (form === 7)
                assert.equal(
                    await p.evaluate(() => window.lastLandmark),
                    'scenery',
                );
            await p.locator('#settings').evaluate((e) => e.click());
            await click(/角色外观/);
            assert.ok(await layer.isHidden());
        }
        await p.close();
        console.log(form, spec.name);
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
