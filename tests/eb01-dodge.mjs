import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
try {
    for (const host of ['wx','tt']) {
        const p=await browser.newPage({viewport:{width:390,height:693},hasTouch:true});
        p.on('pageerror',e=>errors.push(e.message));
        const session=await p.context().newCDPSession(p);
        const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{
            type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}],
        });
        await p.addInitScript(()=>{
            let callbacks=[],now=0,hits=0,ready=false,warning=false;
            const pen=CanvasRenderingContext2D.prototype;
            const {fillText,drawImage,arc}=pen;
            pen.fillText=function(s,...rest){
                if(s==='继续冒险')ready=true;
                return fillText.call(this,s,...rest);
            };
            pen.arc=function(x,y,r,...rest){
                if((r===132||r===140)&&y===345)warning=true;
                return arc.call(this,x,y,r,...rest);
            };
            pen.drawImage=function(img,...a){
                if ([162,504].includes(img.width) && img.width===img.height && a.length===8 &&
                    a[2]===img.width/3 && a[0]===a[2] && a[1]===0) hits++;
                return drawImage.call(this,img,...a);
            };
            window.requestAnimationFrame=fn=>callbacks.push(fn);
            window.frame=(count=1)=>{
                for(let n=0;n<count;n++){
                    const q=callbacks;
                    callbacks=[];
                    now+=1000/60+.001;
                    q.forEach(fn=>fn(now));
                }
                return {hits,ready,warning};
            };
        });
        for (const [name,label,x,y,walk,warning] of [
            ['sweep','side',160,526,44,69],
            ['ring','inside',74,446,18,81],
            ['ring','outside',74,610,27,81],
        ]) {
            await p.goto(pathToFileURL('build/eb01/mini-'+host+'.html').href+'?scene='+name);
            await p.waitForFunction(()=>window.frame().ready,null,{polling:30});
            await p.touchscreen.tap(195,410);
            const step=n=>p.evaluate(v=>window.frame(v),n);
            assert.ok((await step(14)).warning);
            await touch('touchStart',74,526);
            await touch('touchMove',x,y);
            await step(walk);
            await touch('touchEnd');
            await step(warning-14-walk-7);
            await p.screenshot({path:'build/eb01/shots/'+host+'_'+name+'_'+label+'.png'});
            const after=await step(20);
            console.log(host,label,after);
            assert.equal(after.hits,0);
        }
        await p.close();
    }
    assert.deepEqual(errors,[]);
} finally {
    await browser.close();
}
