import { Battle } from './battle.ts';
import { SKILLS } from '../configs/skills.ts';
import { GEAR } from '../configs/equipment.ts';
import { AD } from '../configs/incentives.ts';
import { nearbyCamp } from './camps.ts';
import { linkedFront, playerFront } from './fronts.ts';
import { bagSize } from './equipment.ts';
import { counter, verifyShop } from './workshop.ts';

import type { Enemy } from './waves.ts';

// 日计数随资产写在同一职业槽；另一职业的用量只读相加，绝不复制资产。
export type Grant = keyof typeof AD.limit;
export type Box = { key: string; wave: number; kind: string };
export type Daily = { day: number; counts: Partial<Record<Grant, number>> };
export type Benefits = Daily & {
    version: 1;
    serial: number;
    rolls: number;
    boxes: Box[];
    issued: string[];
    draft?: { spent: number; cards: number[] };
};
export const newBenefits = (): Benefits => ({
    version: 1,
    serial: 0,
    day: 0,
    counts: {},
    rolls: 0,
    boxes: [],
    issued: [],
});
let drift = 0;
export function syncAdTime(time: number) {
    if (Number.isSafeInteger(time) && time > 0) drift = time - Date.now();
}
export const dayKey = () => Math.floor((Date.now() + drift + AD.utcOffset) / 86400000);
const nat = (v: number) => Number.isSafeInteger(v) && v >= 0;
export const free = (k: Grant) => k === 'coins' || k === 'shuffle';
const grants = Object.keys(AD.limit) as Grant[];
function validDaily(p: Daily) {
    if (!p || !nat(p.day) || !p.counts || typeof p.counts !== 'object' || Array.isArray(p.counts))
        return false;
    let paid = 0;
    for (const [name, v] of Object.entries(p.counts)) {
        const k = name as Grant;
        if (
            !grants.includes(k) ||
            !nat(v) ||
            v > (k === 'roll' || k === 'shuffle' ? Number.MAX_SAFE_INTEGER : AD.limit[k])
        )
            return false;
        if (!free(k)) paid += v;
    }
    return paid <= AD.shared;
}
function count(d: Daily | undefined, k: Grant, day: number) {
    const value = d?.day === day ? (d.counts?.[k] ?? 0) : 0;
    return nat(value) ? value : 0;
}
export function balance(b: Battle, peer?: Daily, day = dayKey()) {
    const own = b.benefits;
    const used = (k: Grant) => count(own, k, day) + count(peer, k, day);
    const total = grants.reduce((n, k) => (free(k) ? n : n + used(k)), 0);
    const left = (k: Grant) =>
        Math.max(
            0,
            AD.limit[k] -
                (k === 'roll'
                    ? Math.max(0, own.rolls - 1)
                    : k === 'shuffle'
                      ? Math.min(1, own.rolls)
                      : used(k)),
        );
    return {
        left,
        shared: Math.max(0, AD.shared - total),
        day,
        boxes: own.day === day ? own.boxes : [],
    };
}
export function legalCards(b: Battle) {
    return SKILLS.cards
        .map((_, i) => i)
        .filter(
            (i) =>
                (i < 3 || b.level >= SKILLS.unlock) &&
                !(i === 6 && b.extras[3] >= 6) &&
                !(i === 7 && b.extras[4] >= 8),
        );
}
export function checkBenefits(b: Battle) {
    const p = b.benefits;
    const ok =
        p?.version === 1 &&
        validDaily(p) &&
        nat(p.serial) &&
        nat(p.rolls) &&
        p.rolls <= AD.limit.roll + 1 &&
        Array.isArray(p.issued) &&
        p.issued.length <= AD.limit.box &&
        p.issued.every((s) => typeof s === 'string') &&
        Array.isArray(p.boxes) &&
        p.boxes.length <= p.issued.length &&
        new Set(p.boxes.map((q) => q.key)).size === p.boxes.length &&
        p.boxes.every(
            (q) => q && p.issued.includes(q.key) && nat(q.wave) && typeof q.kind === 'string',
        );
    if (!ok) throw Error('补给记录异常');
    const v = p.draft;
    if (
        v &&
        (!Array.isArray(v.cards) ||
            v.cards.length !== 3 ||
            new Set(v.cards).size !== 3 ||
            v.spent !== b.level - b.points ||
            v.cards.some((i) => !legalCards(b).includes(i)))
    )
        throw Error('选卡记录异常');
}
function renew(p: Benefits, day: number) {
    if (day > p.day) Object.assign(p, { day, counts: {}, boxes: [], issued: [] });
}
export function deposit(b: Battle, box: Box, day = dayKey()) {
    const p = b.benefits;
    renew(p, day);
    if (day !== p.day || p.issued.length >= AD.limit.box || p.issued.includes(box.key))
        return false;
    p.issued.push(box.key);
    p.boxes.push(box);
    return true;
}
export function bossGift(b: Battle, e: Enemy) {
    const id = [b.world.seed, b.front || playerFront(b.player), b.wave, e.id].join('/');
    deposit(b, { key: id, wave: b.wave, kind: e.kind || 'king' });
}
export const livingBoss = (b: Battle) =>
    b.waves.phase === 'boss' ? b.enemies.find((e) => e.boss && e.hp > 0) : undefined;
