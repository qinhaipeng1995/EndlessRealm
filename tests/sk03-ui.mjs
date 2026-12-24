import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {switching} from './sk03-scenes.mjs';
const out='build/sk03/shots/';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const options={viewport:{width:390,height:693},deviceScaleFactor:1.5,hasTouch:true};
const errors=[];
const file=p=>pathToFileURL(p).href;
function has(words,s){assert.ok(words.some(l=>l.includes(s)),s+' missing '+words.join(' '))}
async function mini(id,platform,save=false){
    const p=await browser.newPage(options);
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(45000);
    const key='browser-only.endless-realm.mini.'+platform+'.v1';
    const job=platform==='wx'?'剑士':'法师';
    await p.addInitScript(({save,key,data})=>{
        if(save&&!localStorage.getItem(key))localStorage.setItem(key,data);
        const fill=CanvasRenderingContext2D.prototype.fillText;
        window.labels=[];
        CanvasRenderingContext2D.prototype.fillText=function(s,...rest){labels.push(String(s));return fill.call(this,s,...rest)};
        let time=0,seq=0;
        const calls=new Map();
        window.requestAnimationFrame=cb=>{calls.set(++seq,cb);return seq};
        window.cancelAnimationFrame=n=>calls.delete(n);
        window.step=n=>{
            for(let j=0;j<n;j++){
                const tasks=[...calls.values()];calls.clear();
                time+=16.67;if(tasks.length)labels=[];
                for(const fn of tasks)fn(time);
            }
            return labels;
        };
    },{save,key,data:JSON.stringify({battle:switching(job),version:1,platform})});
    const ready=()=>p.waitForFunction(()=>window.step(1).includes('继续冒险'),null,{polling:75});
    const step=n=>p.evaluate(n=>window.step(n),n);
    const tap=async(x,y)=>{await p.touchscreen.tap(x,y);return step(2)};
    const grab=async name=>p.screenshot({path:out+id+'_'+name+'.png'});
    await p.goto(file(save?'build/mini/mini-'+platform+'.html':'build/sk03/'+id+'.html'));
    await ready();
    has(await tap(125,481),'技能图鉴');
    has(await tap(270,86),'追踪目标');
    has(await tap(94,642),'取消追踪');
    await grab('track');
    await tap(145,351);has(await tap(94,642),'更换追踪目标');
    await grab('retarget');
    const second=id==='mage';
    if(second)has(await tap(195,381),'追踪中');
    else{await tap(195,434);await tap(110,230)}
    const name=second?'寒霜剑域':'焚月剑轮';
    let w=await tap(272,644);
    if(!w.includes('收起 ×1'))w=await tap(333,543);
    has(w,'解锁 · 可换组');has(w,name);
    await grab('cards');
    w=await tap(195,643);
    if(id==='risk'){
        assert.ok(!w.some(t=>t.includes('组可换')));
        await grab('warning');
    }else{
        has(w,name+'等 2 组可换');has(w,'仍在用冰火双生');
        await grab('notice');
    }
    if(save){
        const before=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).battle,key);
        assert.equal(before.formation,2);assert.equal(before.points,0);
        await p.reload();await ready();
    }else await tap(357,33);
    has(await tap(124,481),'预览替换');
    await grab('available');
    has(await tap(260,644),'确认替换');
    await grab('confirm');
    has(await tap(104,644),'预览替换');
    await tap(260,644);has(await tap(280,643),'搭配已更新');
    await grab('success');
    if(save){
        const after=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).battle,key);
        assert.equal(after.formation,0);
        await p.reload();await ready();await tap(125,481);
        has(await tap(270,86),'取消追踪');
        assert.ok(!Object.keys(await p.evaluate(()=>({...localStorage}))).some(k=>k.includes('.goal.tt.')));
    }else assert.equal(await p.evaluate(()=>localStorage.length),0);
    has(await tap(290,34),'密集小怪');
    has(await tap(220,94),'御雷飞剑 · 三阶');
    w=await step(96);has(w,'传导 3 次');
    await grab('group');
    has(await tap(272,165),'单个首领');
    w=await step(96);has(w,'没有其他目标');has(w,'命中 1 次');
    await grab('boss');
    has(await tap(164,94),'首领免疫减速');
    has(await tap(82,506),'寒霜剑域 · 一阶');
    has(await tap(304,614),'继续');
    has(await tap(193,614),'1 倍速');
    has(await tap(82,614),'暂停');
    await tap(348,32);
    await p.close();
    console.log(id,'追踪、标记、换组、试招通过');
}
async function web(){
    const p=await browser.newPage(options);
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(data=>localStorage.setItem('endless-realm.preview.1',data),JSON.stringify(switching()));
    await p.goto(file('index.html'));
    const tap=t=>p.getByText(t,{exact:true}).first().click({timeout:14000});
    await tap('查看技能');await tap('合并升级');await tap('追踪目标');
    await p.screenshot({path:out+'web_book.png'});
    await tap('返回选卡');
    const pick=p.locator('#slowRow .goal-flag');
    assert.match(await pick.innerText(),/焚月剑轮/);
    await p.screenshot({path:out+'web_cards.png'});
    await p.locator('#slowRow .combo',{hasText:'焚月剑轮'}).first().click();
    await p.locator('#settings[data-goal]').waitFor({timeout:12000});
    await p.locator('#settings').click();await tap('查看技能');await tap('可替换');await tap('确认替换');
    await p.getByText(/搭配已更新/).first().waitFor({timeout:9000});
    await tap('演示');await tap('御雷飞剑');await tap('单个首领');
    await p.getByText(/命中 1 次.*没有其他目标/).first().waitFor({timeout:7000});
    await p.screenshot({path:out+'web_boss.png'});
    await tap('密集小怪');await p.getByText(/传导 3 次/).first().waitFor({timeout:13000});
    await p.screenshot({path:out+'web_group.png'});
    await tap('返回合并升级');
    await p.close();console.log('web OK');
}
try{
    if(!process.argv.includes('--web')){
        await mini('sword','wx');
        await mini('mage','tt');
        await mini('risk','wx');
        await mini('reload','wx',true);
    }
    await web();
    assert.deepEqual(errors,[]);
}finally{await browser.close()}
