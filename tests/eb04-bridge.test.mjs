import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBridges } from '../client/bridges.ts';
import { CHANNEL, bridgeY, deck, riverX } from '../shared/navigation.ts';

const seed = 2026;
const cy = bridgeY(0,0), cx = riverX(seed,0,cy);

function trace(texture, shear) {
    let path, clip, depth = 0;
    const posts = [];
    const g = {
        save(){depth++;}, restore(){depth--;}, translate(){}, rotate(){},
        transform:shear ? () => {} : undefined,
        fillRect(){}, fill(){}, closePath(){},
        beginPath(){path = [];}, lineTo(x,y){path.push([x,y]);},
        clip(){clip ??= path;},
        drawImage(img, u,v,w,h,x,y,dx,dy) {
            if (depth === 1) posts.push([x+dx/2, y+dy/2]);
        },
    };
    drawBridges(g, texture, seed, {x:cx,y:cy}, 200);
    assert.equal(depth,0);
    return {clip, posts};
}

function inside(poly,x,y) {
    let hit = false;
    for (let i=0, j=poly.length-1; i<poly.length; j=i++) {
        const [a,b]=poly[i], [c,d]=poly[j];
        if ((b>y)!==(d>y) && x < a+(c-a)*(y-b)/(d-b)) hit = !hit;
    }
    return hit;
}

test('石桥铺面只延伸到干地，河床上的每个落脚点都与通行判定一致', () => {
    const {clip} = trace(undefined,true);
    // 在像素中心取样，避开恰好落在裁切边界上的点。
    for (let dy=-110.5; dy<111; dy++) {
        const rx = riverX(seed,0,cy+dy);
        for (let dx=-110.5; dx<111; dx++) {
            const x=cx+dx, y=cy+dy;
            if (Math.abs(x-rx) < CHANNEL)
                assert.equal(inside(clip,dx,dy), deck(seed,x,y), '水上错位 '+x+','+y);
        }
    }
    for (const dir of [-1,1]) {
        // 干地接缝，原底图左侧石柱与对侧石路。
        assert.ok(inside(clip,dir*76,-dir*20));
        assert.ok(!inside(clip,dir*54,-dir*106));
    }
});

test('基础、高清、缺图及无斜切时石桥位置相同，四根端柱直立且避开入口', () => {
    const base = trace({width:256,height:170},true);
    assert.equal(base.posts.length,4);
    for (const [x,y] of base.posts) assert.ok(!deck(seed,cx+x,cy+y));
    for (const image of [undefined, {width:256,height:170}, {width:1536,height:1024}])
        for (const shear of [true,false]) {
            const actual = trace(image, shear);
            assert.deepEqual(actual.clip,base.clip);
            if (image) assert.deepEqual(actual.posts,base.posts);
        }
});
