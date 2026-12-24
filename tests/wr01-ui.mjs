import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = 'build/wr01/shots';
await mkdir(root,{recursive:true});
const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless:true, timeout:100000,
    args:['--disable-gpu','--disable-background-networking','--no-first-run']
});
const errors=[];
try {
    for (const platform of process.argv.length>2 ? process.argv.slice(2) : ['wx','tt','web']) {
        const web=platform==='web';
        const page=await browser.newPage({viewport:{width:390,height:693},deviceScaleFactor:1});
        page.setDefaultTimeout(40000);
        page.on('pageerror',e=>{console.error(platform,e.message.slice(0,200));errors.push(e.message)});
        await page.addInitScript(()=>{
            window.labels=[];
            const proto=CanvasRenderingContext2D.prototype, write=proto.fillText;
            proto.fillText=function(label,...args){
                window.labels.push(String(label));
                if(window.labels.length>1600) window.labels.splice(0,800);
                return write.call(this,label,...args);
            };
        });
        const shot=async name=>{
            await page.waitForTimeout(180);
            await page.screenshot({path:root+'/'+platform+'-'+name+'.png'});
            console.log(platform,name);
        };
        const expect=async title=>page.waitForFunction(t=>window.labels.some(l=>l.includes(t)),title);
        const read=async()=>page.evaluate(()=>{
            const data=JSON.parse([...trialStorage.values()].find(v=>v?.includes?.('"waves":')));
            const b=data.battle||data;
            return [b.wave,b.hp,b.shield,b.shieldCamp,b.waves.left,b.waves.restart,b.enemies.find(e=>e.boss)?.hp];
        });
        const click=async(x,y,title)=>{
            await page.evaluate(()=>{window.labels=[]});
            await page.mouse.click(x,y);
            await expect(title);
        };
        const open=async(mode,title)=>{
            const path=web?'wr01-web.html':'build/wr01/'+platform+'.html';
            await page.goto(pathToFileURL(resolve(path)).href+'?trial='+mode+'#'+mode,{timeout:90000});
            if(web) {
                await page.waitForFunction(()=>window.labels.some(l=>l.includes('倒地原因')) ||
                    document.body.innerText.includes('继续冒险'));
                const resume=page.getByText('继续冒险',{exact:true}).first();
                if(await resume.isVisible()) await resume.click();
            }
            else {
                await expect('继续冒险');
                await page.evaluate(()=>document.querySelector('a')?.style.setProperty('visibility','hidden'));
                await page.waitForTimeout(200);
                await page.mouse.click(195,412);
            }
            await expect(title);
        };
        try{
            await open('retry','退回第 12 波练级');
            await shot('retry');
            await click(178,545,'回到第 12 波练级');
            await shot('confirm');
            await click(178,545,'退回第 12 波练级');
            assert.equal((await read())[1],0);
            await click(178,545,'回到第 12 波练级');
            await click(195,482,'出营后保护');
            await expect('进入营地');
            await page.waitForTimeout(480);
            await shot('yard');
            const saved=await read();
            assert.equal(saved[0],12);
            assert(saved[1]>0 && saved[3]);
            assert.equal(saved[2],8000);
            assert.equal(saved[4],30000);
            assert.equal(saved[5],true);
            await page.evaluate(()=>{window.labels=[]});
            if(web) await page.keyboard.down('ArrowDown');
            else{
                await page.mouse.move(72,606);
                await page.mouse.down();
                await page.mouse.move(75,677,{steps:3});
            }
            await expect('保护中');
            if(web) await page.keyboard.up('ArrowDown');
            else await page.mouse.up();
            await shot('shield');
            await expect('将结束');
            await shot('ending');
            assert.equal(await page.evaluate(()=>localStorage.length),0);
            if(platform==='wx'){
                await open('first','复活 · 重打第 14 波');
                await shot('first');
                await click(195,482,'出营后保护');
                await page.waitForTimeout(400);
                await shot('home');
                assert.equal((await read())[0],14);
                await open('boss','继续挑战首领');
                await shot('boss');
                const hp=(await read())[6];
                await click(195,482,'出营后保护');
                assert(hp>0);
                assert.equal((await read())[6],hp);
                await open('away','退回第 16 波练级');
                await click(185,540,'只回退原战区');
                await click(185,484,'出营后保护');
                assert.equal((await read())[0],14);
                await open('rest','本波已通过');
                await click(185,484,'出营后保护');
                assert.equal((await read())[4],1300);
                await open('near','退回第 11 波练级');
                await open('limit','已到本段起点');
                assert(!await page.evaluate(()=>window.labels.some(s=>s.includes('退回第'))));
                console.log('wx 7/7');
            }
        }catch(e){
            await shot('error');
            console.error(await page.evaluate(()=>[document.body.innerText.slice(0,170),[...new Set(window.labels)].slice(-38).join('|')]));
            throw e;
        }finally{await page.close()}
    }
    assert.deepEqual(errors,[]);
}finally{await browser.close()}
