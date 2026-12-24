import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {Battle} from '../shared/battle.ts';
import {drawProtectionEdges,drawProtection} from '../client/protection.ts';
import {compactShaders,packShaders} from '../tools/compact-shaders.mjs';
function sample(b,quiet=false) {
    const stack=[], strokes=[], lights=[], labels=[];
    const g=new Proxy({
        globalAlpha:.9,
        createLinearGradient:()=>({addColorStop(){}}),
        save(){stack.push(this.globalAlpha)},
        restore(){this.globalAlpha=stack.pop()},
        stroke(){if(typeof this.strokeStyle==='string')strokes.push([this.strokeStyle,this.globalAlpha])},
        fill(){if(this.fillStyle==='#fff5bf')lights.push(this.globalAlpha)},
        fillText(label){labels.push(String(label))}
    },{get:(g,key)=>g[key]??(()=>{})});
    const before=JSON.stringify(b);
    drawProtectionEdges(g,b,quiet);
    const sides=strokes.slice();
    drawProtection(g,b);
    assert.equal(JSON.stringify(b),before);
    assert.equal(g.globalAlpha,.9);
    assert(!stack.length);
    return {sides,lights,text:labels.join('')};
}
test('WR01-S 呼吸与剩余时间同步，2 秒转金，碎光不超过保护时长',()=>{
    const b=new Battle();
    b.enemies=[];
    const at=ms=>{b.shield=ms;return sample(b)};
    const on=at(8000);
    assert.equal(on.sides[0][0],'#00e0cf');
    assert.deepEqual(on,at(8000));
    assert(on.sides[0][1]>at(7200).sides[0][1]);
    assert.deepEqual(on.sides,at(6400).sides);
    assert.equal(at(2001).sides[0][0],'#00e0cf');
    assert.equal(at(2000).sides[0][0],'#ffc443');
    assert.equal(at(1800).text,'将结束1.8秒');
    assert.equal(at(450).lights.length,0);
    assert.equal(at(225).lights.length,8);
    assert(at(225).lights[0]>at(1).lights[0]);
    assert(at(225).sides[0][1]>at(1).sides[0][1]);
    assert.deepEqual(at(0),{sides:[],lights:[],text:''});
});
test('WR01-S 临近结束遇预警、低画质或等待出营时，不播放碎光',()=>{
    const b=new Battle();
    b.shield=225;
    const timer={sides:[],lights:[],text:'将结束0.3秒'};
    assert.deepEqual(sample(b,true),timer);
    b.enemies[0].warning={...b.player,radius:64};
    assert.deepEqual(sample(b),timer);
    b.enemies=[];
    b.waves.ground=[{...b.player,phase:'warn'}];
    assert.deepEqual(sample(b),timer);
    b.waves.ground[0].phase='spent';
    assert(sample(b).lights.length);
    b.shieldCamp='0,0';
    assert.deepEqual(sample(b),{sides:[],lights:[],text:''});
});
test('WR01-S 远处一整波不影响出营盾光，近身围堵时让出视野',()=>{
    const b=new Battle();
    b.shield=8000;
    b.enemies=Array.from({length:32},()=>({x:b.player.x+400,y:b.player.y,hp:1}));
    assert(sample(b).sides.length);
    for(const e of b.enemies.slice(0,6))e.x=b.player.x+65;
    assert.deepEqual(sample(b),{sides:[],lights:[],text:'保护中8秒'});
});
test('WR01 主包词典可逐字还原接收版着色器，其他代码逐行不动',()=>{
    const three=join(dirname(createRequire(import.meta.url).resolve('three')),'three.module.js');
    const raw=compactShaders(readFileSync(three,'utf8'));
    const coded=packShaders(raw);
    assert(coded.length<raw.length-8000);
    const [head,...lines]=coded.split('\n');
    const dict=JSON.parse(head.slice(head.indexOf('['),head.indexOf('];')+1));
    const alphabet=head.match(/"([a-zA-Z0-9]{62})"/)[1];
    let count=0;
    const decoded=lines.join('\n').replace(/\/\* @__PURE__ \*\/wrShader\(("[^"\r\n]*")\)/g,(_,s)=>{
        count++;
        return JSON.stringify(JSON.parse(s).replace(/@([a-zA-Z0-9])/g,(_,c)=>dict[alphabet.indexOf(c)]));
    });
    assert(count>50);
    assert(decoded===raw,'GLSL 还原结果不一致');
});
