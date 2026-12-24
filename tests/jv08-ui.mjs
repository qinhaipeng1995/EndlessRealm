// Observe the actual bundle. Only supply host callbacks, a local test save and frame times.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Battle } from '../shared/battle.ts';
import { viewport } from '../client/mini/host.ts';
import assert from 'node:assert/strict';

const jobs = ['血怒战士', '御剑使', '元素术士', '星界召唤师'];
const expected = [18, 8, 6, 3],
    peak = [570, 930, 680, 560];
const out = process.argv[2] || 'build/jv08/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [],
    report = [];
function fixture(j, mode) {
    const b = new Battle(j < 2 ? '剑士' : '法师', 782);
    Object.assign(b, {
        started: true,
        level: 30,
        energy: 100,
        shield: 0,
        attack: 7500,
        companion: 1800,
    });
    b.promote(jobs[j]);
    b.ranks = [0, 0, mode === 'base' ? 4 : 5];
    assert.equal(b.job, jobs[j]);
    const targets = b.enemies;
    const count = mode === 'crowd' ? 31 : 6;
    b.enemies = Array.from({ length: count }, (_, i) => {
        const angle = (i * 2 * Math.PI) / count,
            r = count === 6 ? 244 : 169 + (i % 3) * 40;
        return {
            ...targets[i % targets.length],
            id: 101 + i,
            x: b.player.x + Math.round(r * Math.cos(angle)),
            y: b.player.y + Math.round(r * Math.sin(angle)),
            hp: 990,
            max: 990,
        };
    });
    if (mode === 'crowd')
        Object.assign(b.enemies[0], {
            elite: true,
            affix: 'quake',
            warning: { type: 'slam', radius: 72, total: 1250, left: 910, ...b.player },
        });
    return b;
}
function spy() {
    const stats = (window.stats = { counts: [], frames: [], draws: 0, low: 0 });
    const proto = CanvasRenderingContext2D.prototype,
        paint = proto.drawImage;
    proto.drawImage = function (img, ...a) {
        if (/(?:^|\/)astral(?:_\w+)?\.webp/.test(img.src || '')) {
            const [x, y] = a;
            const k =
                x === 374
                    ? 0
                    : x === 0 && y === 160
                      ? 1
                      : x === 40
                        ? 2
                        : x === 156
                          ? 3
                          : x === 0 && y === 0
                            ? 4
                            : x === 86
                              ? 5
                              : -1;
            if (k >= 0) stats.counts[k] = (stats.counts[k] || 0) + 1;
            if (k === 3 || k === 4) stats.width = a[6];
            stats.draws++;
        }
        if (/\/(?:mage|hero_moves|hero_states|run_legs)\.webp/.test(img.src || '')) stats.low++;
        return paint.call(this, img, ...a);
    };
    const q = [];
    window.requestAnimationFrame = (fn) => q.push(fn);
    let now = 100;
    window.frame = (dt = 10) => {
        stats.counts = [];
        stats.width = 0;
        now += dt;
        for (const fn of q.splice(0)) fn(now);
        stats.frames.push(stats.counts);
        return stats.counts;
    };
    window.ready = () => q.length > 0;
}
async function check(platform, j, mode = 'hd') {
    const web = platform === 'web',
        b = fixture(j, mode),
        key = platform + '-' + j + '-' + mode;
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        hasTouch: true,
    });
    page.setDefaultTimeout(45000);
    page.on('pageerror', (e) => {
        errors.push(e.message);
        console.log(key, e.message);
    });
    if (web) {
        const k = 'endless-realm.preview.1' + (b.isMage ? '.mage' : '');
        await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [k, JSON.stringify(b)]);
        await page.addInitScript(spy);
        await page.goto(pathToFileURL('index.html').href + (b.isMage ? '?class=mage' : ''));
        await page.waitForFunction(() => ready(), null, { polling: 80 });
        await page.evaluate(() => frame());
        await page.getByText('继续冒险').evaluate((el) => el.click());
        await page.evaluate(() => frame());
    } else {
        const folder = 'build/mini/' + platform + '/';
        const info = {
            windowWidth: 390,
            windowHeight: 844,
            pixelRatio: 2,
            safeArea: { left: 0, right: 390, top: 24, bottom: 826 },
        };
        const view = viewport({
            getSystemInfoSync: () => info,
            getMenuButtonBoundingClientRect: () => ({ bottom: 56 }),
        });
        await page.goto(pathToFileURL(folder + 'game.json').href);
        await page.evaluate(spy);
        await page.evaluate(
            ({ platform, view, info, value, mode }) => {
                document.body.innerHTML =
                    '<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>';
                const canvas = document.querySelector('canvas'),
                    events = {},
                    data = { ['endless-realm.mini.' + platform + '.v1']: value };
                window.groups = [];
                const host = (window[platform] = {
                    getSystemInfoSync: () => info,
                    getMenuButtonBoundingClientRect: () => ({ bottom: 56 }),
                    createCanvas: () => canvas,
                    createImage: () => new Image(),
                    getStorageSync: (k) => data[k],
                    setStorageSync: (k, v) => (data[k] = v),
                    getNetworkType: (o) =>
                        o.success({ networkType: mode === 'offline' ? 'none' : 'wifi' }),
                    loadSubpackage: (o) => {
                        groups.push(o.name);
                        if (mode === 'missing' && o.name === 'heroes') o.fail();
                        else o.success();
                    },
                    onMemoryWarning: (fn) => (window.memory = fn),
                    createInnerAudioContext: () => ({ play() {}, stop() {}, destroy() {} }),
                });
                for (const n of [
                    'TouchStart',
                    'TouchMove',
                    'TouchEnd',
                    'TouchCancel',
                    'Hide',
                    'Show',
                    'WindowResize',
                ])
                    host['on' + n] = (fn) => (events[n] = fn);
                window.tap = (x, y) => {
                    const touches = [
                        {
                            identifier: 7,
                            clientX: view.x + x * view.scale,
                            clientY: view.y + y * view.scale,
                        },
                    ];
                    for (const n of ['TouchStart', 'TouchEnd'])
                        events[n]({ changedTouches: touches });
                };
            },
            {
                platform,
                view,
                info,
                value: JSON.stringify({ version: 1, platform, battle: b }),
                mode,
            },
        );
        await page.addScriptTag({ path: folder + 'game.js' });
        await page.waitForFunction(() => ready(), null, { polling: 70 });
        await page.evaluate(() => {
            frame();
            tap(195, 412);
            frame();
        });
    }
    // Give asynchronous subpackage decoders time without advancing the battle.
    await page.waitForTimeout(550);
    await page.evaluate(() => frame(0));
    const snap = async (tag) => {
        await page.screenshot({ path: out + key + '-' + tag + '.png' });
    };
    if (j === 3) await snap('before');
    const data = await page.evaluate(
        ({ web, peak }) => {
            if (web) document.querySelector('#awaken').click();
            else tap(318, 542);
            stats.frames = [];
            for (let i = 0; i < peak / 10; i++) frame();
            return {
                counts: stats.counts,
                width: stats.width,
                calls: stats.draws,
                low: stats.low,
                groups: window.groups,
                max: Array.from({ length: 6 }, (_, k) =>
                    Math.max(0, ...stats.frames.map((f) => f[k] || 0)),
                ),
            };
        },
        { web, peak: peak[j] },
    );
    console.log(key, JSON.stringify(data));
    await snap('active');
    const item = { key, ...data };
    report.push(item);
    if (mode === 'offline' || mode === 'missing') {
        assert.equal(data.calls, 0);
        assert.ok(data.low > 0);
        assert.equal(data.groups.includes('heroes'), mode === 'missing');
    } else if (mode === 'crowd') {
        assert.equal(data.counts[3], 3);
        assert.equal(data.counts[5] || 0, 0);
        assert.equal(Math.round(data.width), 33);
    } else {
        const index = mode === 'base' ? 4 : j;
        assert.equal(data.max[index], expected[j], key);
        assert.equal(data.counts[index], expected[j], key);
        if (j === 3 && mode === 'hd' && !web) {
            item.after = await page.evaluate(() => {
                memory();
                const prior = stats.draws;
                for (let i = 0; i < 6; i++) frame();
                return stats.draws - prior;
            });
            assert.equal(item.after, 0);
            await snap('low');
        }
    }
    await page.close();
}
try {
    for (const platform of process.argv[3] ? [process.argv[3]] : ['wx', 'tt', 'web']) {
        for (let j = 0; j < 4; j++) await check(platform, j);
        for (const m of platform === 'web' ? ['crowd'] : ['base', 'crowd', 'offline', 'missing'])
            await check(platform, 3, m);
    }
    assert.deepEqual(errors, []);
    writeFileSync(out + 'results.json', JSON.stringify(report, null, 2));
    console.log('JV08 OK', report.length);
} finally {
    await browser.close();
}
