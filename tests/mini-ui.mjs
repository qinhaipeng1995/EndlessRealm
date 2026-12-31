import { WAVES } from '../configs/waves.ts';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { awardGear, createGear } from '../shared/equipment.ts';
import { atCamp, legacyDrop as spawnDrops } from './fbFixtures.mjs';
import { spawnFirstSword, nearbyDrops } from '../shared/drops.ts';
import { campAt, patrolInfo } from '../shared/camps.ts';
import { createWorld } from '../shared/world.ts';
import { landmarkAt } from '../shared/landmarks.ts';
import { ruinAt } from '../shared/ruins.ts';
import { viewport } from '../client/mini/host.ts';
import { readFile } from 'node:fs/promises';
import { RULES } from '../configs/rules.ts';

const audioPreview = process.argv.includes('--audio-preview');
const split = process.argv.includes('--split');
// 本次用例要在地面摆 17 件装备验证背包/未读提示，临时放宽场上 5 件停刷上限。
RULES.drops.fieldGearCap = 10000;
import { existsSync } from 'node:fs';
const publicSplit = !split && !process.argv.includes('--hd') && !process.argv.includes('--audio-preview') && existsSync('build/mini/wx/packs');
const hd = !publicSplit && (split || process.argv.includes('--hd'));
const root = split ? 'build/subpackages/' : hd ? 'build/hd/mini/' : audioPreview ? 'build/sfx/game/' : 'build/mini/';
const shots = hd || audioPreview ? root + 'test_' : '.test-mini_';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) {
        const dir = root + platform + '/';
        const code = await readFile(dir + 'game.js', 'utf8');
        assert.doesNotMatch(
            code,
            /\b(document|localStorage|window|structuredClone)\b/,
        );
        const size =
            platform === 'wx'
                ? { width: 390, height: 844 }
                : { width: 360, height: 640 };
        const info = {
            windowWidth: size.width,
            windowHeight: size.height,
            pixelRatio: 3,
            safeArea: {
                left: 0,
                right: size.width,
                top: 24,
                bottom: size.height - 18,
            },
        };
        const rect = { bottom: 56 };
        const view = viewport({
            getSystemInfoSync: () => info,
            getMenuButtonBoundingClientRect: () => rect,
        });
        const errors = [];
        const key = (audioPreview ? 'audio-test.' : '') + 'endless-realm.mini.' + platform + '.v1';
        const p = await browser.newPage({ viewport: size });
        // R7 loads its rig after the wardrobe subpackage resolves. Read only the fixture's rig.
        const rig = 'packs/wardrobe/assets/jade-fit.json';
        const hasRig = (publicSplit || split) && existsSync(dir + rig);
        if (hasRig) {
            // 微信包素材已转 PNG，抖音包仍是 webp，测试两端都要能用。
            const skinExt = existsSync(dir + 'packs/wardrobe/assets/jade-skin.png')
                ? 'png'
                : 'webp';
            await p.exposeFunction('readJadeRig', async () => ({
                data: await readFile(dir + rig, 'utf8'),
                skin: 'data:image/' + skinExt + ';base64,' +
                    (await readFile(dir + 'packs/wardrobe/assets/jade-skin.' + skinExt)).toString('base64'),
            }));
            if (existsSync(dir + 'packs/music/assets/rage-fit.json')) {
                await p.exposeFunction('readRage', async moves => moves ?
                    { data: await readFile(dir + 'packs/monsters/assets/rage-moves.json', 'utf8') } :
                    {
                        data: await readFile(dir + 'packs/music/assets/rage-fit.json', 'utf8'),
                        skin: 'data:image/' + skinExt + ';base64,' +
                            (await readFile(dir + 'packs/music/assets/rage-skin.' + skinExt)).toString('base64'),
                    });
            }
        }
        p.setDefaultTimeout(process.argv.includes('--ux17') ? 30000 : (process.argv.includes('--jc01') || process.argv.some(v=>v.startsWith('--jv06'))) ? 30000 : 5000);
        p.setDefaultNavigationTimeout(20000);
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (e) => {
            if (e.type() === 'error') errors.push(e.text());
        });
        async function boot(value = '', mageValue = '', missingMonsters = false) {
            await p.goto(pathToFileURL(dir + 'game.json').href);
            await p.evaluate(
                ({ platform, info, rect, key, value, mageValue, hd, split, missingMonsters }) => {
                    document.body.innerHTML =
                        '<canvas style="width:100%;height:100%;position:fixed;inset:0"></canvas>';
                    const storage = {
                            [key]: value,
                            [key + '.mage']: mageValue,
                        },
                        handlers = {};
                    window.storage = storage;
                    const ctx = document
                        .querySelector('canvas')
                        .getContext('2d');
                    const original = ctx.fillText.bind(ctx);
                    window.labels = [];
                    window.states = [];
                    window.hdDrawn = {};
                    window.suitCells = [];
                    window.monsterCells = [];
                    window.bossCells = [];
                    window.leaderBodies = [];
                    const draw = ctx.drawImage.bind(ctx);
                    ctx.drawImage = (img, ...args) => {
                        if (img.src?.includes('/cloth_fit') && args.length===8) {
                            window.suitCells.push([img.width,args[0]/args[2],args[1]/args[3]]);
                            if (window.suitCells.length>120) window.suitCells.splice(0,60);
                        }
                        if (/\/assets\/map_button\.(?:webp|png)$/.test(img.src || ''))
                            window.mapButton = args;
                        if (/bosses(?:_[a-f0-9]{16})?\.(?:webp|png)$/.test(img.src) && args.length === 8)
                            window.leaderBodies.push(
                                (args[1] / args[3]) * 3 + args[0] / args[2],
                            );
                        if (/boss_states(?:_[a-f0-9]{16})?\.(?:webp|png)$/.test(img.src))
                            window.bossCells.push(
                                (args[1] / args[3]) * 3 + args[0] / args[2],
                            );
                        if (/creature_states(?:_[a-f0-9]{16})?\.(?:webp|png)$/.test(img.src))
                            window.monsterCells.push(
                                (args[1] / args[3]) * 3 + args[0] / args[2],
                            );
                        if (/hero_states(?:_[a-f0-9]{16})?\.(?:webp|png)$/.test(img.src))
                            window.states.push(
                                (args[1] / args[3]) * 3 + args[0] / args[2],
                            );
                        // JV02 的剑士站定受击在待机整格上应用负向后仰，普通站姿不应通过。
                        if (/vanguard_[a-f0-9]{16}\.(?:webp|png)$/.test(img.src) &&
                            img.width===1280 && img.height===1776 &&
                            args[0]===0 && args[1]===0 && args[2]===320 && args[3]===240 &&
                            args[6]===640 && args[7]===480) {
                            const {a,b}=ctx.getTransform(),tilt=Math.atan2(b,a);
                            if(tilt<-.003 && tilt>=-.076)window.states.push(1);
                        }
                        // JV03 改由职业图集绘制待机与受击。只记录法师本体整格，排除头像、靴子和杖头。
                        if (/mage(?:_[a-f0-9]{16})?\.(?:webp|png)$/.test(img.src) &&
                            [1080,2400].includes(img.width) && img.height===img.width*.3 &&
                            args[1]===0 && args[2]===img.width/10 && args[3]===args[2] &&
                            args[6]===444 && args[7]===444) {
                            const col=args[0]/args[2];
                            if (col===7) window.states.push(3);
                            if (col===3) window.states.push(4);
                        }
                        // 微信包是 png、抖音包是 webp，按文件名去哈希与扩展名后再记分组。
                        if(hd && img.src?.includes(split ? '/packs/' : '/cdn/'))window.hdDrawn[img.src.split('/').pop().replace(/_[a-f0-9]{16}\.(?:webp|png)$/,'')]=img.width;
                        draw(img, ...args);
                    };
                    ctx.fillText = (text, ...args) => {
                        window.labels.push(text);
                        original(text, ...args);
                    };
                    window.played = [];
                    const host = {
                        hdPreview: hd && !split ? '../../cdn/' : undefined,
                        getFileSystemManager: window.readJadeRig ? () => ({
                            readFile({ filePath, encoding, success, fail }) {
                                const moves=filePath==='packs/monsters/assets/rage-moves.json';
                                if(window.readRage && (moves||filePath==='packs/music/assets/rage-fit.json') &&
                                    encoding==='utf8'&&window.loadedPacks?.includes(moves?'monsters':'music')){
                                    window.readRage(moves).then(({data,skin})=>{
                                        if(skin)window.rageSkin=skin;
                                        success({data});
                                    },fail);
                                    return;
                                }
                                if (filePath !== 'packs/wardrobe/assets/jade-fit.json' ||
                                    encoding !== 'utf8' || !window.loadedPacks?.includes('wardrobe'))
                                    return fail();
                                window.readJadeRig().then(({ data, skin }) => {
                                    // file URLs have opaque origins. Feed the identical skin bytes
                                    // through the fixture so WebGL can upload the texture.
                                    window.jadeSkin = skin;
                                    success({ data });
                                }, fail);
                            },
                        }) : undefined,
                        getNetworkType: o=>o.success({networkType:'wifi'}),
                        loadSubpackage: split ? o=>{
                            (window.loadedPacks??=[]).push(o.name);
                            setTimeout(missingMonsters && o.name === 'monsters' ? o.fail : o.success,1);
                        } : undefined,
                        createInnerAudioContext: () => ({
                            play() {
                                window.played.push(this.src);
                            },
                            stop() {},
                            destroy() {},
                        }),
                        getSystemInfoSync: () => info,
                        getMenuButtonBoundingClientRect: () => rect,
                        createCanvas: () => document.querySelector('canvas'),
                        createOffscreenCanvas: () => {
                            if (platform === 'tt' && !window.allowFitting) throw Error('模拟离屏不可用');
                            window.fittingSurface = document.createElement('canvas');
                            return window.fittingSurface;
                        },
                        createImage: () => {
                            const image = new Image();
                            image.addEventListener('load', () => (window.decodedAssets ??= []).push(image.src));
                            if (window.jadeSkin||window.rageSkin) {
                                const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
                                Object.defineProperty(image, 'src', {
                                    get: src.get,
                                    set(value) {
                                        src.set.call(this, /packs\/wardrobe\/assets\/jade-skin\.(?:webp|png)$/.test(value)
                                            ? window.jadeSkin : /packs\/music\/assets\/rage-skin\.(?:webp|png)$/.test(value)
                                                ? window.rageSkin : value);
                                    },
                                });
                            }
                            return image;
                        },
                        getStorageSync: (k) => storage[k],
                        setStorageSync: (k, v) => (storage[k] = v),
                        setClipboardData: (o) => {
                            window.clipboard = o.data;
                            o.success?.();
                        },
                        getClipboardData: (o) => o.success({ data: window.clipboard || '' }),
                    };
                    for (const id of [
                        'TouchStart',
                        'TouchMove',
                        'TouchEnd',
                        'TouchCancel',
                        'Hide',
                        'Show',
                        'WindowResize',
                        'MemoryWarning',
                    ])
                        host['on' + id] = (fn) => (handlers[id] = fn);
                    window[platform] = host;
                    window.fire = (name, x, y, id = 7) =>
                        handlers[name]({
                            changedTouches: [
                                { identifier: id, clientX: x, clientY: y },
                            ],
                        });
                    window.requestAnimationFrame = (fn) => {
                        if (window.pending) throw Error('双重调度');
                        window.pending = fn;
                    };
                    let now = 100;
                    window.step = (n) => {
                        for (let i = 0; i < n; i++) {
                            const fn = window.pending;
                            window.pending = null;
                            fn?.((now += 17));
                        }
                    };
                    window.structuredClone = undefined;
                    Object.hasOwn = undefined;
                },
                { platform, info, rect, key, value, mageValue, missingMonsters, hd: hd || publicSplit, split: split || publicSplit },
            );
            await p.addScriptTag({ path: dir + 'game.js' });
            await p.waitForFunction(() => !!window.pending, null, {
                polling: 50,
            });
            await step(2);
        }
        const step = (n) => p.evaluate((n) => window.step(n), n);
        const fire = (name, x = 0, y = 0, id = 7) =>
            p.evaluate(
                (args) => window.fire(...args),
                [name, view.x + view.scale * x, view.y + view.scale * y, id],
            );
        const tap = (x, y) => fire('TouchStart', x, y);
        const saved = () =>
            p.evaluate((k) => JSON.parse(window.storage[k]).battle, key);
        const screenshot = (name) =>
            p.screenshot({
                path: shots + platform + '_' + name + '.png',
                // 并行构建时无头浏览器保存全屏 PNG 可能超过默认 5 秒，交互断言沿用原时限。
                timeout: 60000,
            });
        if (process.argv.includes('--jv06-guide')) {
            const { checkGuide } = await import('./jv06-ui.mjs');
            await checkGuide({p, platform, boot, tap, step, saved});
            assert.deepEqual(errors, []);
            await p.close();
            continue;
        }
        if (process.argv.includes('--jv06-low')) {
            const { checkFallback } = await import('./jv06-ui.mjs');
            await checkFallback({p,platform,boot,tap,step});
            assert.deepEqual(errors, []);
            await p.close();
            continue;
        }
        if (process.argv.includes('--jv06')) {
            const { checkLeaders } = await import('./jv06-ui.mjs');
            await checkLeaders({ p, platform, boot, tap, step, saved, browser });
            assert.deepEqual(errors, []);
            await p.close();
            continue;
        }
        if(process.argv.includes('--jv07')){
            const {checkOutfits}=await import('./jv07-mobile.mjs');
            await checkOutfits({p,platform,boot,tap,step,fire,key});
            assert.deepEqual(errors,[]);
            await p.close();continue;
        }
        if(process.argv.includes('--ux17')){
            const {checkExpedition}=await import('./ux17-ui.mjs');
            await checkExpedition({p,platform,boot,tap,step,saved,browser});
            assert.deepEqual(errors,[]);
            await p.close();continue;
        }
        if(process.argv.includes('--ux16')){
            const {checkUX}=await import('./ux16-ui.mjs');
            await checkUX({p,platform,boot,tap,step,saved,browser});
            assert.deepEqual(errors,[]);
            await p.close();continue;
        }
        if (process.argv.includes('--jc01')) {
            const { checkPromotion } = await import('./jc01-ui.mjs');
            await checkPromotion({p,boot,tap,step,fire,saved,platform,browser});
            assert.deepEqual(errors, []);
            await p.close();
            continue;
        }
        if (process.argv.includes('--eq06')) {
            const { expiryPreview } = await import('./eq06-scenes.mjs');
            await expiryPreview({p,boot,tap,step,fire,saved,screenshot,platform});
            assert.deepEqual(errors, []);
            await p.close();
            continue;
        }
        if (process.argv.includes('--save')) {
            const { checkTransfer } = await import('./save-transfer-ui.mjs');
            await checkTransfer({ p, boot, tap, step, fire, key });
            assert.deepEqual(errors, []);
            await p.close();
            continue;
        }
        await boot();
        await screenshot('roster');
        assert.deepEqual(
            await p.evaluate(() => window.states.slice(-2)),
            [0, 3],
        );
        await tap(195, 583);
        await step(2);
        await screenshot('meadow_intro');
        await tap(54, 470);
        await fire('TouchMove', 125, 470);
        await fire('TouchEnd', 125, 470, 8);
        await step(24);
        const waitHd = async (name) => {
            if (hd || publicSplit) await p.waitForFunction(n => {window.step(1);return window.hdDrawn[n]},name,{polling:30});
        };
        // JV02 的战斗剑士从 guide 读取 vanguard。后面的试招仍需检查 hero_moves。
        const swordSheet=(split||publicSplit)&&code.includes('vanguard_');
        await waitHd(swordSheet?'vanguard':'hero_moves');
        if(split || publicSplit){
            await waitHd('flora');
            const groups=await p.evaluate(()=>window.loadedPacks);
            for(const group of ['heroes','terrain'])assert.equal(groups.filter(n=>n===group).length,1);
            assert.equal(groups.filter(n=>n==='guide').length,swordSheet?1:0);
            for(const group of ['wardrobe','monsters'])assert.ok(!groups.includes(group));
        }
        await screenshot('game');
        await fire('Hide');
        const first = await saved();
        assert.ok(first.player.x > 238);
        await step(60);
        await fire('Show');
        await step(70);
        assert.equal((await saved()).timer, first.timer);
        await tap(195, 412);
        await step(15);
        await tap(357, 33);
        await step(1);
        const second = await saved();
        assert.equal(second.player.x, first.player.x);
        assert.ok(second.timer > first.timer);
        const raw = await p.evaluate((k) => window.storage[k], key);
        const chooseAt = async (x, y) => {
            await tap(x, y);
            await step(2);
        };
        const openPromotion = async () => {
            await tap(335, 283);
            await fire('TouchEnd', 335, 283);
            await step(2);
        };
        const hasLabel = async (part) =>
            assert.ok(
                await p.evaluate(
                    (part) =>
                        window.labels.some((t) => String(t).includes(part)),
                    part,
                ),
                '画面缺少 ' + part,
            );
        {
            if (hd || publicSplit) {
                await chooseAt(195,148);
                await hasLabel('画质设置');
                await chooseAt(156,255);
                assert.equal(await p.evaluate(()=>document.querySelector('canvas').width),size.width*1.5);
                await chooseAt(312,255);
                assert.equal(await p.evaluate(()=>document.querySelector('canvas').width),size.width*3);
                await chooseAt(234,255);
                await screenshot('quality');
                await chooseAt(195,480);
            }
            await chooseAt(195, 201);
            await hasLabel('音量调节');
            const levels = async () => p.evaluate(k => JSON.parse(window.storage[k]),
                (audioPreview ? 'audio-test.' : '') + 'endless-realm.mini.' + platform + '.volume.v1');
            for (const [i, x] of [122, 164.5, 207, 249.5].entries()) {
                const y = 234 + 74 * i;
                await tap(292, y);
                await fire('TouchMove', x, y);
                await fire('TouchEnd', x, y);
                await step(2);
            }
            assert.deepEqual(await levels(), [0,25,50,75]);
            await screenshot('volume');
            await chooseAt(120,534);
            assert.deepEqual(await levels(), [100,100,100,100]);
            await chooseAt(270,534);
        }
        await chooseAt(195, 610);
        await chooseAt(307, 184);
        await hasLabel('物理防御  52');
        await waitHd('guide_book');
        await screenshot('bestiary');
        await chooseAt(110,580);
        await hasLabel('毒菇投手');
        await hasLabel('离开后每秒消退 1 层');
        await screenshot('poisoner');
        await chooseAt(195,562);
        await hasLabel('物理防御  52');
        await chooseAt(304, 643);
        await p.evaluate(()=>window.labels=[]);
        await chooseAt(195, 349);
        await hasLabel('石壳长老');
        await screenshot('chief');
        await p.evaluate(() => (window.hdDrawn = {}));
        await chooseAt(195,284);
        await waitHd('boss_states');
        if(split||publicSplit)assert.equal(await p.evaluate(()=>window.loadedPacks.filter(n=>n==='monsters').length),1);
        await step(146);
        await waitHd('hero_moves');
        await step(130);
        await hasLabel('受到伤害');
        await hasLabel('成功避开');
        assert.equal(await p.evaluate(()=>!!window.pending),false);
        assert.equal(await p.evaluate((k)=>window.storage[k],key),raw);
        await chooseAt(271,560);
        await step(12);
        await screenshot('drill');
        await chooseAt(195,560);
        await hasLabel('按住拖动练习');
        assert.equal(await p.evaluate(()=>!!window.pending),false);
        await p.evaluate(()=>window.labels=[]);
        await fire('TouchStart',88,487,0);
        await fire('TouchStart',342,47,2);
        await fire('TouchMove',88,417,0);
        await fire('TouchEnd',342,47,2);
        await step(38);
        await fire('TouchEnd',88,417,0);
        await step(95);
        await hasLabel('成功避开');
        await chooseAt(195,560);
        await fire('TouchStart',88,487,0);
        await step(6);
        await fire('TouchCancel',88,487,0);
        await step(6);
        await hasLabel('按住继续');
        await p.evaluate(()=>window.labels=[]);
        await fire('TouchStart',88,487,3);
        await fire('TouchEnd',88,487,3);
        await step(145);
        await hasLabel('受到伤害');
        assert.equal(await p.evaluate((k)=>window.storage[k],key),raw);
        await chooseAt(238, 103);
        if(process.argv.includes('--regions')){
            const {checkRegions}=await import('./region-trial-ui.mjs');
            await checkRegions({p,chooseAt,fire,step,waitHd,hasLabel,screenshot});
        }
        await chooseAt(307, 281);
        await hasLabel('蓝盾物防 8');
        await screenshot('void');
        await chooseAt(324, 103);
        await hasLabel('双星');
        await hasLabel('外圈首波就可能出现');
        await screenshot('elites');
        for (const [y,id,title] of [[429,'sweep','弧光横扫'],[505,'ring','空心雷环']]) {
            await hasLabel(title);
            await chooseAt(195,y);
            await hasLabel(title);
            await screenshot(id+'-detail');
            await chooseAt(195,240);
            await step(35);
            await screenshot(id+'-drill');
            await step(260);
            await hasLabel('受到伤害');
            await hasLabel('成功避开');
            await chooseAt(94,560);
            await chooseAt(195,420);
            assert.equal(await p.evaluate((k)=>window.storage[k],key),raw);
        }
        await chooseAt(348, 43);
        assert.equal(await p.evaluate((k) => window.storage[k], key), raw);
        await chooseAt(125, 481);
        await chooseAt(107, 251);
        await screenshot('skillbook');
        await chooseAt(288, 35);
        await step(18);
        await hasLabel('技能演示');
        await screenshot('demo_fire');
        await chooseAt(308, 614);
        await hasLabel('继续');
        await chooseAt(195, 614);
        await hasLabel('1 倍速');
        for (const [x, tag, frames] of [
            [195, 'bolt', 9],
            [264, 'moon', 10],
            [333, 'ice', 63],
            [57, 'base', 17],
        ]) {
            await chooseAt(x, 100);
            await step(frames);
            await screenshot('demo_' + tag);
        }
        await chooseAt(82, 506);
        await step(17);
        await screenshot('demo_plain');
        await chooseAt(348, 35);
        assert.equal(await p.evaluate((k) => window.storage[k], key), raw);
        await chooseAt(348, 35);
        await chooseAt(265, 481);
        await chooseAt(285, 255);
        await screenshot('choose_mage');
        await chooseAt(195, 583);
        await tap(60, 524);
        await fire('TouchMove', 109, 520);
        await step(24);
        await fire('TouchEnd', 109, 520);
        await step(6);
        await screenshot('mage');
        await chooseAt(357, 33);
        const mageRaw = await p.evaluate(
            (k) => window.storage[k + '.mage'],
            key,
        );
        const firstMage = JSON.parse(mageRaw).battle;
        assert.equal(firstMage.job, '法师');
        assert.ok(firstMage.player.x > 228);
        assert.equal(await p.evaluate((k) => window.storage[k], key), raw);
        await boot(raw, mageRaw);
        await chooseAt(105, 255);
        await chooseAt(195, 583);
        await chooseAt(357, 33);
        assert.equal((await saved()).job, '剑士');
        assert.equal((await saved()).player.x, second.player.x);
        assert.equal(
            await p.evaluate((k) => window.storage[k + '.mage'], key),
            mageRaw,
        );
        for (const base of ['法师', '剑士'])
            for (let i = 0; i < 2; i++) {
                const fighter = new Battle(base);
                fighter.started = true;
                fighter.level = 30;
                fighter.energy = 100;
                fighter.shield = 3000;
                fighter.ranks = [0, 0, 5];
                fighter.enemies.forEach((e, n) => {
                    e.x = 195 + Math.cos(n) * 110;
                    e.y = 345 + Math.sin(n) * 110;
                    e.hp = e.max = 900;
                });
                await boot(
                    JSON.stringify({ version: 1, platform, battle: fighter }),
                );
                await chooseAt(195, 412);
                await openPromotion();
                if (base === '法师') await screenshot('branches');
                await chooseAt(195, 300 + i * 107);
                await chooseAt(357,33);
                const stored=await p.evaluate(k=>window.storage[k],key);
                await chooseAt(125,481);
                await hasLabel('试招');
                await screenshot('career_card');
                await chooseAt(327,100);
                await hasLabel('职业试招');
                await step(17);
                await screenshot('trial_'+(base==='法师'?'mage':'sword')+i);
                await chooseAt(308,614);
                await hasLabel('继续');
                await chooseAt(108,506);
                await hasLabel('常态攻击');
                await chooseAt(i===0?282:108,100);
                await chooseAt(282,506);
                await p.evaluate(()=>window.labels=[]);
                await step(10);
                await hasLabel('不消耗角色能量');
                await chooseAt(348,35);
                await chooseAt(348,35);
                assert.equal(await p.evaluate(k=>window.storage[k],key),stored);
                await chooseAt(195,412);
                await chooseAt(318, 542);
                await step(10);
                await screenshot(
                    (base === '法师' ? 'mage' : 'sword') + '_awake_' + i,
                );
                await fire('Hide');
                const awake = await saved();
                assert.equal(awake.job, fighter.branches[i]);
                assert.ok(awake.awakened > 0);
                assert.ok(awake.enemies.some((e) => e.hp < e.max));
            }
        console.log(
            platform,
            '双职业创建、切换、重载、技能图鉴和四种转职觉醒通过',
        );
        await boot(raw);
        await tap(195, 412);
        await step(10);
        await fire('Hide');
        assert.ok((await saved()).timer > second.timer);
        for (const base of ['剑士', '法师']) {
            const target = new Battle(base);
            target.started = true;
            target.wave = target.waves.wave = 3;
            target.waves.left = 17200;
            const shell = target.enemies[0];
            Object.assign(shell, {
                kind: 'shell',
                hp: 62,
                max: 62,
                x: 270,
                y: 340,
            });
            await boot(
                JSON.stringify({ version: 1, platform, battle: target }),
            );
            await chooseAt(195, 412);
            await step(12);
            await hasLabel('物防 52');
            await hasLabel('推荐元素');
            await hasLabel(base === '剑士' ? '抗16' : '弱24');
            await screenshot(base === '剑士' ? 'resist' : 'weak');
        }
        for (const job of ['剑士', '法师']) {
            const sim = new Battle(job, 2026);
            sim.started = true;
            sim.attack = 1200;
            const row = job === '剑士' ? 0 : 3;
            Object.assign(sim.enemies[0], { x: 221, y: 345,swing:{angle:Math.PI,left:34,total:260,target:0} });
            for (const down of [false, true]) {
                if (down) sim.hp = 0;
                await boot(
                    JSON.stringify({ version: 1, platform, battle: sim }),
                );
                await chooseAt(195, 412);
                await step(4);
                await screenshot((down ? 'down_' : 'hurt_') + row);
                const poses = await p.evaluate(() => window.states);
                assert.ok(
                    poses.includes(row + (down ? 2 : 1)),
                    job + JSON.stringify(poses),
                );
            }
        }
        for(let phase=1;phase<=6;phase++){
            const demo=new Battle('剑士',2026);
            demo.started=true;demo.attack=2500;
            if(phase===1){
                Object.assign(demo.enemies[0],{x:267,y:330,stun:180,wounds:[{owner:0,left:950,ticks:3,amount:2}]});
                Object.assign(demo.enemies[1],{x:113,y:290,kind:'shell',warning:{type:'slam',x:113,y:290,left:900,total:900,radius:56}});
            }
            if(phase===2)for(let j=0;j<4;j++)Object.assign(demo.enemies[j],{x:133+j*41,y:317,basic:1100});
            if(phase===3){
                Object.assign(demo.enemies[0],{x:221,y:345});
                Object.assign(demo.enemies[1],{x:120,y:252,kind:'ram'});
            }
            if(phase===4)demo.waves.left=27280;
            if(phase===5){
                Object.assign(demo.enemies[0],{x:236,y:396,swing:{angle:-2.6,left:248,total:260,target:0},basic:900});
                Object.assign(demo.enemies[1],{x:94,y:223,kind:'ram',warning:{type:'dash',x:132,y:361,total:850,left:620,radius:41}});
                for(let i=2;i<6;i++)Object.assign(demo.enemies[i],{x:74+(i-2)*57,y:175+13*(i-2)});
                Object.assign(demo.enemies[5],{wounds:[{owner:0,left:900,ticks:3,amount:2},{owner:0,left:650,ticks:3,amount:2}]});
            }
            if(phase===6){
                Object.assign(demo.enemies[0],{x:267,y:330,stun:16,wounds:[{owner:0,left:12,ticks:1,amount:2}]});
                Object.assign(demo.enemies[1],{x:113,y:290,kind:'shell',warning:{type:'slam',x:113,y:290,left:16,total:900,radius:56}});
            }
            await boot(JSON.stringify({version:1,platform,battle:demo}));
            await chooseAt(195,412);
            await step(4);
            await screenshot('cb01_'+phase);
        }
        const cast = new Battle('剑士', 2026);
        cast.started = true;
        cast.attack = 1800;
        const types = ['sprinter', 'shell', 'spark', 'ram', 'guard', 'king'];
        for (const [i, e] of cast.enemies.entries()) {
            Object.assign(e, {
                kind: types[i],
                boss: i === 5,
                elite: i >= 4,
                hp: 120,
                max: 120,
                x: 80 + (i % 3) * 110,
                y: i < 3 ? 194 : 474,
            });
            e.cooldown = 900;
            if ([0, 1, 4].includes(i)) {
                e.strike = {
                    x: e.x + 20,
                    y: e.y + 10,
                    type: 'touch',
                    left: 240,
                };
                continue;
            }
            e.warning = {
                x: i === 2 ? 275 : 195,
                y: i === 2 ? 275 : 345,
                type: i === 3 ? 'dash' : i === 2 ? 'shot' : 'slam',
                left: 345,
                total: 900,
                radius: 45,
            };
        }
        await boot(JSON.stringify({ version: 1, platform, battle: cast }));
        await chooseAt(195, 412);
        await step(5);
        await screenshot('creature_cast');
        assert.deepEqual(
            [...new Set(await p.evaluate(() => window.monsterCells))].sort(
                (a, b) => a - b,
            ),
            [0, 1, 2, 3, 4],
        );
        // 旧图集第 5 格的果冻王改由首领图集单独绘制，验证蓄力与起跳。
        assert.deepEqual(await p.evaluate(() => [...new Set(window.bossCells)]), [0, 3]);
        for (const e of cast.enemies) {
            e.flash = 165;
            e.strike = undefined;
            e.warning = undefined;
        }
        await boot(JSON.stringify({ version: 1, platform, battle: cast }));
        await chooseAt(195, 412);
        await step(3);
        await screenshot('creature_hit');
        assert.deepEqual(
            [...new Set(await p.evaluate(() => window.monsterCells))].sort(
                (a, b) => a - b,
            ),
            [6, 7, 8, 9, 10],
        );
        assert.deepEqual(await p.evaluate(() => [...new Set(window.leaderBodies)]), [0]);
        assert.deepEqual(await p.evaluate(() => window.bossCells), []);
        for (const [i, kind] of WAVES.leaders.entries()) {
            const sim = new Battle('剑士', 2026);
            sim.started = true;
            sim.wave = sim.waves.wave = (i + 1) * WAVES.bossEvery;
            sim.waves.phase = 'boss';
            sim.enemies.length = 1;
            sim.attack = 8000;
            const e = sim.enemies[0];
            Object.assign(e, {
                kind,
                boss: true,
                elite: true,
                x: 195,
                y: 213,
                max: 1000,
                hp: 1000,
                cooldown: 0,
            });
            const record = () =>
                JSON.stringify({ version: 1, platform, battle: sim });
            const used = async (n) =>
                assert.ok(
                    await p.evaluate((n) => window.bossCells.includes(n), n),
                    kind + ' 动作格 ' + n,
                );
            await boot(record());
            await chooseAt(195, 412);
            await step(24);
            await used(i);
            await screenshot('boss_' + kind + '_charge');
            await step(Math.ceil(WAVES.attacks[kind].warning / 17) - 20);
            await used(i + 3);
            await hasLabel('收招');
            await screenshot('boss_' + kind + '_strike');
            e.hp = 470;
            await boot(record());
            await chooseAt(195, 412);
            await step(25);
            await used(i + 6);
            await hasLabel('狂暴');
            await hasLabel('强化');
            await screenshot('boss_' + kind + '_rage');
        }
        const boss = new Battle();
        boss.started = true;
        boss.wave = boss.waves.wave = 10;
        boss.waves.phase = 'boss';
        boss.enemies.length = 1;
        Object.assign(boss.enemies[0], {
            kind: 'elder',
            hp: 605,
            max: 605,
            elite: true,
            boss: true,
            cooldown: 0,
            x: 195,
            y: 197,
        });
        await boot(JSON.stringify({ version: 1, platform, battle: boss }));
        await chooseAt(195, 412);
        await step(44);
        await hasLabel('避开裂地');
        await screenshot('fault');
        console.log(platform, '图鉴四页、物理抗性、元素弱防与裂地预警通过');
        const b = new Battle();
        b.level = 30;
        b.points = 1;
        b.energy = 100;
        b.started = true;
        const record = () =>
            JSON.stringify({ version: 1, platform, battle: b });
        b.ranks[0] = 4;
        b.extras[1] = 1;
        assert.equal(b.offers[0], 0);
        await boot(record());
        await chooseAt(195, 412);
        await screenshot('evolution');
        await chooseAt(69, 640);
        await fire('TouchEnd', 69, 640);
        assert.equal((await saved()).ranks[0], 5);
        assert.equal((await saved()).points, 0);
        b.ranks[0] = 0;
        b.extras[1] = 0;
        await boot(record());
        await tap(195, 412);
        await step(1);
        await screenshot('skills');
        await tap(195, 640);
        await fire('TouchEnd', 195, 640);
        await openPromotion();
        await step(1);
        await tap(195, 407);
        await step(1);
        await tap(318, 542);
        await step(18);
        await fire('Hide');
        const hero = await saved();
        assert.equal(hero.points, 0);
        assert.equal(hero.job, '御剑使');
        assert.ok(hero.awakened > 0);
        b.hp = 0;
        b.points = 0;
        b.job = '血怒战士';
        await boot(record());
        await tap(195, 412);
        await step(1);
        await hasLabel('第 '+b.wave+' 波 · 再战');
        await tap(195, 478);
        await step(2);
        await fire('Hide');
        assert.ok((await saved()).hp > 0);
        const bag = new Battle();
        bag.started = true;
        bag.level = 23;
        bag.job = '御剑使';
        bag.shield = 5000;
        Object.assign(bag.inventory, {
            gold: 3000,
            stones: 120,
            cards: { attack: 2, defense: 1, hp: 2 },
            next: 24,
        });
        for (let i = 1; i <= 23; i++) {
            const item = {
                id: i,
                slot: (i - 1) % 8,
                set: i % 3,
                quality: i % 6,
                level: 18,
                plus: i <= 8 ? 2 : 0,
                fail: 0,
                affix: 'attack',
                amount: 1,
                enchant: null,
            };
            bag.inventory.items.push(item);
            if (i <= 8) bag.inventory.worn[i - 1] = i;
        }
        const press = async (x, y) => {
            await tap(x, y);
            await step(2);
        };
        for (const [name, x, y] of [
            ['chests', -1, 0],
            ['spring', 0, 1],
            ['full_hp', 0, 1],
            ['brook', 0, -1],
            ['forest', 3, 1],
            ['grave', 4, 1],
        ]) {
            const scene = new Battle('剑士', 2026);
            scene.started = true;
            scene.enemies.length = 0;
            const site = landmarkAt(scene.world, x, y);
            scene.player = { x: site.x - 90, y: site.y + 90 };
            if (name === 'full_hp') scene.player = { x: site.x, y: site.y };
            if (name === 'brook') scene.player = { x: 145, y: 0 };
            if (name === 'chests') {
                scene.lost.next = 2;
                scene.lost.chests.push({
                    x: site.x - 178,
                    y: site.y + 155,
                    id: 1,
                    stones: 5,
                    items: [],
                });
            }
            await boot(JSON.stringify({ version: 1, platform, battle: scene }));
            await press(195, 412);
            await step(3);
            if (name === 'chests') await hasLabel('遗失宝箱');
            if (name !== 'brook')
                await hasLabel(name === 'full_hp' ? '泉水保留' : site.label);
            await screenshot('site_' + name);
        }
        const edge = new Battle('剑士', 2026);
        edge.started = true;
        edge.level = 12;
        edge.front = '0,0';
        edge.player = { x: 195, y: -600 };
        edge.enemies.length = 0;
        await boot(JSON.stringify({ version: 1, platform, battle: edge }));
        await press(195, 412);
        await tap(69, 528);
        await fire('TouchMove', 69, 450);
        await step(28);
        await fire('TouchEnd', 69, 450);
        await hasLabel('提防精英');
        await screenshot('outer_front');
        await fire('Hide');
        const outer = await saved();
        assert.equal(outer.front, '0,-1');
        assert.equal(outer.wave, 1);
        assert.ok(outer.waves.pressure > 0);
        assert.ok(outer.enemies.some((e) => e.elite));
        for (const mode of ['ground', 'bag', 'full']) {
            const raid = new Battle('剑士', 2026);
            raid.started = true;
            raid.level = 12;
            raid.wave = raid.waves.wave = 5;
            raid.waves.phase = 'boss';
            raid.inventory = createGear(true, true);
            raid.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 手动收取首领装备
            if (mode === 'full')
                for (let i = 0; i < 40; i++)
                    awardGear(raid.inventory, 12, true, () => 0);
            raid.ranks[0] = 2;
            raid.enemies.length = 1;
            Object.assign(raid.enemies[0], {
                kind: 'king',
                boss: true,
                elite: true,
                hp: 1,
                max: 540,
                x: 195,
                y: mode === 'ground' ? 229 : 312,
                cooldown: 1000,
            });
            await boot(JSON.stringify({ version: 1, platform, battle: raid }));
            // 这三种操作都要求首领掉成品。高阶装备胚的发放由 fb01.test.mjs 单独验证。
            const random = await p.evaluateHandle(() => Math.random);
            try {
                await p.evaluate(() => { Math.random = () => 0; });
                await press(195, 412);
                await step(18);
            } finally {
                await p.evaluate(original => { Math.random = original; }, random);
                await random.dispose();
            }
            await hasLabel('果冻王 · 击败');
            await hasLabel('金币 +120');
            await hasLabel(
                mode === 'ground'
                    ? '定位 ›'
                    : mode === 'full'
                      ? '满包 · 留在地面'
                      : '已入包',
            );
            await screenshot('spoils_' + mode);
            await press(310,395);
            if (mode === 'ground') {
                await hasLabel('果冻王掉落');
                await screenshot('spoils_map');
                await press(267, 632);
                const nav = await saved();
                const drop = nearbyDrops(nav.drops, nav.player).find(
                    (d) => d.boss === 'king',
                );
                assert.deepEqual(nav.world.waypoint, {
                    x: drop.x, y: drop.y, dropId: drop.id, pieceId: drop.piece.id,
                });
            } else {
                await hasLabel('背包');
                const data = await saved();
                assert.equal(
                    data.inventory.items.length,
                    mode === 'full' ? 41 : 2,
                );
                assert.equal(
                    nearbyDrops(data.drops, data.player).filter((d) => d.boss)
                        .length,
                    mode === 'full' ? 1 : 0,
                );
            }
        }
        const loot = new Battle();
        loot.started = true;
        loot.level = 3;
        loot.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 以下演练手动试穿及穿戴
        spawnFirstSword(
            loot.drops,
            loot.inventory,
            loot.player.x + 36,
            loot.player.y,
        );
        await boot(JSON.stringify({ version: 1, platform, battle: loot }));
        await press(195, 412);
        await step(12);
        await screenshot('loot');
        await press(195, 496);
        const beforeTry = (await saved()).inventory;
        await hasLabel(platform === 'wx' ? '图集' : '试穿');
        await tap(195, 178);
        await fire('TouchMove', 246, 178);
        await fire('TouchEnd', 246, 178);
        await step(2);
        await screenshot('fitting_side');
        await tap(195, 178);
        await fire('TouchEnd', 195, 178);
        await step(2);
        await hasLabel('还原');
        assert.deepEqual((await saved()).inventory, beforeTry);
        if (platform === 'wx') {
            await p.evaluate(() => window.fittingSurface.getContext('webgl2')
                .getExtension('WEBGL_lose_context').loseContext());
            await press(195, 64 - view.safeExtra);
            await hasLabel('试穿');
        }
        await press(261, 662 + view.safeExtra * 0.8);
        await press(261, 662 + view.safeExtra * 0.8);
        await hasLabel('卸下');
        assert.equal((await saved()).inventory.worn[0], 1);
        await press(36, 26 - view.safeExtra);
        await step(5);
        await screenshot('sword');
        const played = () => p.evaluate(() => window.played);
        assert.ok((await played()).includes('assets/blue.mp3'));
        assert.ok((await played()).includes('assets/equip.mp3'));
        {
            for (const sound of ['openbag', 'fitting', 'closebag', 'bgcamp', 'bgfield'])
                assert.ok((await played()).includes(((split || publicSplit) && sound === 'bgcamp' ? 'packs/music/' : '') + 'assets/' + sound + '.mp3'), sound);
        }
        const cache = new Battle();
        cache.started = true;
        cache.level = 12;
        cache.shield = 5000;
        cache.inventory = createGear(true, true);
        cache.inventory.auto = { version: 2, wear: 0, salvage: 0 }; // 跨页未读导航
        const buildCache = () =>
            boot(JSON.stringify({ version: 1, platform, battle: cache }));
        for (let i = 0; i < 17; i++) {
            spawnDrops(
                cache.drops,
                cache.inventory,
                12,
                true,
                195,
                345,
                0,
                () => (i === 0 ? 0.9999 : i === 1 ? 0.995 : 0),
            );
        }
        await buildCache();
        await press(195, 412);
        await step(5);
        await hasLabel('史诗 · 青岚手镯');
        await hasLabel('17 件');
        assert.equal(
            (await played()).filter((a) => a === ('assets/epic.mp3')).length,
            1,
        );
        await screenshot('rare');
        await press(195, 496);
        await hasLabel('新装备 ×16   2/2');
        await hasLabel('新装备');
        await screenshot('unread');
        await press(195, 489);
        await press(261, 662 + view.safeExtra * 0.8);
        assert.equal(
            (await saved()).inventory.worn[7],
            3,
            '查看下一件应选择传说且穿戴时只提交该件',
        );
        cache.drops.cells = {};
        for (let i = 0; i < 40; i++)
            awardGear(cache.inventory, 12, true, () => 0);
        spawnDrops(
            cache.drops,
            cache.inventory,
            12,
            true,
            215,
            345,
            1,
            () => 0.9999,
        );
        await buildCache();
        await press(195, 412);
        await step(4);
        await hasLabel('背包已满');
        await screenshot('full');
        await press(357, 33);
        const full = await saved();
        assert.equal(full.xp, 1);
        assert.equal(
            nearbyDrops(full.drops, full.player).filter((d) => d.piece).length,
            1,
        );
        await press(283, 610);
        await hasLabel('音效 关');
        const quiet = await played();
        await press(195, 412);
        await step(60);
        assert.deepEqual(await played(), quiet);
        cache.drops.cells = {};
        cache.inventory = createGear(true, true);
        cache.enemies.length = 0;
        for (const [x, y, q] of [
            [82, 239, 0],
            [192, 215, 0.965],
            [310, 260, 0.995],
            [93, 419, 0.9999],
        ]) {
            spawnDrops(
                cache.drops,
                cache.inventory,
                12,
                true,
                x,
                y,
                1,
                () => q,
            );
        }
        await buildCache();
        await press(195, 412);
        await step(5);
        await screenshot('beams');
        await hasLabel('史诗 · 青岚手镯');
        await press(53, 112);
        await hasLabel('地面装备 4');
        await press(182, 382);
        await fire('TouchEnd', 182, 382);
        await step(2);
        await hasLabel('换一件 1/4');
        await screenshot('ground_map');
        await press(267, 632);
        const goal = (await saved()).world.waypoint;
        assert.ok(Math.hypot(goal.x - 93, goal.y - 419) < 10);
        await fire('Hide');
        console.log(
            platform,
            '多拾取优先级、未读跨页、满包经验、拾取穿戴音效和关闭通过',
        );
        await boot(JSON.stringify({ version: 1, platform, battle: bag }));
        await press(195, 412);
        await tap(85, 550);
        await fire('TouchMove', 145, 550);
        await step(22);
        await screenshot('dressed');
        // 走位途中可能击杀并获得金币和装备，确认费用要从固定背包开始。
        atCamp(bag);
        const bagRecord = JSON.stringify({ version: 1, platform, battle: bag });
        await boot(bagRecord);
        await p.evaluate(() => { window.allowFitting = true; });
        await press(195, 412);
        await press(345, 103);
        const frozen = (await saved()).timer;
        // 生存推荐可能直接展开防具详情，先还原展示区再验收转身提示。
        if (await p.evaluate(() => window.labels.some((t) => String(t).includes('套装  '))))
            await press(366, 496);
        if (hasRig) await p.waitForFunction(() => {
            window.step(1);
            return window.labels.some(s => String(s).includes('横拖角色转身'));
        }, null, { polling: 50, timeout: 30000 });
        await hasLabel('横拖角色转身');
        await press(348, 30);
        await hasLabel('立体');
        await screenshot('fitting_flat');
        await press(348, 30);
        await waitHd('wardrobe_garden');
        await waitHd('wardrobe_items');
        await screenshot('bag');
        await press(57, 464);
        await hasLabel('替换');
        await screenshot('bag_detail');
        for (const part of ['激活4件套', '+10', '+30', '不变', '57 → 67', '107 → 137'])
            await hasLabel(part);
        const beforeFold = (await saved()).inventory;
        await tap(195, 490);
        await fire('TouchMove', 195, 560);
        await fire('TouchEnd', 195, 560);
        await step(2);
        await hasLabel('横拖角色转身');
        await press(57, 464);
        await press(366, 496);
        await hasLabel('横拖角色转身');
        assert.deepEqual((await saved()).inventory, beforeFold);
        await press(57, 464);
        // 进包时可能优先推荐防具。锻造用例固定操作最新一件戒指。
        await press(57, 348);
        await press(319, 267);
        await press(60, 643);
        await screenshot('enhance');
        await hasLabel('确认强化');
        await press(250, 615);
        await press(250, 615);
        const enhanced = (await saved()).inventory;
        assert.equal(enhanced.gold, 2950);
        assert.equal(enhanced.worn[6], 7);
        assert.equal(enhanced.items.at(-1).plus, 1);
        assert.equal(enhanced.workshop.essence, 9);
        assert.equal(enhanced.stones, 120);
        await press(337, 136);
        await press(345, 103);
        await press(57, 464);
        await press(319, 267);
        await press(120, 643);
        await press(195, 300);
        await screenshot('enchant');
        await press(275, 514);
        const enchanted = (await saved()).inventory;
        assert.equal(enchanted.cards.defense, 0);
        assert.equal(enchanted.items.at(-1).enchant, 'defense');
        assert.equal(enchanted.stones, 117);
        await press(261, 662 + view.safeExtra * 0.8);
        assert.equal((await saved()).inventory.worn[6], 23);
        await press(78, 662 + view.safeExtra * 0.8);
        assert.equal((await saved()).inventory.items.at(-1).locked, true);
        await press(319, 267);
        await press(230, 547);
        await hasLabel('分解师 · 回收');
        await press(337, 136);
        assert.equal((await saved()).inventory.items.length, 23);
        await press(345, 103);
        await press(57, 464);
        await press(319, 267);
        await press(230, 547);
        await press(250, 615);
        await hasLabel('分解成功');
        const cleaned = await saved();
        assert.ok(cleaned.inventory.items.length < 23);
        assert.ok(cleaned.inventory.workshop.essence > 9);
        assert.equal(cleaned.inventory.stones, 117);
        assert.ok(cleaned.timer >= frozen && cleaned.timer - frozen < 500);
        await press(337, 136);
        await press(345, 103);
        await press(57, 464);
        await press(319, 267);
        await press(85, 643);
        await fire('Hide');
        // 宿主可保留挂起前的回调，恢复后再交付。过期帧不能取代新帧或启动第二条循环。
        await p.evaluate(() => {
            window.lateFrame = window.pending;
            window.pending = null;
        });
        await fire('Show');
        await p.evaluate(() => {
            const active = window.pending;
            if (!active || active === window.lateFrame) throw Error('恢复时未建立新帧');
            window.lateFrame?.(0);
            window.lateFrame = null;
            if (window.pending !== active) throw Error('旧帧取代当前帧');
        });
        await step(2);
        assert.deepEqual((await saved()).inventory, cleaned.inventory);
        const gearRaw = await p.evaluate((k) => window.storage[k], key);
        await boot(gearRaw);
        await press(195, 412);
        await press(346, 102);
        assert.deepEqual((await saved()).inventory, cleaned.inventory);
        await boot(bagRecord);
        await press(195, 412);
        await press(346, 102);
        if (await p.evaluate(() => window.labels.some((t) => String(t).includes('套装  '))))
            await press(366, 496);
        await press(57, 464);
        await press(319, 267);
        await press(260, 643);
        await press(275, 514);
        const transferred = (await saved()).inventory;
        assert.equal(transferred.items.at(-1).plus, 2);
        assert.equal(transferred.items[6].plus, 0);
        assert.equal(transferred.worn[6], 7);
        await press(319, 267);
        await press(195, 643);
        await press(275, 514);
        const rolled = (await saved()).inventory;
        assert.notEqual(rolled.items.at(-1).affix, 'attack');
        assert.equal(rolled.gold, 2850);
        await press(319, 267);
        await press(328, 643);
        await hasLabel('确认分解这一件');
        await press(250, 615);
        assert.equal((await saved()).inventory.items.length, 22);
        assert.equal((await saved()).inventory.stones, 120);
        assert.ok((await saved()).inventory.workshop.essence > 10);
        await boot(gearRaw);
        await press(195, 412);
        await press(346, 102);
        console.log(
            platform,
            '背包翻页、强化防连扣、附魔、穿戴、锁定、批量分解、重载通过',
        );
        const scout = new Battle();
        scout.started = true;
        scout.level = 7;
        scout.shield = 8000;
        scout.world = createWorld(712);
        scout.player = { x: 94, y: 241 };
        for (let i = -2; i <= 2; i++)
            for (let j = -1; j <= 1; j++)
                scout.world.explored[i + ',' + j] = true;
        scout.lost.chests = [{ id: 1, x: 280, y: 400, stones: 9, items: [] }];
        scout.lost.next = 2;
        const loadScout = async () => {
            await boot(JSON.stringify({ version: 1, platform, battle: scout }));
            await press(195, 412);
        };
        const click = async (x, y) => {
            await tap(x, y);
            await fire('TouchEnd', x, y);
            await step(2);
        };
        await loadScout();
        await hasLabel('地图');
        await screenshot('map_button');
        await click(53, 112);
        const startTime = (await saved()).timer;
        await click(49, 382);
        await tap(120, 210);
        await fire('TouchMove', 95, 200);
        await fire('TouchEnd', 95, 200);
        await step(2);
        await screenshot('map');
        assert.equal((await saved()).timer, startTime);
        await click(195, 440);
        await click(267, 632);
        assert.deepEqual((await saved()).world.waypoint, { x: 280, y: 400 });
        await tap(70, 560);
        await fire('TouchMove', 70 + 65, 560 + 56);
        await step(90);
        await fire('TouchEnd', 135, 616);
        await click(53, 112);
        const recovered = await saved();
        assert.equal(recovered.lost.chests.length, 0);
        assert.equal(recovered.world.waypoint, undefined);
        assert.ok(recovered.inventory.stones >= 9);
        await loadScout();
        await click(53, 112);
        await click(195, 440);
        await click(267, 632);
        await click(53, 112);
        await click(94, 632);
        assert.equal((await saved()).world.waypoint, undefined);
        await click(53, 112);
        await click(334, 440);
        await click(267, 632);
        const destination = (await saved()).world.waypoint;
        assert.ok(
            [-1, 1].some(
                (i) =>
                    JSON.stringify(ruinAt(scout.world, i, 0).clue) ===
                    JSON.stringify(destination),
            ),
        );
        await click(53, 112);
        await click(56, 440);
        await screenshot('camp');
        await click(195, 234);
        await step(8);
        const task = patrolInfo((await saved()).world);
        assert.equal(task.home, '0,0');
        assert.deepEqual((await saved()).world.waypoint, task.target);
        await screenshot('guide');
        await click(53, 112);
        await click(56, 440);
        await click(325, 433);
        const arrival = (await saved()).player;
        assert.ok(
            [-2, 2].some(
                (x) => Math.abs(campAt(scout.world, x, 0).x - arrival.x) < 5,
            ),
        );
        assert.equal((await saved()).world.waypoint, undefined);
        scout.world.patrol = { home: '0,0', stage: 2, kills: task.goal };
        await loadScout();
        await click(53, 112);
        await click(56, 440);
        await click(195, 234);
        const awarded = await saved();
        assert.equal(awarded.world.completed['0,0'], true);
        assert.equal(awarded.inventory.gold, task.gold);
        assert.equal(awarded.inventory.cards[task.card], 1);
        delete scout.world.patrol;
        const ruin = ruinAt(scout.world, 1, 0);
        scout.world.ruins = { '1,0': 1 };
        scout.player = { x: ruin.gate.x, y: ruin.gate.y + 115 };
        scout.world.waypoint = ruin.west;
        await loadScout();
        await step(4);
        await screenshot('ruin');
        console.log(platform, '地图拖动、缩放、寻回、遗迹、巡查和营地传送通过');
        await boot('bad');
        await step(15);
        await fire('Hide');
        assert.equal(await p.evaluate((k) => window.storage[k], key), 'bad');
        assert.deepEqual(errors, []);
        console.log(
            platform,
            '移动、多点、前后台、续玩、升级、转职、觉醒、复活、坏档保护通过',
        );
        await p.close();
    }
    const preview = await browser.newPage({
        viewport: { width: 390, height: 844 },
    });
    const faults = [];
    preview.on('pageerror', (e) => faults.push(e.message));
    await preview.goto(pathToFileURL(root + '晨曦谷-触控试玩.html').href);
    await preview.waitForFunction(
        () =>
            document
                .querySelector('canvas')
                .getContext('2d')
                .getImageData(10, 10, 1, 1).data[1] > 85,
        null,
        { timeout: 5000 },
    );
    await preview.mouse.click(195, 659);
    await preview.screenshot({ path: shots + 'start.png' });
    await preview.mouse.move(70, 620);
    await preview.mouse.down();
    await preview.mouse.move(145, 620);
    await preview.evaluate(
        () =>
            new Promise((resolve) => {
                let n = 0;
                function loop() {
                    if (++n === 18) resolve();
                    else requestAnimationFrame(loop);
                }
                loop();
            }),
    );
    await preview.mouse.up();
    await preview.mouse.click(357, 109);
    await preview.waitForFunction(() => localStorage.length > 0, null, {
        timeout: 3000,
    });
    const record = await preview.evaluate(() =>
        JSON.parse(localStorage.getItem(localStorage.key(0))),
    );
    assert.ok(record.battle.player.x > 195);
    const decoded = await preview.evaluate(async () => {
        const ctx = new OfflineAudioContext(1, 44100, 22050);
        const durations = [];
        for (const [key, src] of Object.entries(textures)) {
            if (!/\.(wav|mp3)$/.test(key)) continue;
            const sample = await ctx.decodeAudioData(
                await (await fetch(src)).arrayBuffer(),
            );
            if (sample.duration > 0 && sample.numberOfChannels === 1)
                durations.push(sample.duration);
        }
        return durations;
    });
    assert.equal(decoded.length, 90);
    assert.deepEqual(faults, []);
    console.log('独立离线 HTML 实际拖动和暂停存档通过');
} finally {
    await browser.close();
}
