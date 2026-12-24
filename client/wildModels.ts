import * as T from 'three';
import type { Parts } from './modelParts.ts';

const INK = 0x281933;
const CREAM = 0xfff4d2;
const ROSE = 0xff6182;
const GOLD = 0xffb231;

function expression(p: Parts, y: number, z: number, w: number, smile = false) {
    for (const s of [-1, 1]) {
        if (smile) {
            p.put(new T.TorusGeometry(2.02, .68, 5, 9, Math.PI), INK,
                s * w, y - .3, z, 1, .94, 1, 0, 0, s * .38);
        } else {
            p.ball(INK, s * w, y, z, 2.24, 2.9, 1.36, 0, 0, s * 0.34);
            p.ball(0xffffff, s * w - 0.38, y + 1.06, z + 1.1, 0.78, 0.84, 0.45);
        }
        p.ball(
            ROSE,
            s * (w + 3.1),
            y - 2.33,
            z - 1.75,
            2.4,
            1.36,
            1.12,
            0,
            0,
            s * 0.68,
        );
    }
    p.ball(0x762039, 0, y - 2.68, z + 1, 2.1, 1.96, 1);
    p.ball(0xff7986, 0, y - 3.35, z + 1.74, 1.48, 1, 0.43);
}

// 叶耳向两侧展开，耳背的深绿边缘在草地和雪地上都能辨认。
function hare(p: Parts, left: Parts, right: Parts) {
    const leaf = 0x308622;
    const lime = 0xa6e736;
    p.ball(leaf, 0, 15, 0, 15.6, 13.7, 13.6, 0, 0, 0, 16);
    p.ball(CREAM, 0, 15, 5, 13.9, 11.6, 10.2, 0, 0, 0, 16);
    p.ball(0xfffaec, 0, 11, -13, 5, 5, 5);
    expression(p, 16.5, 14.5, 5.4);
    for (const s of [-1, 1]) {
        const paw = s < 0 ? left : right;
        const angle = -s * 0.72;
        p.ball(leaf, 13 * s, 30, -2, 6.7, 13.6, 4.3, angle);
        p.ball(lime, 13 * s, 30, 0, 5.12, 11.38, 3.1, angle);
        p.ball(0xffef8c, 13 * s, 30, 2.56, 1.28, 9, 0.8, angle);
        p.ball(lime, 5 * s, 25, 8, 3.5, 7.7, 1.78, s * 1.2, -0.43);
        paw.ball(leaf, s * 12, 8, 6, 4.1, 5.5, 3.9, -s * 0.27);
        paw.ball(CREAM, s * 7, 3.7, 4.7, 5.4, 3.68, 6.8);
        paw.ball(CREAM, s * 7, 4, 9.2, 3.6, 2.5, 2.6);
    }
    for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        p.ball(
            ROSE,
            6 + 3 * Math.sin(a),
            26 + 3 * Math.cos(a),
            10,
            2.4,
            2.45,
            1.65,
        );
    }
    p.ball(GOLD, 6, 26, 11.6, 2.46, 2.5, 1.86);
}

