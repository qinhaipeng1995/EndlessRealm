import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(String(err)));
    await page.goto(pathToFileURL('build/natural_spawns/compare.html').href);
    await page.waitForFunction(()=>document.querySelectorAll('output')[1].textContent);
    for(let i=0;i<5;i++){
        await page.locator('button').nth(i).click();
        await page.waitForTimeout(i===4?5200:2450);
        console.log(i,await page.locator('output').allTextContents());
        await page.screenshot({path:'build/natural_spawns/scene'+i+'.png'});
        assert.deepEqual(errors,[]);
    }
}finally{await browser.close()}
