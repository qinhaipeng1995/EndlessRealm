import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { startPartyServer } from '../server/party.mjs';
import assert from 'node:assert/strict';
const code = await build({
    entryPoints: ['client/outfit.ts'],
    format: 'iife',
    globalName: 'wardrobeTest',
    bundle: true,
    write: false,
});
const server = await startPartyServer();
let browser;
try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const p = await browser.newPage({ viewport: { width: 1080, height: 720 } });
    await p.route('**/atlas', (r) =>
        r.fulfill({
            contentType: 'text/html',
            body: '<style>body{margin:0;background:#c3e9d5}</style><canvas width="1080" height="720"></canvas>',
        }),
    );
    await p.goto(server.url + '/atlas');
    await p.addScriptTag({ content: code.outputFiles[0].text });
    const stats = await p.evaluate(async () => {
        const ctx = document.querySelector('canvas').getContext('2d');
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 222;
        const g = canvas.getContext('2d', { willReadFrequently: true });
        let checks = 0,
            painted = 0;
        for (const mage of [false, true]) {
            const image = new Image();
            image.src =
                '/client/assets/' + (mage ? 'mage' : 'hero_moves') + '.webp';
            await image.decode();
            for (let frame = 0; frame < 8; frame++) {
                const x = (frame % 4) * 180 + (mage ? 0 : 0),
                    y = (mage ? 2 : 0) * 180 + Math.floor(frame / 4) * 180;
                ctx.drawImage(
                    image,
                    (frame % 4) * 443.5,
                    Math.floor(frame / 4) * 443.5,
                    443.5,
                    443.5,
                    x,
                    y,
                    180,
                    180,
                );
                wardrobeTest.drawWear(
                    ctx,
                    mage,
                    frame,
                    { sets: Array(8).fill(mage ? 2 : 1), glow: 8 },
                    x,
                    y,
                    180,
                );
                for (let slot = 0; slot < 8; slot++)
                    for (let set = 0; set < 3; set++) {
                        const sets = Array(8).fill(-1);
                        sets[slot] = set;
                        g.clearRect(0, 0, 222, 222);
                        wardrobeTest.drawWear(
                            g,
                            mage,
                            frame,
                            { sets, glow: 0 },
                            0,
                            0,
                            222,
                        );
                        const pixels = g.getImageData(0, 0, 222, 222).data;
                        if (pixels.some((n, i) => i % 4 === 3 && n > 128))
                            painted++;
                        checks++;
                    }
            }
        }
        const hero = new Image();
        hero.src = '/client/assets/hero.webp';
        await hero.decode();
        for (const set of [0, 1, 2]) {
            ctx.drawImage(hero, 736, set * 240, 240, 240);
            wardrobeTest.drawWear(
                ctx,
                false,
                -1,
                { sets: Array(8).fill(set), glow: 12 },
                736,
                set * 240,
                240,
            );
        }
        return { checks, painted };
    });
    assert.equal(stats.checks, 384);
    assert.equal(stats.painted, 384);
    await p.screenshot({ path: '.test-costumes.png' });
    console.log(stats);
} finally {
    await browser?.close();
    await server.close();
}
