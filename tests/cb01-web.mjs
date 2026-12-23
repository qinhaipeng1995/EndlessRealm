import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {Battle} from '../shared/battle.ts';
import {RULES} from '../configs/battle.ts';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
    const page=await browser.newPage({viewport:{width:390,height:693}});
    const faults=[];
    page.on('pageerror',e=>faults.push(e.message));
    const b=new Battle('剑士',2026);
    b.started=true;
    b.attack=2000;
    Object.assign(b.enemies[0],{x:270,y:335,stun:180,wounds:[{owner:0,left:990,ticks:3,amount:2}]});
    Object.assign(b.enemies[1],{x:169,y:345,swing:{angle:0,target:0,left:260,total:260}});
    Object.assign(b.enemies[2],{x:108,y:240,kind:'ram',warning:{type:'dash',x:195,y:345,total:850,left:820,radius:41}});
    await page.addInitScript(({key,state})=>localStorage.setItem(key,state),{key:'endless-realm.preview.'+RULES.version,state:JSON.stringify(b)});
    await page.goto(pathToFileURL('index.html').href);
    await page.getByText('继续冒险',{exact:true}).click({timeout:15000});
    await page.screenshot({path:'.test-cb01-web.png'});
    await page.keyboard.down('d');
    await page.waitForTimeout(1000);
    await page.keyboard.up('d');
    await page.click('#settings');
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),'endless-realm.preview.'+RULES.version);
    assert.ok(saved.timer>0);
    assert.deepEqual(faults,[]);
    console.log('网页候选读档、战斗、移动和暂停存档通过',saved.timer);
} finally { await browser.close(); }
