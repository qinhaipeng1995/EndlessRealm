import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';
import { regionPose, regionForm, regionHint } from '../client/regionForm.ts';
import { regionPortrait } from '../client/mini/regionPortrait.ts';
import { drawRegionSignal } from '../client/mini/regionSignal.ts';
import { regionalAdvice } from '../client/mini/combatCues.ts';
import { WAVES } from '../configs/waves.ts';
import { enemySpec } from '../shared/waves.ts';

const actor = (variant, rest={}) => ({
    variant, kind: WAVES.regions[variant].kind, id: 7, x:100, y:30, hp:100, max:100, flash:0, ...rest,
});
const player={x:0, y:30};
function context() {
    const events=[];
    const g=new Proxy({events, createLinearGradient:()=>({addColorStop(){}})},{
        get(o,k) {return k in o ? o[k] : (...args)=>events.push([k,...args]);}
    });
    return g;
}
function marks(e, quiet=false, w=57) {
    const g=context();
    const snapshot=structuredClone(e);
    drawRegionSignal(g,e,regionForm(e),w,0,-1,player,1222,quiet);
    assert.deepEqual(e,snapshot);
    return g.events;
}
test('JV05 落地和腾空跟随同族身体，近战与远程优先显示起手，受击优先',()=>{
    for(const n of [1,4,5]){
        const e=actor(n);
        assert.equal(regionPose(e,0,false,0),0);
        assert.equal(regionPose(e,0,false,5),1);
        assert.equal(regionPose(e,0,true,5),0);
    }
    for(const n of [1,2,3,4,5,6]){
        const e=actor(n,{swing:{left:50}});
        assert.equal(regionPose(e,20,false,0),2);
        assert.equal(regionPose({...e,flash:12},20,false,5),3);
    }
});
test('JV05 飞兔距离边界、简化、冻结和入场',()=>{
    const e=actor(1);
    assert.equal(marks(e).filter(x=>x[0]==='lineTo').length,3);
    for(const d of [{x:96},{arrival:3},{freezeMs:10}])assert.deepEqual(marks({...e,...d}),[]);
    assert.deepEqual(marks(e,true),[]);
});
test('JV05 灵龟满血隐藏，受伤加号，消耗后横杠',()=>{
    assert.deepEqual(marks(actor(2)),[]);
    for(const [restored,n] of [[false,2],[true,1]]){
        const e=actor(2,{hp:65,restored});
        assert.equal(marks(e,true).filter(x=>x[0]==='fillRect').length,n);
        assert.equal(regionalAdvice(e,false,player),restored?'回复已用':'半血回血');
    }
});
test('JV05 两冲之间单箭不丢，第二次锁定不回双箭，贴身让开脸',()=>{
    for(const [warning,followUp,count,hint] of [[{},true,2,'一冲 · 侧移'],[undefined,true,1,'还有一冲'],[{},false,1,'二冲 · 侧移'],[undefined,false,0,'推荐元素']]){
        const e=actor(5,{x:10,warning,followUp});
        const events=marks(e,true);
        assert.equal(events.filter(x=>x[0]==='moveTo').length,count);
        if(count)assert.equal(events.find(x=>x[0]==='translate')[1],48);
        assert.equal(regionalAdvice(e,!!warning,player),hint);
        if(warning&&!followUp)assert.equal(regionHint(e),hint);
    }
});
test('JV05 近卫的双防、图集行与战斗提示过半血边界同步切换',()=>{
    for(const hp of [100,51,50,49,1,72]){
        const e=actor(6,{hp}),blue=hp<=50;
        assert.equal(regionForm(e),blue?7:6);
        assert.equal(regionalAdvice(e,false,player),blue?'蓝盾用物理':'紫盾用元素');
        assert.deepEqual([enemySpec(e).physical,enemySpec(e).elemental],blue?[8,72]:[72,8]);
    }
});
test('JV05 图鉴双档不串格，详情双形态共用战场图，旧资源缺图回退',()=>{
    for(const size of [120,240]){
        const region_forms={width:size*4,height:size*7};
        for(let i=0;i<6;i++){
            const g=context();
            assert.ok(regionPortrait(g,{region_forms},i,117,153,156,156,true));
            const draws=g.events.filter(e=>e[0]==='drawImage');
            assert.deepEqual(draws.map(e=>e[3]/size),i===5?[5,6]:[i]);
            for(const [,a,sx,sy,sw,sh,x,y,w,h] of draws){
                assert.equal(a,region_forms);
                assert.equal(sw,size);assert.equal(sh,size);
                assert.ok(y+h*.89<265 && x+w*.98<=273);
            }
        }
    }
    for(const region_forms of [undefined,{width:20,height:12}])
        assert.equal(regionPortrait(context(),{region_forms},1,0,0,100,100),false);
});
test('JV05 双端低清与怪物分包完整，高清路径随内容变化',()=>{
    const read=readFileSync;
    const base=read('client/mini/assets/region_forms.webp');
    const m=JSON.parse(read('build/hd/cdn/manifest.json')).region_forms;
    const hd=read('build/hd/cdn/'+m.path);
    assert.equal(m.path,'region_forms_'+createHash('sha256').update(hd).digest('hex').slice(0,16)+'.webp');
    assert.equal(m.crc,crc32(hd));
    assert.deepEqual([m.w,m.h],[960,1680]);
    assert.ok(base.length<61416);
    assert.deepEqual(read('build/subpackages/base/region_forms.webp'),base);
    for(const sys of ['wx','tt']){
        const d='build/mini/'+sys+'/';
        if(sys==='tt'){
            assert.deepEqual(read(d+'assets/region_forms.webp'),base);
            assert.deepEqual(read(d+'packs/monsters/assets/'+m.path),hd);
        }else{
            // 微信端素材转 PNG：不再逐字节等同 webp，只校验存在与格式。
            assert.equal(existsSync(d+'assets/region_forms.webp'),false);
            assert.equal(read(d+'assets/region_forms.png').subarray(1,4).toString(),'PNG');
            assert.ok(read(d+'packs/monsters/assets/'+m.path.replace(/\.webp$/,'.png')).length>0);
        }
    }
});
