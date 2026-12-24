// Run via node tests/mini-ui.mjs --jc01 against the actual local mini builds.
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { Battle } from '../shared/battle.ts';
import { startPartyServer } from '../server/party.mjs';

const out = process.env.JC01_SHOTS || 'build/jc01/shots';
const snap=(page,name)=>page.screenshot({path:out+'/'+name+'.png'});
function fixture(job='剑士',level=30) {
    return Object.assign(new Battle(job), {level, points:1, energy:100, started:true});
}

export async function checkPromotion({p,boot,tap,step,fire,saved,platform,browser}) {
    await mkdir(out,{recursive:true});
    await p.addInitScript(()=>{
        window.wall=1700000000000;
        Date.now=()=>window.wall;
        const proto=CanvasRenderingContext2D.prototype;
        const draw=proto.drawImage;
        proto.drawImage=function(img,...args){
            if(img.src?.endsWith('jade_wings.webp'))window.star=this.getTransform().f;
            return draw.call(this,img,...args);
        };
    });
    const play=async (job,level)=>{
        await boot(JSON.stringify({version:1, platform, battle:fixture(job,level)}));
        await tap(195,412);
        await frame();
    };
    const frame=async (ms=17)=>{
        await p.evaluate(t=>{window.labels=[];window.star=null;window.wall+=t},ms);
        await step(1);
    };
    const shows=async (name,expected=true)=>assert.equal(await p.evaluate(n=>window.labels.includes(n),name),expected,name);
    const star=()=>p.evaluate(()=>window.star);
    const shot=name=>snap(p,platform+'_'+name);
    await play('剑士',14);
    await shows('转职',false);
    await play('剑士',30);
    await shows('转职');
    await frame(260); await shot('shine');
    await frame(320); await shot('ready');
    const at=await star();
    assert.ok(at);
    await tap(282,283);
    await frame();
    assert.ok(await star()>at);
    await shows('选择转职方向',false);
    await shot('down');
    await fire('TouchEnd',282,283,8);
    await frame(); await shows('转职');
    await fire('TouchMove',205,280);
    await fire('TouchEnd',335,283);
    await frame(); await shows('转职');
    assert.equal(await star(),at);
    await tap(335,283);await fire('TouchCancel');await fire('TouchEnd',335,283);
    await frame();await shows('转职');
    await tap(295,283);await fire('TouchEnd',372,283);
    await frame();await shows('选择转职方向');await shot('branches');
    await tap(195,560);await frame(7000);
    await shows('转职');await shows('升级 ×1');await shot('later');
    await tap(370,283);await fire('TouchEnd',370,283);
    await frame();await shows('选择转职方向');
    await tap(195,407);await frame();await shows('转职',false);
    assert.equal((await saved()).job,'御剑使');
    assert.equal((await saved()).points,1);
    await shot('promoted');
    await play('法师',15);await frame(600);await shows('转职');
    await shot('mage');
    await tap(335,283);await fire('TouchEnd',335,283);await frame();
    await shows('元素术士');await shows('星界召唤师');
    await tap(195,300);await frame();await shows('转职',false);
    assert.equal((await saved()).job,'元素术士');
    console.log(platform,'14/15/30, glow, press, wrong finger, slide, cancel, later, folded cards, both jobs OK');
    if (platform==='wx') await checkWeb(browser,320,pathToFileURL('index.html').href);
    else {
        const server=await startPartyServer();
        try {
            await checkWeb(browser,390,server.url+'/?mode=legacy');
        } finally { await server.close(); }
    }
}

async function checkWeb(browser,width,url) {
    const page=await browser.newPage({viewport:{width,height:Math.round(width*693/390)},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(b=>localStorage.setItem('endless-realm.preview.1', JSON.stringify(b)),fixture());
    const loaded=page.waitForResponse(r=>r.url().endsWith('/client/assets/jade_wings.webp'));
    await page.goto(url);
    assert.equal((await loaded).status(),200);
    await page.getByText('继续冒险',{exact:true}).first().click();
    const key=page.locator('#slowBranch');
    await key.waitFor();
    await key.locator('img').evaluate(img=>img.decode());
    await page.waitForTimeout(650);
    await snap(page,'web_'+width);
    const r=await key.boundingBox();
    const text=await key.locator('b').boundingBox();
    assert.ok(text.height<r.height*.6 && Math.abs(text.y+text.height/2-r.y-r.height/2)<2);
    assert.equal(await key.locator('b').evaluate(b=>getComputedStyle(b).backgroundImage),'none');
    assert.ok(r.x>width*.64 && r.x+r.width<=width);
    await page.mouse.move(r.x+5,r.y+r.height/2);await page.mouse.down();
    await page.mouse.move(r.x-25,r.y);await page.mouse.up();
    assert.ok(await key.isVisible());
    await key.tap();
    await page.getByText('稍后决定',{exact:true}).click();
    await key.waitFor();
    await key.tap();
    await page.getByText(/御剑使/).first().click();
    await key.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Web',width,new URL(url).protocol,'emblem 200, slide, later and promotion OK');
}
