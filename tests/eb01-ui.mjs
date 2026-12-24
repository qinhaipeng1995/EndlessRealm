import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const dir = 'build/eb01/shots/';
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({channel:'msedge',headless:true});
const errors = [];
try {
    for (const target of ['wx','tt']) {
        const page = await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
        page.on('pageerror', e => errors.push(e.message));
        await page.addInitScript(() => {
            let pending = [], time = 0, lines = [], arcs = [], hits = 0;
            window.requestAnimationFrame = fn => pending.push(fn);
            const pen = CanvasRenderingContext2D.prototype;
            const {fillText,arc,drawImage} = pen;
            pen.fillText = function (s,...args) {
                lines.push(String(s));
                return fillText.call(this,s,...args);
            };
            pen.arc = function (x,y,r,a,b,...args) {
                if (r===70 || r===132 || r===140) arcs.push([x,y,r,Math.abs(b-a)]);
                return arc.call(this,x,y,r,a,b,...args);
            };
            pen.drawImage = function (img,...a) {
                if ([162,504].includes(img.width) && img.width===img.height && a.length===8 &&
                    a[2]===img.width/3 && a[0]===a[2] && a[1]===0) hits++;
                return drawImage.call(this,img,...a);
            };
            window.tick = (n=0) => {
                for (let i=0;i<Math.max(1,n);i++) {
                    const q=pending;
                    pending=[];lines=[];arcs=[];hits=0;
                    if (n) time+=1000/60+.001;
                    for (const fn of q) fn(time);
                }
                return {lines,arcs,hits};
            };
        });
        for (const name of ['sweep','ring','stone','wood','meadow','hold']) {
            const tick=n=>page.evaluate(v=>window.tick(v),n);
            const shot=s=>page.screenshot({path:dir+target+'_'+name+s+'.png'});
            await page.goto(pathToFileURL('build/eb01/mini-'+target+'.html').href+'?scene='+name);
            await page.waitForFunction(()=>window.tick().lines.includes('继续冒险'),null,{polling:35});
            await page.touchscreen.tap(195,410);
            await tick(0);
            const ring=name==='ring';
            const pre=await tick(name==='hold'?4:36);
            await shot('');
            if (ring || name==='sweep') {
                const hit=await tick(ring?49:37);
                await shot('_hit');
                console.log(target,name,pre.arcs.slice(0,3),pre.lines.filter(l=>/横扫|雷环|贴近/.test(l)),hit.hits);
                assert.ok(pre.arcs.some(([x,y,r,len]) => x===195 && y===345 &&
                    r===(ring?140:132) && Math.abs(len-(ring?2:.5)*Math.PI)<1e-6));
                if (ring) assert.ok(pre.arcs.some(([x,y,r])=>x===195 && y===345 && r===70));
                assert.equal(pre.hits,0);
                assert.equal(hit.hits,1);
                assert.equal((await tick(18)).hits,0);
            } else if (name==='hold') {
                assert.ok(!pre.arcs.some(a=>a[2]===132));
                assert.ok(!(await tick(25)).arcs.some(a=>a[2]===132));
            } else {
                await tick(65);
                await shot('_cross');
            }
            assert.equal(await page.evaluate(()=>localStorage.length),0);
        }
        await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('两端六场景截图、预警轮廓、出招命中星、桥口暂缓和存档隔离通过');
} finally {
    await browser.close();
}
