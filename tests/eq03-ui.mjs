import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { RULES } from '../configs/battle.ts';
import { viewport } from '../client/mini/host.ts';
import { outfit } from './eq03-scenes.mjs';


await mkdir('build/eq03/shots', {recursive:true});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) for (const mode of ['field','bag','reserve','protect']) {
        const preset = outfit(mode);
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
        await page.waitForFunction(() => !!window.pending, null, { polling: 50, timeout: 30000 });
        const tap = (...args) => page.evaluate(args => window.press(...args), args);
        const saved = () => page.evaluate(k => JSON.parse(storage[k]).battle.inventory, key);

        const shot = name => page.screenshot({ path:'build/eq03/shots/' + platform + '_' + name + '.png' });
        const includes = (texts, word) => assert.ok(texts.some(t => t.includes(word)), platform+mode+word+JSON.stringify([texts,errors]).slice(-700));
        await tap();
        let texts=await tap(195,412);
        for(let i=0;i<5;i++)texts=await tap();
        const before=await saved();
        assert.equal(before.worn[2],3);
        if (mode==='field') {
            includes(texts,'已留包');
            includes(texts,'移速 -2%');
            await shot('field');
            texts=await tap(190,626);
            includes(texts,'准备穿上');includes(texts,'55 → 61');includes(texts,'158 → 154.8');
            await shot('compare');
            texts=await tap(270,635);
            includes(texts,'已穿上青岚·重甲袍');
            includes(texts,'154.8');
            await shot('done');
            const after=await saved();
            assert.equal(after.worn[2],20);
            assert.equal(after.swaps,undefined);
            assert.equal(after.revision,before.revision+1);
            texts=await tap(185,377);
            includes(texts,'可减');includes(texts,'负重 -2%');
            await shot('heavy');
        } else if(mode==='bag'){
            texts=await tap(346,102);
            includes(texts,'负重 30 / 32');
            await shot('bag');
            texts=await tap(190,377);
            includes(texts,'穿戴负重');includes(texts,'还可增加 2 点');
            includes(texts,'负重 0%');
            await shot('detail');
            await tap(195,600);
            texts=await tap(104,670);
            includes(texts,'负重 30 →');
            await shot('quick');
            assert.deepEqual(await saved(),before);
        } else if(mode==='reserve'){
            includes(texts,'预留 3 点');
            await shot('reserve');
            texts=await tap(190,626);
            includes(texts,'预留 3 点');
            await tap(100,635);
            assert.deepEqual(await saved(),before);
        } else {
            await tap(346,102);
            texts=await tap(285,668);
            includes(texts,'可提速');
            await shot('protect');
            texts=await tap(65,284);
            includes(texts,'提速保护');
            await tap(110,565);
            assert.deepEqual(await saved(),before);
        }
        assert.deepEqual(errors,[]);
        console.log(platform,mode,'OK');
        await page.close();
    }
    for(const width of [390,320]) for(const mode of ['field','bag']) {
        const page=await browser.newPage({viewport:{width,height:width===390?844:568},hasTouch:true});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.setDefaultTimeout(35000);
        const key='endless-realm.preview.'+RULES.version;
        const preset=outfit(mode);
        await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[key,JSON.stringify(preset)]);
        const shot=async name=>{
            await page.evaluate(async()=>{
                await document.fonts.ready;
                await Promise.all([...document.querySelectorAll('.auto-dialog img')].map(img=>img.decode()));
            });
            await page.waitForTimeout(110);
            await page.screenshot({path:'build/eq03/shots/web_'+width+'_'+name+'.png'});
        };
        const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).inventory,key);
        await page.goto(pathToFileURL('index.html').href);
        await page.getByText('继续冒险').tap();
        const hit=name=>page.getByRole('button',{name,exact:true}).tap();
        if (mode==='field'){
            await page.locator('#pickup').tap();
            const go=page.getByRole('button',{name:'确认穿戴'});
            await go.waitFor();
            assert.match(await page.locator('dialog canvas').getAttribute('aria-label'),/154.8/);
            await shot('compare');
            await go.tap();
            await page.locator('dialog').waitFor({state:'detached'});
            assert.equal((await read()).worn[2],20);
            assert.match(await page.locator('.wear-weight').innerText(),/154.8/);
            await shot('done');
        } else {
            await page.locator('#bag').tap();
            await page.locator('.wear-weight').waitFor();
            assert.match(await page.locator('.wear-weight').innerText(),/30 \/ 32/);
            await page.locator('.wear-weight i').waitFor();
            const bar=await page.locator('.quick-bar button').first().boundingBox();
            assert.ok(bar.y+bar.height<=page.viewportSize().height,JSON.stringify(bar));
            await shot('bag');
            await page.locator('.wear-weight').tap();
            await page.getByRole('button',{name:'返回背包'}).waitFor();
            await shot('detail');
            await hit('返回背包');
            assert.equal((await read()).worn[2],3);
        }
        assert.deepEqual(errors,[]);
        console.log('web',width,mode,'OK');
        await page.close();
    }
} finally {await browser.close()}
