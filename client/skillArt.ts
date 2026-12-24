import { fire, crescent, ice, light as halo } from './skillGrowth.ts';
import { trail, bloom } from './skillCombos.ts';
import type { Effect } from '../shared/battle.ts';

type Pen = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const TAU = Math.PI * 2;

function fill(g: Pen, paint: Paint, outline?: string, width = 1) {
    g.fillStyle = paint;
    g.fill();
    if (outline) {
        g.lineWidth = width;
        g.strokeStyle = outline;
        g.stroke();
    }
}
function glaze(
    g: Pen,
    x: number,
    y: number,
    a: string,
    b: string,
    c: string,
    d: string,
) {
    const p = g.createLinearGradient(0, 0, x, y);
    p.addColorStop(0, a);
    p.addColorStop(0.34, b);
    p.addColorStop(0.73, c);
    p.addColorStop(1, d);
    return p;
}
function orb(g: Pen, x: number, y: number, r: number, paint: Paint) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    fill(g, paint);
}
export function spark(
    g: Pen,
    x: number,
    y: number,
    h: number,
    color = '#fffde1',
) {
    g.beginPath();
    g.moveTo(x, y - h);
    g.quadraticCurveTo(x + 1, y - 1, x + h * 0.65, y);
    g.quadraticCurveTo(x + 1, y + 1, x, y + h);
    g.quadraticCurveTo(x - 1, y + 1, x - h * 0.65, y);
    g.quadraticCurveTo(x - 1, y - 1, x, y - h);
    fill(g, color);
}

// 沿实际圆周铺四段卷焰。局部横向为前进方向，纵向向外，收尖处露出地面。
export function fireWheel(g: Pen, f: Effect, quiet: boolean) {
    const t = f.time / 480,
        r = f.amount * (1 - 0.79 * (1 - t) ** 4);
    if (r <= 0 || t >= 1) return;
    g.save();
    g.globalAlpha = Math.min(1, (1 - t) * 2.25) * (quiet ? 0.48 : 1);
    if (f.spell === 'blaze' || f.spell === 'twin') {
        bloom(g, f, t, quiet);
        if (f.spell === 'blaze' && f.lead !== false) {
            arcLight(
                g,
                12,
                quiet ? -32 : -142,
                0,
                0,
                Math.floor(f.time / 68),
                quiet ? 2 : 5,
                quiet,
            );
            spark(g, 0, 0, quiet ? 7 : 17);
        }
    } else fire(g, Math.min(5, f.rank || 1), r, t * 1.65, quiet);
    g.restore();
    if (f.heal) {
        const y = -58 - 24 * t;
        g.font = 'bold 16px sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 3;
        g.strokeStyle = '#136654';
        g.strokeText('+' + f.heal, 0, y);
        g.fillStyle = '#aaffb7';
        g.fillText('+' + f.heal, 0, y);
    }
}

function blade(g: Pen, hot: boolean, quiet: boolean) {
    // 双尖在命中轴两侧各 32。外刃、内弧与金镶石分别受光。
    g.beginPath();
    g.moveTo(-47, -32);
    g.bezierCurveTo(15, -27, 15, 27, -47, 32);
    g.bezierCurveTo(-6, 22, -6, -22, -47, -32);
    fill(
        g,
        quiet
            ? hot
                ? '#ffb120'
                : '#26e1d1'
            : glaze(
                  g,
                  -22,
                  8,
                  '#fffff4',
                  hot ? '#ffe26b' : '#80ffeb',
                  hot ? '#ffad19' : '#19bfae',
                  hot ? '#ffef80' : '#0c8984',
              ),
        hot ? '#e88612' : '#158b89',
        2.2,
    );
    g.beginPath();
    g.moveTo(-47, -32);
    g.bezierCurveTo(15, -27, 15, 27, -47, 32);
    g.bezierCurveTo(5, 21, 5, -21, -47, -32);
    fill(g, '#ffffed');
    g.beginPath();
    g.moveTo(-39, -29);
    g.bezierCurveTo(-9, -23, -9, 23, -39, 29);
    g.bezierCurveTo(-2, 18, -2, -18, -39, -29);
    fill(g, '#ffef9a', '#e5932b', 1);
    g.beginPath();
    g.moveTo(-12, -17);
    g.lineTo(-24, -5);
    g.lineTo(-33, 0);
    g.lineTo(-24, 5);
    g.lineTo(-12, 17);
    fill(g, '#ffc547', '#ae611e');
    orb(g, -16, 0, 9, '#995a14');
    orb(g, -16, -0.8, 8.5, '#ffdf71');
    orb(g, -16, -1, 6, '#045c63');
    orb(g, -16, -2, 5, '#06c1b7');
    orb(g, -17, -4, 2.3, '#f2fffd');
    if (!quiet) spark(g, -10, -7, 6);
}

