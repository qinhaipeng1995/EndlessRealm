import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { RULES } from '../configs/battle.ts';
import { Battle } from '../shared/battle.ts';
import { spawnFirstSword, spawnDrops } from '../shared/drops.ts';

const out = 'build/sp01/shots/';
mkdirSync(out,{recursive:true});
const browser = await chromium.launch({channel:'msedge', headless:true});
const errors = [];
try {
    for (const platform of process.argv.length > 2 ? process.argv.slice(2) : ['wx','tt','web']) {
        const web = platform === 'web';
        const width = platform === 'tt' ? 360 : 390;
        const p = await browser.newPage({viewport:{width,height:Math.round(width*693/390)},hasTouch:true});
        p.on('pageerror',e=>{errors.push(e.message); console.error(e.message);});
        p.setDefaultTimeout(30000);
        const key = web ? 'endless-realm.preview.'+RULES.version : 'browser-only.endless-realm.mini.'+platform+'.v1';
        const file = pathToFileURL(web ? 'index.html' : 'build/mini/mini-'+platform+'.html').href;
        const b = new Battle('剑士',2026);
        b.started = true;
        b.timer = 500;
        spawnFirstSword(b.drops,b.inventory,425,305);
        spawnDrops(b.drops,b.inventory,3,true,430,305,0,()=>.5);
        const beforeBoss = new Battle('剑士',2026);
        beforeBoss.started = true;
        beforeBoss.wave = beforeBoss.waves.wave = 4;
        beforeBoss.waves.phase = 'rest';
        beforeBoss.waves.left = 50;
        beforeBoss.enemies = [];
        const warning = new Battle('剑士',2026);
        warning.started=true;
        warning.wave=warning.waves.wave=5;
        warning.waves.phase='boss';
        warning.attack=8000;
        warning.enemies.length=1;
        Object.assign(warning.enemies[0],{kind:'king',boss:true,elite:true,x:195,y:213,hp:1000,max:1000,cooldown:0});
        const hero = new Battle('剑士',2026);
        Object.assign(hero,{started:true,level:30,energy:100,shield:3000,ranks:[0,0,5]});
        hero.promote('血怒战士');
        hero.awaken();
        hero.enemies.forEach((e,i)=>Object.assign(e,{x:195+110*Math.cos(i),y:345+110*Math.sin(i),hp:900,max:900}));
        const encode = battle => JSON.stringify(web ? battle : {version:1,platform,battle});
        await p.addInitScript(({key,start,boss,warning,hero})=>{
            if (location.protocol !== 'file:') return;
            if (!localStorage.getItem(key)) localStorage.setItem(key,start);
            if (location.hash === '#boss') localStorage.setItem(key,boss);
            if (location.hash === '#warning') localStorage.setItem(key,warning);
            if (location.hash === '#hero') localStorage.setItem(key,hero);
            let now = 1000, queue = [];
            window.requestAnimationFrame = fn => queue.push(fn);
            Date.now = () => 1800000000000 + now;
            const ctx = CanvasRenderingContext2D.prototype, text = ctx.fillText;
            window.labels = [];
            ctx.fillText = function(label,...args) {
                if (this.canvas.isConnected) window.labels.push(String(label));
                return text.call(this,label,...args);
            };
            window.frames = (count,ms) => {
                for(let i=0; i<count; i++){
                    now += ms;
                    const batch = queue;
                    queue = [];
                    if(batch.length) window.labels = [];
                    for(const f of batch) f(now);
                }
            };
        },{key,start:encode(b),boss:encode(beforeBoss),warning:encode(warning),hero:encode(hero)});
        const tick = (n=1,ms=1000/60)=>p.evaluate(([n,ms])=>window.frames(n,ms),[n,ms]);
        const tap = (x,y)=>p.mouse.click(x*width/390,y*width/390);
        const snap = name=>p.screenshot({path:out+platform+'_'+name+'.png'});
        const read = ()=>p.evaluate(({key,web})=>{
            const raw=JSON.parse(localStorage.getItem(key));
            return web?raw:raw.battle;
        },{key,web});
        const check = async text=>{
            const labels=await p.evaluate(web=>web?document.body.innerText:window.labels.join('|'),web);
            assert.ok(labels.includes(text),platform+' missing '+text+' in '+labels.slice(-540));
        };
        const resume = async()=>{
            if(web) await p.evaluate(()=>document.querySelector('#veil .go').click());
            else await tap(195,412);
            await tick();
        };
        const boot = async hash=>{
            await p.goto(file+hash);
            await p.waitForFunction(web=>{
                window.frames(1,0);
                return web ? document.querySelector('#veil .go') : window.labels.includes('继续冒险');
            },web,{polling:100});
            await resume();
            await check('1×');
        };
        const speed = async()=>{await tap(296,34);await tick();};
        const pick = async rate=>{
            await speed();
            await check('战斗倍速');
            await tap(rate===2?195:297,179);
            await tick();
            await check(rate+'×');
        };
        const pause = async()=>{
            if(web) await p.evaluate(()=>document.querySelector('#settings').click());
            else await tap(357,33);
            await tick();
            await check('继续冒险');
            return (await read()).timer;
        };
        await boot('');
        await speed();
        await check('战斗倍速');
        await snap('picker');
        await tap(337,100);
        await tick();
        const closed=await p.evaluate(web=> web ? document.querySelector('#speedPicker').hidden : !window.labels.includes('战斗倍速'),web);
        assert.equal(closed,true,'关闭图标必须取消选档');
        await check('1×');
        await speed();
        await check('战斗倍速');
        await tick(2,10000);
        if (web) await p.keyboard.press('Escape');
        else await tap(195,350);
        await tick();
        assert.equal(await pause(),500);
        for (const rate of [2,3]) {
            await resume();
            const before = (await read()).timer;
            const lootBefore = (await read()).drops.clockMs ?? 0;
            await pick(rate);
            await tick(6);
            await snap('speed'+rate);
            assert.ok(Math.abs((await pause())-before-100*rate)<1e-5,'wrong duration '+platform+' '+(await read()).timer);
            const paused = (await read()).timer;
            assert.ok(Math.abs((await read()).drops.clockMs-lootBefore-100)<1e-5,'掉落回收不得随战斗倍速加快');
            await tick(2,30000);
            await resume();
            await check(rate+'×');
            await speed();
            await check('1×');
            assert.equal(await pause(),paused);
            assert.ok(Math.abs((await read()).drops.clockMs-lootBefore-100)<1e-5,'暂停与切档期间掉落须冻结');
        }
        await resume();
        await pick(3);
        await tick(20,100);
        await check('2×');
        await check('帧率偏低');
        await snap('slow');
        await pause();
        assert.ok(!Object.hasOwn(await read(),'rate'));
        await p.reload();
        await p.waitForFunction(web=>{
            window.frames(1,0);
            return web ? document.querySelector('#veil .go') : window.labels.includes('继续冒险');
        },web,{polling:100});
        await resume();
        await check('1×');
        await p.goto('about:blank');
        await boot('#boss');
        await pick(3);
        await tick(2);
        await check('1×');
        await check('首领登场');
        await snap('boss');
        await pick(2);
        await tick(3);
        await check('2×');
        if (!web) {
            await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
            await tick(2,10000);
            await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
            await tick();
            await check('继续冒险');
            await resume();
            await check('1×');
        }
        await p.goto('about:blank');
        await boot('#hero');
        await pick(2);
        await tick(6);
        await snap('hero');
        await p.goto('about:blank');
        await boot('#warning');
        await tick(24);
        await snap('warning');
        await pick(3);
        await tick(2);
        await check('3×');
        await snap('override');
        await p.close();
        console.log(platform,'选档暂停、取消、真实存档时间、2×、3×、回速、降档、读档、首领回速和手动覆盖通过');
    }
    assert.deepEqual(errors,[]);
} finally {
    await browser.close();
}
