import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const browser = await chromium.launch({channel:'msedge',headless:true});
try {
    const page = await browser.newPage({viewport:{width:1332,height:1200}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', r => errors.push(r.url()));
    await page.goto(new URL('../../eq05.html',import.meta.url).href);
    const click = async selector => page.locator(selector).first().click({timeout:5000});
    const has = async (selector, str) => assert.ok((await page.locator(selector).innerText()).includes(str),str);
    const snap = async (selector, name) => page.locator(selector).screenshot({
        path:fileURLToPath(new URL(name+'.png',import.meta.url))});
    await snap('#story','eq05_r1');
    for (const width of [1332,980,390,320]) {
        await page.setViewportSize({width,height:1200});
        for (const mode of ['base','trade','manual','full','error','off']) {
            await click('[data-mode='+mode+']');
            const issues = await page.evaluate(()=>{
                window.dispatchEvent(new Event('resize'));
                const bad=[];
                if(document.documentElement.scrollWidth>innerWidth)bad.push('page');
                for(const e of document.querySelectorAll('.phone,.sheet,.choices,.receipt,.rule,.cta,.delta,.reward,.compare,button:not(.choices button)')) {
                    if(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2) bad.push(e.className+' '+e.textContent.slice(0,10));
                }
                return bad;
            });
            if(issues.length)errors.push([width,mode,issues]);
            if(width===1332&&mode!=='base')await snap(mode==='error'||mode==='off'?'#confirm':'#field',mode);
        }
    }
    await page.setViewportSize({width:1332,height:1200});
    await click('[data-mode=base]');
    await click('[data-act=wear]');
    await has('#settings','关闭后仍保留');
    await click('[data-q="2"]');
    await has('#confirm','攻击 −6');
    await click('[data-act=next]');
    await click('#confirm .cancel');
    await has('#settings','当前仅普通');
    await click('[data-q="3"]');
    await click('[data-act=next]');
    await click('[data-act=save]');
    await has('#settings','当前至稀有');
    await has('#field','晶石 +6');
    await click('[data-q="0"]');
    await click('[data-act=next]');
    await has('#field','自动分解已关闭');
    await click('[data-q="1"]');
    await has('#confirm','攻击 −8');
    await click('[data-act=save]');
    await has('#field','晶石 +1');
    await click('[data-mode=error]');
    await click('[data-act=retry]');
    await has('#settings','当前仅普通');
    await click('[data-mode=manual]');
    await has('#field','手动分解');
    await click('[data-mode=full]');
    await has('#field','40/40');
    assert.equal(await page.locator('#field button').count(),0);
    assert.deepEqual(errors,[]);
    console.log('EQ05 R1 OK · 4 widths, 6 scenes, options, cancellation, payouts and recovery.');
} finally {
    await browser.close();
}
