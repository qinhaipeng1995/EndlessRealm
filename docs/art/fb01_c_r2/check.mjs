// 只验 FB01-C R2 本地分镜，页面不加载游戏。
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const url=new URL('../../fb01_c_r2.html',import.meta.url).href;
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const errors=[];
try{
    const page=await browser.newPage({viewport:{width:1278,height:916},offline:true});
    page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    page.on('requestfailed',request=>errors.push(request.url()));
    const open=async suffix=>{
        await page.goto(url+suffix);
        await page.waitForSelector('body[data-ready]',{timeout:10000});
        await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    };
    await open('?board');
    for(const [name,t,stay] of [['hidden',480,false],['reveal',1450,false],['safe',2310,false],['caught',2310,true],['spent',3690,true]]){
        await page.evaluate(([t,stay])=>{
            document.querySelector(stay?'#stay':'#dodge').click();
            const r=document.querySelector('input');
            r.value=t;r.dispatchEvent(new Event('input'));
        },[t,stay]);
        await page.locator('section').screenshot({path:fileURLToPath(new URL(name+'_r2.png',import.meta.url))});
    }
    await open('');
    for(const width of [320,390,768,1280]){
        await page.setViewportSize({width,height:880});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        const tests=await page.evaluate(()=>{
            let n=0;
            const list=[...document.querySelectorAll('article')];
            const r=document.querySelector('input');
            for(const stay of [false,true]){
                document.querySelector(stay?'#stay':'#dodge').click();
                for(const t of [0,999,1000,1450,1899,1900,2199,2200,2310,2499,2500,2759,2760,3399,3400,4000]){
                    r.value=t;r.dispatchEvent(new Event('input'));
                    if(document.documentElement.scrollWidth>innerWidth)throw Error('页面溢出');
                    list.forEach((el,i)=>{
                        const view=el.querySelector('.screen');
                        const hit=[1900,2200,2200][i],off=[2500,3400,2760][i];
                        const k=t<1000?0:t<hit?1:t<off?2:3;
                        const expected=82-(stay&&t>=hit?[6,0,8][i]:0);
                        if(+view.dataset.phase!==k||view.querySelector('.bars u').style.width!==expected+'%')throw Error('判定时点 '+t);
                        if(view.querySelector('.msg').hidden!==(k===0)||view.querySelector('.barline').hidden!==(k!==1))throw Error('提示时点 '+t);
                        for(const el of view.querySelectorAll('.msg,.go,.area,.bagicon')){
                            if(el.scrollWidth>el.clientWidth+2)throw Error('文字溢出 '+el.textContent);
                        }
                        if(Math.abs(view.getBoundingClientRect().width-el.querySelector('.holder').getBoundingClientRect().width)>.25)throw Error('画框变化');
                        n++;
                    });
                }
            }
            return n;
        });
        console.log(width,tests);
    }
    await page.locator('#again').click();
    await page.waitForTimeout(300);
    await page.locator('#go').click();
    const ms=await page.locator('input').inputValue();
    await page.waitForTimeout(120);
    assert.equal(await page.locator('input').inputValue(),ms);
    assert.ok(+ms>0&&+ms<4000);
    await page.locator('#dodge').click();
    await page.waitForFunction(()=>document.querySelector('input').value==='4000',null,{timeout:8500});
    console.log('暂停 / 重播通过',ms);
    assert.deepEqual(errors,[]);
}finally{await browser.close();}
