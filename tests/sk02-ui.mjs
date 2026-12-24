import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { example, full } from './sk02-scenes.mjs';
const out = 'build/sk02/shots/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const shot = async (p, id) => {
    for (let i = 0; i < 3; i++) {
        const png = await p.screenshot({
            path: out + id + '.png',
            timeout: 30000,
        });
        if (png.length > 20000) return;
        console.log(
            '重取帧',
            id,
            errors,
            await p.evaluate(() => [
                document.querySelector('canvas')?.width,
                window.words?.slice(-4),
            ]),
        );
        await p.waitForTimeout(180);
        await p.evaluate(() => window.step?.(1));
    }
    throw Error('画面未显示 ' + id);
};
const file = (path) => pathToFileURL(path).href;
const options = {
    viewport: { width: 390, height: 693 },
    hasTouch: true,
    deviceScaleFactor: 1.5,
};
async function mini(id, job, platform, mode) {
    const p = await browser.newPage(options);
    if (process.argv.includes('--probe'))
        p.on('console', (msg) => console.log(msg.text().slice(0, 250)));
    if (process.argv.includes('--probe'))
        await p.addInitScript(() => {
            document.addEventListener(
                'contextlost',
                () => console.log('canvas context lost'),
                true,
            );
        });
    const fire = job === '剑士',
        code = platform + '_' + mode + '_';
    const key = 'browser-only.endless-realm.mini.' + platform + '.v1';
    const data = example(job);

    const scene = [
        'ember',
        'lotus',
        'glacier',
        'volta',
        'blaze',
        'twin',
    ].indexOf(mode);
    if (scene >= 0) {
        Object.assign(data, full(job));
        data.attack = 15000;
        data.fire = 15000;
        data.iceReady = 15000;
        data.moon = 15000;
        data.bolt = 15000;
        data.formation = [0, 0, 1, 2, 1, 2][scene];
        data.promote(fire ? '御剑使' : '元素术士');
        if (scene === 0 || scene === 4) data.fire = 0;
        if (scene === 0 || scene === 3) data.moon = 620;
        if (scene === 1 || scene === 2 || scene === 5) data.iceReady = 0;
        if (scene === 2) data.moon = 1100;
        if (scene === 1 || scene === 4) data.bolt = 320;
        if (scene === 5) data.fire = 500;
        const spots = fire
            ? [
                  [151, -82],
                  [-167, -93],
                  [66, -192],
                  [164, -164],
                  [142, 128],
                  [-136, 146],
              ]
            : [
                  [56, -87],
                  [126, -84],
                  [81, -149],
                  [-144, -117],
                  [-154, 131],
                  [157, 142],
              ];
        data.enemies.forEach((e, i) => {
            e.x = data.player.x + spots[i][0];
            e.y = data.player.y + spots[i][1];
        });
    }
    if (mode === 'all' || mode === 'save' || mode === 'star')
        Object.assign(data, full(job));
    if (mode === 'danger') {
        Object.assign(data, full(job));
        data.fire = 0;
        data.moon = 80;
        data.bolt = 0;
        data.iceReady = 0;
        const e = data.enemies[3];
        e.kind = 'ram';
        e.warning = {
            type: 'dash',
            x: data.player.x + 28,
            y: data.player.y - 28,
            left: 790,
            total: 850,
            radius: 41,
        };
    }
    const preview = mode === 'play' || mode === 'all';
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(
        ({ key, preview, raw }) => {
            if (!preview && !localStorage.getItem(key))
                localStorage.setItem(key, raw);
            const draw = CanvasRenderingContext2D.prototype.fillText;
            window.words = [];
            CanvasRenderingContext2D.prototype.fillText = function (
                s,
                ...args
            ) {
                window.words.push(String(s));
                return draw.call(this, s, ...args);
            };
            let now = 0;
            const queue = new Map();
            let count = 0;
            window.requestAnimationFrame = (fn) => {
                queue.set(++count, fn);
                return count;
            };
            window.cancelAnimationFrame = (n) => queue.delete(n);
            window.step = (n = 1, dt = 16.67) => {
                for (let i = 0; i < n; i++) {
                    const callbacks = Array.from(queue.values());
                    queue.clear();
                    if (callbacks.length) window.words.length = 0;
                    now += dt;
                    for (const task of callbacks) task(now);
                }
                return window.words;
            };
        },
        {
            key,
            preview,
            raw: JSON.stringify({ version: 1, platform, battle: data }),
        },
    );
    await p.goto(
        file(
            preview
                ? 'build/sk02/' + id + '.html'
                : 'build/mini/mini-' + platform + '.html',
        ),
    );
    const step = (n) => p.evaluate((n) => step(n), n);
    const tap = async (x, y) => {
        await p.touchscreen.tap(x, y);
        return step(2);
    };
    const has = (labels, s) =>
        assert.ok(
            labels.some((l) => l.includes(s)),
            s + ' ' + JSON.stringify(labels),
        );
    await p.waitForFunction(() => window.step(1).includes('继续冒险'), null, {
        polling: 50,
        timeout: 30000,
    });

    if (scene >= 0) {
        await tap(195, 412);
        if (process.argv.includes('--probe')) {
            if (!process.argv.includes('--pixels')) {
                const sizes = [];
                for (let i = 0; i < 52; i++) {
                    await step(1);
                    const png = await p.screenshot({ timeout: 30000 });
                    sizes.push(png.length);
                    if (png.length < 20000)
                        console.log('单色帧', i, png.length);
                }
                console.log(
                    '逐帧整屏',
                    sizes.length,
                    '最小字节',
                    Math.min(...sizes),
                );
                assert.deepEqual(errors, []);
                assert.ok(sizes.every((n) => n > 20000));
                return;
            }
            const frames = await p.evaluate(async () => {
                const c = document.querySelector('canvas');
                const mirror = document.createElement('canvas');
                mirror.width = c.width;
                mirror.height = c.height;
                const g = mirror.getContext('2d', { willReadFrequently: true });
                const samples = [];
                for (let i = 0; i < 52; i++) {
                    await new Promise((resolve) => setTimeout(resolve, 20));
                    window.step(1);
                    g.clearRect(0, 0, c.width, c.height);
                    g.drawImage(c, 0, 0);
                    const pixels = g.getImageData(0, 0, c.width, c.height).data;
                    const colors = new Set();
                    for (let k = 0; k < pixels.length; k += 1304)
                        colors.add(
                            pixels[k] * 65536 +
                                pixels[k + 1] * 256 +
                                pixels[k + 2],
                        );
                    samples.push(colors.size);
                    if (colors.size < 150)
                        console.log(
                            '空白帧',
                            i,
                            '上下文丢失',
                            c.getContext('2d').isContextLost(),
                        );
                }
                return samples;
            });
            console.log('逐帧采样', frames.join(','));
            assert.deepEqual(errors, []);
            assert.ok(frames.every((n) => n >= 150));
            return;
        }
        await step([43, 62, 72, 43, 25, 36][scene]);
        await shot(p, 'battle_' + mode);
    } else if (mode === 'star') {
        has(await tap(125, 481), '技能图鉴');
        has(await tap(285, 35), '技能演示');
        for (let r = 1; r <= 5; r++) {
            has(await tap(59 + (r - 1) * 68, 559), r + ' 级');
            await step(21);
            await shot(p, 'growth_star_' + r);
        }
    } else if (mode === 'save') {
        has(await tap(125, 481), '技能图鉴');
        await tap(270, 87);
        await tap(153, 354);
        await tap(195, 645);
        has(await tap(286, 645), '搭配已更新');
        const read = () =>
            p.evaluate((k) => JSON.parse(localStorage.getItem(k)).battle, key);
        assert.equal((await read()).formation, 1);
        await p.reload();
        await p.waitForFunction(
            () => window.step(1).includes('继续冒险'),
            null,
            { polling: 50 },
        );
        await tap(125, 481);
        await tap(270, 87);
        has(await tap(152, 355), '演示 · 寒霜剑域');
    } else if (mode === 'all') {
        has(await tap(125, 481), '技能图鉴');
        has(await tap(270, 87), '三阶');
        await shot(p, 'book');
        has(await tap(150, 355), '预览替换');
        has(await tap(195, 644), '天火雷暴');
        await shot(p, 'confirm');
        has(await tap(106, 644), '预览替换');
        await tap(195, 644);
        has(await tap(285, 644), '搭配已更新');
        await shot(p, 'swapped');
        has(await tap(284, 136), '天火雷暴');
        await shot(p, 'elements');
        has(await tap(285, 35), '技能演示');
        for (const [i, [name, file, frames]] of [
            ['焚月剑轮', 'ember', 91],
            ['霜雷莲华', 'lotus', 130],
            ['寒霜剑域', 'glacier', 148],
            ['御雷飞剑', 'volta', 91],
            ['天火雷暴', 'blaze', 50],
            ['冰火双生', 'twin', 80],
        ].entries()) {
            await tap(52 + 57 * i, 98);
            for (const [j, tier] of ['一阶', '二阶', '三阶'].entries()) {
                has(await tap(82 + j * 113, 506), name + ' · ' + tier);
                if (j === 2) {
                    await step(frames);
                    await shot(p, file);
                }
            }
        }
        await tap(347, 35);
        await tap(104, 86);
        has(await tap(287, 35), '技能演示');
        for (let i = 0; i < 5; i++) {
            await tap(57 + 69 * i, 100);
            for (let r = 1; r <= 5; r++) {
                has(await tap(59 + (r - 1) * 68, 559), r + ' 级');
                await step(i ? 14 : 26);
                await shot(p, 'growth_' + i + '_' + r);
            }
        }
    } else {
        await tap(195, 412);
        if (mode === 'danger') {
            await step(9);
            await shot(p, 'danger');
        } else {
            let labels = await step(1);
            if (!labels.includes('收起 ×1')) labels = await tap(334, 543);
            const name = fire ? '焚月剑轮' : '霜雷莲华';
            has(labels, '合并 · ' + name);
            await shot(p, code + 'choose');
            await tap(fire ? 195 : 69, 641);
            await shot(p, code + 'enter');
            await step(9);
            await shot(p, code + 'join');
            labels = await step(16);
            await shot(p, code + 'title');
            has(labels, name);
            await step(17);
            await shot(p, code + 'fly');
            has(await step(8), name + ' · 一阶');
            await shot(p, code + 'notice');
            if (preview)
                assert.equal(await p.evaluate(() => localStorage.length), 0);
        }
    }
    console.log(code, 'OK');
    await p.close();
}
if (process.argv.includes('--probe')) {
    try {
        await mini('blaze', '法师', 'tt', 'blaze');
    } finally {
        await browser.close();
    }
} else
    try {
        for (const id of ['ember', 'glacier', 'volta'])
            await mini(id, '剑士', 'wx', id);
        for (const id of ['lotus', 'blaze', 'twin'])
            await mini(id, '法师', 'tt', id);
        await mini('all', '剑士', 'wx', 'all');
        await mini('sword', '剑士', 'wx', 'play');
        await mini('mage', '法师', 'tt', 'play');
        await mini('sword', '剑士', 'wx', 'danger');
        await mini('mage', '法师', 'tt', 'star');
        await mini('sword', '剑士', 'wx', 'save');
        const p = await browser.newPage(options);
        p.on('pageerror', (e) => errors.push(e.message));
        const raw = JSON.stringify(example());
        await p.addInitScript(
            (raw) => localStorage.setItem('endless-realm.preview.1', raw),
            raw,
        );
        await p.goto(file('index.html'));
        const click = (text) =>
            p.getByText(text, { exact: true }).click({ timeout: 15000 });
        await click('继续冒险');
        const card = p
            .locator('#slowRow .combo')
            .filter({ hasText: '焚月剑轮' });
        await card.waitFor({ state: 'visible', timeout: 10000 });
        await shot(p, 'web_choose');
        await card.click();
        await p.waitForFunction(
            () =>
                JSON.parse(localStorage.getItem('endless-realm.preview.1'))
                    .points === 0,
        );
        await p.locator('#settings').click({ timeout: 8000 });
        await click('查看技能');
        await click('合并升级');
        assert.match(
            await p.locator('.fusion-list').textContent(),
            /焚月剑轮 · 一阶/,
        );
        await shot(p, 'web_book');
        const page = await browser.newPage(options);
        page.on('pageerror', (e) => errors.push(e.message));
        await page.addInitScript(
            (raw) => localStorage.setItem('endless-realm.preview.1', raw),
            JSON.stringify(full()),
        );
        await page.goto(file('index.html'));
        const pick = (s) =>
            page.getByText(s, { exact: true }).first().click({ timeout: 8000 });
        await pick('继续冒险');
        await page.locator('#settings').click({ timeout: 8000 });
        await pick('查看技能');
        await pick('合并升级');
        await pick('可替换');
        await pick('取消');
        await pick('可替换');
        await pick('确认替换');
        await page
            .getByText(/搭配已更新/)
            .first()
            .waitFor({ timeout: 8000 });
        assert.equal(
            await page.evaluate(
                () =>
                    JSON.parse(localStorage.getItem('endless-realm.preview.1'))
                        .formation,
            ),
            1,
        );
        await shot(page, 'web_swap');
        assert.deepEqual(errors, []);
        console.log('网页选卡和合并图鉴通过');
    } finally {
        if (errors.length) console.log(errors);
        await browser.close();
    }
