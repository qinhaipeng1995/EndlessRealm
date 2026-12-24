import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outsideBody, DENSE, warningFront} from '../client/crowd.ts';
import {CrowdFloor} from '../client/mini/crowdFloor.ts';
import {CrowdPace} from '../client/crowd.ts';
import {Hd} from '../client/mini/hd.ts';
import {body} from '../shared/contact.ts';
import {CONTACT} from '../configs/contact.ts';

const p={x:110,y:-205};
const mob=(extra={})=>({id:2,hp:90,max:100,flash:0,kind:'spark',variant:3,x:p.x-90,y:p.y-14,...extra});
const wave=(e,n=DENSE)=>({player:p,enemies:[e,...Array.from({length:n-1},()=>mob())]});
function pen(){
    const calls=[];
    return new Proxy({calls},{get(o,k){return k in o?o[k]:(...args)=>calls.push([k,...args])}});
}

test('JV05 密集阵只过滤完全离屏本体，保留纵向视口与特殊角色',()=>{
    for(const dx of [-255,-201,0,155,255])assert.equal(outsideBody(mob({x:p.x+dx}),p,360),false);
    for(const dx of [-260,280]){
        const outside=mob({x:p.x+dx});
        assert.equal(outsideBody(outside,p,360),true);
        for(const k of ['elite','affix','boss','ranged'])assert.equal(outsideBody({...outside,[k]:true},p,360),false);
    }
    const bottom=mob({y:p.y+490});
    assert.equal(outsideBody(bottom,p,360),true);
    assert.equal(outsideBody(bottom,p,530),false);
});

test('JV05 离屏施法者仍补画本机附近的完整冰爆、喷火和冲锋外缘，时序和位置不变',()=>{
    for(const [type,radius,total,kind,variant] of [['shot',66,1300,'spark',3],['shot',63,900,'jelly',4],['dash',42,800,'ram',5]]){
        const warning={x:p.x+radius+10,y:p.y,radius,type,total,left:310};
        const e=mob({x:p.x+350,warning,kind,variant});
        const state=structuredClone(e);
        const g=pen();
        warningFront(g,wave(e),1234,true);
        const arcs=g.calls.filter(a=>a[0]==='arc');
        assert.equal(arcs.length,2);
        assert.deepEqual(arcs[0].slice(1),[warning.x,p.y,radius,0,2*Math.PI]);
        assert.ok(Math.abs(arcs[1][5]-arcs[1][4]-2*Math.PI*(1-310/total))<1e-6);
        assert.deepEqual(e,state);
        for(const other of [wave(e,DENSE-1),wave({...e,hp:0}),wave({...e,warning:{...warning,x:p.x+radius+46}})]){
            const h=pen();warningFront(h,other,20,true);
            assert.equal(h.calls.filter(a=>a[0]==='arc').length,0);
        }
    }
});

test('JV05 近战前缘使用原扇角，第一冲两箭、间隙和二冲一箭',()=>{
    const e=mob({x:p.x+35,swing:{angle:1,left:80,total:300}});
    const h=pen();
    warningFront(h,wave(e),0,true);
    assert.deepEqual(h.calls.find(a=>a[0]==='arc').slice(1),[e.x,e.y,body(e)+CONTACT.hero+CONTACT.reach,1-CONTACT.halfArc,1+CONTACT.halfArc]);
    const mark={...p,radius:42,type:'dash',left:560,total:800};
    for(const [warning,followUp,n] of [[mark,true,2],[undefined,true,1],[mark,false,1],[undefined,false,0]]){
        const g=pen();
        warningFront(g,wave(mob({kind:'ram',variant:5,warning,followUp})),1200,true);
        assert.equal(g.calls.filter(a=>a[0]==='moveTo').length,n);
    }
});

test('JV05 首领和精英总在最后一层，普通怪死亡后不残留提示',()=>{
    const e=mob({warning:{x:p.x,y:p.y,radius:66,type:'shot',left:200,total:1300}});
    for(const extra of [{affix:'ring'},{boss:true}]){
        const g=pen();
        assert.equal(warningFront(g,wave({...e,...extra}),20,true),true);
        assert(!g.calls.some(c=>c[0]==='arc'));
        assert.equal(warningFront(g,wave({...e,...extra,hp:0}),20,true),false);
    }
});

