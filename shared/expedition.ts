import type { Battle, Point } from './battle.ts';
import { regionAt, centerOf, terrainHash } from './world.ts';
import { playerFront } from './fronts.ts';
import { disabled } from './upkeep.ts';
import { gearStats, type GearState, type Piece } from './equipment.ts';
import { load, moveSpeed } from './weight.ts';
import { station } from './boundaries.ts';

// 奇遇由已有世界种子和区块决定，不消耗战斗随机序列，也不生成碰撞体。
export function roadside(b: Battle) {
    if (
        !b.hp ||
        !b.started ||
        b.waves.phase === 'boss' ||
        b.enemies.some((e) => e.warning) ||
        b.waves.ground?.some((t) => t.phase === 'warn' || t.phase === 'active') ||
        (b.world.spirit && !b.world.spirit.away) ||
        station(b)
    )
        return;
    const { cx, cy } = regionAt(b.world, b.player);
    const seed = terrainHash(b.world.seed, cx, cy);
    return { key: cx + ',' + cy, kind: seed % 3, rain: (seed & 4) !== 0 };
}

export function starCount(s: GearState, set = 1) {
    return s.items.filter((p) => s.worn[p.slot] === p.id && p.set === set && !disabled(p)).length;
}
export function outfit(s: GearState, p: Piece, job: string, steps: number) {
    const worn = s.worn.slice();
    worn[p.slot] = worn[p.slot] === p.id ? 0 : p.id;
    const after = { ...s, worn };
    return [s, after].map((state) => {
        const stats = gearStats(state, job),
            mass = load(state);
        return {
            mass,
            sets: [0, 1, 2].map((i) => starCount(state, i)),
            values: [stats.attack, stats.defense, stats.hp, Math.round(moveSpeed(mass, job, steps))],
        };
    });
}

export function district(b: Battle) {
    const { cx, cy } = regionAt(b.world, b.player);
    const tiles = Array.from({ length: 9 }, (_, i) => {
        const x = cx + (i % 3) - 1,
            y = cy + Math.floor(i / 3) - 1;
        const point = centerOf(x, y);
        return { ...point, seen: !!b.world.explored[x + ',' + y], name: regionAt(b.world, point).name };
    });
    const near = (p: Point) => Math.hypot(p.x - b.player.x, p.y - b.player.y);
    const fronts = { ...b.resting, [b.front || playerFront(b.player)]: b };
    const targets = Object.entries(fronts)
        .flatMap(([key, f]) => {
            const boss = f.enemies.find((e) => e.boss && e.hp > 0);
            if (!boss || f.waves.phase !== 'boss') return [];
            const { cx, cy } = regionAt(b.world, boss);
            if (key !== b.front && !b.world.explored[cx + ',' + cy]) return [];
            return [{ boss, key, wave: f.wave }];
        })
        .sort((a, c) => near(a.boss) - near(c.boss));
    return { tiles, targets, seen: tiles.filter((t) => t.seen).length };
}
