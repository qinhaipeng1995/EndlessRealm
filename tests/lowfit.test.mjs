import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const {outputFiles:[code]}=await build({stdin:{contents:"export {Fitting} from './client/mini/fitting.ts';export {dressingView} from './client/wardrobeScene.ts';",resolveDir:fileURLToPath(new URL('../',import.meta.url))},bundle:true,format:'esm',write:false});
const {Fitting,dressingView}=await import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));

test('穿戴提交后即使下一帧还没到也能返回，不能连点再提交',async()=>{
    const {outputFiles:[entry]}=await build({stdin:{contents:"export {Bag} from './client/mini/bag.ts';",resolveDir:fileURLToPath(new URL('../',import.meta.url))},bundle:true,format:'esm',write:false});
    const {Bag}=await import('data:text/javascript;base64,'+Buffer.from(entry.contents).toString('base64'));
    const {example}=await import('./eq01-scenes.mjs');
    const {wearContext,gearPreview}=await import('../shared/equipment.ts');
    const b=example(), bag=new Bag(b),id=b.inventory.items[0].id;
    Object.assign(bag,{selected:id,wearPreview:gearPreview(b.inventory,id),wearStamp:wearContext(b.job,b.level,b.extras[3]),
        buttons:[{x:36,y:26,w:39,h:39,action:'close'},{x:261,y:659,w:140,h:36,action:'toggle'}]});
    assert.equal(bag.touch(261,659,b)?.action,'toggle');
    assert.equal(bag.touch(261,659,b),undefined);
    assert.equal(bag.touch(36,29,b,true),'close');
});

test('联机试衣慢线程连续拖动仍显示中间帧，换装关页后旧帧不可覆盖', t => {
    const previous = Object.getOwnPropertyDescriptors(globalThis);
    t.after(() => {
        for (const key of ['Worker','OffscreenCanvas','matchMedia','requestAnimationFrame','cancelAnimationFrame']) {
            if (previous[key]) Object.defineProperty(globalThis,key,previous[key]);
            else delete globalThis[key];
        }
    });
    const posts=[], shown=[], released=[];
    let worker;
    globalThis.Worker=class {
        constructor(){worker=this}
        postMessage(v){posts.push([v.angle,v.look.sets[0]])}
        terminate(){}
    };
    globalThis.OffscreenCanvas=class {};
    globalThis.matchMedia=()=>({matches:true});
    globalThis.cancelAnimationFrame=()=>{};
    globalThis.requestAnimationFrame=()=>assert.fail('减少动态模式不应自行循环');
    const mode={},veil={hidden:false},panel={closest:()=>veil};
    const btn={parentElement:{querySelector:()=>mode},setAttribute(){},setPointerCapture(){},hasPointerCapture:()=>true,addEventListener(){},clientWidth:100};
    const canvas={isConnected:true,parentElement:btn,closest:()=>panel,dataset:{},getContext:()=>({clearRect(){},drawImage:i=>shown.push(i.id)})};
    const draw=dressingView(canvas,false,()=>{},true,true,'御剑使');
    const step=clientX=>({isPrimary:true,pointerId:1,clientX});
    const finish=id=>worker.onmessage({data:{id,close(){released.push(id)}}});
    draw({sets:[1]});finish(0);
    btn.onpointerdown(step(0));
    for(let i=1;i<=72;i++){
        btn.onpointermove(step(i*6));
        if(i%12===0)finish(i);
    }
    assert.deepEqual(shown,[0,12,24,36,48,60,72]);
    assert.equal(posts.at(-1)[0],.32+72*6*5/100);
    draw({sets:[2]});finish(73);
    assert.equal(shown.at(-1),72);
    assert.equal(posts.at(-1)[1],2);
    finish(74);assert.equal(shown.at(-1),74);
    btn.onpointermove(step(51));veil.hidden=true;finish(75);
    assert.equal(shown.at(-1),74);
    assert.equal(released.length,10);
});
test('试衣纹理异步完成时画质已回退，旧代不能重填缓存或唤醒背包',async()=>{
    let redraws=0;
    const late=Promise.withResolvers(),next=Promise.withResolvers();
    let calls=0;
    const hd={quality:2,generation:3,jadeFitting:()=>calls++?next.promise:late.promise};
    const f=new Fitting({}, {},hd,()=>redraws++);
    const draw=()=>f.draw({}, {job:'御剑使'},undefined,.32,100,0,false);
    assert.equal(draw(),false);
    f.dropJade();hd.quality=1;hd.generation++;
    late.resolve({parts:[]});await late.promise;
    assert.equal(redraws,0);assert.equal(draw(),false);
    hd.quality=2;assert.equal(draw(),false);
    next.resolve({parts:[]});await next.promise;
    assert.equal(calls,2);assert.equal(redraws,1);
});
