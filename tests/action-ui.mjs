import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const dir = 'build/action_polish/';
const round = Number(process.argv[2]);
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    for (const file of ['index','tt']) {
        const page = await browser.newPage();
        const errors = [];
        await page.addInitScript(() => {
            window.played = 0;
            const play = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function () {
                return play.call(this).then(() => { window.played++; });
            };
        });
        page.on('pageerror', e => errors.push(String(e)));
        page.on('console', e => { if(e.type()==='error') errors.push(e.text()); });
        await page.goto(pathToFileURL(dir+file+'.html').href);
        await page.waitForFunction(() => document.querySelector('output').value !== '载入中');
        assert.deepEqual(errors,[]);
        await page.evaluate(r => {
            const select = document.querySelector('select');
            select.selectedIndex = r-1;
            select.onchange();
        },round);
        const click = (...keys) => page.evaluate(keys => {
            for(const key of keys) [...document.querySelectorAll('button')].find(b=>b.textContent===key).click();
        },keys);
        await click('暂停','切职业','切职业','背射','转向','下一帧','半速','队友','密集预警','八槽');
        if (round===1) await page.getByText('声音',{exact:true}).click();
        await page.waitForTimeout(30);
        await click('暂停');
        await page.waitForTimeout(190);
        await click('暂停','下一帧');
        const shot = async name => {
            const bytes = await page.locator('canvas').screenshot({path:dir+round+'_'+file+'_'+name+'.png'});
            assert(bytes.length>10000);
        };
        await shot('dense');
        await click('旧图集','减动','下一帧','旧图集','减动','队友','密集预警','八槽','背射','半速','切职业','切职业','关特效');
        if (round===2 || round===4) await click('只跑步');
        if (round===4) await click('八槽');
        await click(...Array(round===2 || round===4 ? 19 : 7).fill('下一帧'));
        await shot('native');
        if (round===1) {
            await page.waitForFunction(()=>window.played>0,undefined,{timeout:3000});
            console.log(file,'命中音频已开始播放');
        }
        await click('近景');
        await shot('close');
        if (round===5) {
            for(let j=0;j<4;j++) {
                await click(...Array(5).fill('下一帧'));
                await shot('job'+j);
                await click('切职业',...Array(7).fill('下一帧'));
            }
        }
        if (round===3) {
            await click('关特效','近景','换怪','退场','下一帧','下一帧','下一帧');
            await shot('death');
        }
        console.log(round,file,await page.locator('output').textContent());
        await click('待机',...Array(19).fill('下一帧'),'切职业','下一帧','切职业','下一帧');
        assert.deepEqual(errors,[]);
        await page.close();
    }
} finally { await browser.close(); }
