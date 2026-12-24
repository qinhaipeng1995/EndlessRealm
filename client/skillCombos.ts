import type { Battle, Effect } from '../shared/battle.ts';
import { grad, light, shape, orb, spark, wings } from './skillGrowth.ts';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function sword(g: Pen, ice: boolean) {
    light(g, 0, -22, 40, ice ? '#80dcffcc' : '#ad75ffbe');
    shape(
        g,
        'M0 -70 L10 -15 L5 0 L-6 0 L-10 -15Z',
        grad(
            g,
            0,
            -62,
            0,
            0,
            '#eaffff',
            ice ? '#64dfff' : '#27ffe4',
            ice ? '#1d62c9' : '#009f92',
        ),
        '#f1ffff',
        1.8,
    );
    shape(g, 'M0 -68 L-1 -6 L-7 -14Z', '#f6fffd');
    shape(g, 'M0 -64 L7 -16 L1 -8Z', ice ? '#2a81fa86' : '#06c994');
    shape(g, 'M-2 0 L-3 18 L0 22 L3 18 L2 0Z', '#795c4d', '#ffd35d', 2);
    shape(
        g,
        'M-18 -12 Q-6 -3 0 -16 Q6 -3 18 -12 L14 -3 L6 0 L0 9 L-6 0 L-14 -3Z',
        grad(g, 0, -11, 0, 6, '#fffabe', '#f29e14', '#ffde47'),
        '#fffabd',
        1.4,
    );
    orb(g, 0, -3, 4, ice ? '#1467da' : '#1aeabf');
    spark(g, -6, -5, 6);
}

function guard(g: Pen, t: number, tier: number, low: boolean) {
    g.save();
    const size = 0.78 + tier * 0.07;
    g.scale(size, size);
    g.save();
    g.scale(1, 0.55);
    g.rotate(t);
    for (let i = 0; i < 4; i++) {
        g.rotate(TAU / 4);
        shape(
            g,
            'M-135 0 Q-140 -130 0 -127 Q-134 -125 -135 0',
            '#f0ffff',
            '#71e2ff',
            1.2,
        );
        if (!low)
            for (let k = 0; k < 6; k++) {
                g.rotate(0.16);
                shape(
                    g,
                    'M-135 0 Q-139 -16 -152 -21 Q-149 -9 -135 0 M-135 0 Q-129 -19 -117 -23 Q-119 -12 -135 0',
                    '#c4ffff',
                    '#74cfff',
                );
            }
        if (!low) g.rotate(-0.96);
    }
    g.restore();
    for (let i = 0; i < 4; i++) {
        const a = t + (i * TAU) / 4;
        g.save();
        g.translate(Math.cos(a) * 126 - 16, Math.sin(a) * 69 + 18);
        g.rotate(0.81 + 0.15 * Math.cos(a));
        if (low) g.scale(0.65, 0.65);
        sword(g, true);
        g.restore();
    }
    g.restore();
}

export function drawGuard(g: Pen, b: Battle, low: boolean) {
    if (!b.frostArmed || !b.hp) return;
    g.save();
    g.translate(b.player.x, b.player.y);
    g.globalAlpha = low ? 0.28 : 0.8;
    guard(
        g,
        b.timer * 0.001,
        Math.max(1, Math.min(3, Math.min(b.frost, b.extras[0]) - 2)),
        low,
    );
    g.restore();
}

export function trail(g: Pen, f: Effect, t: number, d: number, quiet: boolean) {
    if (!f.lead || !f.spell || quiet) return;
    const tier = f.fusion || 1;
    g.save();
    if (f.spell === 'glacier') guard(g, t * 1.4, tier, false);
    if (f.spell === 'ember') {
        const s = (0.67 + tier * 0.1) * Math.min(1, d / 105);
        g.scale(s, s * 0.71);
        g.rotate(t * 1.4 - 0.51);
        wings(g);
        for (let i = 0; i < 2; i++) {
            g.rotate(Math.PI);
            shape(
                g,
                'M-139 18 Q-126 118 41 103 Q-119 131 -139 18',
                grad(g, -139, 0, 40, 0, '#fff5ac', '#ff8d00', '#ee4116'),
                '#ffed9b',
            );
            shape(
                g,
                'M-142 27 Q-150 80 -91 106 Q-132 81 -142 27',
                '#ff9910',
                '#fff0ad',
            );
            spark(g, -125, 64, 7);
        }
    }
    if (f.spell === 'volta') {
        g.rotate(f.angle);
        for (let i = 0; i < 2; i++) {
            g.save();
            g.translate(d * 0.75 + 12 - i * 24, -43 - i * 27);
            g.rotate(Math.PI / 2 - 0.18);
            g.scale(0.72, 0.72);
            shape(
                g,
                'M-4 1 L0 113 L4 1Z',
                grad(g, 0, 0, 0, 113, '#fff', '#b96cff', '#8409e500'),
            );
            sword(g, false);
            g.restore();
        }
    }
    g.restore();
}

