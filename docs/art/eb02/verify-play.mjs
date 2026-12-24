import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'msedge', headless:true});
try {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', e=>errors.push(e.message));
    p.on('requestfailed', r=>errors.push(r.url()));
    await p.goto(pathToFileURL('docs/eb02_play.html').href);
    await p.waitForSelector('#list button',{timeout:8000});
    for (const width of [320,360,390,768,1280]) {
        await p.setViewportSize({width,height:850});
        const seen = await p.evaluate(async () => {
            for (const b of document.querySelectorAll('#list button')) {
                b.click();
                await document.querySelector('#current').decode();
            }
            document.querySelectorAll('#list button')[2].click();
            await Promise.all([...document.images].map(i=>i.decode()));
            return [document.documentElement.scrollWidth<=innerWidth,document.querySelectorAll('#list button').length];
        });
        assert.deepEqual(seen,[true,12]);
    }
    for (const url of await p.locator('a').evaluateAll(links=>links.map(a=>a.href)))
        assert.ok(existsSync(fileURLToPath(url)),url);
    await p.screenshot({path:'docs/art/eb02/run/compare.png'});
    assert.deepEqual(errors,[]);
    console.log('对照页 5 种宽度、12 招切换、资源和链接通过');
} finally {
    await browser.close();
}
