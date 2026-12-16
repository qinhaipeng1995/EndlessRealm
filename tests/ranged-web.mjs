import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {Battle} from '../shared/battle.ts';
import {RULES} from '../configs/battle.ts';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
    const p=await browser.newPage({viewport:{width:390,height:693}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(8000);
    const b=new Battle();
    b.started=true;
    b.enemies.length=2;
    for(const [i,e] of b.enemies.entries()) Object.assign(e,{ranged:i?'bat':'bean',x:b.player.x+(i?97:-97),y:b.player.y-149,cooldown:i?400:600});
    await p.addInitScript(([k,v])=>localStorage.setItem(k,v),['endless-realm.preview.'+RULES.version,JSON.stringify(b)]);
    await p.goto(pathToFileURL('index.html').href);
    await p.getByText(/角色外观/).click();
    await p.getByText('继续冒险').click();
    await p.waitForTimeout(1750);
    await p.screenshot({path:'web.png'});
    console.log(errors,await p.locator('html').getAttribute('data-renderer'));
    assert.deepEqual(errors,[]);
} finally {await browser.close()}
