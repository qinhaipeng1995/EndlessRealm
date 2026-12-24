import { Battle } from '../shared/battle.ts';
import { ELITES } from '../configs/elites.ts';
import { WAVES } from '../configs/waves.ts';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const folder = process.env.JV06_OUT || 'build/jv06';
function scene(i, rage = false, affix) {
    const sim = new Battle('剑士', 2026);
    sim.started = true;
    sim.level = 23;
    sim.job = '御剑使';
    sim.wave = sim.waves.wave = affix ? [4, 7, 9, 6, 8][i] : (i + 1) * WAVES.bossEvery;
    sim.waves.phase = affix ? 'fight' : 'boss';
    sim.waves.batch = 12;
    sim.waves.left = 22000;
    sim.enemies.length = 1;
    sim.attack = 8000;
    const kind = affix ? ['shell', 'guard', 'sprinter', 'guard', 'shell'][i] : WAVES.leaders[i];
    const [x, y] = affix
        ? [
              [102, -101],
              [108, -90],
              [135, -59],
              [-96, 0],
              [-48, 110],
          ][i]
        : [42, -132];
    Object.assign(sim.enemies[0], {
        kind,
        boss: !affix,
        elite: true,
        affix,
        x: sim.player.x + x,
        y: sim.player.y + y,
        max: 2000,
        hp: rage ? 860 : 2000,
        cooldown: 0,
    });
    return sim;
}

