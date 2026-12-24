import { Battle } from '../shared/battle.ts';
import { createGear, awardGear } from '../shared/equipment.ts';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const shots = process.env.UX16_SHOTS || 'build/ux16/';
function hero(mode = 'full') {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.level = 12;
    b.wave = b.waves.wave = 5;
    b.waves.phase = 'boss';
    b.inventory = createGear(true, true);
    b.inventory.auto = { version: 2, wear: 0, salvage: 0 };
    if (mode === 'full' || mode === 'bag') {
        for (let i = 0; i < 40; i++) {
            awardGear(b.inventory, 12, true, () => 0);
            const piece = b.inventory.items.at(-1);
            piece.slot = [0, 5, 6, 7][i % 4];
            piece.set = i % 3;
            piece.quality = i % 6;
            if (i % 7 === 0) piece.locked = true;
        }
    }
    b.ranks[0] = 2;
    b.enemies.length = 1;
    Object.assign(b.enemies[0], {
        kind: 'king',
        boss: true,
        elite: true,
        hp: 1,
        max: 540,
        x: 195,
        y: mode === 'ground' ? 229 : 312,
        cooldown: 1000,
    });
    return b;
}
export async function checkUX({ p, platform, boot, tap, step, saved, browser }) {
    fs.mkdirSync(shots, { recursive: true });
    if (process.argv.includes('--web-only')) {
        if (platform === 'tt') await checkWeb(browser);
        return;
    }
    const press = async (x, y) => {
        await p.evaluate(() => (window.labels = []));
        await tap(x, y);
        await step(2);
    };
    const shot = async (name) => {
        await p.screenshot({ path: shots + platform + '_' + name + '.png' });
    };
    const labels = () => p.evaluate(() => window.labels.join(' '));
    const has = async (s) => {
        const text = await labels();
        assert(text.includes(s), s + ' ' + text.slice(-470));
    };
    const start = async (b) => boot(JSON.stringify({ version: 1, platform, battle: b }));
    try {
        for (const mode of ['full', 'ground', 'stored', 'blank']) {
            const b = hero(mode);
            await start(b);
            await p.evaluate((v) => (Math.random = () => v), mode === 'blank' ? 0.9999 : 0);
            await press(195, 412);
            await step(18);
            await shot(mode);
            await has('金币 +120');
            await has('碎片  +3');
            await has(
                { full: '满包 · 留在地面', ground: '定位 ›', stored: '已入包', blank: '装备胚' }[mode],
            );
            if (mode === 'blank') {
                await press(308, 498);
                await has('配方');
                continue;
            }
            await press(312, 398);
            if (mode === 'ground') {
                await has('果冻王掉落');
                await press(267, 632);
                const nav = (await saved()).world.waypoint;
                assert(nav?.dropId && nav.pieceId);
                continue;
            }
            await has('背包');
            if (mode === 'stored') {
                assert.equal((await saved()).inventory.items.length, 2);
                continue;
            }
            await shot('bag');
            await press(214, 414);
            await has('自动处理装备');
            await press(210, 581);
            await has('材料去向');
            await has('精粹');
            await shot('materials');
            await press(181, 635);
            await press(180, 633);
            await has('整理');
            const inv = (await saved()).inventory;
            await press(77, 448);
            await has('按品质筛选');
            await shot('picker');
            await press(91, 444);
            await has('重置');
            await press(195, 448);
            await has('按部位筛选');
            await press(195, 384);
            await press(311, 448);
            await has('按套装筛选');
            await press(195, 384);
            await shot('filtered');
            await has('重置');
            await press(317, 414);
            await has('整理');
            assert.deepEqual((await saved()).inventory, inv);
            await press(36, 30);
            await step(3);
            await has('满包 · 留在地面');
            await press(355, 30);
            await has('战斗统计');
            await shot('pause');
            await press(265, 90);
            await has('有效伤害占比');
            await shot('stats');
            await press(195, 254);
            await has('最近击败');
            await shot('last');
            await press(310, 254);
            await has('本次所得');
            await shot('loot');
            await press(91, 642);
            await has('冒险足迹');
            await shot('guide');
            await press(188, 351);
            await has('追踪目标');
            await shot('pair');
            await press(265, 449);
            await has('已追踪');
            await press(36, 40);
            await step(3);
        }
        const b = hero('ground');
        b.points = 1;
        await start(b);
        await p.evaluate(() => (Math.random = () => 0));
        await press(195, 412);
        await step(18);
        await has('展开');
        await shot('compact');
        await press(313, 445);
        await has('定位 ›');
        await shot('expanded');
        const high = hero('ground');
        high.level = 30;
        high.promote(high.branches[0]);
        high.energy = 999;
        await start(high);
        await p.evaluate(() => (Math.random = () => 0));
        await press(195, 412);
        await step(18);
        await has('觉醒');
        await has('定位 ›');
        await shot('awaken');
        await press(318, 542);
        await step(3);
        await press(355, 30);
        assert((await saved()).awakened > 0);
        for (const count of [35, 38]) {
            const normal = hero();
            normal.inventory.items.length = count + 1;
            normal.wave = normal.waves.wave = 4;
            normal.waves.phase = 'fight';
            normal.waves.left = 25000;
            normal.enemies = [];
            normal.ranks = [2, 2, 2];
            normal.extras[0] = 2;
            await start(normal);
            await press(195, 412);
            await step(3);
            if (count === 38) {
                await has('背包剩 2 格');
                await shot('two');
                await press(185, 110);
                await has('自动处理装备');
            } else {
                await has('余 5 格');
                await has('挑战果冻王');
                await shot('hint');
                await press(288, 102);
                await shot('fold');
                await press(122, 106);
                await press(210, 107);
                await has('冒险足迹');
                await shot('path');
            }
        }
        const fight = new Battle('剑士', 2026);
        fight.started = true;
        fight.level = 14;
        fight.ranks = [3, 3, 3];
        fight.extras[0] = 3;
        fight.frost = 3;
        fight.inventory = createGear(true, true);
        fight.formation = 1;
        for (const [i, e] of fight.enemies.entries()) {
            Object.assign(e, {
                x: 160 + (i % 3) * 43,
                y: 234 + Math.floor(i / 3) * 34,
                hp: 370,
                max: 370,
                cooldown: 2000,
            });
        }
        await start(fight);
        await press(195, 412);
        await step(170);
        await press(356, 34);
        await press(268, 88);
        await has('有效伤害占比');
        await has('引雷剑');
        await shot('combat');
        await press(179, 403);
        await shot('damage');
        console.log(platform, 'UX16 OK');
    } catch (e) {
        await shot('error');
        throw e;
    }
    if (platform !== 'tt') return;
    await checkWeb(browser);
}
async function checkWeb(browser) {
    for (const width of [320, 390]) {
        const page = await browser.newPage({
            viewport: { width, height: width === 390 ? 780 : 640 },
            hasTouch: true,
        });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.addInitScript((s) => {
            localStorage.setItem('endless-realm.preview.1', s);
            Math.random = () => 0;
            window.labels = [];
            const proto = CanvasRenderingContext2D.prototype,
                draw = proto.fillText;
            proto.fillText = function (t, ...args) {
                window.labels.push(String(t));
                return draw.call(this, t, ...args);
            };
        }, JSON.stringify(hero()));
        const web = async (name) => page.screenshot({ path: shots + 'web' + width + '_' + name + '.png' });
        const label = (s) =>
            page.waitForFunction((s) => window.labels.some((x) => x.includes(s)), s, { timeout: 9000 });
        const click = async (x, y) => {
            const r = await page.locator('canvas').first().boundingBox();
            await page.touchscreen.tap(r.x + (r.width * x) / 390, r.y + (r.height * y) / 693);
        };
        try {
            await page.goto(pathToFileURL('index.html').href);
            await page.getByText('冒险手册', { exact: true }).first().tap();
            await label('冒险足迹');
            await web('guide');
            await click(345, 45);
            await label('有效伤害占比');
            await web('empty');
            await click(277, 643);
            await label('满包 · 留在地面');
            await web('boss');
            await click(312, 398);
            await page.locator('.bag-facets').waitFor({ timeout: 6500 });
            await web('bag');
            assert.equal(await page.getByText('穿戴负重', { exact: true }).count(), 0);
            await page.locator('[data-cmd="settings"]').tap();
            await page.locator('[data-auto="materials"]').tap();
            assert.match(await page.locator('.auto-dialog').innerText(), /精粹/);
            await page.locator('[data-auto="materials"]').tap();
            await page.locator('footer [data-auto="close"]').tap();
            for (const [k, v] of ['2', '0', '0'].entries())
                await page.locator('[data-axis="' + k + '"]').selectOption(v);
            assert.equal(await page.locator('.gear-grid .gear-item').count(), 0);
            await page.locator('[data-cmd="clear-filters"]').tap();
            assert.equal(await page.locator('.gear-grid .gear-item').count(), 15);
            await page.locator('.gear-box header button').first().tap();
            await page.locator('#settings').tap();
            await page.getByText('战斗统计', { exact: true }).first().tap();
            await label('击败');
            await web('stats');
            assert.deepEqual(errors, []);
            console.log('Web', width, 'UX16 OK');
        } catch (e) {
            await web('error');
            console.log(errors);
            throw e;
        } finally {
            await page.close();
        }
    }
}
