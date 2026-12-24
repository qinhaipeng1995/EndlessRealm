import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestFitting } from '../client/partyFitting.ts';

test('PW01 试衣慢首帧期间只留最新姿态，释放旧图，线程异常回退图集', (t) => {
    const posts = [];
    const shown = [];
    const closed = [];
    let worker;
    let terminated = false;
    const original = Object.getOwnPropertyDescriptors(globalThis);
    t.after(() => {
        for (const key of ['Worker', 'OffscreenCanvas']) {
            if (original[key]) Object.defineProperty(globalThis, key, original[key]);
            else delete globalThis[key];
        }
    });
    globalThis.OffscreenCanvas = class {};
    globalThis.Worker = class {
        constructor() {
            assert.equal(worker, undefined);
            worker = this;
        }
        postMessage(pose) { posts.push(pose); }
        terminate() { terminated = true; }
    };
    function request(angle) {
        requestFitting({ mage: false, look: { sets: [angle], glow: 0 }, angle, time: 1 },
            (bitmap) => shown.push([angle, bitmap?.id ?? 'flat']));
    }
    const finish = (id) => worker.onmessage({ data: { id, close: () => closed.push(id) } });
    request(1);
    request(2);
    request(3);
    assert.deepEqual(posts.map((p) => p.angle), [1]);
    finish(1);
    assert.deepEqual(shown, []);
    assert.deepEqual(posts.map((p) => p.angle), [1, 3]);
    finish(3);
    assert.deepEqual(shown, [[3, 3]]);
    assert.deepEqual(closed, [1, 3]);
    request(4);
    request(5);
    worker.onmessage({ data: null });
    assert.ok(terminated);
    request(6);
    assert.deepEqual(posts.map((p) => p.angle), [1, 3, 4]);
    assert.deepEqual(shown, [[3, 3], [5, 'flat'], [6, 'flat']]);
});
