import { scene } from './fbScenes.mjs';
import { safeSite } from '../shared/hazards.ts';
import { createWorld, explore, centerOf, regionAt } from '../shared/world.ts';
import { playerOpen } from '../shared/navigation.ts';
import { frontKey } from '../shared/fronts.ts';
import { counter } from '../shared/workshop.ts';
import { wearFor } from '../shared/upkeep.ts';
export const themes = {
    spike: ['暗尖刺', '右移约半秒，出现亮孔后撤或停留。'],
    ice: ['暗薄冰', '踩出裂纹，比较离开和留在冰上的移速。'],
    rock: ['暗落石', '踏入圆影后及时离开，观察石头落点。'],
    vent: ['火柱', '等喷发结束再穿过，注意下一轮预警。'],
    lava: ['岩浆', '走上岩浆，再走开查看生命变化。'],
    mud: ['沼泽', '横穿绿色泥潭，对比进出时的移速。'],
    plate: ['明尖刺', '观察第二轮预警与第一次之间的间隔。'],
    care: ['原件修理', '进营地找锻造师，在配方册标题下点武器保养。'],
    fairy: ['精灵重铸', '选精灵服务、功能、修理，重铸后手动换回。'],
    poor: ['材料不足', '进营地找锻造师，查看重铸差额。'],
    limit: ['第 51 点', '在交战中触发停用，打开背包查看原件。'],
    low: ['低耐久', '在交战中降至 20，查看保养提醒。'],
};
function locate(kind, hidden) {
    const region = { rock: 5, spike: 2, ice: 3, vent: 4, lava: 4, mud: 1 }[kind];
    for (let seed = 792; seed < 980; seed++) {
        const w = createWorld(seed);
        for (let y = -5; y <= 5; y++) {
            const t = centerOf(2 * region, y),
                p = { x: t.x - 91, y: t.y - 28 };
            if (
                regionAt(w, t).index !== region ||
                regionAt(w, p).index !== region ||
                !safeSite(w, t, 2 * region, y) ||
                !Array.from({ length: 101 }, (_, i) => playerOpen(w, { ...p, x: p.x + i })).every(
                    Boolean,
                )
            )
                continue;
            Object.assign(t, {
                kind,
                hidden,
                phase: 'idle',
                hit: 0,
                warned: 0,
                left: 0,
                owner: 0,
                zone: region,
            });
            explore(w, p);
            return { w, traps: [t], p, t };
        }
    }
    throw Error('未找到演示地块');
}
export function example(key) {
    const b = scene(key === 'fairy' ? 'fairy' : ['limit', 'low'].includes(key) ? 'route' : 'camp');
    const s = b.inventory,
        p = s.items[1],
        m = counter(s);
    b.level = 20;
    Object.assign(p, { amount: 3, enchant: 'attack', uid: 'morning-2' });
    s.revision++;
    b.hp = b.maxHealth;
    if (['limit', 'low'].includes(key)) {
        wearFor(s, key === 'limit' ? 4529500 : 2399500);
        b.enemies.splice(2);
        b.enemies[0].x = b.player.x + 65;
        b.enemies[0].y = b.player.y;
        b.enemies[0].hp = b.enemies[0].max = 2000;
        delete b.world.waypoint;
        return b;
    }
    if (key === 'care' || key === 'poor' || key === 'fairy') {
        wearFor(s, key === 'care' ? 3750000 : 4530000);
        if (key === 'poor') {
            s.gold = 128;
            m.supply[0] = 1;
        }
        return b;
    }
    const {
        w,
        traps,
        p: player,
        t,
    } = locate(key === 'plate' ? 'spike' : key, ['ice', 'spike', 'rock'].includes(key));
    b.world = w;
    b.player = player;
    b.front = frontKey(player);
    b.waves.ground = traps;
    b.waves.renewal = { retry: 24000, serial: 0, retired: [] };
    b.waves.phase = 'rest';
    b.waves.left = 35000;
    b.enemies = [];
    b.facing = 1;
    b.aim = 0;
    if (key === 'vent' || key === 'plate') t.left = 1800;
    return b;
}
