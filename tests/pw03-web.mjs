import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { setTimeout as sleep } from 'node:timers/promises';
import { openRoom, players, checkGear } from './pw02-room.mjs';

const room=await openRoom();
const team=players('wx');
const errors=[];
let browser;
const isParty=r=>r.url().endsWith('/party');
async function enter(p) {
    const page=await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
    page.setDefaultTimeout(25000);
    page.on('pageerror',e=>errors.push(e.message));
    const actions=[],leaves=[],joins=[];
    page.on('request',r=>{
        if(!isParty(r))return;
        const data=r.postDataJSON();
        if(data.op==='act')actions.push(data.requestId);
        if(data.op==='leave')leaves.push(data.op);
        if(data.op==='join')joins.push(data.op);
    });
    await page.addInitScript(()=>{
        const original=window.fetch.bind(window);
        window.behavior='';
        window.firstReply=false;
        window.fetch=async (url,init)=>{
            if(url!=='/party'||!init?.body||JSON.parse(init.body).op!=='act')return original(url,init);
            const mode=window.behavior;
            window.behavior='';
            const reply=await original(url,init);
            if(mode==='drop'){
                setTimeout(()=>window.dispatchEvent(new Event('online')),150);
                throw TypeError('切网丢回执');
            }
            if(mode==='late'){
                window.firstReply=true;
                await new Promise(ok=>setTimeout(ok,2200));
            }
            return reply;
        };
        const raf=requestAnimationFrame.bind(window);
        window.drawMs=[];
        window.frameMs=[];
        window.slow=[];
        let last;
        window.requestAnimationFrame=cb=>raf(t=>{
            if(last && last!==t)window.frameMs.push(t-last);
            last=t;
            const start=performance.now();
            cb(t);
            const ms=performance.now()-start;
            window.drawMs.push(ms);
            if(ms>=100)window.slow.push([document.querySelector('.gear-box')?'背包':'入场',Math.round(ms)]);
        });
    });
    await page.goto(room.url+'/#party');
    await page.fill('#party-account',p.account);
    await page.fill('#party-room',p.room);
    await page.locator('[data-seat="'+p.seat+'"]').tap();
    if(p.job==='法师')await page.locator('[data-job="法师"]').tap();
    await page.locator('#party-join').tap();
    await page.locator('.party-code').waitFor();
    await page.locator('#bag').tap();
    await page.locator('.gear-item[data-id="1"]').waitFor();
    await page.evaluate(()=>{drawMs.length=frameMs.length=0;});
    const ids=checkGear(room.inventory(p),0);
    return {page,actions,leaves,joins,ids,p};
}
async function swap(w,i) {
    const {page,p}=w;
    const id=i%2+1;
    const item=page.locator('.gear-item[data-id="'+id+'"]');
    if((await item.getAttribute('aria-pressed'))!=='true')await item.tap();
    const button=page.locator('.gear-box [data-action="toggle"]');
    await button.scrollIntoViewIfNeeded();
    await sleep(480);
    const mode=i%5===0?'late':i%3===1?'drop':'ok';
    await page.evaluate(m=>{window.behavior=m;window.firstReply=false;},mode);
    await button.tap();
    if(mode==='late'){
        await page.waitForFunction(()=>window.firstReply);
        await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
        await sleep(400);
        await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    }
    await page.waitForFunction(n=>{
        const c=document.querySelector('.wear-toggle canvas');
        return c?.dataset.outfit?.split(',')[0]===String(n) &&
            !document.querySelector('.gear-box[aria-busy="true"]');
    },id-1);
    checkGear(room.inventory(p),id,w.ids);
    assert.equal(room.orders(p).length,i+1);
    assert.equal(w.leaves.length,0);
    assert.equal(w.joins.length,1);
}
try {
    browser=await chromium.launch({channel:'msedge',headless:true});
    const group=await Promise.all(team.map(enter));
    for(let i=0;i<12;i++) {
        await Promise.all(group.map(w=>swap(w,i)));
        if(i%4===3)console.log('本人模型和落库一致，四人已换装',(i+1)*4);
    }
    await sleep(2300);
    for(const w of group) {
        assert.equal(new Set(w.actions).size,12);
        assert.ok(w.actions.length>=18);
        checkGear(room.inventory(w.p),2,w.ids);
        const s=await w.page.waitForResponse(async r=>isParty(r)&&r.ok()&&r.request().postDataJSON().op==='move'&&
            (await r.json()).peers.filter(p=>p.look.sets[0]===1).length===3);
        checkGear((await s.json()).battle.inventory,2,w.ids);
        const report=await w.page.evaluate(()=>{
            const q=(xs,p)=>Math.round([...xs].sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)]);
            return {frames:drawMs.length, callback95:q(drawMs,.95),gap95:q(frameMs,.95), over100:drawMs.filter(x=>x>=100).length,slow};
        });
        console.log(w.p.seat,w.actions.length,report);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS 四个网页同时操作，12 次页面暂存恢复，48 笔只结算一次，无额外入房');
} finally {
    await browser?.close();
    await room.close();
}
