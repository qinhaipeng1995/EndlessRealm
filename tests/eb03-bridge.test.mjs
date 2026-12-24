import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../shared/world.ts';
import { stepWaves, createWaves } from '../shared/waves.ts';
import { movePlayer, playerOpen, isWalkable, bridgeSlope, bridgeY, riverX, safePoint } from '../shared/navigation.ts';
import { drawBridges } from '../client/bridges.ts';

test('桥面按通行几何绘制，高清、基础、无图、无剪切接口均可回退，只保留偶数河道',()=>{
    for (const seed of [0,2026]) for (const [i,k] of [[0,0],[0,1],[2,4],[-2,-4],[1,2]]) {
        const y=bridgeY(i,k), x=riverX(seed,i,y);
        for (const width of [0,144,288]) for (const shear of [true,false]) {
            const points=[],anchors=[],slopes=[];
            let depth=0, copies=0;
            const g={
                save(){depth++;},restore(){depth--;},
                translate(a,b){if(depth===1)anchors.push([a,b]);},
                transform:shear?(_,s)=>{if(depth===1)slopes.push(s);}:undefined,
                rotate(a){slopes.push(Math.tan(a));},
                lineTo(a,b){if(depth===2)points.push([a,b]);},
                beginPath(){},closePath(){},ellipse(){},clip(){},fill(){},fillRect(){},
                drawImage(img,u,v,w,h){
                    assert.ok(u>=0 && v>=0 && w>0 && h>0 && u+w<=img.width && v+h<=img.height);
                    copies++;
                },
            };
            drawBridges(g,width?{width,height:width}:undefined,seed,{x,y},260);
            assert.equal(depth,0);
            assert.deepEqual(anchors,i%2?[]:[[x,y]]);
            if (i%2) continue;
            
            const stone = i === 0 && k === 0, slope = bridgeSlope(i,k);
            if (!stone || !shear) assert.ok(Math.abs(slopes[0]-slope)<1e-8);
            assert.equal(copies>0,!!width&&!i&&!k);
            // 石桥按世界投影画轮廓，木桥在局部斜切坐标里画轮廓。
            for (const [x,off] of [[16,66],[-54,-66*1.23]]) {
                const y = off + (stone ? slope*x : 0);
                assert.ok(points.some(([u,v])=>u===x && Math.abs(y-v)<1e-8));
            }
        }
    }
});
test('石桥、木桥两向混编追击和折返，全程不涉水，首领和精英可重新跟上',()=>{
    for (const [i,k] of [[0,0],[0,1],[2,4]]) for(const dir of [-1,1]) {
        const world=createWorld(2026);
        const by=bridgeY(i,k), bx=riverX(world.seed,i,by), slope=bridgeSlope(i,k);
        const point=(d,dy=0)=>safePoint(world,{x:bx+d*dir,y:by+d*dir*slope+dy});
        const enemies=['king','guard','jelly','shell'].map((kind,n)=>({
            ...point(-125-33*n,18*(n-1)), kind, id:n+1, boss:!n, elite:n===1, age:6000, depth:0,
            flash:0, hp:220, max:220, cooldown:60000,
        }));
        const a={world, wave:1,waves:{...createWaves(),wave:1,batch:99},player:point(164),enemies};
        for (const side of [1,-1]) {
            a.waves.left=30000;
            a.player=point(164*side);
            const crossed=new Set();
            const ashore=new Set();
            for (let n=0;n<500;n++) {
                if (n===300) {
                    assert.equal(ashore.size,4);
                    a.player=point(258*side);
                }
                stepWaves(a,50);
                for (const e of enemies) {
                    assert.ok(isWalkable(world,e));
                    if ((e.x-riverX(world.seed,i,e.y))*dir*side>=36) ashore.add(e.id);
                    if ((e.x-bx)*dir*side>58) crossed.add(e.id);
                }
            }
            assert.equal(crossed.size,4,[i,k,dir,side].join('/'));
        }
    }
});

test('木桥下游外角仍在桥面时先沿桥退出，不直穿窄水带，不停在桥角',()=>{
    for (const [seed,x,y] of [[0,357.875,829.044],[0,357.998,831.877],[206,359.131,827.345],[206,358.654,831.942]]) {
        const world=createWorld(seed);
        const e={id:2,x,y,kind:'jelly',hp:10,max:10,depth:0,flash:0,cooldown:0,age:6000};
        const a={world,wave:1,waves:{...createWaves(),wave:1,batch:99},
            enemies:[e],player:{x:98,y:950}};
        assert.ok(isWalkable(world,e));
        for (let n=0;n<120;n++) {
            const ox=e.x,oy=e.y;
            stepWaves(a,50);
            assert.ok(isWalkable(world,e));
            assert.ok(Math.hypot(ox-e.x,oy-e.y)<=155*.05+.001);
        }
        assert.ok(Math.hypot(e.x-a.player.x,e.y-a.player.y)<120);
    }
});
