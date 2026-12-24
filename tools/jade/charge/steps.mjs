import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {art,r5} from './revision.mjs';
assert(r5);
const frames=[14,17,18,20];
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try{
    const images=[],errors=[];
    for(const version of [4,5]){
        const view=await browser.newPage();
        view.on('pageerror',e=>errors.push(e.message));
        const url=pathToFileURL('build/dev16/JV01-E02-R'+version+'/index.html');
        await view.goto(url.href,{timeout:90000,waitUntil:'commit'});
        await view.waitForSelector('#hero[data-ready]',{timeout:120000});
        await view.click('#fx');
        for(const t of frames){
            const image=await view.evaluate(frame=>{
                window.pose(frame,90);
                return document.getElementById('hero').toDataURL('image/webp',.96);
            },t);
            images.push(image);
        }
        await view.close();
    }
    assert.deepEqual(errors,[]);
    const page=await browser.newPage({viewport:{width:1280,height:987}});
    await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <style>
    body{margin:0;padding:24px 30px;background:#f6f2e8;color:#153f39;font:16px/1.45 'Microsoft YaHei',sans-serif}
    header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #c9d1bf;padding-bottom:14px}
    h1{font:700 28px/1.35 serif;margin:0}small{font-size:14px;color:#946537}
    main{display:grid;grid-template-columns:62px repeat(4,1fr);gap:12px;margin:16px 0;text-align:center}
    img{width:100%;height:370px;object-fit:cover;border-radius:12px}
    b{align-self:center;font-size:21px;color:#7e694c}b:last-of-type{color:#107267}
    span{font-weight:600}i{font-style:normal;color:#967043;font-size:13px;margin-left:12px}
    footer{border-top:1px solid #c9d1bf;padding-top:13px;color:#48685b}
    </style>
    <header><h1>御剑使 · 侧面冲刺分解</h1><small>JV01-E02　／　同机位　·　关闭飞剑</small></header>
    <main><div></div>${['后脚蹬地','出剑腾空','前脚落地','屈膝缓冲'].map((t,i)=>'<span>'+t+'<i>第 '+frames[i]+' 帧</i></span>').join('')}
    ${images.map((src,i)=>(i%4===0?'<b>R'+(i?5:4)+'</b>':'')+'<img src="'+src+'">').join('')}</main>
    <footer>由左向右看后脚离地、前腿伸展与落地缓冲。两排均取自独立模型，使用相同的正交侧视镜头。</footer></html>`);
    await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
    await page.screenshot({path:art+'steps.png',fullPage:true});
    console.log('Side frames verified',images.length);
}finally{await browser.close()}
