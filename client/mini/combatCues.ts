import { WAVES } from '../../configs/waves.ts';
import { regionForm } from '../regionForm.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { ELITES } from '../../configs/elites.ts';
import type { Battle, Point } from '../../shared/battle.ts';
import { enemySpec, type Enemy } from '../../shared/waves.ts';
import { label, pill } from './hud.ts';

const LOCKS = new WeakMap<Battle, { front: string; id: number }>();
const WARNINGS = {
    sweep: '侧移躲横扫',
    ring: '贴近或退到圈外',
    shot: '躲开落点',
    dash: '侧移避冲锋',
    slam: '躲开震地',
    fault: '避开裂地',
    star: '避开星落',
};

// 联机队友可能在另一侧引怪，只在落点接近自己时提高预警优先级。
function nearbyWarning(e: Enemy, p: Point) {
    const w = e.warning;
    if (!w) return false;
    const reach = w.radius + 45;
    if (Math.hypot(w.x - p.x, w.y - p.y) <= reach) return true;
    if (w.extras)
        for (const q of w.extras)
            if (Math.hypot(q.x - p.x, q.y - p.y) <= reach) return true;
    return false;
}

function target(b: Battle) {
    let lock = LOCKS.get(b);
    if (!lock) {
        lock = { front: b.front, id: -1 };
        LOCKS.set(b, lock);
    }
    let best: Enemy | undefined;
    let score = -Infinity;
    const p = b.player;
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        const dx = Math.abs(e.x - p.x),
            dy = Math.abs(e.y - p.y);
        const warning = nearbyWarning(e, p);
        if (!warning && (dx > 200 || dy > 325)) continue;
        const spec = enemySpec(e);
        const diff = Math.abs(spec.physical - spec.elemental);
        if (
            !e.boss &&
            !e.elite &&
            !warning &&
            !e.warning &&
            diff < FEEDBACK.defenseGap
        )
            continue;
        // 跨快照按区域和怪物编号保持目标。同档目标明显更近才换条。
        const distance = Math.hypot(dx, dy);
        const priority = warning
            ? 6
            : e.boss
              ? 5
              : e.affix
                ? 4
                : e.elite
                  ? 3
                  : distance < 78
                    ? 2
                    : diff >= FEEDBACK.defenseGap
                      ? 1
                      : 0;
        const retain = lock.front === b.front && lock.id === e.id;
        const rank = priority * 600 + (retain ? 58 : 0) - distance;
        if (rank > score) {
            score = rank;
            best = e;
        }
    }
    lock.front = b.front;
    lock.id = best?.id ?? -1;
    return best;
}

export function regionalAdvice(e: Enemy, warning: boolean, p: Point) {
    switch (regionForm(e)) {
        case 1:
            return Math.hypot(e.x - p.x, e.y - p.y) >
                WAVES.regions[1].burstRange
                ? '加速扑近'
                : '推荐元素';
        case 2:
            return e.restored ? '回复已用' : '半血回血';
        case 3:
            return warning ? '走出冰爆圈' : '推荐物理';
        case 4:
            return warning ? '拉开躲喷火' : '推荐物理';
        case 5:
            return warning
                ? e.followUp
                    ? '一冲 · 侧移'
                    : '二冲 · 侧移'
                : e.followUp
                  ? '还有一冲'
                  : '推荐元素';
        case 6:
            return '紫盾用元素';
        case 7:
            return '蓝盾用物理';
    }
}
export function drawCombatCues(g: CanvasRenderingContext2D, b: Battle) {
    if (!b.started || !b.hp) return;
    const e = target(b);
    if (!e) return;
    const spec = enemySpec(e);
    const affix = e.affix && ELITES.moves[e.affix];
    const prefix = e.boss
        ? e.enraged
            ? '狂暴'
            : '首领'
        : affix
          ? affix.name
          : e.elite
            ? '精英'
            : '';
    const name = prefix ? prefix + '·' + spec.name : spec.name;
    const warning = nearbyWarning(e, b.player) ? e.warning : undefined;
    const advice =
        regionalAdvice(e, !!warning, b.player) ??
        (warning
            ? (affix?.hint ?? WARNINGS[warning.type])
            : Math.abs(spec.physical - spec.elemental) < FEEDBACK.defenseGap &&
                !e.boss
              ? '拉开距离'
              : spec.physical > spec.elemental
                ? '推荐元素'
                : spec.elemental > spec.physical
                  ? '推荐物理'
                  : e.boss
                    ? '留意震地'
                    : '拉开距离');
    // 左侧给常驻小地图留出方向标和触控空间。
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.translate(80,0);g.scale(.78,1);
    pill(g, 9, 61, 295, 24, 12, 'rgba(12,45,58,.92)');
    pill(g, 218, 63, 83, 20, 10, warning ? '#ffb89f' : '#bcf6df');
    const y = e.boss ? 71 : 73;
    label(g, name, 60, y, 13, e.elite || e.boss ? '#ffe68c' : '#fffdf4', 90);
    label(g, '物防 ' + spec.physical, 130, y, 12, '#ffe6ca', 46);
    label(g, '元素防 ' + spec.elemental, 185, y, 12, '#b2edff', 59);
    label(g, advice, 259, 73, 12, warning ? '#7a1d10' : '#105052', 76);
    if (e.boss && e.max > 0) {
        pill(g, 18, 79, 193, 4, 2, '#733545');
        pill(
            g,
            18,
            79,
            193 * Math.min(1, e.hp / e.max),
            4,
            2,
            e.enraged ? '#ff5d63' : '#ffb967',
        );
        g.fillStyle = '#fffbd1';
        g.fillRect(114, 78, 2, 6);
    }
    g.restore();
}
