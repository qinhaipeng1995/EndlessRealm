import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    const url=pathToFileURL(existsSync('docs/eb01_play.html')?'docs/eb01_play.html':'../../docs/eb01_play.html');
    await page.goto(url.href);
    for (const width of [320,390,768,1180]) {
        await page.setViewportSize({width,height:860});
        for (const host of ['wx','tt']) {
            await page.locator('[data-host='+host+']').evaluate(b=>b.click());
            for(const tab of await page.locator('#scenes button').all()) {
                await tab.evaluate(b=>b.click());
                const href=await page.locator('#launch').evaluate(a=>a.href);
                assert.ok(href.includes('mini-'+host+'.html?scene=')&&existsSync(fileURLToPath(href)));
                for(const frame of await page.locator('#frames button').all()) {
                    await frame.evaluate(b=>b.click());
                    await page.locator('#shot').evaluate(i=>i.decode());
                    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
                }
            }
        }
        await page.screenshot({path:'build/eb01/portal_'+width+'.png',fullPage:true});
    }
    assert.deepEqual(errors,[]);
    console.log('四种屏宽、两端六场景、全部截图和试玩链接无缺失或横向溢出');
} finally {
    await browser.close();
}
