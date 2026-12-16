import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { WAVES } from '../configs/waves.ts';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const errors = [];
    for (const [index, leader] of [
        ...WAVES.leaders,
        'crowd',
        'warning',
    ].entries()) {
        const b = new Battle();
        b.world.seed = 93;
        b.started = true;
        b.wave = b.waves.wave = (index + 1) * 5;
        b.waves.phase = 'boss';
        b.attack = 5000;
        const positions = [
            [-111, -60],
            [-133, 47],
            [121, 30],
            [116, -73],
            [-70, 135],
            [78, 145],
            [0, -164],
        ];
        b.enemies = [
            'jelly',
            'sprinter',
            'shell',
            'spark',
            'ram',
            'guard',
            index >= 3 ? 'queen' : leader,
        ].map((kind, i) => {
            const [dx, dy] = positions[i];
            const max = WAVES.monsters[kind].hp;
            return {
                x: b.player.x + dx,
                y: b.player.y + dy,
                id: i + 1,
                kind,
                hp: max,
                max,
                elite: i >= 5,
                boss: i === 6,
                depth: 0,
                cooldown: 2000,
                flash: 0,
            };
        });
        if (leader === 'crowd') {
            b.wave = b.waves.wave = 19;
            b.waves.phase = 'fight';
            b.waves.left = 25000;
            b.waves.batch = 10;
            b.enemies = Array.from({ length: WAVES.maxCount }, (_, i) => {
                const a = i * 2.399963,
                    r = Math.sqrt((i + 7) / (WAVES.maxCount + 7));
                return {
                    ...b.enemies[i % 6],
                    id: i + 1,
                    x: b.player.x + 178 * r * Math.cos(a),
                    y: b.player.y + 262 * r * Math.sin(a),
                };
            });
        } else if (leader === 'warning') {
            b.wave = b.waves.wave = 15;
            b.enemies[6].cooldown = 0;
            b.enemies[4].warning = {
                x: 195,
                y: 345,
                left: 400,
                total: 850,
                type: 'dash',
                radius: 41,
            };
            b.enemies[2].flash = 165;
        }
        b.waves.serial = b.enemies.length;
        const p = await browser.newPage({
            viewport: { width: 390, height: 693 },
            hasTouch: true,
        });
        p.setDefaultTimeout(10000);
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text());
        });
        await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
        await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
        await p.addInitScript(
            (state) => localStorage.setItem('endless-realm.preview.1', state),
            JSON.stringify(b),
        );
        if (leader === 'crowd')
            await p.addInitScript(() => {
                const gl = WebGL2RenderingContext.prototype;
                const draw = gl.drawElementsInstanced;
                window.shadowCount = 0;
                gl.drawElementsInstanced = function (
                    mode,
                    count,
                    type,
                    offset,
                    instances,
                ) {
                    if (count === 6) window.shadowCount = instances;
                    return draw.call(
                        this,
                        mode,
                        count,
                        type,
                        offset,
                        instances,
                    );
                };
            });
        await p.goto(pathToFileURL('index.html').href);
        const click = async (text) =>
            p
                .getByText(text)
                .first()
                .evaluate((e) => e.click());
        await click(/角色外观/);
        await click('继续冒险');
        await p.clock.runFor(96);
        assert.equal(
            await p.locator('html').getAttribute('data-renderer'),
            'webgl2',
        );
        if (leader === 'crowd')
            assert.equal(
                await p.evaluate(() => window.shadowCount),
                WAVES.maxCount + 1,
            );
        await p.screenshot({ path: '.test-enemy_' + leader + '.png' });
        await p.locator('#settings').evaluate((e) => e.click());
        const saved = () =>
            p.evaluate(
                () =>
                    JSON.parse(localStorage.getItem('endless-realm.preview.1'))
                        .enemies,
            );
        const before = await saved();
        assert.equal(before.length, b.enemies.length);
        if (leader === 'warning')
            assert.ok(before[6].warning && before[4].warning);
        await click(/角色外观/);
        assert.equal(
            await p.locator('html').getAttribute('data-renderer'),
            'sprite',
        );
        assert.deepEqual(await saved(), before);
        await click('继续冒险');
        await p.clock.runFor(32);
        if (leader === 'crowd')
            await p.screenshot({ path: '.test-enemy_crowd_sprite.png' });
        if (index === 0) await p.screenshot({ path: '.test-enemy_sprite.png' });
        await p.close();
    }
    assert.deepEqual(errors, []);
    console.log('三组首领和六种普通敌人、双渲染切换与怪物状态保持通过');
} finally {
    await browser.close();
}
