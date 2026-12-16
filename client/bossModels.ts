import * as T from 'three';
import { Parts } from './modelParts.ts';

const GOLD = 0xffb33c;
const WHITE = 0xfff7ed;
const AQUA = 0x18f6f0;
const ROSE = 0xff387a;
const SIDES = [-1, 1];

function star(p: Parts, x: number, y: number, z: number, radius: number) {
    const path = new T.Shape();
    for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const r = i % 2 ? 0.58 : 1;
        const u = r * Math.sin(a),
            v = r * Math.cos(a);
        if (i) path.lineTo(u, v);
        else path.moveTo(u, v);
    }
    path.closePath();
    for (const rim of [true, false]) {
        const size = radius * (rim ? 1 : 0.72);
        p.put(
            new T.ExtrudeGeometry(path, {
                depth: 0.23,
                bevelSegments: 2,
                bevelThickness: 0.09,
                bevelSize: 0.08,
            }),
            rim ? GOLD : ROSE,
            x,
            y,
            z + (rim ? 0 : radius * 0.21),
            size,
            size,
            size,
            0,
            -0.3,
        );
    }
    p.ball(
        0xffd7f2,
        x - radius * 0.13,
        y + radius * 0.3,
        z + radius * 0.45,
        radius * 0.14,
        radius * 0.18,
        0.3,
    );
}

// 眉毛和胡须沿弧线逐渐收尖。
function curl(
    p: Parts,
    side: number,
    x: number,
    y: number,
    z: number,
    up: boolean,
) {
    for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const h = 0.5 + 1.2 * Math.sin(Math.PI * t);
        const dy = up ? 2 * t : -2.1 * Math.sin(Math.PI * t);
        p.ball(
            WHITE,
            side * (x + 7 * t),
            y + dy + t * t * t,
            z - t * t * 1.3,
            1.45 - t * 0.7,
            h,
            h,
            side * (up ? 0.34 : t - 0.5),
            0,
            0,
            8,
        );
    }
}

function elder(p: Parts, left: Parts, right: Parts) {
    p.ball(0xf4c390, 0, 9, 0, 18, 7, 15);
    p.ball(0x394867, 0, 16, -2, 21, 13, 17, 0, 0, 0, 20);
    // 龟壳的六边岩片与蓝晶簇。
    for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const x = Math.sin(a),
            z = Math.cos(a);
        p.put(
            new T.DodecahedronGeometry(1),
            i % 2 ? 0x7786a5 : 0x66748d,
            17 * x,
            17,
            13 * z - 2,
            7,
            7.5,
            6.1,
            0,
            0,
            a,
        );
        if (z < 0.7)
            p.put(
                new T.OctahedronGeometry(1),
                0x02cdd8,
                x * 17,
                23,
                z * 13 - 2,
                4.6,
                9,
                4.2,
                -x * 0.47,
                z * 0.3,
            );
    }
    for (const s of [-1, 0, 1]) {
        const h = s ? 7 : 10;
        p.put(
            new T.CylinderGeometry(0.45, 1, 1, 6),
            0x08c9d4,
            s * 6,
            27,
            -3,
            5,
            h,
            5,
            -s * 0.26,
        );
        p.put(
            new T.ConeGeometry(1, 1, 6),
            AQUA,
            s * 7,
            27 + h * 0.81,
            -3,
            2.6,
            h * 0.72,
            2.6,
            -s * 0.26,
        );
    }
    p.ball(0x88c4f5, 0, 14, 13, 11, 8.8, 8.2, 0, 0, 0, 20);
    p.ball(0x4b5e7f, 0, 21.5, 12, 12, 6.6, 8);
    p.put(
        new T.TorusGeometry(2.55, 0.48, 6, 4),
        AQUA,
        0,
        23,
        20,
        1,
        1,
        1,
        0,
        -0.36,
    );
    p.put(new T.OctahedronGeometry(1.2), AQUA, 0, 23, 20.4, 1, 1, 1);
    for (const s of SIDES) {
        const foot = s < 0 ? left : right;
        p.ball(0x6398ca, s * 14, 6, -8, 5.8, 6, 6.5);
        foot.ball(0x578cc0, s * 13, 7, 10, 6.2, 7, 6.8);
        for (const t of [-1, 0, 1]) {
            foot.ball(WHITE, s * 13 + t * 3.1, 2.6, 15 - t * t, 1.54, 2.4, 2.1);
            foot.put(
                new T.DodecahedronGeometry(2.5),
                0x8ebbe7,
                s * 13 + t * 3.3,
                11 - t * t,
                13,
                1,
                1,
                1,
            );
        }
        p.ball(0x2d2434, s * 4.8, 16.5, 20.2, 2.1, 2.25, 1.2);
        p.ball(WHITE, s * 4.8 - 0.4, 17.3, 21.2, 0.67, 0.67, 0.52);
        p.ball(0xffb1bd, s * 7.4, 14.4, 18.9, 1.6, 1.1, 1);
        p.ball(0x273650, s * 1.1, 15.1, 21.25, 0.4, 0.65, 0.36, -s * 0.55);
        curl(p, s, 2.5, 18.2, 21, true);
        curl(p, s, 0.85, 13.45, 22, false);
    }
}

