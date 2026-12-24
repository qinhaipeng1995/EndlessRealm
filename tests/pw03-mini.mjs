import { chromium } from 'playwright-core';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { openRoom, players } from './pw02-room.mjs';
const platform=process.argv[2]??'wx';
const room=await openRoom(true);
const team=players(platform);
const errors=[];
let browser;
const frames=page=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
async function digits(page,y,code) {
    await page.mouse.click(195,y);
    await page.mouse.click(87,509);
    for (const d of code) {
        const n=d==='0'?10:Number(d)-1;
        await page.mouse.click(87+108*(n%3),350+53*Math.floor(n/3));
    }
}
const isParty=r=>r.url().endsWith('/party');
const waitFor=async(page,op,check=()=>true)=>{
    const r=await page.waitForResponse(async r=>{
        if(!isParty(r)||r.request().postDataJSON().op!==op||!r.ok())return false;
        return check(await r.json());
    });
    return r.json();
};
async function prepare(p){
    const page=await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
    const requests=[];
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(isParty(r))requests.push(r.postDataJSON());});
    await page.addInitScript(()=>{
        const raf=requestAnimationFrame.bind(window);
        window.gaps=[];
        window.lag=[];
        window.dropFrame=false;
        window.phase='加载';
        window.slow=[];
        let last=0;
        window.requestAnimationFrame=fn=>raf(t=>{
            if(window.dropFrame)return;
            const start=performance.now();
            if(last && t>last)window.gaps.push(t-last);
            last=t;
            fn(t);
            const ms=performance.now()-start;
            window.lag.push(ms);
            if(ms>=100) window.slow.push([window.phase,Math.round(ms)]);
        });
    });
    await page.goto(room.url+'/build/mini/mini-'+p.platform+'.html?player='+p.seat);
    await page.waitForFunction(()=>document.querySelector('canvas').getContext('2d').getImageData(90,583,1,1).data[0]>185);
    if(p.job==='法师')await page.mouse.click(285,255);
    await page.mouse.click(195,583);
    await frames(page);
    await page.mouse.move(58,520);
    await page.mouse.down();
    await page.mouse.move(120,520);
    await frames(page);
    await page.mouse.up();
    await page.mouse.click(357,33);
    await frames(page);
    await page.mouse.click(195,550);
    await frames(page);
    await digits(page,134,p.account);
    await digits(page,198,p.room);
    await page.mouse.click(69+84*(p.seat-1),282);
    return {page,p,requests};
}
const solo=page=>page.evaluate(()=>Object.keys(localStorage).filter(k=>/\.v[0-9]+(\.sword|\.mage)?$/.test(k)).sort().map(k=>localStorage.getItem(k)));
async function enter({page}) {
    const [s]=await Promise.all([waitFor(page,'join'),page.mouse.click(195,591)]);
    assert.equal(s.error,'');
    return s;
}
async function background(w,ms,drop=false) {
    const {page,requests}=w;
    const before=requests.length;
    const state=await solo(page);
    await page.evaluate(drop=>{
        window.phase='后台';
        window.dropFrame=drop;
        window.dispatchEvent(new Event('pagehide'));
        window.dispatchEvent(new Event('pagehide'));
    },drop);
    await sleep(ms);
    const sent=requests.slice(before);
    const leaves=sent.filter(r=>r.op==='leave').length;
    await page.evaluate(()=>{
        window.phase='恢复';
        window.dropFrame=false;
        window.dispatchEvent(new Event('pageshow'));
        window.dispatchEvent(new Event('pageshow'));
    });
    console.log(platform,'后台',ms,'ms','主动离房',leaves,'隐藏时请求',sent.length);
    assert.equal(leaves,0,'短暂切后台不应主动离房');
    const count=await page.evaluate(()=>window.lag.length);
    await page.waitForFunction(n=>window.lag.length>n+3,count,{timeout:6500});
    const s=await waitFor(page,'move',s=>s.peers.length===3);
    await page.evaluate(()=>window.phase='战斗');
    assert.equal(s.ticket,w.ticket);
    assert.deepEqual(await solo(page),state);
    assert.equal(requests.filter(r=>r.op==='join').length,1);
}
try{
    browser=await chromium.launch({channel:'msedge',headless:true});
    const group=await Promise.all(team.map(prepare));
    await Promise.all(group.map(async w=>{w.ticket=(await enter(w)).ticket;}));
    const w=group[0];
    await waitFor(w.page,'move',s=>s.peers.length===3);
    await w.page.bringToFront();
    await Promise.all(group.map(w=>w.page.evaluate(()=>{window.phase='战斗';window.gaps=[];window.lag=[];})));
    await sleep(5000);
    await background(w,450);
    await background(w,1100,true);
    await background(group[1],2400);
    // 保留旧链路的回调但不交付，切入新链路后等待同票据新快照。
    await w.page.evaluate(()=>{
        const send=window.fetch.bind(window);
        window.cut=false;
        window.fetch=(url,init)=>{
            if(url==='/party' && !window.cut) {
                window.cut=true;
                window.dispatchEvent(new Event('offline'));
                return new Promise((_,reject)=>setTimeout(()=>reject(Error('旧链路断开')),2350));
            }
            return send(url,init);
        };
    });
    await w.page.waitForFunction(()=>window.cut);
    await sleep(950);
    const recovered=waitFor(w.page,'move');
    await w.page.evaluate(()=>{
        window.dispatchEvent(new Event('online'));
        window.dispatchEvent(new Event('online'));
    });
    assert.equal((await recovered).ticket,w.ticket);
    await sleep(1600);
    assert.equal((await waitFor(w.page,'move')).ticket,w.ticket);
    console.log('切网后旧回调迟到，四人仍用原连接');
    const before=await solo(w.page);
    await w.page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    await sleep(5200);
    const stale=w.page.waitForResponse(r=>isParty(r)&&r.status()===409);
    await w.page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
    await stale;
    await sleep(650);
    assert.equal(w.requests.filter(r=>r.op==='join').length,1);
    const renewed=await enter(w);
    assert.notEqual(renewed.ticket,w.ticket);
    assert.equal(renewed.peers.length,3);
    assert.deepEqual(await solo(w.page),before);
    assert.deepEqual(errors,[]);
    const timings=await Promise.all(group.map(w=>w.page.evaluate(()=>{
        const q=(xs,p)=>Math.round([...xs].sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)]);
        return {frames:lag.length,callback95:q(lag,.95),gap95:q(gaps,.95),over100:lag.filter(x=>x>=100).length,slow};
    })));
    console.log('PASS',platform,'四席短后台同票，丢帧恢复，长后台手动重入，单机档隔离',JSON.stringify(timings));
}finally{
    await browser?.close();
    await room.close();
}