export function reason(b: Battle, k: Grant, other?: Daily, id = 0, day = dayKey()) {
    if (linkedFront(b) || b.downMs > 0 || !Object.hasOwn(AD.limit, k)) return '当前无法使用';
    if (other !== undefined && !validDaily(other)) return '请先检查另一职业存档';
    const q = balance(b, other, day);
    if (b.benefits.day > day || (other?.day ?? 0) > day) return '请校准时间后再试';
    if (!free(k) && !q.shared) return '今日共享次数已用完';
    if (!q.left(k)) return k === 'roll' ? '本段刷新已用完' : '本项次数已用完';
    if (k === 'revive') {
        const e = livingBoss(b);
        return b.hp || !e ? '当前无需复活' : e.adRevived ? '本场复活已使用' : '';
    }
    if (!b.hp) return '请先复活';
    if (k === 'roll' || k === 'shuffle') {
        if (!b.points || legalCards(b).length <= 3) return '没有可换的新技能';
        return k === 'roll' && !b.benefits.rolls ? '请先免费刷新' : '';
    }
    if (!nearbyCamp(b)) return '请先回到营地';
    if (k === 'box' && !q.boxes.length) return '暂无待领补给';
    if (k === 'forge' && b.level < GEAR.unlock.enhance) return '10 级开放';
    if (k === 'lost') {
        const c = b.lost.chests.find((c) => c.id === id);
        if (!c) return '遗失箱已变化';
        if (bagSize(b.inventory) + c.items.length > GEAR.capacity) return '请先整理背包';
    }
    return '';
}
export function requestGift(b: Battle, k: Grant, id = 0, day = dayKey()) {
    const e = livingBoss(b);
    return JSON.stringify([
        k,
        id,
        day,
        b.world.seed,
        b.job,
        b.front,
        b.wave,
        b.benefits.serial,
        b.inventory.revision,
        k === 'box'
            ? b.benefits.boxes[0]?.key
            : k === 'lost'
              ? b.lost.chests.find((c) => c.id === id)
              : k === 'revive'
                ? [e?.id, b.player, b.timer]
                : k === 'roll' || k === 'shuffle'
                  ? [b.level - b.points, b.offers]
                  : 0,
    ]);
}
// 只在提交副本上改动。失败、跨日、重复完成和已过期的操作均保留原档。
export function commitGift(
    b: Battle,
    k: Grant,
    stamp: string,
    peer: Daily | undefined,
    write: (copy: Battle) => boolean,
    id = 0,
    day = dayKey(),
) {
    const issue = reason(b, k, peer, id, day);
    if (issue) return issue;
    if (stamp !== requestGift(b, k, id, day)) return '状态已变化，请重试';
    const next = Object.assign(new Battle(), b);
    const p = (next.benefits = structuredClone(b.benefits));
    renew(p, day);
    p.serial++;
    p.counts[k] = (p.counts[k] ?? 0) + 1;
    if (k === 'roll' || k === 'shuffle') {
        const old = b.offers;
        const list = legalCards(b);
        const pick = (pool: number[]) => pool[Math.floor(Math.random() * pool.length)];
        const cards = [pick(list.filter((i) => !old.includes(i)))];
        while (cards.length < 3) cards.push(pick(list.filter((i) => !cards.includes(i))));
        p.rolls++;
        p.draft = { spent: b.level - b.points, cards };
    } else if (k === 'revive') {
        next.enemies = structuredClone(b.enemies);
        next.lost = structuredClone(b.lost);
        next.journal = { ...b.journal };
        next.reviveHere();
    } else {
        const s = (next.inventory = structuredClone(b.inventory));
        if (k === 'coins' || k === 'box') s.gold += k === 'box' ? AD.gold : AD.dailyGold;
        if (k === 'crystal' || k === 'box') s.stones += k === 'box' ? AD.stones : AD.crystals;
        if (k === 'box') p.boxes.shift();
        if (k === 'forge' || k === 'essence' || k === 'grip') {
            const shop = counter(s);
            if (k === 'grip') shop.supply[0] += AD.grips;
            else shop.essence += AD.essence;
            shop.serial++;
            verifyShop(shop);
        }
        if (k === 'lost') {
            next.lost = structuredClone(b.lost);
            const idx = next.lost.chests.findIndex((q) => q.id === id);
            const c = next.lost.chests.splice(idx, 1)[0];
            s.items.push(...c.items);
            s.stones += c.stones;
            const w = b.world.waypoint;
            if (w && w.x === c.x && w.y === c.y) next.world = { ...b.world, waypoint: undefined };
        }
        if (!nat(s.gold) || !nat(s.stones)) return '余额异常';
        s.revision++;
    }
    next.checkpoint++;
    try {
        if (!write(next)) return '保存失败，未扣次数';
    } catch {
        return '保存失败，未扣次数';
    }
    if (k === 'revive') b.clearCast();
    Object.assign(b, next);
    return '';
}
