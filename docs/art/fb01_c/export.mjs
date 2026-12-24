// 在项目根目录运行 node docs/art/fb01_c/export.mjs 。只打开本地稿，不启动游戏。
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url=new URL('../../fb01_c.html',import.meta.url).href;
const out=name=>fileURLToPath(new URL(name,import.meta.url));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const errors=[];
const ids=['wear','mend','fire','frost','clear'];
const id=i=>'c'+String(i+1).padStart(2,'0');
async function open(scale,board=true){
    const p=await browser.newPage({viewport:{width:1278,height:951},deviceScaleFactor:scale,offline:true});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    p.on('requestfailed',r=>errors.push(r.url()));
    await p.goto(url+(board?'?board':''));
    await p.waitForSelector('body[data-loaded]',{timeout:15000});
    await loaded(p);
    return p;
}
async function loaded(page){
    await page.evaluate(()=>Promise.all([document.fonts.ready,...Array.from(document.images,i=>i.decode())]));
}
const boards=[
    ['limits',0,[1,4,1],'归零、磨损 50 与初始剑'],
    ['protect',0,[3,5,3],'第 51 点停用与原剑保护'],
    ['low',1,[2,2,3],'金币、握芯与保存失败'],
    ['success',1,[3,1,2],'修理完成、精灵重铸与换回'],
    ['quote',1,[1,3,1],'精灵修理、缺金币与对比'],
    ['warning_1',2,[0,0,0],'碎屑、火星与熔纹'],
    ['warning_2',3,[0,0,0],'气泡、冷雾与孔洞'],
    ['hit_1',2,[2,1,2],'落地、喷发与灼伤'],
    ['hit_2',3,[2,2,1],'减速、冰面塌陷与刺尖'],
    ['pass_1',2,[3,3,3],'落点清空、熄灭与离开'],
    ['pass_2',3,[3,3,3],'硬地、绕行与收刺'],
    ['conflict',4,[0,0,1],'出营、过桥与首领起手前'],
    ['retreat',4,[1,1,2],'精灵安全圈、下桥与脱险']
];
async function sheets(){
    const p=await open(1);
    for(const [g,section] of ids.entries()){
        await p.locator('#'+section).screenshot({path:out('fb01_c'+(g+1)+'_r1.png')});
    }
    console.log('主图组 5');
    for(const [name,g,states,heading] of boards){
        const panel=p.locator('#'+ids[g]);
        await panel.evaluate((s,[ks,title])=>{
            s.querySelector('h2').textContent=title;
            s.querySelectorAll('article').forEach((el,i)=>el.querySelectorAll('.controls button')[ks[i]].click());
        },[states,heading]);
        await loaded(p);
        await panel.screenshot({path:out(name+'_r1.png')});
    }
    await p.close();
    const big=await open(2);
    await big.evaluate(()=>document.body.classList.add('solo'));
    await big.addStyleTag({content:'.solo .holder.focus{position:fixed;top:0;left:0;z-index:100;width:390px;height:693px}'});
    for(let i=0;i<15;i++){
        const path=out(id(i)+'_r1.png');
        const holder=big.locator('#'+id(i)+' .holder');
        await holder.evaluate(node=>node.classList.add('focus'));
        await big.screenshot({path,clip:{x:0,y:0,width:390,height:693}});
        await holder.evaluate(node=>node.classList.remove('focus'));
        const buf=await readFile(path);
        assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],[780,1386]);
    }
    await big.close();
    console.log('追加对照 '+boards.length+'，单图 15 × 780 × 1386');
}
async function check(){
    const p=await open(1,false);
    for(const width of [320,390,768,1280]){
        await p.setViewportSize({width,height:845});
        // 等浏览器完成视口布局与 ResizeObserver 通知，随后再次严格比较全部画宽。
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
        if(width===320)await p.locator('#c07').screenshot({path:out('small_r1.png')});
        const r=await p.evaluate(async()=>{
            let count=0;
            const bad=new Set();
            const abbr=el=>el.textContent.trim().slice(0,40);
            for(const a of document.querySelectorAll('article')){
                const opts=[...a.querySelectorAll('.controls button')];
                const screen=a.querySelector('.screen');
                const current=Number(screen.dataset.frame);
                for(const [k,b] of opts.entries()){
                    b.click();
                    count++;
                    await Promise.all(Array.from(a.querySelectorAll('img'),el=>el.decode()));
                    if(screen.dataset.frame!==String(k)||b.getAttribute('aria-pressed')!=='true'||opts.filter(x=>x.getAttribute('aria-pressed')==='true').length!==1)bad.add(a.id+' state '+k);
                    const box=screen.getBoundingClientRect();
                    if(Math.abs(box.width-a.querySelector('.holder').getBoundingClientRect().width)>.1)bad.add('缩放 '+a.id);
                    for(const el of a.querySelectorAll('.screen .at,.screen .btn,.screen .pill,.screen .facts div,.screen .hud,.note,.controls button')){
                        if(!abbr(el)||el.querySelector('.at,.pill,.btn,.sprite,.facts'))continue;
                        if(el.scrollWidth>el.clientWidth+2)bad.add(a.id+' '+k+' 文字 '+abbr(el)+' '+el.scrollWidth+'/'+el.clientWidth);
                        if(el.closest('.screen')){
                            const r=el.getBoundingClientRect();
                            if(r.left<box.left-1||r.top<box.top-1||r.right>box.right+1||r.bottom>box.bottom+1)bad.add(a.id+' 边界 '+abbr(el));
                        }
                    }
                    if(document.documentElement.scrollWidth>innerWidth)bad.add(a.id+' 页面溢出');
                }
                opts[current].click();
            }
            return {count,bad:[...bad]};
        });
        console.log(width,r);
        errors.push(...r.bad);
    }
    const result=await p.evaluate(async()=>{
        const failures=[];
        const links=[...document.links];
        for(const a of links){
            if(a.hash&&!document.getElementById(a.hash.substring(1)))failures.push(a.href);
            if(a.href.endsWith('.png')){
                const img=new Image();img.src=a.href;await img.decode();
                if(img.naturalWidth!==780||img.naturalHeight!==1386)failures.push(a.href);
            }
        }
        const stages=[[740,1200,1760],[1000,1800,2730],[650,1450,1950],[710,1500,2130],[750,1200,2400],[900,1500,2330]];
        let samples=0;
        for(const [i,a] of [...document.querySelectorAll('.motion')].entries()){
            const seek=a.querySelector('input'),screen=a.querySelector('.screen');
            const steps=stages[i];
            for(const t of [0,...steps.flatMap(t=>[t-1,t,t+1]),Number(seek.max)]){
                seek.value=t;seek.dispatchEvent(new Event('input'));
                const k=steps.filter(c=>t>=c).length;
                const count=i===2?t>=650&&t<1450:i!==3&&t<[1200,1000,0,0,1200,900][i];
                if(screen.dataset.frame!==String(k)||screen.dataset.ms!==String(t)||screen.querySelector('.barline').hidden===count)failures.push(a.id+' '+t);
                samples++;
            }
        }
        return {failures,samples,links:links.map(a=>a.href)};
    });
    errors.push(...result.failures);
    console.log('时间采样',result.samples,'链接',result.links.length);
    for(const link of result.links){
        const target=new URL(link);
        assert.equal(target.protocol,'file:');
        target.hash='';
        await readFile(target);
    }
    for(const section of ['fire','frost']){
        const s=p.locator('#'+section);
        await s.locator('.reviewbar button').first().click();
        await p.waitForTimeout(260);
        await s.locator('.reviewbar button').last().click();
        const times=()=>s.locator('.screen').evaluateAll(list=>list.map(el=>+el.dataset.ms));
        const stop=await times();
        await p.waitForTimeout(110);
        assert.deepEqual(await times(),stop);
        assert.ok(stop.every(t=>t>0&&t<3300));
        await s.evaluate(node=>node.querySelectorAll('article').forEach(el=>el.querySelectorAll('.playback button')[1].click()));
        await p.waitForFunction(name=>Array.from(document.querySelectorAll('#'+name+' article')).every(el=>el.querySelector('input').value===el.querySelector('input').max),section,{timeout:9500});
        console.log(section,'暂停',stop,'重播至末帧',await times());
    }
    const md=await readFile(out('../../fb01_c.md'),'utf8');
    const refs=[...md.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]);
    for(const ref of refs)await readFile(new URL(ref.split('#')[0],url));
    console.log('文档引用',refs.length);
    for(const i of [1,2]){
        const data=await readFile(out('motion_'+i+'_r1.webp'));
        const report=await p.evaluate(async text=>{
            const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
            const decoder=new ImageDecoder({data:bytes,type:'image/webp'});
            await decoder.tracks.ready;
            const frames=decoder.tracks.selectedTrack.frameCount;
            let duration=0;
            for(let j=0;j<frames;j++){
                const frame=await decoder.decode({frameIndex:j});
                duration+=frame.image.duration/1000;
                frame.image.close();
            }
            decoder.close();
            return [frames,duration];
        },data.toString('base64'));
        assert.deepEqual(report,[36,4600]);
        console.log('动图 '+i+' 帧数和总毫秒',report);
    }
    await p.close();
}
// 同步导出三联动画。用 Edge 渲染每个时点，按 WebP 动画容器规范封装原始帧。
const number=(v,size=4)=>{
    const buf=Buffer.alloc(size);
    buf.writeUIntLE(v,0,size);
    return buf;
};
const chunk=(name,...parts)=>{
    const data=Buffer.concat(parts);
    return Buffer.concat([Buffer.from(name),number(data.length),data,Buffer.alloc(data.length%2)]);
};
async function animate(){
    const page=await open(1);
    const encoder=await browser.newPage({offline:true});
    const width=958,height=656;
    for(const [index,section] of ['fire','frost'].entries()){
        const frames=[],box=page.locator('#'+section);
        await page.addStyleTag({content:'.board section{height:874px}.board .note{min-height:44px}'});
        const max=3500;
        for(let t=0;t<=max;t+=100){
            await box.evaluate((s,ms)=>{
                for(const slider of s.querySelectorAll('input')){
                    slider.value=ms;
                    slider.dispatchEvent(new Event('input'));
                }
                s.querySelector('.stamp').textContent='FB01-C　R1　 /　概念稿待审　·　'+(ms/1000).toFixed(1)+' 秒';
            },t);
            const still=await box.screenshot();
            const base64=await encoder.evaluate(async([png,w,h])=>{
                const canvas=document.createElement('canvas');
                canvas.width=w;canvas.height=h;
                const img=new Image();
                img.src='data:image/png;base64,'+png;
                await img.decode();
                const pen=canvas.getContext('2d',{alpha:false});
                pen.imageSmoothingQuality='high';
                pen.drawImage(img,0,0,w,h);
                return canvas.toDataURL('image/webp',.86).split(',')[1];
            },[still.toString('base64'),width,height]);
            const raw=Buffer.from(base64,'base64');
            let payload;
            for(let off=12;off+8<=raw.length;){
                const size=raw.readUInt32LE(off+4);
                const next=off+8+size+(size%2);
                if(raw.toString('ascii',off,off+4)==='VP8 ')payload=raw.subarray(off,next);
                off=next;
            }
            assert.ok(payload);
            frames.push(chunk('ANMF',Buffer.alloc(6),number(width-1,3),number(height-1,3),
                number(t===max?1100:100,3),number(2,1),payload));
        }
        const bytes=chunk('RIFF',Buffer.from('WEBP'),chunk('VP8X',number(2),number(width-1,3),number(height-1,3)),
            chunk('ANIM',Buffer.alloc(6)),...frames);
        const name='motion_'+(index+1)+'_r1.webp';
        await writeFile(out(name),bytes);
        const info=await page.evaluate(async path=>{
            const img=new Image();
            img.src=path;await img.decode();
            return [img.naturalWidth,img.naturalHeight];
        },'art/fb01_c/'+name);
        assert.deepEqual(info,[width,height]);
        console.log(name,info,frames.length,bytes.length);
    }
    await encoder.close();
    await page.close();
}
try{
    const mode=process.argv[2];
    if(!mode||mode==='--export')await sheets();
    if(!mode||mode==='--motion')await animate();
    if(!mode||mode==='--check')await check();
    assert.deepEqual(errors,[]);
}finally{
    await browser.close();
}
