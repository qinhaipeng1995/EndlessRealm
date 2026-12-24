import assert from 'node:assert/strict';
import test from 'node:test';
import { campMail } from '../client/campMail.ts';
import { Battle } from '../shared/battle.ts';
import {
    balance,
    commitGift,
    deposit,
    reason,
    requestGift,
    checkBenefits,
    livingBoss,
    legalCards,
    dayKey,
    syncAdTime,
} from '../shared/incentives.ts';
import { AD } from '../configs/incentives.ts';
import { recover } from '../shared/lost.ts';
import { createParty, addMember, tickParty } from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { platformVideo } from '../client/rewardVideo.ts';
import { MiniSave, loadCharacters } from '../client/mini/save.ts';
import { scene } from './fbScenes.mjs';
import { adBattle } from './ad01-scenes.mjs';
const grant = (b, k, id = 0, day = dayKey(), peer, save = () => true) =>
    commitGift(b, k, requestGift(b, k, id, day), peer, save, id, day);
const api = () => {
    const map = new Map();
    return { getStorageSync: (k) => map.get(k), setStorageSync: (k, v) => map.set(k, v) };
};
function reload(b, platform = 'wx') {
    const s = new MiniSave(api(), platform);
    s.load();
    assert(s.save(b, true));
    const r = s.load();
    assert(s.restored);
    return r;
}
test('AD01-01 仅首领倒地，满血 + 5 秒，续战同一首领不能再次领取', () => {
    const b = adBattle(1),
        e = livingBoss(b);
    const saved = { ...b.player };
    assert.equal(grant(b, 'revive'), '');
    assert.deepEqual(
        [b.hp, b.shield, b.player, livingBoss(b).hp],
        [b.maxHealth, 5000, saved, e.hp],
    );
    const next = reload(b);
    next.hp = 0;
    assert.match(reason(next, 'revive'), /本场/);
    assert(next.revive());
    assert.equal(next.shield, 8000);
    next.hp = 0;
    assert.match(reason(next, 'revive'), /本场/);
    const normal = scene('death');
    assert(reason(normal, 'revive'));
    assert.equal(balance(normal).shared, 8);
});
test('AD01-01 复活不带回遗失箱，离开拾取范围再回来可免费拾取', () => {
    const b = adBattle(1),
        stones = b.inventory.stones;
    b.lost.chests = [{ id: 1, ...b.player, items: [], stones: 4 }];
    b.lost.next = 2;
    assert.equal(grant(b, 'revive'), '');
    const a = reload(b);
    recover(a.lost, a.inventory, a.player);
    assert.equal(a.lost.chests.length, 1);
    recover(a.lost, a.inventory, { x: 0, y: 0 });
    recover(a.lost, a.inventory, a.player);
    assert.deepEqual([a.lost.chests.length, a.inventory.stones], [0, stones + 4]);
});
test('AD01-01 不同首领每日三次，不能消耗共享次数绕开', () => {
    const b = adBattle(1);
    for (let i = 0; i < 3; i++) {
        b.enemies = adBattle(1).enemies;
        b.hp = 0;
        assert.equal(grant(b, 'revive'), '');
    }
    b.enemies = adBattle(1).enemies;
    b.hp = 0;
    assert(grant(b, 'revive'));
    assert.equal(balance(b).shared, 5);
});
test('AD01-02 真实首领结算保留地图与精灵，补给仅在营地领取一次，无装备', () => {
    const b = adBattle(1),
        e = livingBoss(b);
    b.hp = b.maxHealth;
    b.rewardAt(e, b.player);
    const [box] = b.benefits.boxes;
    assert.equal(box.wave, 5);
    assert(!deposit(b, box));
    assert(reason(b, 'box'));
    b.player = scene().player;
    const { gold, stones, items } = b.inventory,
        loot = JSON.stringify([b.drops, b.world.spirit]);
    assert.equal(grant(b, 'box'), '');
    assert.deepEqual(
        [b.inventory.gold, b.inventory.stones, b.inventory.items],
        [gold + 200, stones + 3, items],
    );
    assert.equal(JSON.stringify([b.drops, b.world.spirit]), loot);
    assert(grant(b, 'box'));
    assert(!deposit(b, box));
});
test('AD01-02 每天最多寄存和领取五箱，过日失效，不补发', () => {
    const b = scene(),
        day = dayKey();
    for (let i = 0; i < 6; i++)
        assert.equal(deposit(b, { key: String(i), wave: 5, kind: 'king' }), i < 5);
    assert(reason(b, 'box', undefined, 0, day + 1));
    for (let i = 0; i < 5; i++) assert.equal(grant(b, 'box'), '');
    assert(!deposit(b, { key: 'another', wave: 5, kind: 'king' }));
    assert.equal(balance(b).shared, 3);
    assert(deposit(b, { key: 'another', wave: 5, kind: 'king' }, day + 1));
    assert.equal(balance(b, undefined, day + 1).shared, 8);
});
test('AD01-03 任意顺序的三份各一次，免费金币不占次数', () => {
    const b = scene();
    for (const k of ['essence', 'coins', 'grip', 'crystal']) {
        assert.equal(grant(b, k), '');
        assert(grant(b, k));
    }
    const s = b.inventory;
    assert.deepEqual(
        [s.gold, s.stones, s.workshop.supply[0], s.workshop.essence, balance(b).shared],
        [1880, 17, 11, 9, 5],
    );
    assert.equal(reload(b).inventory.gold, 1880);
});
test('AD01-04 10 级开放，两次各 3，不强化、不消耗金币、不改装备', () => {
    const b = scene(),
        { gold, items } = b.inventory;
    b.level = 9;
    assert(grant(b, 'forge'));
    b.level = 10;
    assert.equal(grant(b, 'forge'), '');
    assert.equal(grant(b, 'forge'), '');
    assert(grant(b, 'forge'));
    assert.deepEqual(
        [b.inventory.gold, b.inventory.items, b.inventory.workshop.essence],
        [gold, items, 12],
    );
});
test('AD01-05 免费先行，合法三张有变动，重开不重置，选择才扣点', () => {
    let b = adBattle(5);
    b.extras[3] = 6;
    b.extras[4] = 8;
    assert(grant(b, 'roll'));
    for (const k of ['shuffle', 'roll', 'roll']) {
        const prev = b.offers;
        assert.equal(grant(b, k), '');
        const draft = b.offers;
        assert.equal(new Set(draft).size, 3);
        assert(draft.some((i) => !prev.includes(i)));
        assert(draft.every((i) => legalCards(b).includes(i)));
        b = reload(b, 'tt');
        assert.deepEqual(b.offers, draft);
        assert.equal(b.points, 1);
    }
    assert(grant(b, 'roll', 0, dayKey() + 1));
    assert(grant(b, 'shuffle'));
    assert.equal(balance(b).shared, 6);
    b.learn(b.offers[0]);
    assert.equal(b.points, 0);
    assert(!b.benefits.draft);
    const early = adBattle(5);
    early.level = 4;
    assert(grant(early, 'shuffle'));
});
test('AD01-06 整箱原物、导航与原箱同步结算，重复请求失败', () => {
    const b = adBattle(6),
        c = b.lost.chests[0],
        s = b.inventory;
    b.world.waypoint = { x: c.x, y: c.y };
    assert.equal(grant(b, 'lost', 1), '');
    assert(!b.world.waypoint);
    assert.deepEqual(b.inventory.items, [...s.items, ...c.items]);
    assert.equal(b.inventory.stones, s.stones + c.stones);
    assert.equal(reload(b).lost.chests.length, 0);
    assert(grant(b, 'lost', 1));
});
test('AD01-06 空间不足、箱子变化、自行取回均不消耗广告次数', () => {
    const b = scene('full'),
        c = adBattle(6).lost.chests[0];
    b.lost.chests = [c];
    assert.match(grant(b, 'lost', 1), /背包/);
    const a = adBattle(6),
        id = requestGift(a, 'lost', 1);
    a.lost.chests[0].stones--;
    assert(commitGift(a, 'lost', id, undefined, () => true, 1));
    recover(a.lost, a.inventory, c);
    assert(grant(a, 'lost', 1));
    assert.equal(balance(a).shared, 8);
});
test('AD01 六处存储失败或异常时，状态和机会完整回滚', () => {
    for (const [i, k] of ['revive', 'box', 'crystal', 'forge', 'shuffle', 'lost'].entries()) {
        const b = adBattle(i + 1),
            before = JSON.stringify(b);
        for (const write of [
            () => false,
            () => {
                throw Error('磁盘满');
            },
        ]) {
            assert.match(grant(b, k, k === 'lost' ? 1 : 0, dayKey(), undefined, write), /保存失败/);
            assert.equal(JSON.stringify(b), before);
        }
    }
});
test('AD01 同平台双职业共享八次，另一平台独立，免费金币仍可领', () => {
    const host = api(),
        { slots } = loadCharacters(host, 'wx');
    const a = scene(),
        b = scene();
    for (let i = 0; i < 3; i++) deposit(a, { key: 'a' + i, wave: 5, kind: 'king' });
    for (const k of ['forge', 'forge', 'box', 'box', 'box', 'crystal', 'grip', 'essence'])
        assert.equal(grant(a, k), '');
    assert(slots.剑士.store.save(a, true));
    const other = slots.剑士.store.daily();
    assert.equal(balance(b, other).shared, 0);
    assert.match(reason(b, 'forge', other), /共享/);
    assert.equal(grant(b, 'coins', 0, dayKey(), other), '');
    assert.equal(balance(b, other, dayKey() + 1).shared, 8);
    assert.equal(balance(b, loadCharacters(host, 'tt').slots.剑士.store.daily()).shared, 8);
});
test('AD01 拒绝旧回调、重复回调、跨日、时间倒退与其他职业的过期请求', () => {
    const b = scene(),
        stamp = requestGift(b, 'forge'),
        day = dayKey();
    const submit = (d) => commitGift(b, 'forge', stamp, undefined, () => true, 0, d);
    assert(submit(day + 1));
    assert.equal(submit(day), '');
    assert(submit(day));
    assert(grant(b, 'forge', 0, day - 1));
    assert.equal(balance(b).shared, 7);
    const edge = Date.UTC(2026, 10, 4, 16);
    syncAdTime(edge - 10000);
    const prev = dayKey();
    syncAdTime(edge + 10000);
    assert.equal(dayKey(), prev + 1);
    syncAdTime(Date.now());
});
test('AD01 联机房间与救援状态禁用全部入口和自造指令', () => {
    const p = createParty(793);
    const members = ['剑士', '法师', '剑士', '法师'].map((x, i) => addMember(p, i + 1, x));
    tickParty(p, 50, {});
    for (const b of members) {
        for (const k in AD.limit) assert(reason(b, k));
        assert(applyPartyAction(b, { type: 'grant', kind: 'forge' }));
        assert.equal(b.benefits.serial, 0);
    }
});
test('AD01 离房后只有个人开箱资格到账，不复制联机装备或货币，重连、切角色、过日不重复', () => {
    const host = api(),
        inbox = (pf) => campMail(pf, host.getStorageSync, host.setStorageSync);
    const wx = inbox('wx'),
        online = adBattle(2),
        b = scene();
    const before = JSON.stringify(b.inventory);
    wx.observe(online);
    wx.observe(online);
    assert.equal(wx.deliver(new Battle('法师')), 0);
    assert.equal(inbox('tt').deliver(b), 0);
    assert.equal(wx.deliver(b), 1);
    assert.equal(JSON.stringify(b.inventory), before);
    assert.equal(grant(b, 'box'), '');
    const resumed = reload(b);
    assert.equal(inbox('wx').deliver(resumed), 0);
    assert.equal(balance(resumed).boxes.length, 0);
    syncAdTime(Date.now() + 86400000);
    try {
        assert.equal(inbox('wx').deliver(new Battle('剑士')), 0);
    } finally {
        syncAdTime(Date.now());
    }
});
test('AD01 同职业过期副本不能覆盖已确认的奖励', () => {
    const host = api(),
        s1 = new MiniSave(host, 'wx'),
        s2 = new MiniSave(host, 'wx');
    s1.load();
    s2.load();
    const a = scene(),
        b = scene();
    assert.equal(
        grant(a, 'forge', 0, dayKey(), undefined, (c) => s1.save(c, true)),
        '',
    );
    assert.match(
        grant(b, 'forge', 0, dayKey(), undefined, (c) => s2.save(c, true)),
        /保存失败/,
    );
    assert.equal(balance(b).shared, 8);
    assert.equal(balance(s2.load()).shared, 7);
});
test('AD01 另一角色的日计数损坏时禁领，面板仍可显示', () => {
    const b = scene();
    for (const counts of [
        null,
        { box: 6 },
        { forge: -1 },
        { unknown: 1 },
        { revive: 3, box: 5, lost: 1 },
    ]) {
        const peer = { day: dayKey(), counts };
        assert.doesNotThrow(() => balance(b, peer));
        assert.match(reason(b, 'grip', peer), /存档/);
    }
});
test('AD01 新旧档共存，拒绝损坏的计数与重复箱号', () => {
    const b = adBattle(2);
    delete b.benefits;
    assert.equal(reload(b).benefits.serial, 0);
    b.benefits = new Battle().benefits;
    b.benefits.rolls = 99;
    assert.throws(() => checkBenefits(b));
    b.benefits = adBattle(2).benefits;
    b.benefits.boxes.push(b.benefits.boxes[0]);
    assert.throws(() => checkBenefits(b));
});
for (const [end, expected] of [
    [true, 'complete'],
    [false, 'cancel'],
    [undefined, 'cancel'],
    ['error', 'error'],
]) {
    test('AD01 激励视频关闭 ' + end + '，只受理本次一次回调', async () => {
        let close,
            error,
            destroy = 0,
            called = 0;
        const play = platformVideo(
            {
                createRewardedVideoAd({ adUnitId }) {
                    assert.equal(adUnitId, 'trial');
                    return {
                        onClose: (f) => (close = f),
                        onError: (f) => (error = f),
                        load: async () => {},
                        show: async () => {
                            called++;
                        },
                        destroy: () => destroy++,
                    };
                },
            },
            'trial',
        );
        const pending = play();
        assert.equal(await play(), 'error');
        assert.equal(called, 1);
        if (end === 'error') error();
        else close(end === undefined ? undefined : { isEnded: end });
        close({ isEnded: true });
        error();
        assert.equal(await pending, expected);
        assert.equal(destroy, 1);
    });
}
test('AD01 缺广告位、库存不足和播放失败不计成功', async () => {
    assert.equal(await platformVideo({}, '')(), 'error');
    for (const op of ['load', 'show']) {
        const play = platformVideo(
            {
                createRewardedVideoAd: () => ({
                    onClose() {},
                    onError() {},
                    load() {},
                    show() {},
                    [op]: async () => {
                        throw Error('不可用');
                    },
                }),
            },
            'id',
        );
        assert.equal(await play(), 'error');
    }
});