function bladeTravel(f: Effect) {
    return f.amount * Math.min(1, 0.18 + (f.time / 480) * 1.32);
}

// 刃身在怪物后方，只有最前缘的细反光穿过怪群。预警时由调用方关闭。
export function drawMoonGleam(g: Pen, effects: readonly Effect[]) {
    for (const f of effects) {
        if (
            f.kind !== 'moon' ||
            f.time < 0 ||
            f.time >= 400 ||
            f.lead === false
        )
            continue;
        const travel = bladeTravel(f);
        if (travel < 65) continue;
        g.save();
        g.translate(f.x, f.y);
        g.rotate(f.angle);
        g.translate(travel, 0);
        g.globalAlpha = Math.min(0.72, (400 - f.time) / 120);
        g.beginPath();
        g.moveTo(-18, -24);
        g.bezierCurveTo(5, -13, 5, 13, -18, 24);
        g.bezierCurveTo(1, 11, 1, -11, -18, -24);
        fill(g, '#fffdeb', f.fusion ? '#ffc536' : '#40ddcf', 0.8);
        spark(g, -1, -7, 5);
        g.restore();
    }
}

export function moonBlade(g: Pen, f: Effect, quiet: boolean) {
    const t = f.time / 480;
    if (t >= 1) return;
    const hot = f.spell === 'ember' || f.spell === 'volta',
        full = hot && f.lead && !quiet;
    const travel = bladeTravel(f);
    g.globalAlpha = Math.min(1, (1 - t) * 3) * (quiet ? 0.85 : 1);
    trail(g, f, t, travel, quiet);
    if (f.spell === 'volta' && f.path?.length) {
        const from = f.path[0];
        for (let j = 1; j < f.path.length; j++) {
            const p = f.path[j];
            arcLight(
                g,
                from.x - f.x,
                from.y - f.y,
                p.x - f.x,
                p.y - f.y,
                Math.floor(f.time / 68) + j,
                quiet ? 2 : 4,
                quiet,
                5,
            );
            spark(g, p.x - f.x, p.y - f.y, quiet ? 5 : 11);
        }
    }
    g.rotate(f.angle);
    g.translate(travel, 0);
    if (!quiet) {
        const light = g.createRadialGradient(-17, 0, 0, -17, 0, 47);
        light.addColorStop(0, hot ? '#fff693ec' : '#9affefce');
        light.addColorStop(1, hot ? '#ff9a0000' : '#06fcd200');
        orb(g, -17, 0, 47, light);
    }
    if (!quiet && !hot) {
        if (f.spell === 'glacier') {
            halo(g, -15, 0, 63, '#448efaaa');
        }
        crescent(g, Math.min(5, f.rank || 1), f.spell === 'glacier');
        return;
    }
    const len = Math.max(
        0,
        Math.min(travel - 20, quiet ? 44 : full ? 141 : 88),
    );
    if (len > 4)
        for (const side of [-1, 1]) {
            g.save();
            g.scale(1, side);
            const bend = hot ? 27 : 15;
            g.beginPath();
            g.moveTo(-len - 12, 4);
            g.bezierCurveTo(-len * 0.45, 7, -62, bend + 9, -18, 20);
            g.bezierCurveTo(-42, 16, -len * 0.54, 1, -len - 12, 4);
            fill(
                g,
                quiet
                    ? hot
                        ? '#ff990f'
                        : '#7cfffe'
                    : glaze(
                          g,
                          -len,
                          0,
                          hot ? '#fff392' : '#eafffe',
                          hot ? '#ffcb20' : '#76ffe6',
                          hot ? '#ff811a' : '#12c9b4',
                          hot ? '#ff9e1500' : '#2adab600',
                      ),
            );
            if (!quiet) {
                g.beginPath();
                g.moveTo(-len, 7);
                g.quadraticCurveTo(-len * 0.65, bend, -21, 21);
                g.quadraticCurveTo(-len * 0.69, bend - 8, -len, 7);
                fill(g, '#ffffea');
                if (hot) {
                    g.beginPath();
                    g.moveTo(-27, 26);
                    g.quadraticCurveTo(-46, 44, -len, 25);
                    g.quadraticCurveTo(-len * 0.6, 37, -27, 26);
                    fill(g, '#ff8e19', '#ffe466', 0.9);
                }
            }
            g.restore();
        }
    if (hot && !quiet) {
        const k = 0.99 + 0.12 * (f.fusion || 1);
        g.scale(k, k);
        halo(g, -17, 0, 51, '#ffbd2980');
    }
    blade(g, hot, quiet);
    if (!quiet) spark(g, 1, 0, 8 + 5 * Math.sin(t * 11));
}