function monitor(web = false) {
    // UX17 在另一层绘制 480px 手记头像。跟踪接收移动输入的画布，保留真实回退图与判定线检查。
    const field = web
        ? Array.from(document.querySelectorAll('canvas')).find(
              (el) => typeof el.onlostpointercapture === 'function' && typeof el.onpointerdown === 'function',
          )
        : null;
    if (web && !field) throw new Error('缺少战斗画布');
    const pen = CanvasRenderingContext2D.prototype;
    const draw = pen.drawImage,
        arc = pen.arc;
    window.jv = { cells: [], arcs: [] };
    pen.drawImage = function (img, ...a) {
        if (field && this.canvas !== field) return draw.call(this, img, ...a);
        if (/\/(bosses|boss_states)(?:_[a-f0-9]{16})?\.webp$/.test(img.src) && a.length === 8)
            window.jv.cells.push([
                img.src.includes('states') ? 'pose' : 'body',
                a[0] / a[2] + (3 * a[1]) / a[3],
                img.width,
            ]);
        return draw.call(this, img, ...a);
    };
    pen.arc = function (x, y, r, s, t, ...rest) {
        if (field && this.canvas !== field) return arc.call(this, x, y, r, s, t, ...rest);
        if (r >= 34 && r <= 160) window.jv.arcs.push([x, y, r, Math.abs(t - s)]);
        return arc.call(this, x, y, r, s, t, ...rest);
    };
}
const cases = [
    ...WAVES.leaders.flatMap((kind, i) => [false, true].map((rage) => ({ kind, i, rage }))),
    ...ELITES.guide.map((affix, i) => ({ kind: affix, affix, i })),
];
function verify(data, id, c) {
    const { affix, i, rage, kind } = c;
    const target = affix ? [3, 4, 5, 4, 3][i] : i + (rage ? 6 : 0);
    assert.ok(
        data.cells.some(([name, n]) => name === (affix ? 'body' : 'pose') && n === target),
        id + ' ' + kind + ' ' + target + ' ' + JSON.stringify(data.cells.slice(-3)),
    );
    const r = affix
        ? ELITES.moves[affix].radius
        : WAVES.attacks[kind].radius + (rage ? WAVES.rage.radiusBonus : 0);
    const points = new Set(data.arcs.filter((a) => a[2] === r).map((a) => a[0] + ',' + a[1]));
    const count = affix ? (affix === 'twin' ? 2 : 1) : (rage ? [1, 3, 5] : [1, 3, 3])[i];
    assert.ok(points.size >= count, id + ' ' + kind + ' r=' + r + ' ' + points.size + '/' + count);
    if (affix === 'ring') assert.ok(data.arcs.some((a) => a[2] === 70));
    if (affix === 'sweep')
        assert.ok(data.arcs.some((a) => a[2] === 132 && Math.abs(a[3] - Math.PI / 2) < 1e-5));
}
export async function checkLeaders({ p, platform, boot, tap, step, browser }) {
    await mkdir(folder, { recursive: true });
    const shot = (name) => p.screenshot({ path: folder + '/' + platform + '_' + name + '.png' });
    for (const c of [...cases.slice(6), ...cases.slice(0, 6)]) {
        const { kind, affix, i, rage } = c;
        const b = scene(i, rage, affix);
        if (!affix && !rage) b.enemies[0].cooldown = 170;
        await boot(JSON.stringify({ version: 1, platform, battle: b }));
        // The mini harness already wraps the canvas instance, including drawImage.
        await p.evaluate(monitor);
        await p.evaluate(() => {
            const g = document.querySelector('canvas').getContext('2d');
            const own = g.drawImage.bind(g);
            g.drawImage = function (img, ...a) {
                if (
                    /\/(bosses|boss_states)(?:_[a-f0-9]{16})?\.webp$/.test(img.src) &&
                    a.length === 8
                )
                    window.jv.cells.push([
                        img.src.includes('states') ? 'pose' : 'body',
                        a[0] / a[2] + (3 * a[1]) / a[3],
                        img.width,
                    ]);
                return own(img, ...a);
            };
        });
        await tap(195, 412);
        await step(5);
        try {
            await p.waitForFunction(
                (name) => window.decodedAssets.some((src) => src.includes('/' + name + '_')),
                affix ? 'bosses' : 'boss_states',
                { polling: 30 },
            );
        } catch (err) {
            console.log(
                await p.evaluate(() =>
                    window.decodedAssets.map((u) => u.split('/').pop()).slice(-20),
                ),
            );
            throw err;
        }
        if (!affix && !rage) {
            await p.waitForFunction(
                () => window.decodedAssets.some((src) => src.includes('/bosses_')),
                null,
                { polling: 30 },
            );
            // 保持相同战斗时钟，通过 UX17 的跳过入口再取常态。
            if (await p.evaluate(() => window.labels.join(' ').includes('跳过亮相')))
                await tap(202, 541);
            await step(2);
            assert.deepEqual(await p.evaluate(() => window.jv.cells.at(-1)), ['body', i, 960]);
            await shot(kind + '_still');
            await step(8);
        }
        await step(18);
        await step(3);
        await shot(kind + (affix ? '' : rage ? '_rage' : '_charge'));
        const data = await p.evaluate(() => window.jv);
        verify(data, platform, c);
        assert.equal(data.cells.at(-1)[2], 960);
        if (!affix && !rage) {
            await step(Math.ceil(WAVES.attacks[kind].warning / 17) - 20);
            assert.ok(await p.evaluate((n) => window.bossCells.includes(n), i + 3));
            await shot(kind + '_strike');
        }
        console.log(platform, kind, rage ? '二阶' : '', data.cells.at(-1));
    }
    if (platform === 'wx') await checkWeb(browser);
}
async function checkWeb(browser) {
    for (const c of cases) {
        const { i, rage, affix, kind } = c;
        const b = scene(i, rage, affix);
        if (!affix && !rage) b.enemies[0].cooldown = 240;
        const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('requestfailed', (r) => errors.push(r.url()));
        await p.clock.install({ time: new Date('2026-12-01T00:00:00Z') });
        await p.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
        await p.addInitScript(
            (raw) => localStorage.setItem('endless-realm.preview.1', raw),
            JSON.stringify(b),
        );
        await p.goto(pathToFileURL('index.html').href);
        await p.evaluate(monitor, true);
        await p
            .getByText('继续冒险')
            .first()
            .evaluate((e) => e.click());
        const shot = (name) => p.screenshot({ path: folder + '/web_' + name + '.png' });
        if (!affix && !rage) {
            await p.clock.runFor(95);
            const point = await p.evaluate(() => {
                const field = Array.from(document.querySelectorAll('canvas')).find(
                    (el) => typeof el.onlostpointercapture === 'function' && typeof el.onpointerdown === 'function',
                );
                const r = field.getBoundingClientRect();
                return [r.left + r.width * 202 / 390, r.top + r.height * 541 / 693];
            });
            await p.touchscreen.tap(...point);
            await p.clock.runFor(40);
            assert.deepEqual(await p.evaluate(() => window.jv.cells.at(-1)), ['body', i, 960]);
            await shot(kind + '_still');
            await p.clock.runFor(105);
        }
        await p.clock.runFor(430);
        await shot(kind + (affix ? '' : rage ? '_rage' : '_charge'));
        const data = await p.evaluate(() => window.jv);
        assert.deepEqual(errors, []);
        verify(data, 'web', c);
        if (!affix && !rage) {
            await p.clock.runFor(WAVES.attacks[kind].warning - 340);
            await shot(kind + '_strike');
            assert.ok(
                await p.evaluate(
                    (n) => window.jv.cells.some(([k, i]) => k === 'pose' && i === n),
                    i + 3,
                ),
            );
        }
        console.log('web', kind, rage ? '二阶' : '', data.cells.at(-1));
        await p.close();
    }
}

