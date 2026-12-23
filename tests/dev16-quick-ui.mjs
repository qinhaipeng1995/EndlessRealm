import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { applyGear } from '../client/mini/gearCommand.ts';
import { QuickBag } from '../client/mini/quickBag.ts';
import { Bag } from '../client/mini/bag.ts';
import { viewport } from '../client/mini/host.ts';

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

// 快照过期、事务回滚与服务端重复请求。绘制同一个弹窗并通过坐标生成真实指令。
const b = sample();
const labels = [];
const g = new Proxy({
    fillText: (t) => labels.push(t),
    createLinearGradient: () => ({ addColorStop() {} }),
}, { get: (target, key) => target[key] ?? (() => {}) });
const panel = new QuickBag(b, 'recycle');
function hit(x, y) {
    labels.length = 0;
    panel.draw(g, b, { width: 500 });
    return panel.touch(x, y, b);
}
for (const [x, q, stones] of [
    [138, 0, 2], [213, 2, 3], [213, -1, 4], [213, 3, 7], [63, 1, 2], [138, -1, 4],
]) {
    hit(x, 205);
    assert.equal(panel.quality, q);
    hit(65, 262);
    assert(labels.some((v) => v.includes('晶石 +' + stones)));
}
hit(260, 262);
hit(1, 1);
assert(labels.some(v => v.includes('初始装备')));
hit(338, 455);
hit(1, 1);
assert(labels.some(v => v.includes('2/2')));
hit(306, 205);
hit(195, 272);
hit(63, 205);
assert(labels.includes('武器 ▾'));
assert(labels.some((v) => v.includes('晶石 +2')));
b.inventory.items[12].locked = true;
assert.equal(hit(272, 514), undefined);
hit(270, 368);
assert(labels.includes('背包已变化'));
assert.equal(hit(272, 514), undefined);
assert(labels.includes('没有可分解装备'));
hit(306, 205);
hit(87, 272);
hit(138, 205);
const command = hit(272, 514);
assert.equal(command.type, 'quick');
const before = JSON.stringify(b);
assert.match(applyGear(b, command, () => false), /保存失败/);
assert.equal(JSON.stringify(b), before);
assert.equal(applyPartyAction(b, command), '');
assert.equal(b.inventory.stones, 14);
assert.match(applyPartyAction(b, command), /变化/);
assert.equal(b.inventory.stones, 14);
const hero = sample();
const bag = new Bag(hero);
const images = new Proxy({}, { get: () => ({ width: 500, height: 1066 }) });
const click = (x, y, busy = false) => {
    labels.length = 0;
    bag.draw(g, hero, images, { draw: () => true });
    assert.equal(bag.startTurn(7, x, y), false);
    return bag.touch(x, y, hero, busy);
};
click(103, 670);
assert(labels.includes('一键穿戴'));
click(195, 205);
assert(labels.some(t => String(t).includes('3/4 → 4/4')));
assert.equal(click(272, 514, true), undefined);
const equip = click(272, 514);
assert.equal(equip.mode, 'attack');
const prev = JSON.stringify(hero);
assert.match(applyGear(hero, equip, () => { throw Error('磁盘只读'); }), /保存失败/);
assert.equal(JSON.stringify(hero), prev);
bag.result(hero, applyGear(hero, equip, () => true));
assert.equal(hero.inventory.worn[2], 9);
assert.equal(hero.inventory.worn[4], 10);
click(287, 670);
click(213, 205);
assert(labels.some(t => String(t).includes('晶石 +4')));
assert.equal(click(272, 514), undefined);
assert.equal(click(272, 514), undefined);
assert(labels.includes('再次确认分解'));
const salvage = click(270, 368);
assert.equal(applyPartyAction(hero, salvage), '');
assert.equal(hero.inventory.stones, 19);
console.log('推荐穿戴与稀有二次确认、按部位与品质筛选、过期预览、回滚与联机重复提交通过');
if (process.argv.includes('--logic')) process.exit(0);

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) {
        const dir = 'build/mini/' + platform + '/';
        const size = platform === 'wx' ? { width: 390, height: 844 } : { width: 360, height: 640 };
        const page = await browser.newPage({ viewport: size });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        const info = {
            windowWidth: size.width, windowHeight: size.height, pixelRatio: 2,
            safeArea: { left: 0, right: size.width, top: 24, bottom: size.height - 18 },
        };
        const view = viewport({ getSystemInfoSync: () => info, getMenuButtonBoundingClientRect: () => ({ bottom: 56 }) });
        const value = JSON.stringify({ version: 1, platform, battle: sample() });
        const key = 'endless-realm.mini.' + platform + '.v1';
        await page.goto(pathToFileURL(dir + 'game.json').href);
        await page.evaluate(({ platform, info, value, key, view }) => {
            document.body.innerHTML = '<canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas>';
            const canvas = document.querySelector('canvas');
            const ctx = canvas.getContext('2d');
            const draw = ctx.fillText.bind(ctx);
            window.labels = [];
            ctx.fillText = (v, ...args) => { window.labels.push(String(v)); draw(v, ...args); };
            const handlers = {};
            window.storage = { [key]: value };
            const host = window[platform] = {
                getSystemInfoSync: () => info, getMenuButtonBoundingClientRect: () => ({ bottom: 56 }),
                createCanvas: () => canvas, createImage: () => new Image(),
                getStorageSync: k => storage[k], setStorageSync: (k, v) => storage[k] = v,
                createOffscreenCanvas: () => {
                    if (platform === 'tt') throw Error('离屏不可用');
                    return document.createElement('canvas');
                },
                createInnerAudioContext: () => ({ play() {}, stop() {}, destroy() {} }),
            };
            for (const name of ['TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel', 'Hide', 'Show', 'WindowResize'])
                host['on' + name] = fn => handlers[name] = fn;
            window.requestAnimationFrame = fn => window.pending = fn;
            let now = 100;
            window.press = (x, y) => {
                labels.length = 0;
                if (x !== undefined) handlers.TouchStart({changedTouches: [{
                    identifier: 7, clientX: view.x + x * view.scale, clientY: view.y + y * view.scale,
                }]});
                for (let i = 0; i < 2; i++) {
                    const fn = window.pending;
                    window.pending = null;
                    fn?.(now += 17);
                }
                return [...labels];
            };
            window.structuredClone = undefined;
            Object.hasOwn = undefined;
        }, { platform, info, value, key, view });
        await page.addScriptTag({ path: dir + 'game.js' });
        await page.waitForFunction(() => !!window.pending, null, { polling: 50, timeout: 8000 });
        const tap = (...args) => page.evaluate(args => window.press(...args), args);
        const saved = () => page.evaluate(k => JSON.parse(storage[k]).battle.inventory, key);
        const shot = id => page.screenshot({ path: 'b0' + id + '_' + platform + '.png' });
        await tap();
        await tap(195, 412);
        let texts = await tap(346, 102);
        if (texts.some(t => t.includes('套装  '))) texts = await tap(366, 496);
        assert(texts.includes('一键穿戴'), JSON.stringify({ texts, errors }));
        await shot(4);
        const initial = await saved();
        texts = await tap(103, 670);
        assert(texts.some(t => t.includes('3/4 → 4/4')), JSON.stringify(texts));
        await shot(5);
        await tap(195, 205);
        await tap(305, 205);
        await tap(85, 205);
        assert.deepEqual(await saved(), initial);
        await tap(272, 514);
        const dressed = await saved();
        assert.equal(dressed.worn[2], 9);
        assert.equal(dressed.worn[4], 10);
        assert.equal(dressed.worn[0], 1);
        assert.equal(dressed.revision, initial.revision + 1);
        await tap(103, 670);
        await tap(110, 514);
        texts = await tap(287, 670);
        assert(texts.some(t => t.includes('晶石 +4')), JSON.stringify(texts));
        await shot(6);
        await tap(213, 205);
        texts = await tap(272, 514);
        assert(texts.includes('再次确认分解'));
        await tap(272, 514);
        assert.deepEqual(await saved(), dressed);
        await tap(270, 368);
        const final = await saved();
        assert.equal(final.stones, dressed.stones + 7);
        assert.equal(final.revision, dressed.revision + 1);
        assert.deepEqual(final.worn, dressed.worn);
        assert.equal(final.items.length, dressed.items.length - 4);
        assert.deepEqual(errors, []);
        console.log(platform, 'B04～B06 整套穿戴、稀有二次确认与晶石到账通过');
        await page.close();
    }
} finally {
    await browser.close();
}
