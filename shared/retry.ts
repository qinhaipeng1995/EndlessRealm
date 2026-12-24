import type { Battle } from './battle.ts';
import { WAVES } from '../configs/waves.ts';
import { linkedFront } from './fronts.ts';
import { createWaves } from './waves.ts';

// retries 记录本波先前成功提交的重打次数。停在倒地界面和重复读档都不累计。
export function retreatTo(b: Battle) {
    if (b.hp || b.downMs || linkedFront(b) || b.waves.phase !== 'fight' ||
        b.wave % WAVES.bossEvery === 0 || !Number.isSafeInteger(b.waves.retries) ||
        (b.waves.retries ?? 0) < 1) return;
    const first = b.wave - b.wave % WAVES.bossEvery + 1;
    const target = Math.max(first, b.wave - 2);
    if (target < b.wave) return target;
}

// 在 relocated 封存原战区之前调用。地图机关与掉落并不随怪潮回滚。
export function retryFront(b: Battle, retreat?: number) {
    if (linkedFront(b)) return retreat === undefined;
    if (retreat !== undefined && retreat !== retreatTo(b)) return false;
    const old = b.waves;
    const boss = old.phase === 'boss' ? b.enemies.find(e => e.boss && e.hp > 0) : undefined;
    const next = createWaves();
    next.zone = old.zone;
    next.pressure = old.pressure;
    next.serial = old.serial;
    next.bottleId = old.bottleId;
    next.ground = old.ground;
    next.renewal = old.renewal;
    b.enemies = [];
    if (boss) {
        // 只撤销未结算的攻势，不能治疗首领、重置狂暴或再次发奖。
        const keep = { ...boss };
        delete keep.warning;
        delete keep.swing;
        delete keep.strike;
        delete keep.cast;
        delete keep.bottle;
        delete keep.followUp;
        delete keep.aimWait;
        delete keep.via;
        delete keep.wounds;
        delete keep.cuts;
        b.enemies.push(keep);
        next.phase = 'boss';
        next.left = 0;
    } else if (old.phase !== 'fight' || b.wave % WAVES.bossEvery === 0) {
        next.phase = 'rest';
        next.left = old.phase === 'rest' ? old.left : WAVES.restMs;
    } else {
        if (retreat !== undefined) b.wave = retreat;
        else next.retries = Math.min(999, (Number.isSafeInteger(old.retries) && old.retries! > 0 ? old.retries! : 0) + 1);
        // 首批要等玩家实际回到该战区的野外才生成。
        next.restart = true;
    }
    next.wave = b.wave;
    b.waves = next;
    return true;
}