function arcLight(
    g: Pen,
    ax: number,
    ay: number,
    bx: number,
    by: number,
    seed: number,
    width: number,
    quiet: boolean,
    rank = 4,
) {
    const dx = bx - ax,
        dy = by - ay,
        length = Math.hypot(dx, dy);
    if (length < 1) return;
    g.save();
    g.translate(ax, ay);
    g.rotate(Math.atan2(dy, dx));
    const n = quiet ? 3 : Math.min(12, Math.ceil(length / 13) + 1);
    const stride = length / n;
    const bolt = (w: number, color: string) => {
        g.lineWidth = w;
        g.strokeStyle = color;
        g.stroke();
    };
    g.beginPath();
    g.moveTo(0, 0);
    const branch = Math.floor(n * 0.54);
    let forkY = 0;
    for (let j = 1; j <= n; j++) {
        const x = j * stride;
        const y =
            j === n
                ? 0
                : (Math.sin(seed + 4 * j) * 0.65 +
                      Math.sin(seed * 0.3 + 1.27 * j) * 0.75) *
                  Math.min(length * 0.088, 10);
        g.lineTo(x, y);
        if (j === branch) forkY = y;
    }
    if (!quiet) {
        bolt(width * 3.8, '#ac48fe23');
        bolt(width * 2.2, '#bd50ff55');
    }
    bolt(width * 1.28, rank < 3 ? '#287bfb' : '#ad48ef');
    bolt(
        width * 0.91,
        rank < 3 ? '#8aeaff' : rank >= 5 ? '#ffe680' : '#e9a9ff',
    );
    bolt(width * 0.43, '#fffaff');
    if (!quiet && rank >= 3 && length > 40) {
        const x = branch * stride,
            y = forkY,
            side = y < 0 ? -1 : 1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 5, y + side * 10);
        g.lineTo(x + 12, y + side * 11);
        g.lineTo(x + 22, y + side * 25);
        bolt(2.1, '#d499ff');
        bolt(1, '#fffaff');
    }
    g.restore();
}

