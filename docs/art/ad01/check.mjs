import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const out=file=>fileURLToPath(new URL(file,import.meta.url));
const base=new URL('../../ad01.html',import.meta.url).href;
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu']});
try{
    const page=await browser.newPage({viewport:{width:1350,height:1730},deviceScaleFactor:2,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('requestfailed',r=>{if(!r.url().endsWith('_r1.png')||r.url().includes('crests'))errors.push(r.url())});
    page.setDefaultTimeout(25000);
    await page.goto(base+'#01');
    await page.waitForSelector('.phone');
    const frames=await page.evaluate(()=>numbers.flatMap(n=>screenNames(n).map(([s])=>[n,s])));
    const sizes=await page.evaluate(async(frames)=>{
        document.body.className='capture';
        main.innerHTML='<div class="sheet">'+frames.map(([n,s])=>phone(n,s)).join('')+'</div>';
        await Promise.all([...document.images].map(im=>im.decode()));
        await document.fonts.ready;
        return Array.from(document.querySelectorAll('.phone'),(p,i)=>{
            const box=p.querySelector('.panel'), crest=p.querySelector('.crest');
            const y=p.getBoundingClientRect().top;
            const text=p.innerText;
            return {frame:frames[i].join('/'),top:crest?crest.getBoundingClientRect().top-y:0,bottom:box?693-box.getBoundingClientRect().bottom+y:0,
                over:[...p.querySelectorAll('button,.body,.limits,.claim,.row,.info,.micro,.skill,.panel')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className),
                invalid:/NaN|undefined/.test(text)||(!text.includes('8')&&!!box)};
        });
    },frames);
    console.log('Layout',sizes.filter(s=>s.top<0||s.bottom<0||s.over.length||s.invalid));
    await page.evaluate(async()=>{
        main.innerHTML='<div class="sheet"><div class="legend"><strong>无尽荒境　·　激励视频设计稿</strong><span>每日共 8 次　｜　免费操作不扣次数　｜　R1 待审</span></div>'+numbers.map(n=>'<div><h2 class="label"><b>AD01-'+pad(n)+'</b>'+designs[n][0]+'</h2>'+phone(n)+'</div>').join('')+'</div>';
        await Promise.all([...document.images].map(im=>im.decode()));
        await document.fonts.ready;
    });
    await page.locator('.sheet').screenshot({path:out('overview_r1.png'),scale:'css'});
    console.log('Overview ready');
    for(let i=0;i<6;i++){
        await page.locator('.sheet .phone').nth(i).screenshot({path:out('ad01_0'+(i+1)+'_r1.png')});
    }
    console.log('Posters ready'); await page.evaluate(async()=>{const options=[[1,'done'],[2,'entry'],[3,'cap0'],[4,'stop'],[5,'first'],[6,'full']],labels=['原地复活后','击败时的暂存提示','共享用尽后免费领奖','中途取消','优先免费刷新','背包已满']; main.innerHTML='<div class="sheet">'+options.map(([n,s],i)=>'<div><h2 class="label"><b>AD01-'+pad(n)+'</b>'+labels[i]+'</h2>'+phone(n,s)+'</div>').join('')+'</div>';await Promise.all([...document.images].map(im=>im.decode()));}); await page.locator('.sheet').screenshot({path:out("states_r1.png"),scale:'css'});
    const go=async str=>{
        await page.evaluate(key=>{location.hash=key;render()},str);
        await page.waitForSelector('.stage .phone');
    };
    for(const [start,cls,end] of [['01','.amber','done'],['01','.green','free'],['02/entry','.green','offer'],['03','.green','got0'],['03','.amber','got1'],['04','.amber','done'],['05/first','.green','offer'],['05','.amber','done'],['05','.skill','pick'],['05/done','.amber','twice'],['05/twice','.skill','pick2'],['03/cap','.green','cap0'],['06','.green','free'],['06','.amber','done']]){
        await go(start);
        await page.locator('.stage '+cls).first().click();
        await page.waitForURL(u=>u.hash.includes('/'+end));
    }
    for(const [n,state] of frames.filter(f=>['cap','full'].includes(f[1]))){
        await go('0'+n+'/'+state);
        assert.equal(await page.locator('.stage .amber:enabled').count(),0);
    }
    for(const width of [320,390,1024]){
        await page.setViewportSize({width,height:860});
        for(const key of ['all','01','02','03','04','05','06']){
            await page.evaluate(v=>{location.hash=v;render();fit()},key);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width+' '+key);
        }
    }
    await page.goto(base);
    await page.waitForSelector('.poster');
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    assert.deepEqual(errors,[]);
    assert.ok(sizes.every(t=>t.top>=0&&t.bottom>=0&&!t.over.length&&!t.invalid));
    writeFileSync(out('check.json'),JSON.stringify({frames:frames.length,paths:14,viewports:[320,390,1024],errors,sizes},null,2)+'\n');
    console.log('Passed',frames.length,'frames',errors);
} finally { await browser.close() }
