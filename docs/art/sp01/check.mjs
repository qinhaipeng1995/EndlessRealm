// 仅检查审稿页，输出分镜。Node 24 + Playwright Core。
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({
    executablePath:process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless:true,
});
try {
    const page = await browser.newPage({viewport:{width:1190,height:1260}});
    const errors = [];
    page.on('pageerror',e => errors.push(String(e)));
    page.on('requestfailed',r => errors.push(r.url()));
    page.setDefaultTimeout(5000);
    await page.goto(new URL('../../sp01.html',import.meta.url).href);
    const snap = async (el,name) => {
        await el.screenshot({path:fileURLToPath(new URL(name+'.png',import.meta.url))});
    };
    const card = i => page.locator('.card').nth(i);
    const choose = (i,n) => card(i).locator('.tabs button').nth(n).click();
    const badge = i => card(i).locator('.badge');
    const checkRate = async (i,n) => assert.equal(await badge(i).getAttribute('data-speed'), String(n));
    await snap(page.locator('#story'),'sp01_r1');
    await choose(0,0);
    await choose(1,1);
    await choose(2,1);
    await snap(page.locator('#story'),'fast_party');
    await choose(2,2);
    await snap(card(2).locator('.case'),'fallback');
    let states = 0;
    for (const width of [1190,960,861,768,430,390,360,320]) {
        await page.setViewportSize({width,height:1100});
        await page.click('#reset');
        for (const i of [0,1,2]) {
            if (width<=860) await page.click('[data-index="'+i+'"]');
            for (const n of [0,1,2]) {
                await choose(i,n);
                await page.waitForFunction(i => {
                    const el = document.querySelectorAll('.scene')[i];
                    return Math.abs(el.getBoundingClientRect().width-el.parentElement.clientWidth)<1;
                },i);
                const bad = await card(i).evaluate(el => {
                    const items = [];
                    if (document.documentElement.scrollWidth>innerWidth) items.push('page');
                    const s = el.querySelector('.scene').getBoundingClientRect();
                    for (const item of el.querySelectorAll('.tabs button,.picker,.options button,.badge,.wave,.banner,.toast')) {
                        if (item.offsetWidth === 0) continue;
                        const b = item.getBoundingClientRect();
                        if (item.scrollWidth>item.clientWidth+1 || item.scrollHeight>item.clientHeight+1 ||
                            (item.closest('.scene') && (b.x < s.x || b.right>s.right || b.y<s.y || b.bottom>s.bottom))) {
                            items.push(item.className || item.textContent);
                        }
                    }
                    return items;
                });
                assert.deepEqual(bad,[],JSON.stringify({width,i,n,bad}));
                states++;
            }
            if (i === 2) {
                await choose(i,1);
                await badge(i).click();
                await checkRate(i,'lock');
                assert.match(await card(i).locator('.toast').innerText(),/服务器/);
                await choose(i,0);
            }
            await checkRate(i,1);
            await badge(i).click();
            await page.keyboard.press('Escape');
            assert.ok(await card(i).locator('.mask').isHidden());
            await badge(i).click();
            await card(i).locator('.mask').click({position:{x:18,y:330}});
            assert.ok(await card(i).locator('.mask').isHidden());
            for (const speed of [1,2,3]) {
                await badge(i).click();
                await card(i).locator('[data-rate="'+speed+'"]').click();
                await checkRate(i,speed);
                if (speed > 1) await badge(i).click();
                await checkRate(i,1);
            }
        }
        if (width===390) {
            await page.click('#reset');
            await snap(page.locator('#story'),'mobile');
        }
    }
    await page.setViewportSize({width:1190,height:1100});
    await page.clock.install();
    await page.click('#start');
    await page.clock.fastForward(10100);
    const done = () => page.locator('.track b').allTextContents().then(a=>a.filter(x=>x==='完成').length);
    assert.equal(await done(),1);
    await page.click('#start');
    const t = await page.locator('#elapsed').innerText();
    await page.clock.fastForward(5000);
    assert.equal(await page.locator('#elapsed').innerText(),t);
    await page.click('#start');
    await page.clock.fastForward(5100);
    assert.equal(await done(),2);
    await page.click('#start');
    await snap(page.locator('#race'),'race');
    await page.click('#start');
    await page.clock.fastForward(15500);
    assert.equal(await done(),3);
    await page.click('#clear');
    assert.equal(await page.locator('#elapsed').innerText(),'0.0');
    assert.deepEqual(errors,[]);
    console.log({states, widths:8, tracks:3, errors});
} finally {
    await browser.close();
}