function lantern(p: Parts, left: Parts, right: Parts) {
    const plum = 0x4f257a;
    const mint = 0x47e5bf;
    p.ball(plum, 0, 13, -5, 18, 13, 16, 0, 0, 0, 16);
    p.put(
        new T.TorusGeometry(16.9, 1.55, 6, 20),
        GOLD,
        0,
        12,
        -5,
        1.05,
        0.94,
        1,
        0,
        Math.PI / 2,
    );
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        p.ball(
            i % 2 ? 0x964de2 : 0x7953de,
            12 * Math.sin(a),
            19,
            11 * Math.cos(a) - 5,
            5.6,
            5.2,
            5.4,
            0,
            0,
            a,
        );
    }
    p.ball(0x9983ff, 0, 14, 13, 12.3, 10.4, 10.6, 0, 0, 0, 16);
    p.ball(0xc9c0ff, -3.6, 21, 19.9, 2.8, 1.22, 1.4, 0.36, -0.4);
    expression(p, 15.4, 22.8, 4.8, true);
    for (const s of [-1, 1]) {
        const paw = s < 0 ? left : right;
        paw.ball(0x7651b7, s * 13, 5, 7, 5.7, 4.8, 7.6, s * 0.4);
        paw.ball(mint, s * 14, 6, 12, 3.4, 3.4, 2.98);
        paw.ball(0x7651b7, -s * 11, 5, -14, 5, 5, 6.6);
    }
    // 六角灯罩后移，避免遮住小龟的脸。
    p.put(new T.CylinderGeometry(7.5, 8, 2.6, 6), GOLD, 0, 25, -6, 1, 1, 1);
    p.put(new T.CylinderGeometry(6.5, 6.5, 9.8, 6), mint, 0, 31, -6, 1, 1, 1);
    for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        p.put(new T.CylinderGeometry(.7, .7, 10, 5), plum,
            6.5*Math.sin(a), 31, 6.5*Math.cos(a)-6, 1, 1, 1);
    }
    for (const s of [-1,1]) p.put(new T.OctahedronGeometry(1), 0xfffec7, s*3,31,-.86,1.9,2.7,.9);
    p.put(new T.CylinderGeometry(8, 8.8, 1.4, 6), GOLD, 0, 36, -6, 1, 1, 1);
    p.put(new T.CylinderGeometry(3.2, 9.6, 3.8, 6), plum, 0, 38, -6, 1, 1, 1);
    p.ball(GOLD, 0, 40, -6, 2.4, 2.6, 2.4);
}

function frost(p: Parts, left: Parts, right: Parts) {
    const blue = 0x3156d4;
    const ice = 0x47dcff;
    p.ball(blue, 0, 17, 0, 13.8, 13.7, 12.5, 0, 0, 0, 16);
    p.ball(0xb3faff, 0, 16, 5.2, 12.46, 10.86, 9.6, 0, 0, 0, 16);
    expression(p, 17, 13.98, 4.8);
    for (const s of [-1,1]) p.ball(0x183584, s*4.9, 19.6, 13.8, 2.6, .67, .76, s*.36);
    p.put(new T.OctahedronGeometry(1), ice, 0, 3, 0, 5.1, 6, 5.1);
    for (const s of [-1, 1]) {
        const wing = s < 0 ? left : right;
        for (let i = 0; i < 3; i++) {
            const a = s * (0.76 + i * 0.64);
            const x = s * (i === 1 ? 19 : 16);
            const y = 24 - i * 6.6;
            wing.put(
                new T.OctahedronGeometry(1),
                i === 1 ? ice : 0x6485ff,
                x,
                y,
                -2,
                4.6,
                9.3 - i,
                3.6,
                -a,
            );
            wing.put(
                new T.OctahedronGeometry(1),
                0xe9ffff,
                x,
                y,
                0,
                2.1,
                6 - i,
                1.94,
                -a,
            );
        }
        p.ball(ice, s * 9.7, 11, 7, 3.8, 4.65, 3.1, -s * 0.36);
    }
    for (const s of [-1, 0, 1]) {
        p.put(
            new T.OctahedronGeometry(1),
            ice,
            s * 9,
            s ? 29 : 32,
            0,
            5,
            s ? 8 : 10,
            5,
            -s * 0.52,
        );
        p.put(
            new T.OctahedronGeometry(1),
            0xe9ffff,
            s * 9,
            s ? 29 : 32,
            3,
            2.36,
            s ? 5 : 7,
            2.66,
            -s * 0.52,
        );
    }
    p.put(new T.OctahedronGeometry(1), blue, 0, 25, 11, 3.6, 4.67, 2.2);
    for (let i = 0; i < 3; i++)
        p.ball(0xd4ffff, 0, 25, 13.15, .72, 3.6, .77, i * Math.PI / 3);
}

export function wildParts(
    variant: number,
    body: Parts,
    left: Parts,
    right: Parts,
) {
    if (variant === 1) hare(body, left, right);
    if (variant === 2) lantern(body, left, right);
    if (variant === 3) frost(body, left, right);
}
