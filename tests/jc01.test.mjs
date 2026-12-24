import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Battle } from '../shared/battle.ts';
import { canPromote, hitHud } from '../client/mini/hud.ts';
import { loadImages } from '../client/mini/host.ts';
import { compactShaders } from '../tools/compact-shaders.mjs';

for (const job of ['剑士','法师']) test(job+' · 星翼只在可转职时接收整段点按，保留选卡和稍后选择',()=>{
    const b = new Battle(job);
    const s = {paused:false, strip:true};
    b.level=14;b.points=1;
    assert.equal(canPromote(b),false);
    b.level=15;
    assert.equal(canPromote(b),true);
    for (const online of [undefined,'123456']) {
        s.online=online;
        for (const x of [272,295,335,370,384]) assert.equal(hitHud(x,283,b,s),'promote');
        for (const [x,y] of [[265,283],[328,254],[328,312],[389,283]])
            assert.notEqual(hitHud(x,y,b,s),'promote');
        assert.equal(hitHud(195,640,b,s),1);
        s.paused=true;assert.notEqual(hitHud(335,283,b,s),'promote');s.paused=false;
        s.picking=true;
        assert.equal(hitHud(195,560,b,s),'later');
        assert.notEqual(hitHud(335,283,b,s),'promote');
        s.picking=false;
    }
    b.promote(b.branches[1]);
    assert.equal(canPromote(b),false);
    assert.notEqual(hitHud(335,283,b,s),'promote');
    assert.equal(b.points,1);
});
test('转职徽章缺失不阻断场景和选卡贴图加载',async()=>{
    const images=await loadImages({createImage:()=>({
        set src(value){if(value.endsWith('/jade_wings.webp'))this.onerror();else this.onload()}
    })});
    assert.equal(images.jade_wings,undefined);
    assert.ok(images.skill_badges && images.hero && images.speed_book);
});
test('主包着色器压缩保留每行指令、词法单元、注释和许可证',()=>{
    const path=join(dirname(createRequire(import.meta.url).resolve('three')),'three.module.js');
    const original=readFileSync(path,'utf8');
    const packed=compactShaders(original);
    const lines=original.split('\n'), after=packed.split('\n');
    assert.equal(lines.length,after.length);
    // Only actual GLSL operator pairs form one token. "x=-y" is assignment and unary minus.
    const tokens=line=>line.match(/\w+|\.\d+|<<=?|>>=?|\+\+|--|&&|\|\||\^\^|[+\-*/|&=<>!%^]=|[^\s]/g);
    for(const [i,line] of lines.entries()){
        if (line===after[i])continue;
        const parse=s=>JSON.parse(s.slice(s.indexOf('"'),-1)).split('\n');
        const before=parse(line), changed=parse(after[i]);
        assert.equal(before.length,changed.length);
        assert.equal(line.split('"')[0],after[i].split('"')[0]);
        for (const [j,l] of before.entries()) {
            if (/^\s*#|\/\//.test(l)) assert.equal(l,changed[j]);
            else assert.deepEqual(tokens(l),tokens(changed[j]));
        }
    }
    assert.equal(compactShaders(packed),packed);
});
