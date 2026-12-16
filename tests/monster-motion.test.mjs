import test from 'node:test';
import assert from 'node:assert/strict';
import { WAVES } from '../configs/waves.ts';
import { monsterMotion } from '../client/mini/monsterMotion.ts';

function actor(kind, elite = false) {
    return {
        kind,
        elite,
        id: 3,
        flash: 0,
        boss: ['king', 'elder', 'queen'].includes(kind),
    };
}

test('九种敌人的步态有区分，双向镜像，密集怪潮位移不增大', () => {
    const signatures = new Set();
    for (const kind of Object.keys(WAVES.monsters)) {
        const e = Object.freeze(actor(kind));
        const lifts = [];
        const cached = monsterMotion(e, 0, 1, false);
        for (let time = 0; time < 2000; time += 40) {
            const a = monsterMotion(e, time, 1, false);
            assert.equal(a, cached);
            const { lift, squash, tilt } = a;
            lifts.push(lift.toFixed(2));
            const other = monsterMotion(e, time, -1, false);
            assert.equal(other.lift, lift);
            assert.equal(other.squash, squash);
            assert.equal(other.tilt, -tilt);
            assert.ok(monsterMotion(e, time, 1, true).lift <= lift);
        }
        signatures.add(lifts.join(','));
    }
    assert.equal(signatures.size, 9);
});

test('受击位移按体型衰减，预警锁定锚点，冲锋最后 200 毫秒前倾', () => {
    const normal = actor('ram');
    const elite = actor('ram', true);
    const boss = actor('king');
    const hits = [normal, elite, boss].map((e) => {
        e.flash = 83;
        return monsterMotion(e, 220, 1, false).offset;
    });
    assert.ok(hits[0] < hits[1] && hits[1] < hits[2] && hits[2] < 0);
    for (const type of ['dash', 'slam', 'star', 'shot', 'fault']) {
        for (const left of [800, 400, 201, 200, 1]) {
            for (const flash of [0, 83, 165]) {
                const e = {
                    ...normal,
                    warning: { type, left, total: 800 },
                    flash,
                };
                const pose = monsterMotion(e, 700, -1, true);
                assert.equal(pose.lift, 0);
                assert.equal(pose.offset, 0);
                if (type === 'dash' && left === 200) assert.ok(pose.tilt < 0);
                if (type === 'dash' && left === 201) assert.ok(pose.tilt > 0);
            }
        }
    }
});

test('动作包络保持在战斗锚点附近，样本不会污染其他敌人', () => {
    for (const kind of Object.keys(WAVES.monsters)) {
        const e = actor(kind);
        assert.notEqual(
            monsterMotion(e, 0, 1, false),
            monsterMotion({ ...e }, 0, 1, false),
        );
        for (let time = 0; time < 4000; time += 17) {
            e.flash = time % 166;
            const { lift, tilt, squash, offset } = monsterMotion(
                e,
                time,
                1,
                false,
            );
            assert.ok(lift >= 0 && lift <= 13);
            assert.ok(Math.abs(tilt) <= 0.21);
            assert.ok(Math.abs(squash) <= 0.15);
            assert.ok(Math.abs(offset) <= 3);
        }
    }
});
