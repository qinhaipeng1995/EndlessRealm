import { Battle } from '../shared/battle.ts';
import { autoGear, createGear } from '../shared/equipment.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { nearbyDrops, spawnDrops } from '../shared/drops.ts';
import assert from 'node:assert/strict';

export function settings(b, key, enabled) {
    const c = { type: 'autoGear', key, enabled, confirmed: true, version: autoGear(b.inventory).version };
    assert.equal(applyPartyAction(b, c), '');
    return c;
}
export function example() {
    const b = new Battle('剑士', 782);
    Object.assign(b, { started: true, level: 23, job: '御剑使', shield: 15000 });
    b.inventory = createGear(true, true);
    b.inventory.items[0].set = 1;
    return b;
}
export function ring(b, extra = {}, offset = 0) {
    const s = b.inventory;
    const id = s.next;
    // 正常走地面生成和编号分配，只对预置掉落指定装备属性。
    const rolls = [.4, 0, .01, .76, 0, 0, 0];
    spawnDrops(b.drops, s, b.level, false, b.player.x + offset, b.player.y, 0, () => rolls.shift());
    const it = nearbyDrops(b.drops, b.player).find(x => x.piece?.id === id);
    assert.ok(it);
    Object.assign(it.piece, extra);
    return it;
}
export function prepare(b, extra = {}, equip = true) {
    const s = b.inventory;
    const p = { ...s.items[0], id: s.next++, set: 0, slot: 6, quality: 0, level: 23, amount: 1, ...extra };
    s.items.push(p);
    if (equip) s.worn[p.slot] = p.id;
    return p;
}
export function scene(mode) {
    const b = example();
    if (mode !== 'fill') prepare(b, { quality: mode === 'upgrade' ? 0 : 2 });
    if (mode === 'salvage') settings(b, 'salvage', true);
    if (mode === 'full') {
        for (let i=0; i<40; i++) prepare(b, {slot: 7, quality: 1}, false);
    }
    if (mode === 'salvage') for (let i = 0; i < 3; i++) ring(b);
    else ring(b, mode === 'fill' ? {} : mode === 'keep' ? {affix:'defense'} : {quality:mode === 'full' ? 5 : 2});
    return b;
}

export function sample() {
    const b = new Battle('剑士', 782);
    Object.assign(b, { started: true, level: 23, job: '御剑使', shield: 5000 });
    const inv = b.inventory;
    inv.stones = 12;
    const add = (slot, quality, extra = {}) => {
        const piece = {
            id: inv.next++, slot, set: 0, quality, level: 15, plus: 0, fail: 0,
            affix: 'attack', amount: 1, enchant: null, ...extra,
        };
        inv.items.push(piece);
        return piece.id;
    };
    for (let i = 0; i < 8; i++)
        inv.worn[i] = add(i, 3, i >= 1 && i <= 4
            ? { armor: i === 2 ? 'leather' : 'light', set: i === 2 ? 1 : 0 }
            : { locked: i === 0 });
    add(2, 5, { armor: 'light', plus: 5 });
    add(4, 5, { armor: 'light', plus: 4 });
    add(1, 0);
    add(2, 0);
    add(0, 1);
    add(4, 2);
    add(2, 1, { locked: true });
    add(3, 0, { fail: 1 });
    add(7, 1, { enchant: 'hp' });
    add(0, 5, { level: 30 });
    add(5, 4, { level: 30 });
    add(6, 3, { plus: 1 });
    return b;
}
