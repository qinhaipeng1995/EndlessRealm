// 只读采样原版出招层。根目录执行 node docs/art/eb02/record.mjs
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { MINI } from '../../../build/integration_16_0_1/configs/mini.ts';
import assert from 'node:assert/strict';

const base = 'build/integration_16_0_1';
const root = 'docs/art/eb02/';
const bundle = await build({
    stdin: {
        contents: [
            "export { drawField } from './client/mini/field.ts'",
            "export { drawEnemyStrike } from './client/mini/enemyStrike.ts'",
            "export { drawVolley } from './client/ranged.ts'",
            "export { Battle } from './shared/battle.ts'",
            "export { MINI } from './configs/mini.ts'",
        ].join('\n'),
        resolveDir: base,
    },
    write: false,
    bundle: true,
    format: 'iife',
    globalName: 'reference',
});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const assets = Object.fromEntries(
        MINI.assets.map((name) => [
            name,
            'data:image/webp;base64,' +
                readFileSync(base + '/build/mini/wx/assets/' + name + '.webp', 'base64'),
        ]),
    );
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const [frames, field] = await page.evaluate(async (sources) => {
        const { drawField, drawEnemyStrike, drawVolley, Battle, MINI } = reference;
        const tiles = document.createElement('canvas');
        tiles.width = 112 * 12;
        tiles.height = 112 * 13;
        const pen = tiles.getContext('2d');
        const types = ['touch', 'slam', 'dash', 'shot', 'shot', 'shot'];
        for (let row = 0; row < 12; row++) {
            for (let n = 0; n < 12; n++) {
                const i = row % 6;
                const e = {
                    x: -32,
                    y: 0,
                    kind: i === 4 ? 'spark' : 'jelly',
                    variant: i === 4 ? 3 : i === 5 ? 4 : undefined,
                    strike: { type: types[i], x: 0, y: 0, left: 240 - n * 20 },
                };
                pen.save();
                pen.translate(n * 112 + 56, row * 112 + 56);
                drawEnemyStrike(pen, e, row >= 6);
                pen.restore();
            }
        }
        drawVolley(pen, {
            enemies: [],
            waves: {
                shots: [
                    { x: 56, y: 12 * 112 + 66, vx: 172, vy: 0, source: { ranged: 'bat' } },
                    { x: 168, y: 12 * 112 + 66, vx: 202, vy: 0, source: { ranged: 'bean' } },
                ],
            },
        });
        const imgs = {};
        await Promise.all(
            MINI.assets.map(async (key) => {
                const img = (imgs[key] = new Image());
                img.src = sources[key];
                await img.decode();
            }),
        );
        const scene = document.createElement('canvas');
        scene.width = 390 * 3;
        scene.height = 693;
        const g = scene.getContext('2d');
        for (const [i, ms] of [-150, 60, 230].entries()) {
            const b = new Battle();
            b.started = true;
            b.world.seed = 2026;
            b.timer = 8000 + ms;
            b.effects = [];
            b.player = { x: 195, y: 345 };
            b.shield = 0;
            b.enemies = [
                {
                    id: 7,
                    kind: 'shell',
                    elite: false,
                    boss: false,
                    hp: 62,
                    max: 62,
                    x: 151,
                    y: 345,
                    age: 6000,
                    flash: 0,
                    cooldown: 3000,
                    depth: 0,
                    warning:
                        ms < 0
                            ? { x: 151, y: 345, type: 'slam', left: -ms, total: 900, radius: 56 }
                            : undefined,
                    strike: ms >= 0 ? { x: 151, y: 345, type: 'slam', left: 240 - ms } : undefined,
                },
            ];
            if (ms >= 0) {
                b.takeHit(13, b.enemies[0]);
                for (const f of b.effects) f.time = ms;
            }
            g.save();
            g.translate(i * 390, 0);
            g.beginPath();
            g.rect(0, 0, 390, 693);
            g.clip();
            drawField(g, b, imgs, b.timer);
            g.restore();
        }
        return [tiles.toDataURL(), scene.toDataURL()];
    }, assets);
    for (const [name, data] of [
        ['reference', frames],
        ['field', field],
    ]) {
        assert(data.startsWith('data:image/png;base64,'));
        writeFileSync(root + name + '.png', Buffer.from(data.split(',')[1], 'base64'));
    }
} finally {
    await browser.close();
}
