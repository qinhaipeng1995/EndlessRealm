import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    const page = await browser.newPage({viewport:{width:1330,height:1300}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', r => errors.push(r.url()));
    await page.goto(new URL('../../eq06.html',import.meta.url).href);
    const click = async sel => page.locator(sel).click({timeout:4500});
    const snap = async (sel, name) => page.locator(sel).screenshot({
        path:fileURLToPath(new URL(name+'.png',import.meta.url))});
    await snap('#story','eq06_r1');
    for (const width of [1330,980,390,320]) {
        await page.setViewportSize({width,height:1300});
        for (const mode of ['story','90','15','5','picked','expired']) {
            await click('[data-mode="'+mode+'"]');
            const issues = await page.evaluate(() => {
                window.dispatchEvent(new Event('resize'));
                const bad = [];
                if (document.documentElement.scrollWidth > innerWidth) bad.push('page');
                const full = document.querySelector('#full');
                for(const e of full.querySelectorAll('.timer,.title,.boot,.crown')) {
                    if(!e.offsetWidth) continue;
                    const x = full.getBoundingClientRect();
                    const r = e.getBoundingClientRect();
                    const k = x.width / 390;
                    if((r.right-x.left)/k>151 || (r.bottom-x.top)/k>503 ||
                        ((r.right-x.left)/k>124 && (r.top-x.top)/k<360)) bad.push(e.className+' collision');
                }
                for (const e of document.querySelectorAll('.phone,.mapcard,.title,.nav,.icon,.note,.timer,button,h2')) {
                    if(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)
                        bad.push(e.className+' '+e.textContent.slice(0,14));
                }
                return bad;
            });
            if(issues.length)errors.push([width,mode,issues]);
            const done = mode === 'picked' || mode === 'expired';
            assert.equal(await page.locator('#full .timer').isVisible(),!done && mode !== '90');
            for (const selector of ['#map .pin','#map .mapcard','#full .ground .boot'])
                assert.equal(await page.locator(selector).isVisible(),!done);
            if(width===1330 && mode !== 'story')await snap('#full',mode);
            if(mode==='story') {
                await click('#select');
                assert.equal(await page.locator('#select').isDisabled(),true);
                await click('#cancel');
                assert.equal(await page.locator('#select').isDisabled(),false);
            }
            if(mode==='picked') {
                await click('[data-mode="5"]');
                await click('#select');
            }
            if(mode==='expired') {
                assert.match(await page.locator('.result').innerText(),/已消失，已结束导航/);
                if(width===1330) await snap('#map','map_end');
            }
        }
    }
    assert.deepEqual(errors,[]);
    console.log('4 sizes x 6 design states, map select/cancel/expiry OK');
} finally {
    await browser.close();
}
