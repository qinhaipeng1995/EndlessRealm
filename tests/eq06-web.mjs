import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { preview } from './eq06-scenes.mjs';

const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    const errors = [];
    const page = await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(s=>{
        localStorage.setItem('endless-realm.preview.1',s);
        window.labels=[];
        const proto=CanvasRenderingContext2D.prototype;
        const draw=proto.fillText;
        proto.fillText=function(t,...args) {
            window.labels.push(String(t));
            if (window.labels.length>3000) window.labels.splice(0,2000);
            return draw.call(this,t,...args);
        };
    },JSON.stringify(preview(14900)));
    const has = word=>page.waitForFunction(w=>window.labels.some(t=>t.includes(w)),word);
    try {
        await page.goto(pathToFileURL('index.html').href);
        await page.getByText('继续冒险',{exact:true}).first().tap();
        await has('15 秒');
        await page.screenshot({path:'.test-eq06-web.png'});
        await has('地图');
        await page.touchscreen.tap(53,112);
        await has('地面装备 1');
        await page.touchscreen.tap(182,378);
        await has('剩 ');
        await page.screenshot({path:'.test-eq06-web-map.png'});
        await page.touchscreen.tap(267,632);
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('endless-realm.preview.1')).world.waypoint?.pieceId === 2);
        assert.deepEqual(errors,[]);
        console.log('EQ06 web field, map and selected equipment navigation passed');
    } catch (e) {
        console.log(errors, (await page.evaluate(()=>window.labels.slice(-26))).join('/'));
        await page.screenshot({path:'.test-eq06-web-error.png'});
        throw e;
    }
} finally {
    await browser.close();
}