export function bloom(g: Pen, f: Effect, t: number, quiet: boolean) {
    const tier = f.fusion || 1;
    const s = (0.62 + 0.13 * tier) * (0.43 + 0.57 * Math.min(1, 5 * t));
    g.save();
    g.scale(s, s);
    if (f.spell === 'twin') {
        const r = f.amount / 84;
        g.scale(r, r * 0.79);
        g.rotate(Math.PI - 0.55 + 1.8 * t);
        for (const ice of [false, true]) {
            const edge = ice ? '#caffff' : '#fff069';
            const core = ice ? '#2eacff' : '#ff6b05';
            g.rotate(Math.PI);
            light(g, 59, -46, 57, ice ? '#25cdffb0' : '#ff9015d6');
            for (let i = 0; i < (quiet ? 1 : 4); i++) {
                g.save();
                g.translate(2 * i, -8 * i);
                g.rotate(-i * 0.11);
                shape(
                    g,
                    'M56 -41 C-20 -112 -92 -55 -115 11 Q-90 -24 -71 -24 Q-83 -23 -86 -15 Q-11 -70 56 -41',
                    grad(g, -80, 0, 20, -78, core, edge, core, '#fffbd6'),
                    edge,
                    1.5,
                );
                shape(
                    g,
                    'M52 -44 Q-28 -95 -91 -24 Q-37 -100 52 -44',
                    '#ffffef',
                );
                g.restore();
            }
            orb(
                g,
                59,
                -46,
                21,
                grad(g, 52, -70, 72, -32, edge, core, '#fff6cd'),
            );
            g.save();
            g.translate(59, -46);
            for (let i = 0; i < 6; i++) {
                g.rotate(TAU / 6);
                shape(
                    g,
                    'M0 -20 L14 -9 L4 -4Z',
                    i % 2 ? '#ffffff55' : '#ffffff15',
                    edge,
                    1.1,
                );
            }
            spark(g, 13, -12, 12);
            g.restore();
            if (!quiet)
                for (let i = 0; i < 5; i++) {
                    g.save();
                    g.rotate(-i * 0.4);
                    shape(g, 'M-99 -3 L-105 4 L-101 20 L-96 9Z', core, edge);
                    g.restore();
                }
        }
    } else {
        // 火浪仅标记该目标，不画成可继续扩散的判定圈。
        const r = f.lead === false ? 0.43 : f.amount / 58;
        g.scale(r, r * 0.7);
        light(g, 0, 0, 96, '#ff8404be');
        const count = quiet || f.lead === false ? 5 : 10;
        g.rotate(-0.3 + t * 0.8);
        light(g, 0, 0, 126, '#ff4707aa');
        for (let i = 0; i < count; i++) {
            g.rotate(TAU / count);
            shape(
                g,
                'M0 0 Q20 -37 47 -58 Q63 -77 85 -75 Q71 -69 65 -47 Q67 -54 80 -53 Q45 -26 54 -25 Q35 -8 0 0',
                grad(
                    g,
                    26,
                    -72,
                    45,
                    0,
                    '#cb301e',
                    '#8e1535',
                    '#ff6b03',
                    '#ffe86a',
                ),
                '#ffda37',
                2.4,
            );
            shape(
                g,
                'M0 0 Q34 -37 69 -48 Q47 -20 0 0',
                '#ff7711',
                '#ffdf63',
                1.6,
            );
            shape(g, 'M0 0 Q24 -29 47 -31 Q18 -19 0 0', '#fffdc8');
            if (!quiet) spark(g, 67, -76 - 22 * t, 7, '#ffde57');
        }
        light(g, 0, 0, 39, '#fff953ed');
        spark(g, 0, 0, 30);
    }
    g.restore();
}