function queen(p: Parts, left: Parts, right: Parts) {
    p.ball(0xeb307d, 0, 11, 0, 7, 7, 6);
    for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
            x = Math.sin(a),
            z = Math.cos(a);
        p.ball(0xff94c3, x * 10, 5, z * 9, 5, 4.8, 6, 0, 0.47, a);
        p.ball(GOLD, x * 9, 8, z * 8, 4.7, 2.2, 6, 0, 0.4, a);
        p.ball(0xf54696, x * 9, 8.9, z * 8, 4.6, 2.2, 5.9, 0, 0.4, a);
    }
    p.ball(0xff89ad, 0, 21, 2, 11, 9, 9, 0, 0, 0, 24);
    p.ball(0xff56a0, 0, 24, -2, 12, 8, 8);
    p.ball(0xff62a5, 0, 28, 7, 4.5, 3.5, 4);
    star(p, 0, 12, 8, 2.8);
    for (const s of SIDES) {
        const wing = s < 0 ? left : right;
        for (const upper of [true, false]) {
            const x = 16 * s,
                y = upper ? 26 : 12,
                tilt = s * (upper ? -0.74 : 1.04);
            const len = upper ? 14 : 10.5;
            wing.ball(0x9c54dd, x, y, -4, 6.6, len, 2.4, tilt, 0, 0, 20);
            wing.ball(0xd897ff, x, y, -2.8, 5.8, len - 1, 1.6, tilt);
            wing.ball(0x67dcff, x, y, -2, 4.8, len - 2, 1.5, tilt);
            wing.ball(
                0xb1faff,
                x + s * 2,
                y + 1,
                -0.7,
                1.9,
                len * 0.48,
                0.7,
                tilt,
            );
            wing.ball(
                WHITE,
                s * (upper ? 21 : 22),
                upper ? 32 : 9,
                -2,
                1,
                1,
                0.7,
            );
        }
        p.ball(0xff99be, s * 8.6, 13.4, 4, 3, 4, 3, -s * 0.94);
        p.ball(0xff62a5, s * 7, 26, 6, 5.9, 3.5, 4, -s * 0.48);
        p.ball(0x411457, s * 4.45, 21, 10.3, 2.25, 2.5, 1.4);
        p.ball(0xb74bec, s * 4.45, 20.1, 11.2, 1.47, 1, 0.64);
        p.ball(WHITE, s * 4.45 - 0.51, 21.9, 11.52, 0.76, 0.8, 0.48);
        p.ball(0x67144f, s * 4.8, 23, 10.6, 3, 0.65, 0.8, s * 0.38);
        p.ball(ROSE, s * 7, 19, 9, 1.7, 0.9, 0.89);
        p.ball(0x971943, s * 0.66, 19, 11, 0.97, 0.35, 0.5, -s * 0.37);
        p.put(
            new T.TorusGeometry(2.8, 0.8, 6, 16),
            GOLD,
            s * 4.6,
            32,
            4,
            1,
            1,
            1,
        );
        p.ball(GOLD, s * 6, 35, 4, 1.1, 1.1, 1.1);
    }
    star(p, 0, 34, 6, 4.8);
    p.ball(GOLD, -12, 16, 8, 0.75, 6.5, 0.75, 0.49);
    star(p, -14.6, 20.6, 9, 3.8);
}

export function bossParts(
    kind: 'elder' | 'queen',
    body: Parts,
    left: Parts,
    right: Parts,
): void {
    if (kind === 'elder') elder(body, left, right);
    else queen(body, left, right);
}