export async function checkFallback({ p, platform, boot, tap, step }) {
    await mkdir(folder, { recursive: true });
    const shot = (name) => p.screenshot({ path: folder + '/' + platform + '_' + name + '.png' });
    for (const [i, kind] of WAVES.leaders.entries()) {
        const b = scene(i, false);
        b.enemies[0].cooldown = 580;
        await boot(JSON.stringify({ version: 1, platform, battle: b }), '', true);
        await p.evaluate(() => {
            const g = document.querySelector('canvas').getContext('2d');
            const orig = g.drawImage.bind(g);
            window.low = [];
            g.drawImage = function (img, ...a) {
                if (img.src?.endsWith('bosses.webp') || img.src?.endsWith('boss_states.webp'))
                    window.low.push([img.width, img.height, a[0] / a[2] + (a[1] / a[3]) * 3]);
                orig(img, ...a);
            };
        });
        await tap(195, 412);
        await step(8);
        assert.deepEqual(await p.evaluate(() => window.low.at(-1)), [324, 216, i]);
        await shot(kind + '_idle');
        await step(39);
        assert.deepEqual(await p.evaluate(() => window.low.at(-1)), [324, 324, i]);
        await shot(kind + '_low');
        assert.ok(await p.evaluate(() => window.loadedPacks.includes('monsters')));
        console.log(platform, kind, '本地常态与蓄力 OK');
    }
}

export async function checkGuide({ p, platform, boot, tap, step, saved }) {
    await mkdir(folder, { recursive: true });
    const b = new Battle('剑士', 2026);
    b.started = true;
    await boot(JSON.stringify({ version: 1, platform, battle: b }));
    const at = async (x, y, n = 2) => {
        await tap(x, y);
        await step(n);
    };
    const shot = (name) => p.screenshot({ path: folder + '/' + platform + '_' + name + '.png' });
    await at(195, 412, 5);
    await at(357, 33);
    const original = await saved();
    await at(195, 610);
    await at(307, 184);
    await p.waitForFunction(
        () => window.decodedAssets.some((f) => f.includes('/guide_book_')),
        {},
        { polling: 60 },
    );
    await at(154, 108);
    const labels = () => p.evaluate(() => window.labels.join(' '));
    for (const kind of WAVES.leaders)
        assert.ok((await labels()).includes(WAVES.monsters[kind].name), kind);
    await shot('leaders');
    await at(195, 349);
    await shot('elder_detail');
    await at(324, 108);
    await shot('elites');
    for (const [i, key] of ELITES.guide.entries()) {
        await at(195, 201 + i * 76);
        assert.ok((await labels()).includes(ELITES.moves[key].name));
        await shot(key + '_detail');
        await at(195, 240, 20);
        await shot(key + '_drill');
        await at(94, 560);
        await at(195, 420);
    }
    await at(348, 43);
    assert.deepEqual(await saved(), original);
    console.log(platform, '首领与五招图鉴、演示、存档隔离 OK');
}