test('JV05 高清按实际缩放复用单张地面，换图、跨区、转屏与越界回收',()=>{
    let requests=0,paints=0;
    const cache=new CrowdFloor({createOffscreenCanvas({type,width,height}){
        assert.equal(type,'2d'); requests++;
        return {width,height,getContext:()=>pen()};
    }});
    const g=pen(),scene={world:{seed:1},player:{x:11,y:15}},art={turf:{},land:{},bridge:{}};
    const render=ratio=>cache.atScale(ratio)?.draw(g,scene,art,()=>paints++);
    assert.equal(render(2),true);
    assert.deepEqual([cache.tile.width,cache.tile.height],[960,1600]);
    scene.player.x+=33;render(2);
    assert.deepEqual([requests,paints],[1,1]);
    scene.player.y+=46;render(2);
    for(const k of ['turf','land']){art[k]={};render(2)}
    scene.world.seed++;render(2);
    assert.deepEqual([requests,paints],[1,5]);
    render(1.25);
    assert.deepEqual([cache.tile.width,cache.tile.height],[600,1000]);
    assert.equal(render(2.5),undefined);
    assert.equal(cache.tile,undefined);
    assert.equal(render(1),true);
    assert.equal(cache.tile.width,480);
    let warn;
    const hd=new Hd({onMemoryWarning(fn){warn=fn},getSystemInfoSync(){return {pixelRatio:2}}},
        {files:{},base:''},'tt',()=>{},()=>cache.drop());
    warn();assert.equal(hd.memoryLimited,true);assert.equal(hd.quality,1);
    assert.equal(cache.tile,undefined);
});

test('JV05 仅在流畅四人密集绘制时使用30帧节奏，恢复、掉帧和倒退均不追帧',()=>{
    for(const hz of [30,60,90,120]){
        const pace=new CrowdPace();
        const hits=Array.from({length:hz*5},(_,i)=>pace.ready(i*1000/hz,true)).filter(Boolean);
        assert.equal(hits.length,150);
        assert(pace.ready(8120,true));
        assert(!pace.ready(8136,true));
        assert(pace.ready(0,true));
        assert(pace.ready(5,false));
        assert(pace.ready(8,true));
    }
});

import { CrowdText } from '../client/crowd.ts';
import { contactCues } from '../client/contact.ts';
import { drawImpact } from '../client/mini/impact.ts';
test('JV05 四人拥挤时合招、终结飘字避开角色并错开，命中火花和受伤数字仍保留',()=>{
    const enemies=wave(mob()).enemies;
    const peers=[0,1,2].map(i=>({player:{x:200+i*30,y:p.y-250}}));
    const effects=Array.from({length:70},(_,i)=>({kind:'hit',stage:3,x:p.x-80,y:p.y+100,time:50,angle:0,amount:i+20}));
    const n=new CrowdText(), b={player:p,effects,enemies};
    n.begin(b,peers);
    const sample=effects[0];
    assert.equal(effects.filter(f=>n.visible(f,p)).length,1);
    assert.equal(n.visible({...sample,kind:'hurt'},p),true);
    assert.equal(n.visible({...sample,x:p.x,y:p.y},p),false);
    assert.equal(n.visible({...sample,x:200,y:p.y-220},p),false);
    const g=pen();
    drawImpact(g,sample,true,1,false);
    assert(!g.calls.some(c=>c[0]==='fillText'));
    assert(g.calls.some(c=>c[0]==='fill'||c[0]==='fillRect'));
    n.begin(b,peers.slice(1));
    assert(effects.every(f=>n.visible(f,p)));
});
test('JV05 密集流血牌最多五块，原有层数、精英与队友信息不变',()=>{
    const enemies=Array.from({length:70},(_,i)=>mob({id:i,x:p.x-150+i%7*42,y:p.y-210+Math.floor(i/7)*44,wounds:[100,120]}));
    const party=Array.from({length:3},()=>({player:p})),b={player:p,enemies};
    const save=structuredClone(b), g=pen();
    contactCues(g,b,party);
    const count=g.calls.filter(c=>c[0]==='fillText').length;
    assert(count>0&&count<=5);
    assert(g.calls.some(c=>c[0]==='fillRect'));
    assert.deepEqual(b,save);
});