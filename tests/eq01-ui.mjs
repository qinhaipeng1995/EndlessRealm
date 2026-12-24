import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { RULES } from '../configs/battle.ts';
import { viewport } from '../client/mini/host.ts';
import { scene, sample } from './eq01-scenes.mjs';


await mkdir('build/eq01/shots', {recursive:true});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    for (const platform of ['wx', 'tt']) for (const mode of ['settings','fill','upgrade','keep','salvage','full']) {
        const preset = mode === 'settings' ? sample() : scene(mode);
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

        const shot = name => page.screenshot({ path:'build/eq01/shots/' + platform + '_' + name + '.png' });
        const includes = (texts, word) => assert.ok(texts.some(t => t.includes(word)), platform+mode+word+JSON.stringify([texts,errors]).slice(-700));
        await tap();
        let texts=await tap(195,412);
        for(let i=0;i<5;i++)texts=await tap();
        if(mode==='settings'){
            texts=await tap(346,102);
            if(texts.some(t=>t.includes('套装  '))) texts=await tap(366,496);
            includes(texts,'自动');
            await shot('entry');
            const before=await saved();
            texts=await tap(215,414);
            includes(texts,'自动处理装备');
            await shot('options');
            texts=await tap(271,475);
            includes(texts,'分解后无法找回');
            await shot('confirm');
            await tap(100,633);
            assert.deepEqual(await saved(),before);
            await tap(273,474);
            texts=await tap(246,633);
            includes(texts,'设置已同步');
            await shot('enabled');
            const first=await saved();
            assert.equal(first.auto.salvage,2);
            assert.equal(first.auto.wear,1);
            assert.deepEqual(first.items,before.items);
            await tap(330,395);
            assert.equal((await saved()).auto.wear,0);
            await tap(330,475);
            assert.equal((await saved()).auto.salvage,0);
            await tap(195,632);
            await tap(215,414);
            await page.evaluate(p=>window[p].setStorageSync=()=>{throw Error('故障注入')},platform);
            texts=await tap(330,395);
            includes(texts,'保存失败');
            await shot('error');
            assert.equal((await saved()).auto.wear,0);
        } else {
            await shot(mode);
            const expect={fill:'已穿上',upgrade:'已换上',keep:'已留包',salvage:'晶石 +3',full:'背包已满'};
            includes(texts,expect[mode]);
            if(mode==='upgrade'||mode==='fill'){
                includes(texts,mode==='upgrade'?'攻击 +5':'攻击 +10');
                const after=await saved();
                assert.equal(after.worn[6],preset.inventory.next-1);
                texts=await tap(195,626);
                if(mode==='upgrade'){
                    includes(texts,'一键换回');
                    await tap(100,634);
                    texts=await tap(52,308);
                }
                includes(texts,'卸下');
            } else if(mode==='keep'){
                includes(texts,'防御 +2');
                includes(await tap(195,626),'替换');
            } else if(mode==='salvage'){
                assert.equal((await saved()).stones,preset.inventory.stones+3);
                assert.equal((await saved()).items.length,2);
            }
        }
        assert.deepEqual(errors,[]);
        console.log(platform,mode,'OK');
        await page.close();
    }
    for(const width of [390,320]) for(const mode of ['settings','upgrade','keep','salvage']) {
        const page=await browser.newPage({viewport:{width,height:width===390?844:568},hasTouch:true});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.setDefaultTimeout(7000);
        const key='endless-realm.preview.'+RULES.version;
        const preset=mode==='settings'?sample():scene(mode);
        await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[key,JSON.stringify(preset)]);
        const shot=async name=>{
            await page.evaluate(async()=>{
                await document.fonts.ready;
                await Promise.all([...document.querySelectorAll('.auto-dialog img')].map(img=>img.decode()));
            });
            await page.waitForTimeout(110);
            await page.screenshot({path:'build/eq01/shots/web_'+width+'_'+name+'.png'});
        };
        const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).inventory,key);
        await page.goto(pathToFileURL('index.html').href);
        await page.getByText('继续冒险').tap();
        if(mode==='settings'){
            await page.locator('#bag').tap();
            await shot('entry');
            await page.locator('.auto-open').tap();
            await shot('options');
            const tap=key=>page.locator('[data-auto="'+key+'"]').first().tap();
            await tap('salvage');
            await shot('confirm');
            await tap('cancel');
            assert.equal((await read()).auto,undefined);
            await tap('salvage');
            await tap('confirm');
            assert.equal((await read()).auto.salvage,2);
            await tap('wear');
            assert.equal((await read()).auto.wear,0);
            await tap('close');
            await page.locator('.auto-dialog').waitFor({state:'hidden'});
        }else{
            const card=page.locator('#pickup');
            await card.waitFor();
            await page.waitForTimeout(280);
            await shot(mode);
            assert.match(await card.innerText(),mode==='upgrade'?/攻击 \+5/:mode==='keep'?/防御 \+2/:/晶石 \+3/);
            if (mode==='upgrade') {
                await card.tap();
                await page.getByRole('button',{name:'保留当前'}).tap();
                await page.locator('.gear-item[data-id="'+(preset.inventory.next-1)+'"]').tap();
                await page.locator('[data-action=toggle]').filter({hasText:'卸下'}).waitFor();
            }
        }
        console.log('web',width,mode,'OK');
        assert.deepEqual(errors,[]);
        await page.close();
    }
} finally {await browser.close()}
