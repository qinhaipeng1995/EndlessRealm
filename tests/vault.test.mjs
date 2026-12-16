import test from 'node:test';
import assert from 'node:assert/strict';
import { GEAR } from '../configs/equipment.ts';
import { Battle } from '../shared/battle.ts';
import { spawnFirstSword } from '../shared/drops.ts';
import { createGear, restoreGear, rollLoot } from '../shared/equipment.ts';
import {
    applyVault,
    depositIssue,
    emptyVault,
    restoreVault,
    VAULT_CAPACITY,
    vaultPreview,
} from '../shared/vault.ts';

function adventurer() {
    const b = new Battle();
    b.inventory = createGear(true, true);
    return b;
}
function add(b, uid) {
    const p = rollLoot(b.inventory, 8, true, () => 0.2);
    if (uid) p.uid = uid;
    b.inventory.items.push(p);
    return p;
}
const command = (v, p, type = 'deposit') => ({
    type,
    id: p.id,
    revision: v.revision,
    preview: vaultPreview(p),
});
function reject(b, v, cmd, reason = /./) {
    const snapshot = () => JSON.stringify([b.inventory, b.checkpoint, v]);
    const before = snapshot();
    assert.match(applyVault(b, v, cmd), reason);
    assert.equal(snapshot(), before);
}
test('同号物品跨角色存取、更换局部编号，保留原始身份和养成数据', () => {
    const a = adventurer(),
        b = adventurer(),
        v = emptyVault();
    const one = Object.assign(add(a, 'A'), {
        locked: true,
        plus: 8,
        fail: 2,
        enchant: 'hp',
    });
    const two = add(b, 'B');
    assert.equal(one.id, two.id);
    assert.equal(applyVault(a, v, command(v, one)), '');
    assert.equal(applyVault(b, v, command(v, two)), '');
    assert.deepEqual(
        v.items.map((p) => p.id),
        [2, 3],
    );
    assert.deepEqual(restoreVault(JSON.parse(JSON.stringify(v))), v);
    const next = b.inventory.next;
    const pick = command(v, v.items[0], 'withdraw');
    assert.equal(applyVault(b, v, pick), '');
    assert.deepEqual(b.inventory.items.at(-1), { ...one, id: next });
    assert.equal(b.inventory.next, next + 1);
    reject(b, v, pick);
    assert.equal(applyVault(b, v, command(v, b.inventory.items.at(-1))), '');
    assert.deepEqual(
        v.items.map((p) => p.id),
        [3, 2],
    );
    assert.equal(v.revision, 4);
    reject(b, v, pick);
});
test('老档装备不要求 uid，新角色提前取出也不吞掉首件奖励', () => {
    const a = adventurer(),
        b = new Battle(),
        v = restoreVault(undefined);
    assert.equal(applyVault(a, v, command(v, add(a))), '');
    assert.equal(applyVault(b, v, command(v, v.items[0], 'withdraw')), '');
    b.inventory = restoreGear(JSON.parse(JSON.stringify(b.inventory)));
    assert.equal(b.inventory.items[0].id, 2);
    spawnFirstSword(b.drops, b.inventory, 0, 0);
    spawnFirstSword(b.drops, b.inventory, 0, 0);
    assert.equal(b.drops.next, 2);
    assert.equal(b.drops.cells['0,0'][1].piece.id, 1);
    assert.equal(add(b).id, 3);
});
test('初始、已穿戴、濒死与过期预览不执行，重复请求不重复扣除', () => {
    const a = adventurer(),
        v = emptyVault();
    a.inventory.worn[0] = 0;
    reject(a, v, command(v, a.inventory.items[0]), /初始/);
    const p = add(a, 'A');
    const req = command(v, p);
    a.inventory.worn[p.slot] = p.id;
    assert.match(depositIssue(a, p), /卸下/);
    reject(a, v, req, /卸下/);
    a.inventory.worn[p.slot] = 0;
    a.downMs = 100;
    reject(a, v, req);
    a.downMs = 0;
    for (const bad of [
        null,
        1,
        {},
        [],
        { ...req, id: '2' },
        { ...req, type: 'other' },
        { ...req, revision: -1 },
        { ...req, preview: '' },
    ])
        reject(a, v, bad);
    p.locked = true;
    reject(a, v, req);
    const final = command(v, p);
    assert.equal(applyVault(a, v, final), '');
    reject(a, v, final);
    const take = command(v, v.items[0], 'withdraw');
    v.items[0].plus++;
    reject(a, v, take);
    a.hp = 0;
    reject(a, v, command(v, v.items[0], 'withdraw'));
});
test('背包与仓库分别满载时都保持原样', () => {
    const a = adventurer(),
        v = emptyVault();
    for (let i = 0; i < VAULT_CAPACITY; i++) {
        assert.equal(applyVault(a, v, command(v, add(a, 'v' + i))), '');
    }
    assert.equal(restoreVault(v).items.length, VAULT_CAPACITY);
    for (let i = 0; i < GEAR.capacity; i++) add(a, 'b' + i);
    reject(a, v, command(v, a.inventory.items.at(-1)), /仓库已满/);
    reject(a, v, command(v, v.items[0], 'withdraw'), /背包已满/);
});
test('存档异常、身份重复、编号越界均拒绝，保持原记录', () => {
    const a = adventurer(),
        v = emptyVault();
    assert.equal(applyVault(a, v, command(v, add(a, 'A'))), '');
    const p = add(a, 'A');
    reject(a, v, command(v, p));
    reject(a, v, command(v, v.items[0], 'withdraw'));
    p.uid = 'B';
    const duplicate = add(a, 'B');
    assert.throws(() => restoreGear(a.inventory));
    duplicate.uid = '';
    assert.throws(() => restoreGear(a.inventory));
    duplicate.uid = 'C';
    assert.throws(() =>
        restoreVault({ ...v, items: [v.items[0], { ...v.items[0], id: 3 }] }),
    );
    assert.throws(() =>
        restoreVault({ ...v, items: [{ ...v.items[0], id: 1 }] }),
    );
    assert.throws(() =>
        restoreVault({ ...v, items: [...v.items, ...v.items] }),
    );
    a.inventory.next = Number.MAX_SAFE_INTEGER;
    reject(a, v, command(v, v.items[0], 'withdraw'));
    v.revision = Number.MAX_SAFE_INTEGER;
    reject(a, v, command(v, p));
});
test('单件装备连续跨角色转移 100 次，稳定身份永远只有一个持有者', () => {
    const a = adventurer(),
        b = adventurer(),
        v = emptyVault();
    add(a, 'gem');
    for (let i = 0; i < 100; i++) {
        const [src, dst] = i % 2 ? [b, a] : [a, b];
        assert.equal(
            applyVault(src, v, command(v, src.inventory.items.at(-1))),
            '',
        );
        assert.equal(
            applyVault(dst, v, command(v, v.items[0], 'withdraw')),
            '',
        );
        assert.equal(
            [a, b]
                .flatMap((c) => c.inventory.items)
                .filter((p) => p.uid === 'gem').length,
            1,
        );
        assert.equal(v.items.length, 0);
    }
    assert.equal(v.revision, 200);
});