export function lightning(g: Pen, f: Effect, quiet: boolean, x0 = 0, y0 = 0) {
    const path = f.path;
    if (!path?.length) return;
    const t = f.time / 480,
        extra = f.stage === 2;
    g.globalAlpha = Math.min(1, (1 - t) * 1.8) * (quiet ? 0.72 : 1);
    g.lineJoin = g.lineCap = 'round';
    let x = extra ? path[0].x - f.x : x0,
        y = extra ? path[0].y - f.y : y0;
    for (let i = 1; i < path.length; i++) {
        const tx = path[i].x - f.x,
            ty = path[i].y - f.y;
        const width = extra
            ? 6
            : f.combo
              ? 4
              : 2.1 + 0.4 * Math.min(5, f.rank || 1);
        arcLight(
            g,
            x,
            y,
            tx,
            ty,
            Math.floor(f.time / 68) + i * 3,
            quiet ? 3 : width,
            quiet,
            f.rank ?? 1,
        );
        const pulse = Math.max(
            0,
            1 - Math.abs(t - (i * 0.48) / path.length) * 5,
        );
        if (!quiet && (f.rank ?? 0) >= 2) {
            orb(g, tx, ty, 9 + 6 * pulse, '#d484ff55');
            spark(
                g,
                tx,
                ty,
                (extra ? 21 : 13) + 7 * pulse,
                extra ? '#ffce39' : '#af48ff',
            );
        }
        spark(g, tx, ty, quiet ? 6 : 10 + 6 * pulse);
        x = tx;
        y = ty;
    }
}

function crystal(
    g: Pen,
    w: number,
    h: number,
    electric: boolean,
    quiet: boolean,
) {
    g.beginPath();
    g.moveTo(0, -h);
    g.lineTo(w, -h * 0.46);
    g.lineTo(w * 0.77, -h * 0.17);
    g.lineTo(0, 0);
    g.lineTo(-w * 0.82, -h * 0.18);
    g.lineTo(-w, -h * 0.52);
    g.closePath();
    fill(
        g,
        quiet
            ? '#5bcff0'
            : glaze(
                  g,
                  0,
                  -h,
                  electric ? '#703ddb' : '#247ad9',
                  electric ? '#a374fa' : '#57bcff',
                  '#99edff',
                  '#fff',
              ),
        '#edffff',
        1.4,
    );
    g.beginPath();
    g.moveTo(0, -h + 1);
    g.lineTo(-w, -h * 0.52);
    g.lineTo(-w * 0.82, -h * 0.18);
    g.lineTo(-w * 0.12, -h * 0.61);
    fill(g, '#e1fcffdc');
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.77, -h * 0.17);
    g.lineTo(w, -h * 0.46);
    g.lineTo(-w * 0.12, -h * 0.61);
    fill(
        g,
        quiet
            ? '#296adba8'
            : glaze(
                  g,
                  0,
                  -h * 0.66,
                  '#fbdfff',
                  electric ? '#9a7efaab' : '#3190f5aa',
                  '#2999ecb0',
                  '#80feff70',
              ),
    );
    if (quiet) return;
    g.beginPath();
    g.moveTo(0, -h);
    g.lineTo(w, -h * 0.46);
    g.lineTo(-w * 0.12, -h * 0.61);
    fill(g, '#b6faff9f');
    g.beginPath();
    g.moveTo(-w * 0.82, -h * 0.18);
    g.lineTo(-w * 0.12, -h * 0.61);
    g.lineTo(w, -h * 0.46);
    g.moveTo(-w * 0.12, -h * 0.61);
    g.lineTo(0, 0);
    g.strokeStyle = '#edffffc9';
    g.lineWidth = 1;
    g.stroke();
}

