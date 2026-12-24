import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { example } from './sk02-scenes.mjs';
import { switching } from './sk03-scenes.mjs';

const out = 'build/sc01/shots/';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({channel:'msedge',headless:true});
const errors = [];
const file = name => pathToFileURL(name).href;
const snap = (p,name) => p.screenshot({path:out + name + '.png', animations:'disabled'});
async function open(width = 390) {
    const p = await browser.newPage({
        viewport:{width, height:Math.round(width * 693 / 390)},
        hasTouch:true, deviceScaleFactor:2,
    });
    p.setDefaultTimeout(45000);
    p.on('pageerror',e=>errors.push(String(e)));
    return p;
}
async function web(width, tracked = false) {
    const p = await open(width);
    const b = tracked ? switching() : example('剑士', 2);
    if (!tracked) { b.wave = 1; b.level = 3; b.points = 2; }
    await p.addInitScript(({b,tracked})=>{
        localStorage.setItem('endless-realm.preview.1', JSON.stringify(b));
        if (tracked) localStorage.setItem('endless-realm.goal.web.solo.s','[0,0]');
    }, {b,tracked});
    await p.goto(file('index.html'));
    await p.getByText('继续冒险',{exact:true}).first().click();
    await p.locator('#slowRow .card').first().waitFor();
    await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('#slowRow img'),i=>i.decode())));
    await p.waitForTimeout(180);
    const inspect = () => p.evaluate(()=>{
        const cards = Array.from(document.querySelectorAll('#slowRow button'));
        return cards.map(card => {
            const r=card.getBoundingClientRect();
            const children = [...card.querySelectorAll('strong,em,.stat,.pair')];
            const lines = children.map(e=>e.getBoundingClientRect());
            return {
                title:card.querySelector('strong').textContent,
                outside:children.filter((e,i)=>lines[i].left < r.left-1 || lines[i].right > r.right+1 ||
                    lines[i].bottom > r.bottom+1 || e.scrollWidth > e.clientWidth+2).map(e=>e.textContent),
                overlap:lines.some((l,i)=>i>0 && l.top < lines[i-1].bottom-1),
                bottom:r.bottom, top:r.top,
            };
        });
    });
    const rects = await inspect();
    console.log('web',width,tracked,JSON.stringify(rects));
    await snap(p, tracked ? 'web_track' : 'web_' + width);
    assert.equal(rects.length,3);
    for (const r of rects) {
        assert.deepEqual(r.outside,[]);
        assert.equal(r.overlap,false);
        assert.ok(r.bottom <= p.viewportSize().height);
    }
    if (tracked) {
        assert.equal(await p.locator('.tracked strong').innerText(),'飞剑轮 2');
        assert.equal(await p.locator('.tracked').count(),1);
    } else if (width===390) {
        const remaining=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('endless-realm.preview.1')).points);
        await p.mouse.move(195,642);
        await p.mouse.down();
        assert.equal(await p.locator('.pressed strong').innerText(),'引雷剑');
        await snap(p,'web_down');
        await p.mouse.move(268,642);
        await p.mouse.up();
        assert.equal(await remaining(),2);
        assert.equal(await p.locator('.pressed').count(),0);
        await p.locator('#later').click();
        assert.equal(await p.locator('#slowRow').isVisible(),false);
        await snap(p,'web_fold');
        await p.locator('#later').click();
        await p.locator('#slowRow .card').nth(1).waitFor();
        await p.mouse.dblclick(195,642);
        assert.equal(await remaining(),1);
    }
    await p.close();
}

async function mini(id) {
    const p = await open();
    await p.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.fillText;
        window.words=[];
        CanvasRenderingContext2D.prototype.fillText=function(t,...args){
            words.push(String(t));
            return draw.call(this,t,...args);
        };
        let time=0,seq=0;
        const tasks=new Map();
        window.requestAnimationFrame=fn=>{tasks.set(++seq,fn);return seq};
        window.cancelAnimationFrame=n=>tasks.delete(n);
        Date.now=()=>1700000000000+time;
        window.step=(n,skip=0)=>{
            time+=skip;
            for(let i=0;i<n;i++){
                const a=[...tasks.values()];tasks.clear();
                if(a.length)words=[];
                time+=16.67;
                for(const fn of a)fn(time);
            }
            return words;
        };
    });
    await p.goto(file('build/sc01/'+id+'.html'));
    await p.waitForFunction(()=>step(1).includes('继续冒险'),null,{polling:80});
    const frame=(n=2,skip=0)=>p.evaluate(([n,s])=>step(n,s),[n,skip]);
    const click=async (x,y)=>{await p.mouse.click(x,y);return frame()};
    await click(195,412);
    const labels=await frame(10);
    await snap(p,id);
    assert.ok(labels.includes('收起 ×1'),JSON.stringify(labels.slice(-24)));
    if(id==='tracked') {
        assert.ok(labels.includes('焚月剑轮')&&labels.includes('解锁 · 可换组'));
    } else if(id==='mage') {
        assert.ok(labels.includes('星火阵')&&labels.includes('星弹'));
    } else {
        assert.ok(labels.includes('焰刃环')&&labels.includes('引雷剑'));
        await p.mouse.move(195,643); await p.mouse.down();
        await frame();
        await snap(p,'down');
        await p.mouse.move(258,644);await frame();
        await p.mouse.up();
        assert.ok((await frame()).includes('收起 ×1'));
        assert.ok((await frame(2,6010)).includes('升级 ×1'));
        await snap(p,'fold');
        assert.ok((await click(339,542)).includes('收起 ×1'));
        assert.ok((await click(339,542)).includes('升级 ×1'));
        assert.ok((await click(339,542)).includes('收起 ×1'));
        assert.ok(!(await click(196,642)).includes('收起 ×1'));
    }
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await p.close();
    console.log('mini OK',id);
}
try {
    for(const id of ['first','tracked','mage'])await mini(id);
    await web(390);
    await web(320);
    await web(390,true);
    assert.deepEqual(errors,[]);
} finally {await browser.close()}
