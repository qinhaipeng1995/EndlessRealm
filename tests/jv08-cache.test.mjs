import test from 'node:test';
import assert from 'node:assert/strict';
import { CrowdPace } from '../client/crowd.ts';
import { CrowdFloor } from '../client/mini/crowdFloor.ts';
import { createWorld } from '../shared/world.ts';
import { propAt, riverIndex, riverX } from '../shared/navigation.ts';
import { biomeSprite } from '../client/biomeArt.ts';

for (const hz of [30, 50, 60, 90, 120, 144]) {
    test('JV08 四席高负载 ' + hz + 'Hz 回调下的 30 帧节奏', () => {
        const beat = new CrowdPace();
        const times = [];
        for (let i = 0; i < hz * 10; i++) {
            const t = i * 1000 / hz;
            if (beat.ready(t, true)) times.push(t);
        }
        assert(Math.abs(times.length - 300) <= 1, String(times.length));
        for (let i = 1; i < times.length; i++)
            assert(times[i] - times[i - 1] <= 1000/30 + 1000/hz + .1);
    });
}
test('JV08 超时无连续追帧，计时回退、退房和非战斗界面不被节奏限制', () => {
    const beat = new CrowdPace();
    assert(beat.ready(10,true));
    assert(!beat.ready(20,true));
    assert(beat.ready(805,true));
    assert(!beat.ready(806,true));
    assert(beat.ready(0,true));
    assert(beat.ready(1,false));
    assert(beat.ready(2,true));
    assert(beat.ready(NaN,true));
    for (let t = 0; t < 3000; t+=50) assert(beat.ready(t,true));
});
test('JV08 树木跨格、越河、切换世界、释放缓存与原遍历逐项一致', () => {
    const cache = new CrowdFloor({});
    const w = createWorld(782);
    for(const [x,y,r,seed] of [[0,0,6,782],[1,0,6,782],[-1,3,6,782],[14,-8,6,782],
        [14,-8,6,78],[2,2,5,78],[2,2,6,78]]){
        w.seed = seed;
        const expected = [];
        for (let j=y-r; j<=y+r; j++) for (let k=x-3; k<=x+3; k++) {
            const p = propAt(w,k,j);
            if (!p) continue;
            // 两条溪流之间的干地没有河心坐标，仍应保留小物。
            const rx = riverX(seed, riverIndex(p.x), p.y);
            if (p.radius || Number.isNaN(rx) || Math.abs(p.x-rx)>=58)
                expected.push({prop:p,art:biomeSprite(w,p)});
        }
        const items=cache.props(w,x,y,r);
        assert.deepEqual(items,expected);
        if(items.length) assert.equal(cache.props(w,x,y,r)[0],items[0]);
    }
    cache.drop();
    assert(cache.props(w,2,2,6).length);
});


test('JV08 同格复用静态结果，释放后不保留上一帧的物件', () => {
    const floor = new CrowdFloor({});
    const world = createWorld(782);
    const list = floor.props(world, 2, 2, 6);
    const first = list[0];
    assert.ok(first);
    assert.equal(floor.props(world, 2, 2, 6)[0], first);
    floor.drop();
    assert.equal(list.length, 0);
    const refreshed = floor.props(world, 2, 2, 6)[0];
    assert.notEqual(refreshed, first);
    assert.deepEqual(refreshed, first);
});
