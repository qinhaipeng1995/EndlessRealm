import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel:'msedge', headless:true, args:['--disable-gpu','--disable-background-networking'],timeout:100000 });
try {
    const page=await browser.newPage({viewport:{width:1266,height:1200}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    const snap=async(id,file)=>page.locator('#'+id).screenshot({path:fileURLToPath(new URL(file+'.png',import.meta.url)),timeout:75000});
    await page.goto(new URL('../../wr01.html',import.meta.url).href,{timeout:75000});
    await page.evaluate(()=>document.fonts.ready);
    await snap('camp','camp_r1');
    await snap('revive','revive_r1');
    console.log('两组画面已绘制',errors);
    const click=async selector=>page.locator(selector).click({timeout:20000});
    const act=async (id,a)=>click('#'+id+' [data-action="'+a+'"]');
    const has=async (id,t)=>assert((await page.locator('#'+id).innerText()).includes(t),id+' '+t);
    for (const k of ['quest','walk','safe','home']) {
        await click('[data-site="'+k+'"]');
        if(k!=='home')await snap('campA','camp_'+k);
    }
    await act('first','home');
    await has('first','出生地');
    await act('first','home');
    await act('first','retry');
    await has('first','第 14 波 · 等待出营');
    await act('first','again');
    await act('boss','retry');
    await has('boss','星芒女王 · 剩余 20%');
    await act('boss','again');
    for(const w of [1266,970,390,320]) {
        await page.setViewportSize({width:w,height:1100});
        for(const key of ['retry','near','away','limit','rest']){
            await click('[data-mode="'+key+'"]');
            const result=await page.evaluate(()=>{
                window.dispatchEvent(new Event('resize'));
                const bad=[];
                if(document.documentElement.scrollWidth>innerWidth+1)bad.push('页面');
                for(const e of document.querySelectorAll('.panel,.medal,.panel button')){
                    const box=e.getBoundingClientRect(),f=e.closest('.phone').getBoundingClientRect();
                    if(box.top<f.top || box.bottom>f.bottom || box.left<f.left || box.right>f.right ||e.scrollWidth>e.clientWidth+1)bad.push(e.className);
                }
                return bad;
            });
            assert.deepEqual(result,[],w+' '+key+' '+result.join(','));
            const back={retry:12,near:11,away:16}[key];
            if(!back){
                assert.equal(await page.locator('#retry .alt').count(),0);
                continue;
            }
            await act('retry','ask');
            await has('retry','回到第 '+back+' 波练级？');
            if(w===1266&&key==='retry')await snap('retry','confirm');
            await act('retry','cancel');
            await act('retry','ask');
            await act('retry','back');
            await has('retry','第 '+back+' 波');
            if(key==='away')await has('retry','晨曦谷 · 第 14 波');
            await act('retry','again');
        }
        console.log(w,'通过');
    }
    assert.deepEqual(errors,[]);
    console.log('审稿交互通过');
} finally {
    await browser.close();
}
