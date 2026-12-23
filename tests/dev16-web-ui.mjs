import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { RULES } from '../configs/battle.ts';
import { Battle } from '../shared/battle.ts';
import { recommend, recycleList } from '../shared/loadout.ts';

function sample() {
    const b = new Battle('剑士', 782);
    Object.assign(b, { started: true, level: 23, job: '御剑使', shield: 5000 });
    const inv = b.inventory;
    inv.stones = 12;
    const add = (slot, quality, extra = {}) => {
        const piece = {
            id: inv.next++, slot, set: 0, quality, level: 15, plus: 0, fail: 0,
            affix: 'attack', amount: 1, enchant: null, ...extra,
        };
        inv.items.push(piece);
        return piece.id;
    };
    for (let i = 0; i < 8; i++)
        inv.worn[i] = add(i, 3, i >= 1 && i <= 4
            ? { armor: i === 2 ? 'leather' : 'light', set: i === 2 ? 1 : 0 }
            : { locked: i === 0 });
    add(2, 5, { armor: 'light', plus: 5 });
    add(4, 5, { armor: 'light', plus: 4 });
    add(1, 0);
    add(2, 0);
    add(0, 1);
    add(4, 2);
    add(2, 1, { locked: true });
    add(3, 0, { fail: 1 });
    add(7, 1, { enchant: 'hp' });
    add(0, 5, { level: 30 });
    add(5, 4, { level: 30 });
    add(6, 3, { plus: 1 });
    return b;
}


const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const key = 'endless-realm.preview.' + RULES.version;
    for (const [width, height] of [[390, 844], [320, 568]]) {
        const page = await browser.newPage({ viewport: {width, height}, hasTouch: true, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.setDefaultTimeout(12000);
        const b = sample();
        await page.addInitScript(([k, value]) => {
            if (!localStorage.getItem(k)) localStorage.setItem(k, value);
        }, [key, JSON.stringify(b)]);
        const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)).inventory, key);
        const cmd = name => page.locator('[data-cmd="' + name + '"]:visible');
        const mode = name => page.locator('.quick-mode[data-mode="' + name + '"]');
        const shot = n => page.screenshot({ path: 'b0' + n + '_web_' + width + '.png' });
        const tap = async name => {
            const button = cmd(name);
            await button.waitFor();
            await button.scrollIntoViewIfNeeded();
            const rect = await button.boundingBox();
            assert(rect && rect.x >= -1 && rect.x + rect.width <= width + 1, name + ' 横向溢出');
            await button.tap();
        };
        const returned = () => cmd('confirmQuick').waitFor({ state: 'hidden' });
        await page.goto(pathToFileURL('index.html').href);
        await page.getByText('继续冒险').tap();
        await page.locator('#bag').tap();
        await cmd('auto').waitFor();
        await shot(4);
        const initial = await read();
        const recommended = recommend(initial, b.level, b.job, 'balanced');
        await tap('auto');
        await mode('attack').tap();
        await mode('survival').tap();
        await tap('cancel');
        await returned();
        assert.deepEqual(await read(), initial);
        await tap('auto');
        await cmd('confirmQuick').waitFor();
        await shot(5);
        await tap('confirmQuick');
        await returned();
        const equipped = await read();
        assert.deepEqual(equipped.worn, recommended);
        assert.equal(equipped.worn[0], 1);
        assert.equal(equipped.worn[2], 9);
        assert.equal(equipped.worn[4], 10);
        assert.equal(equipped.revision, initial.revision + 1);
        await tap('bulk');
        const quality = page.locator('select[data-quality]');
        const slot = page.locator('select[data-slot]');
        await quality.waitFor();
        await shot(6);
        const select = async (locator, pattern) => {
            const labels = await locator.locator('option').allTextContents();
            const index = labels.findIndex(t => pattern.test(t));
            assert(index >= 0, String(pattern) + ' 缺少选项 ' + labels);
            await locator.selectOption({ index });
        };
        await select(slot, /武器/);
        await select(quality, /^精良$|仅精良/);
        await tap('cancel');
        await returned();
        assert.deepEqual(await read(), equipped);
        await tap('bulk');
        await select(slot, /全部/);
        await select(quality, /稀有/);
        const rareOnly = await quality.locator('option:checked').innerText();
        const chosen = recycleList(equipped, b.level, b.job, true, -1,
            /^(仅)?稀有$/.test(rareOnly.trim()) ? 2 : -1);
        assert.ok(chosen.some(p => p.quality === 2));
        await tap('confirmQuick');
        assert.deepEqual(await read(), equipped);
        await cmd('confirmQuick').waitFor();
        await shot('6_rare');
        await tap('confirmQuick');
        await returned();
        const final = await read();
        assert.equal(final.revision, equipped.revision + 1);
        assert.deepEqual(final.worn, equipped.worn);
        assert.equal(final.stones, chosen.reduce((sum, p) => sum + p.quality + 1, equipped.stones));
        const removed = new Set(chosen.map(p => p.id));
        assert.deepEqual(final.items, equipped.items.filter(p => !removed.has(p.id)));
        assert(await cmd('auto').isVisible());
        assert.deepEqual(errors, []);
        console.log('网页', width, 'B04～06 预览取消、穿戴、筛选、稀有二次确认、晶石与保护通过');
        await page.close();
    }
} finally {
    await browser.close();
}
