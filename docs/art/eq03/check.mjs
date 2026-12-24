// 仅检查文档交互与截图。Node 24，使用本机 Edge。
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({executablePath: process.env.EDGE_PATH ||
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless:true});
try {
    const page=await browser.newPage({viewport:{width:1340,height:1200}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('requestfailed',r=>errors.push(r.url()));
    await page.goto(new URL('../../eq03.html',import.meta.url).href);
    const click = s=>page.locator(s).first().click({timeout:3000});
    const show = async(s,t)=>assert.ok((await page.locator(s).first().innerText()).includes(t),s+' missing '+t);
    const snap = async (s,name)=>page.locator(s).screenshot({path:fileURLToPath(new URL(name+'.png',import.meta.url))});
    await show('#compare','154.8');
    await snap('#story','eq03_r1');
    await snap('#lab','calculator');
    for (const width of [1340,920,844,390,360,320]) {
        await page.setViewportSize({width,height:900});
        await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
        for (const name of ['base','detail','reserve','full','done']) {
            await click('[data-scene='+name+']');
            const overflow=await page.evaluate(()=>{
                const bad=[];
                if (document.documentElement.scrollWidth>innerWidth) bad.push('page');
                for (const el of document.querySelectorAll('.phone,.modal,.line,.load,.pickup,.summary,.tiles,.tip,.bar,.piece,.inv-head,.parts span,.metrics,.primary,.secondary,.capacity,.toast')) {
                    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1) bad.push(el.className);
                }
                for(const el of document.querySelectorAll('.modal,.pickup,.toast')){
                    const a=el.getBoundingClientRect(), b=el.closest('.view').getBoundingClientRect();
                    if (a.y<b.y||a.bottom>b.bottom||a.x<b.x||a.right>b.right)bad.push('frame '+el.className);
                }
                return bad;
            });
            if(overflow.length) errors.push([width,name,...overflow]);
            if(name==='full') assert.equal(await page.locator('#field button').count(),0);
            if(name==='reserve') await show('#field','预留 3 点');
            if(width===1340&&name==='detail') await snap('#bag','detail');
            if(width===1340&&name==='reserve') await snap('#compare','reserve');
            if(width===1340&&name==='full') await snap('#field','full');
            if(width===1340&&name==='done') await snap('#compare','after');
        }
        await click('#bag .load');
        await show('#bag .tip','可减 4 点');
        await click('#bag .primary');
        await click('#bag .chosen');
        await show('#compare','穿回轻甲');
        await click('#compare .primary');
        await show('#compare .toast','已恢复');
        await click('#bag .load');
        await show('#bag .tip','再加 2 点');
        await click('#bag .primary');
        await click('#field .go');
        await click('#compare .secondary');
        await show('#note','已保留当前装备');
        await click('#bag .chosen');
        await click('#compare .primary');
        await show('#compare .toast','154.8');
        await click('#reset');
        await click('[data-all="3"]');
        await show('#result','145.4');
        await page.selectOption('#job',{label:'血怒战士'});
        await show('#result','150.1');
        await page.selectOption('#steps','1');
        await show('#result','158.0');
        await page.selectOption('#steps','6');
        await click('[data-all="0"]');
        await show('#result','205.4');
        await click('[data-slot="1"][data-kind="3"]');
        await show('#result','26 / 35');
        await click('#reset');
        console.log('width',width,'OK');
    }
    assert.deepEqual(errors,[]);
} finally { await browser.close(); }
