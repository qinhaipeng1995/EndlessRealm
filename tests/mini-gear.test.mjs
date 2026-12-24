import {atCamp,strengthenAtCamp} from './fbFixtures.mjs';
import {requestService,eligible} from '../shared/services.ts';
import {localAction} from '../client/mini/visit.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { createGear, rollLoot } from '../shared/equipment.ts';
import { applyGear } from '../client/mini/gearCommand.ts';
import { GEAR } from '../configs/equipment.ts';

function setup() {
    const b = new Battle();
    b.level = 24;
    b.started = true;
    b.job = '御剑使';
    b.inventory = createGear(true, true);
    b.inventory.gold = 3600;
    b.inventory.stones = 55;
    b.inventory.cards.hp = 1;
    return atCamp(b);
}

test('小游戏强化和附魔按修订号去重，低等级、材料不足均不扣款', () => {
    const b = setup();
    let writes = 0;
    const run = (c) =>
        applyGear(b, c, () => {
            writes++;
            return true;
        });
    const c = { id: 1, action: 'enhance', revision: 0 };
    b.level = 9;
    assert.match(run(c), /营地/);
    const commit=cmd=>localAction(b,cmd,()=>{writes++;return true});
    assert.match(commit(strengthenAtCamp(b)),/10 级/);
    b.level = 24;
    const service=strengthenAtCamp(b);
    assert.equal(commit(service), '');
    assert.match(commit(service), /失效/);
    assert.equal(b.inventory.items[0].plus, 1);
    assert.equal(b.inventory.gold, 3550);
    assert.equal(
        run({ id: 1, action: 'enchant', card: 'attack', revision: 1 }),
        '附魔卡不足',
    );
    b.inventory.stones = 0;
    assert.equal(
        run({ id: 1, action: 'enchant', card: 'hp', revision: 1 }),
        '金币或强化石不足',
    );
    assert.equal(writes, 1);
    assert.equal(b.inventory.cards.hp, 1);
});

test('小游戏保存失败恢复物品、材料、血上限、生命与属性缓存', () => {
    const b = setup();
    b.inventory.items[0].enchant = 'hp';
    b.hp = b.maxHealth;
    const prev = JSON.stringify(b);
    for (const save of [
        () => false,
        () => {
            throw Error('磁盘已满');
        },
    ]) {
        for (const action of ['toggle', 'enhance', 'reroll']) {
            assert.match(
                action==='enhance'?localAction(b,strengthenAtCamp(b),save):applyGear(b, { id: 1, action, revision: 0 }, save),
                /失败/,
            );
            assert.equal(JSON.stringify(b), prev);
            assert.equal(b.hp, b.maxHealth);
        }
    }
    applyGear(b, { id: 1, action: 'toggle', revision: 0 }, () => true);
    assert.equal(b.hp, b.maxHealth);
    assert.equal(b.stats.hp, 0);
});

test('满包禁止卸下，允许同部位替换，锁定物和穿戴物不参与批量分解', () => {
    const b = setup(),
        inv = b.inventory;
    for (let n = 0; n < GEAR.capacity; n++) {
        const p = rollLoot(inv, b.level, false, () => 0);
        p.locked = n === 1;
        inv.items.push(p);
    }
    const run = (id, action) =>
        applyGear(
            b,
            { id, action, revision: b.inventory.revision },
            () => true,
        );
    assert.equal(run(1, 'toggle'), '背包已满');
    assert.equal(run(2, 'toggle'), '已穿戴');
    assert.match(run(0, 'batch'), /营地/);
    assert.equal(localAction(b,requestService(b,{verb:'dismantle',ids:eligible(b).map(p=>p.id)}),()=>true),'');
    assert.deepEqual(
        b.inventory.items.map((p) => p.id),
        [1, 2, 3],
    );
    assert.equal(b.inventory.worn[0], 2);
});
