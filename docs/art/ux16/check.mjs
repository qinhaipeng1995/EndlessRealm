import {chromium} from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const d=path.dirname(fileURLToPath(import.meta.url));
const url=pathToFileURL(path.resolve(d,'../../ux16.html')).href;
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
    const p=await browser.newPage({viewport:{width:1520,height:970},hasTouch:true});
    const errors=[];
    p.setDefaultTimeout(22000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())});
    await p.goto(url,{timeout:60000});
    const ready=async()=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(230)};
    const snap=async(name,selector)=>{await ready();await p.locator(selector).screenshot({path:path.join(d,name+'.png'),animations:'disabled',timeout:50000})};
    const board=async(name,list)=>{await p.evaluate(arr=>atlas(arr.map(id=>id.split(':'))),list);await snap(name,'#atlas')};
    await board('overview_r1',['boss:full','bag:items','goal:book','stats:all']);
    await board('boss_r1',['boss:before','boss:full','boss:ground','boss:blank']);
    await board('bag_r1',['bag:two','bag:items','bag:auto','bag:materials']);
    await board('goal_r1',['goal:hint','goal:pair','goal:danger','goal:done']);
    await board('stats_r1',['stats:pause','stats:all','stats:last','stats:finds']);
    await p.goto(url+'#boss/full');
    await p.evaluate(()=>{document.body.className='';openHash()});
    const state=async(t,k)=>p.evaluate(([t,k])=>mode(t,k),[t,k]);
    const tap=async a=>p.locator('.phone [data-act="'+a+'"]:visible').last().tap();
    const see=async s=>assert.ok((await p.locator('.phone').innerText()).includes(s),s);
    const result={states:[],interactions:[],widths:[],errors};
    const states=await p.evaluate(()=>Object.entries(cases).flatMap(([t,c])=>Object.keys(c).map(k=>[t,k])));
    for(const [t,k] of states){
        await state(t,k);
        await p.waitForTimeout(110);
        const list=await p.evaluate(()=>{
            const phone=document.querySelector('.phone'),lim=phone.getBoundingClientRect();
            const issues=[];
            for(const button of phone.querySelectorAll('button:not([disabled])')){
                if(button.closest('[inert]'))continue;
                const r=button.getBoundingClientRect();
                const x=(r.left+r.right)*.5,y=(r.top+r.bottom)*.5;
                if(!button.contains(document.elementFromPoint(x,y))||r.top<lim.top-1||r.left<lim.left-1||r.right>lim.right+1||r.bottom>lim.bottom+1||button.scrollWidth>button.clientWidth+3)issues.push([button.dataset.act,button.scrollWidth,button.clientWidth]);
            }
            
            const checkPair = (left,right) => {
                for(const a of phone.querySelectorAll(left))for(const b of phone.querySelectorAll(right)){
                    const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
                    if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>.5 && Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>.5)
                        issues.push(['overlap',left,right]);
                }
            };
            checkPair('.prize,.questcomplete,.rewardMini','.joystick,.service,.bagentry,.mini b');
            checkPair('.prize .gearline','.prize .stash,.prize .recipe');
            checkPair('.prize .recipe','.prize .stash,.prize .groundnote');
            checkPair('.victory .ribbon','.mini b,.bagentry');
            checkPair('.close-report','.findrow,.reportline,.summary');
            checkPair('.leaflet','.mini b,.joystick,.bagentry');
            checkPair('.bagfoot','.inventory');
            checkPair('.timeline','.pagecard .wide');
            return issues;
        });
        if(list.length)errors.push([t,k,list]);
        result.states.push(t+':'+k);
        if(['full','items','book','all','small','overflow','party','empty','fold','expired','blank','stored','worn','five','two','ground'].includes(k))await snap(t+'_'+k,'.work>.scale');
    }
    for(const [t,k,steps] of [
        ['boss','full',[['tidy','快捷分解'],['filter-0','按品质筛选'],['select-0-3','重置'],['filter-1','按部位筛选'],['select-1-1','重置'],['reset','一键穿戴'],['leavebag','满包 · 留在地面']]],
        ['boss','ground',[['locate','设为目的地'],['navigating','已定位'],['close','定位']]],
        ['boss','stored',[['view','装备对比'],['wear','已自动穿戴'],['view','换装对比']]],
        ['boss','blank',[['recipe','纹章'],['close','神器装备胚'],['fairy','分解师']]],
        ['bag','two',[['settings','自动分解'],['change','开启自动分解'],['settings','自动分解'],['change','开启自动分解'],['enable','完成'],['materials','精粹']]],
        ['goal','hint',[['goal:fold',''],['goal:hint','挑战果冻王'],['goal:book','冒险足迹'],['route','首领战区']]],
        ['goal','pair',[['pairtip','天火雷暴'],['track','已追踪']]],
        ['goal','done',[['goal:book','4 / 7']]],
        ['stats','pause',[['stats:all','92,700'],['stats:last','果冻王'],['damage-1','引雷剑'],['close','果冻王'],['stats:finds','本次所得']]]
    ]){
        await state(t,k);
        for(const [a,s]of steps){await tap(a);await see(s);if(['locate','select-0-3','tidy','recipe','damage-1','change','track'].includes(a))await snap('detail_'+a,'.work>.scale')}
        result.interactions.push([t,k,steps.length]);
    }
    for(const width of [320,360,390,430,728,1024,1440]){
        await p.setViewportSize({width,height:875});
        await p.evaluate(()=>{tab='home';draw()});
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home '+width);
        for(const [t,k] of states){
            await state(t,k);
            if(!(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)))errors.push([width,t,k,'horizontal overflow']);
        }
        result.widths.push(width);
    }
    
    await p.setViewportSize({width:1280,height:940});
    await p.goto(url+'#home');
    await p.locator('.deck a').first().click();
    await p.waitForSelector('.prize');
    assert.equal(await p.locator('.steps a').count(),4);
    await state('boss','full');
    await ready();
    await p.screenshot({path:path.join(d,'review.png'),fullPage:true});
    fs.writeFileSync(path.join(d,'check.json'),JSON.stringify(result,null,4));
    console.log(JSON.stringify(result));assert.deepEqual(errors,[]);
}finally{await browser.close()}
