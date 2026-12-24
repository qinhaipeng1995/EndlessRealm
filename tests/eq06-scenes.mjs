import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { awardGear, createGear } from '../shared/equipment.ts';
import { spawnDrops, bossDrops, nearbyDrops } from '../shared/drops.ts';

export function preview(left, full = false) {
    const b = new Battle('剑士', 2026);
    b.started = true;
    b.level = 12;
    b.enemies = [];
    b.waves.phase = 'rest';
    b.waves.left = 30000;
    b.shield = full ? 5000 : 0;
    b.inventory = createGear(true, true);
    b.inventory.auto = { version:2, wear:0, salvage:0 };
    if (full) for (let i = 0; i < 40; i++) awardGear(b.inventory,12,true,()=>0);
    const rolls = [0,0,0.55,0,0,0];
    const r = spawnDrops(b.drops,b.inventory,12,true,81,360,0,()=>rolls.shift(),'king');
    const d = bossDrops(b.drops).get(r.pieceId);
    d.expiresAt = left;
    if (full) {
        spawnDrops(b.drops,b.inventory,12,true,201,345,0,()=>0);
        for (const it of nearbyDrops(b.drops,b.player)) it.expiresAt = left;
    }
    return b;
}

export async function expiryPreview({p,boot,tap,step,fire,saved,screenshot,platform}) {
    const start = async (left,full = false) => {
        const battle = preview(left,full);
        await boot(JSON.stringify({version:1,platform,battle}));
        await tap(195,412);
        await step(6);
    };
    const has = async part => {
        const labels = await p.evaluate(()=>window.labels.slice(-90));
        assert.ok(labels.some(label=>String(label).includes(part)),part+' '+labels.slice(-25).join('/'));
    };
    await start(90000);
    await screenshot('eq06_field');
    await start(12000);
    await has('12 秒');
    await screenshot('eq06_amber');
    await tap(53,112);
    await step(2);
    await fire('TouchEnd',53,112);
    await tap(182,382);
    await fire('TouchEnd',182,382);
    await step(3);
    await has('剩 12 秒');
    await screenshot('eq06_map');
    await tap(267,632);
    await step(2);
    const goal = (await saved()).world.waypoint;
    assert.equal(goal.pieceId,2);
    await start(5000,true);
    await screenshot('eq06_full');
    await has('背包已满');
    await has('5 秒');
    await start(250,true);
    await step(20);
    await screenshot('eq06_end');
    await fire('Hide');
    const after = await saved();
    assert.equal(nearbyDrops(after.drops,after.player).filter(d=>d.piece).length,0);
    assert.equal(after.inventory.items.length,41);
    console.log(platform,'EQ06 field, 12s, 5s, full bag, map navigation, expiry passed');
}
