import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { MINI } from '../configs/mini.ts';
import { readFileSync } from 'node:fs';

const root = 'build/eb02/';
const folder = root + 'shots/';
await mkdir(folder, {recursive:true});
const browser = await chromium.launch({ channel: 'msedge', headless:true });
const errors = [];
try {
    for (const platform of ['wx','tt']) {
        const page = await browser.newPage({viewport: platform === 'wx' ? {width:1170,height:800} : {width:360,height:800}});
        page.on('pageerror', err => errors.push(err.stack));
        page.on('requestfailed', r => errors.push(r.url()));
        if (platform === 'wx') {
            const hd = JSON.parse(readFileSync('build/subpackages/qiniu/manifest.json')).enemy_fx.path;
            const paths = new Set(['eb02/index.html','eb02/trial.js','mini/wx/packs/monsters/assets/'+hd,
                ...MINI.assets.map(n=>'mini/wx/assets/'+n+'.webp')]);
            await page.route('http://eb02.local/**', route => {
                const key = new URL(route.request().url()).pathname.slice(1);
                return paths.has(key) ? route.fulfill({path:'build/'+key}) : route.abort();
            });
            await page.goto('http://eb02.local/eb02/index.html');
        } else await page.goto(pathToFileURL(root+'index.html').href+'?platform='+platform);
        await page.waitForSelector('body[data-ready]',{timeout:10000});
        await page.screenshot({path:folder+platform+'.png'});
        const outcome = await page.evaluate(() => {
            const el = id => document.getElementById(id);
            const canvas = document.querySelector('canvas');
            const range = document.querySelector('input');
            const choose = (key,i) => el(key).children[i].click();
            const tick = t => {
                range.value=t;
                range.dispatchEvent(new Event('input'));
            };
            const data = [];
            for (const quality of ['hd','base','fallback']) {
                el('quality').value=quality;
                el('quality').dispatchEvent(new Event('change'));
                for(let i=0; i<12; i++) {
                    choose('moves',i);
                    for(let m=0; m<5; m++) {
                        choose('modes',m);
                        for (const ms of [-150,60,130,230,240]) {
                            tick(ms);
                            const hit = canvas.dataset.contact === 'true';
                            const want = ms === 60 && i < 10 && m !== 1 && m !== 2;
                            if (hit !== want) data.push({i,m,ms,quality,hit,want,status:el('status').textContent});
                        }
                    }
                }
            }
            return data;
        });
        console.log(platform, '900 frames',outcome.slice(0,12));
        if (platform === 'wx') {
            const shots = await page.evaluate(() => {
                const el = id => document.getElementById(id);
                const canvas = document.querySelector('canvas');
                const range = document.querySelector('input');
                const output = {};
                const grid = document.createElement('canvas');
                grid.width=4*360;
                grid.height=3*384;
                const g=grid.getContext('2d');
                const capture = (i,m,t,key,quality='hd') => {
                    el('quality').value=quality;
                    el('moves').children[i].click();
                    el('modes').children[m].click();
                    range.value=t;
                    range.dispatchEvent(new Event('input'));
                    output[key]=canvas.toDataURL('image/webp',.92).split(',')[1];
                };
                const samples=[60,60,60,-63,-147,-86,60,60,60,60,65,75];
                for(let i=0;i<12;i++){
                    capture(i,0,samples[i],'move'+i);
                    const x=i%4*360, y=Math.floor(i/4)*384;
                    const top = [328,328,328,328,328,328,284,216,266,328,244,134][i];
                    g.drawImage(canvas, i===4 || i===5 ? 0 : 30,top,720,712,x,y,360,356);
                    g.fillStyle='#143d35';g.fillRect(x,y+356,360,28);
                    g.font='bold 15px Microsoft YaHei';g.fillStyle='#ffecb2';
                    g.fillText(el('move').textContent+'   '+el('clock').textContent,x+14,y+376);
                }
                output.overview=grid.toDataURL().split(',')[1];
                for (const ms of [-150,60,230]) capture(2,0,ms,'stone'+ms,'base');
                for(let m=1;m<5;m++)capture(2,m,60,'mode'+m);
                return output;
            });
            for(const [name,data] of Object.entries(shots))
                await writeFile(folder+name+(name==='overview'?'.png':'.webp'),Buffer.from(data,'base64'));
        }
        assert.equal(await page.evaluate(()=>localStorage.length),0);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        // 模拟首个动画帧时间戳早于点击时刻。
        await page.evaluate(() => {
            const next = window.requestAnimationFrame;
            window.requestAnimationFrame = fn => {
                window.requestAnimationFrame = next;
                return next.call(window, t => fn(t - 24));
            };
            document.getElementById('replay').click();
        });
        await page.waitForFunction(()=>Number(document.querySelector('input').value)>-800);
        await page.locator('#speed').click();
        await page.locator('#replay').click();
        await page.waitForFunction(()=>Number(document.querySelector('input').value)>-200);
        await page.locator('#play').click();
        assert.deepEqual(outcome,[]);
        await page.close();
    }
    assert.deepEqual(errors,[]);
} finally {
    console.log('errors',errors.slice(0,4));
    await browser.close();
}