export function frostLotus(g: Pen, f: Effect, quiet: boolean) {
    const t = f.time / 480,
        stage = f.stage ?? 1;
    const r = f.amount * (1 - 0.42 * (1 - t) ** 5),
        rise = Math.sin((Math.min(1, t * 3.6) * Math.PI) / 2);
    const live = !!f.path?.length;
    g.globalAlpha = Math.min(1, 1.8 * (1 - t)) * (quiet ? 0.68 : 1);
    if (!quiet && !live) {
        g.scale(r / 100, (r / 100) * (0.62 + 0.38 * rise));
        ice(g, Math.min(5, f.rank || 1));
        return;
    }
    if (live && !quiet) {
        g.save();
        halo(g, 0, -31, r * 1.47, '#8063fbb0');
        const k = rise * (0.72 + 0.095 * (f.fusion || 1));
        for (const dir of [-1, 1]) {
            g.save();
            g.scale(dir, 1);
            for (let i = 0; i < 3; i++) {
                g.save();
                g.translate(r * (0.19 + 0.08 * i), r * (0.32 + i * 0.05));
                g.rotate(0.46 + i * 0.34);
                crystal(
                    g,
                    r * (0.34 - 0.035 * i) * k,
                    r * (1.56 - i * 0.24) * k,
                    true,
                    false,
                );
                g.restore();
            }
            spark(g, 0.97 * r, -0.76 * r - 26 * t, 7);
            g.restore();
        }
        g.restore();
    }
    if (!quiet) {
        const frost = g.createRadialGradient(0, 0, 0, 0, 0, r);
        frost.addColorStop(0, '#9ff7ff19');
        frost.addColorStop(0.68, live ? '#916bfa55' : '#6fdbf453');
        frost.addColorStop(0.96, '#a4f4ff66');
        frost.addColorStop(1, '#d3fcff11');
        orb(g, 0, 0, r, frost);
    }
    for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i * TAU) / 6 + 0.25);
        g.beginPath();
        g.moveTo(0, -0.34 * r);
        g.lineTo(0, -0.92 * r);
        g.moveTo(-0.13 * r, -0.68 * r);
        g.lineTo(0, -0.54 * r);
        g.lineTo(0.13 * r, -0.68 * r);
        g.strokeStyle = '#dffeffb0';
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
    }
    const count = live && !quiet ? 7 : 6;
    for (let i = 0; i < count; i++) {
        const a = ((i + 0.25) * TAU) / count;
        const dx = Math.cos(a),
            dy = Math.sin(a);
        const h = quiet
            ? 19
            : stage === 1
              ? 17
              : stage === 2
                ? 32
                : live
                  ? 54
                  : 45;
        g.save();
        const crown = stage === 3 && !quiet;
        const depth = 0.5 + 0.5 * dy;
        const size = Math.min(r * 0.53, h) * (0.3 + rise * 0.7);
        g.translate(
            dx * r * (crown ? 0.53 : 0.71),
            dy * r * (crown ? 0.48 : 0.7) + size * 0.35,
        );
        g.rotate(dx * (crown ? 1.18 : 0.88) * (1 + depth * 0.27));
        crystal(
            g,
            Math.min(r * 0.26, h * 0.44) * (0.45 + rise * 0.55),
            size * (1.27 - depth * 0.3),
            live,
            quiet,
        );
        if (!quiet && stage > 1) spark(g, 9, -h * rise - 14 * t, 3.5);
        g.restore();
    }
    if (stage === 3 && !quiet) {
        for (let i = -2; i <= 2; i++) {
            g.save();
            const x = i * 0.27 * r;
            g.translate(x * 0.74, r * (0.85 - i * i * 0.064));
            g.rotate(0.52 * i);
            crystal(g, r * 0.17, r * (0.45 + rise * 0.1), live, false);
            g.restore();
        }
    }
    if (!live) return;
    g.lineCap = g.lineJoin = 'round';
    const seed = Math.floor(f.time / 68);
    const height = quiet ? 52 : 115 + 12 * (f.fusion ?? 0);
    if (!quiet) {
        halo(g, 0, -height * 0.45, 73, '#9f47ff88');
        arcLight(g, -17, -height + 11, 0, 0, seed + 3, 2, false);
        arcLight(g, 19, -height + 35, 0, 0, seed + 2, 2.5, false);
    }
    arcLight(g, 8, -height, 0, 0, seed, quiet ? 3 : 6, quiet);
    for (const p of f.path!) {
        arcLight(g, 0, 0, p.x - f.x, p.y - f.y, seed + 5, quiet ? 3 : 5, quiet);
        spark(g, p.x - f.x, p.y - f.y, 10);
    }
    spark(g, 0, 0, quiet ? 8 : 20);
}
