import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const {outputFiles:[code]}=await build({stdin:{contents:"export {Fitting} from './client/mini/fitting.ts';",resolveDir:fileURLToPath(new URL('../',import.meta.url))},bundle:true,format:'esm',write:false});
const {Fitting}=await import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));



function rig(t) {
    let worker;
    const closed = [], posts = [], shown = [], timers = [];
    const original = Object.getOwnPropertyDescriptors(globalThis);
    t.after(() => {
        for (const key of ['Worker','OffscreenCanvas','setTimeout'])
            if (original[key]) Object.defineProperty(globalThis, key, original[key]);
            else delete globalThis[key];
    });
    globalThis.Worker = class {
        constructor() { worker = this }
        postMessage(v) { posts.push(v) }
        terminate() {}
    };
    globalThis.OffscreenCanvas = class {};
    globalThis.setTimeout = fn => timers.push(fn);
    const finish = id => worker.onmessage({data: id ? {id, close(){closed.push(id)}} : null});
    const draw = bm => shown.push(bm?.id ?? 'flat');
    const pose = {job:'御剑使',mage:false,jade:true,look:{sets:[1,0],glow:4},angle:.32,time:0};
    return {closed,posts,shown,timers,finish,draw,pose};
}

test('FAST 首帧可在完成前接管，完成后只可用一次，旧计时不释放新图', async t=>{
    const {primeFitting:prime,requestFitting:paint} = await import('../client/partyFitting.ts?fast-a');
    const {closed,posts,shown,timers,finish,draw,pose} = rig(t);
    const warm = () => prime(pose.job,false,pose.look);
    warm();warm();paint(pose,draw);finish(1);
    assert.deepEqual(shown,[1]);assert.equal(posts.length,1);
    warm();finish(2);assert.deepEqual(closed,[1]);
    paint({...pose,look:{...pose.look,armor:[],qualities:[0,0]}},draw);
    assert.deepEqual(shown,[1,2]);assert.equal(posts.length,2);
    paint(pose,draw);finish(3);assert.equal(posts.length,3);
    warm();finish(4);timers.shift()();assert.deepEqual(closed,[1,2,3]);
    timers.shift()();assert.deepEqual(closed,[1,2,3,4]);
});

test('FAST 装备、甲种、品质、强化、职业、朝向有变化都不能借旧帧，线程失败回退', async t=>{
    const {primeFitting:prime,requestFitting:paint} = await import('../client/partyFitting.ts?fast-b');
    const {closed,posts,shown,finish,draw,pose} = rig(t);
    let id=0;
    const poses = [{angle:-.4},{job:'剑士'},{mage:true},{jade:false},...[
        {sets:[2,0]},{glow:5},{armor:[undefined,'light']},{qualities:[0,3]}
    ].map(ch=>({look:{...pose.look,...ch}}))];
    for(const change of poses){
        prime(pose.job,false,pose.look);finish(++id);
        paint({...pose,...change},draw);assert.equal(closed.at(-1),id);
        finish(++id);assert.equal(shown.at(-1),id);
    }
    prime(pose.job,false,pose.look);paint({...pose,angle:2},draw);
    finish(++id);assert.equal(posts.at(-1).angle,2);finish(0);
    assert.equal(shown.at(-1),'flat');assert.equal(closed.length,id);
});

test('FAST 小游戏未装入衣装包、低档或非御剑使不提前请求，空闲多次只读取一次',async()=>{
    let calls=0,redraws=0;
    const hd={quality:2,generation:1,fittingLocal:false,async jadeFitting(){calls++;return {parts:[]}}};
    const fit=new Fitting({}, {}, hd, ()=>redraws++);
    const b={job:'御剑使'};
    fit.prime(b);hd.fittingLocal=true;fit.prime({job:'剑士'});
    hd.quality=1;fit.prime(b);assert.equal(calls,0);
    hd.quality=2;fit.prime(b);fit.prime(b);await Promise.resolve();
    assert.equal(calls,1);assert.equal(redraws,1);
    fit.dropJade();hd.quality=1;fit.prime(b);assert.equal(calls,1);
});

import { readFileSync } from 'node:fs';
import { makeJadeFit } from '../client/jadeFitting.ts';
test('FAST 原图 24 个部件的法线逐字节等于 Three.js 通用实现',()=>{
    const parts=JSON.parse(readFileSync('client/assets/jade-fit.json','utf8'));
    const model=makeJadeFit({parts,skin:{}});
    assert.equal(parts.length,24);
    for(const [i,[name]] of parts.entries()){
        const mesh=model.center.children[i];
        assert.equal(mesh.name,name);
        const geometry=mesh.geometry;
        const expected=geometry.attributes.normal.array.slice();
        geometry.computeVertexNormals();
        assert.deepEqual(geometry.attributes.normal.array,expected,name);
    }
    model.dispose();
});
