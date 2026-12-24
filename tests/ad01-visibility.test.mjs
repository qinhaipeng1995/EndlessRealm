import assert from 'node:assert/strict';
import test from 'node:test';
import { GiftPanel } from '../client/mini/gifts.ts';
import { configuredVideo } from '../client/rewardVideo.ts';
import { adBattle } from './ad01-scenes.mjs';

function panel(b, play) {
    const p = new GiftPanel({
        get: () => b,
        play,
        write: () => true,
        peer: () => undefined,
        wake: () => {},
        solo: () => true,
    });
    p.b = b;
    return p;
}
function labels(p, b, page, strip = false) {
    const screen = [];
    p.decorate(
        {
            b,
            page,
            friend() {},
            spoils: { visible: false },
            badge(...args) {
                screen.push(args[4]);
            },
        },
        strip,
        false,
    );
    return screen;
}
test('AD01 无广告位或无宿主能力不创建播放器，配置仅属于当前端', () => {
    let called = 0;
    const host = {
        createRewardedVideoAd() {
            called++;
            throw Error('test');
        },
    };
    for (const id of [undefined, '', ' ', '\t\n'])
        assert.equal(configuredVideo(host, id), undefined);
    assert.equal(configuredVideo({}, 'adunit-test-wx'), undefined);
    assert.equal(typeof configuredVideo(host, 'adunit-test-tt'), 'function');
    assert.equal(called, 0);
});
test('AD01 无 ID 的首领倒地、营地、强化师、地图与寄存提示全部隐藏', () => {
    const dead = adBattle(1),
        p = panel(dead);
    labels(p, dead, '');
    assert.equal(p.view, 0);
    const b = adBattle(3),
        q = panel(b);
    for (const page of ['gate', 'town']) assert.deepEqual(labels(q, b, page), ['每日赠礼　›']);
    assert.deepEqual(labels(q, b, 'boost'), []);
    q.map(null, {}, b, b.lost.chests[0]);
    assert.equal(q.mapTap(195, 85), false);
    b.world.spirit = { away: false, until: b.timer + 60000 };
    assert.deepEqual(labels(q, b, ''), []);
});
test('AD01 无 ID 的隐藏面板和旧点击均不能发放视频奖励', () => {
    for (const [n, k, id] of [
        [1, 'revive'],
        [2, 'box'],
        [3, 'crystal'],
        [3, 'grip'],
        [3, 'essence'],
        [4, 'forge'],
        [5, 'roll'],
        [6, 'lost', 1],
    ]) {
        const b = adBattle(n),
            p = panel(b);
        if (n === 5) b.benefits.rolls = 1;
        const before = JSON.stringify(b);
        p.show(n, b, id);
        if (![3, 5].includes(n)) assert.equal(p.view, 0);
        p.request(k);
        assert(!p.playing);
        assert.equal(JSON.stringify(b), before);
    }
});
test('AD01 无 ID 每日金币和单次免费换组仍可用，余下不显示追加刷新', () => {
    const b = adBattle(3),
        p = panel(b),
        gold = b.inventory.gold;
    p.show(3, b);
    p.request('coins');
    assert.equal(b.inventory.gold, gold + 200);
    assert.deepEqual(b.benefits.counts, { coins: 1 });
    const s = adBattle(5),
        q = panel(s);
    assert.deepEqual(labels(q, s, '', true), ['免费换一组']);
    q.show(5, s);
    q.request('shuffle');
    q.reset();
    assert.equal(s.benefits.rolls, 1);
    assert.equal(s.points, 1);
    assert.deepEqual(labels(q, s, '', true), []);
});
test('AD01 配置可用的端保留六处入口', () => {
    const play = async () => 'cancel';
    const dead = adBattle(1),
        p = panel(dead, play);
    labels(p, dead, '');
    assert.equal(p.view, 1);
    const b = adBattle(3),
        q = panel(b, play);
    assert.deepEqual(labels(q, b, 'gate'), ['每日赠礼　›', '补给箱 ×1', '精灵寻物　›']);
    assert.equal(labels(q, b, 'boost').length, 1);
    const s = adBattle(5);
    s.benefits.rolls = 1;
    assert.deepEqual(labels(panel(s, play), s, '', true), ['刷新选项　›']);
});
