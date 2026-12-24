import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { RULES } from '../configs/battle.ts';
import { viewport } from '../client/mini/host.ts';
import { garden } from './eq02-scenes.mjs';


await mkdir('build/eq02/shots', {recursive:true});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) for (const mode of ['field','bag','error','full']) {
        const preset = garden(mode);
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
        const value = JSON.stringify({ version: 1, platform, battle: preset });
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

        const shot = name => page.screenshot({ path:'build/eq02/shots/' + platform + '_' + name + '.png' });
        const includes = (texts, word) => assert.ok(texts.some(t => t.includes(word)), platform+mode+word+JSON.stringify([texts,errors]).slice(-700));
        await tap();
        let texts=await tap(195,412);
        for(let i=0;i<5;i++)texts=await tap();
        const before=await saved();
        assert.equal(before.worn[6],20);
        assert.equal(before.swaps[0].old,19);
        if (mode==='bag') {
            texts=await tap(346,102);
            includes(texts,'刚换下');
            await shot('bag');
            texts=await tap(285,668);
            includes(texts,'已选 2 件');
            includes(texts,'晶石 +3');
            await shot('batch');
            texts=await tap(65,284);
            includes(texts,'仅本次选中');
            await shot('reason');
            await tap(110,569);
            await tap(65,284);
            texts=await tap(280,569);
            includes(texts,'已选 3 件');
            includes(texts,'晶石 +4');
            await shot('extra');
            includes(await tap(65,284),'已选 2 件');
            await tap(65,284);
            await tap(280,569);
            includes(await tap(280,605),'仍要分解');
            await shot('confirm');
            assert.deepEqual(await saved(),before);
            await tap(110,565);
            await tap(63,221);
            includes(await tap(138,221),'已选 2 件');
            await tap(280,605);
            const after=await saved();
            assert.equal(after.stones,before.stones+3);
            assert.deepEqual(after.swaps,before.swaps);
            assert.equal(after.items.length,18);
        } else {
            if (mode==='field') {
                includes(texts,'旧装已保护');
                await shot('field');
                texts=await tap(195,626);
            } else {
                await tap(346,102);
                if(mode==='full')await tap(261,670);
                texts=mode==='full'?await tap(263,610):await tap(57,480);
            }
            includes(texts,'一键换回');
            includes(texts,'59 → 54');
            if(mode==='full')includes(texts,'背包已满');
            if(mode==='field')await shot('compare');
            if(mode==='error'){
                await page.evaluate(p=>{
                    const h=window[p];
                    const write=h.setStorageSync;
                    h.setStorageSync=(...args)=>{
                        h.setStorageSync=write;
                        throw Error('模拟保存失败');
                    };
                },platform);
                texts=await tap(270,635);
                includes(texts,'重试');
                await shot('error');
                assert.deepEqual(await saved(),before);
                await page.waitForTimeout(390);
            }
            texts=await tap(270,635);
            includes(texts,'已换回星砂戒指');
            if(mode==='field')await shot('done');
            await tap(270,635);
            const after=await saved();
            assert.equal(after.worn[6],19);
            assert.deepEqual(after.items,before.items);
            assert.ok(!after.swaps?.length);
            assert.equal(after.revision,before.revision+1);
        }
        assert.deepEqual(errors,[]);
        console.log(platform,mode,'OK');
        await page.close();
    }
    for(const width of [390,320]) for(const mode of ['field','bag']) {
        const page=await browser.newPage({viewport:{width,height:width===390?844:568},hasTouch:true});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.setDefaultTimeout(15000);
        const key='endless-realm.preview.'+RULES.version;
        const preset=garden(mode);
        await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[key,JSON.stringify(preset)]);
        const shot=async name=>{
            await page.evaluate(async()=>{
                await document.fonts.ready;
                await Promise.all([...document.querySelectorAll('.auto-dialog img')].map(img=>img.decode()));
            });
            await page.waitForTimeout(110);
            await page.screenshot({path:'build/eq02/shots/web_'+width+'_'+name+'.png'});
        };
        const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).inventory,key);
        await page.goto(pathToFileURL('index.html').href);
        await page.getByText('继续冒险').tap();
        const hit=name=>page.getByRole('button',{name,exact:true}).tap();
        if (mode==='field'){
            await page.locator('#pickup').tap();
            const go=page.getByRole('button',{name:'一键换回'});
            await go.waitFor();
            await shot('compare');
            await hit('保留当前');
            await page.locator('.swap-tag').first().tap();
            await page.evaluate(()=>{
                const write=Storage.prototype.setItem;
                Storage.prototype.setItem=function(k,v){
                    Storage.prototype.setItem=write;
                    throw Error('故障注入');
                };
            });
            await go.tap();
            assert.equal((await read()).worn[6],20);
            await hit('重试');
            assert.equal((await read()).worn[6],19);
            await shot('done');
        } else {
            await page.locator('#bag').tap();
            await shot('bag');
            await page.locator('[data-cmd=bulk]').tap();
            await hit('星砂戒指 刚换下');
            await shot('reason');
            await hit('仅本次选中');
            await shot('extra');
            await hit('确认分解');
            assert.equal((await read()).items.length,20);
            await hit('仍要分解');
            const after = await read();
            assert.equal(after.items.length,17);
            assert.equal(after.stones,16);
            assert.ok(!after.swaps?.length);
        }
        assert.deepEqual(errors,[]);
        console.log('web',width,mode,'OK');
        await page.close();
    }
} finally {await browser.close()}
