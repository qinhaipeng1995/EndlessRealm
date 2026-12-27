import * as T from 'three';
import { Parts } from './modelParts.ts';

const BLUE = 0x5dbfff;
const PINK = 0xff73aa;
function smile(body: Parts, y: number, z: number, w: number) {
    for (const s of [-1, 1]) {
        const x = s * w;
        body.ball(0x48243a, x, y, z, 1.75, 2.38, 1.35);
        body.ball(0xffffff, x - 0.46, y + 0.91, z + 1.14, 0.74, 0.82, 0.39);
        body.ball(
            0xff6391,
            s * (w + 3),
            y - 2.7,
            z - 2,
            2.48,
            1.52,
            1.28,
            0,
            0,
            s * 0.6,
        );
    }
    body.ball(0x82243a, 0, y - 2.8, z + 1.54, 2.72, 2.3, 0.9);
    body.ball(0xff8793, 0, y - 3.72, z + 2.1, 1.97, 1.32, 0.54);
}

export function turtle(body: Parts, left: Parts, right: Parts) {
    body.ball(0xffdeb2, 0, 10, -3, 16, 8, 17);
    body.ball(0x413959, 0, 14, -4, 17, 13, 17, 0, 0, 0, 18);
    body.put(
        new T.TorusGeometry(16.6, 1.75, 7, 22),
        0x756284,
        0,
        11,
        -4,
        1,
        1,
        1,
        0,
        Math.PI / 2,
    );
    for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        body.put(
            new T.CylinderGeometry(6.5, 7, 2.4, 6),
            i % 2 ? 0x695d80 : 0x80739c,
            12.7 * Math.sin(angle),
            20,
            12.7 * Math.cos(angle) - 4,
            1,
            1,
            1,
            0,
            0.86,
            angle,
        );
    }
    body.put(
        new T.CylinderGeometry(7.5, 9.2, 2.8, 8),
        0x9585a7,
        0,
        26,
        -4,
        1,
        1,
        1,
    );
    body.ball(BLUE, 0, 14, 13, 12, 10.5, 10.7, 0, 0, 0, 18);
    body.ball(0xe4faff, -3, 21, 20, 2.4, 1.05, 1.05, 0.2, -0.53);
    smile(body, 15, 22.25, 4.6);
    for (const s of [-1, 1]) {
        const paw = s < 0 ? left : right;
        paw.ball(BLUE, s * 11, 5, 7, 5.5, 5, 7.2, 0.28 * s);
        paw.ball(BLUE, -s * 10, 5, -14, 5.4, 5, 6.9);
        paw.ball(0xd0f6ff, s * 12, 7, 12, 1.4, 1.3, 1);
    }
}

export function spirit(body: Parts, left: Parts, right: Parts) {
    body.ball(PINK, 0, 17, 0, 13.7, 13.3, 12.8, 0, 0, 0, 20);
    body.ball(0xfff2ef, -4, 25, 9, 2.8, 1.2, 1.1, 0.3, -0.4);
    smile(body, 18, 11.5, 4.9);
    body.ball(PINK, 1, 30, 0, 4.7, 6.4, 4.5, -0.81);
    body.ball(PINK, 5, 34, 0, 2.7, 4, 2.8, -0.48);
    body.ball(PINK, 5.5, 37, 0, 1.6, 3.5, 1.65, 0.52);
    body.ball(PINK, -2.7, 4, 0, 4.5, 2.8, 2.9, 0.38);
    body.ball(PINK, -3.8, 1, 0, 4, 1.6, 1.8, -0.58);
    for (const s of [-1, 1]) {
        const wing = s < 0 ? left : right;
        for (const high of [true, false]) {
            const x = s * (high ? 15 : 14),
                y = high ? 21 : 12;
            const tilt = s * (high ? -0.82 : 0.92);
            wing.ball(
                0xffda80,
                x,
                y,
                -4,
                high ? 5.5 : 4.2,
                high ? 11 : 7,
                1.6,
                tilt,
            );
            wing.ball(
                0xffefff,
                x,
                y,
                -3.6,
                high ? 4.9 : 3.6,
                high ? 10.4 : 6.4,
                1.65,
                tilt,
            );
            wing.ball(
                0xc5afff,
                x,
                y,
                -3,
                high ? 3.8 : 2.7,
                high ? 9 : 5,
                1.5,
                tilt,
            );
        }
        body.ball(PINK, s * 10, 13, 8, 3.6, 3.6, 3.7);
    }
    body.ball(0xffb432, -12, 18, 10, 1, 8, 1, 0.28);
    const points = new T.Shape();
    for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
            r = i % 2 ? 3.1 : 6;
        if (i) points.lineTo(Math.sin(a) * r, Math.cos(a) * r);
        else points.moveTo(0, r);
    }
    points.closePath();
    body.put(
        new T.ExtrudeGeometry(points, {
            depth: 1,
            bevelThickness: 0.8,
            bevelSize: 0.6,
            bevelSegments: 2,
        }),
        0xffc322,
        -14,
        25,
        11,
        1,
        1,
        1,
        0.22,
    );
    body.put(
        new T.OctahedronGeometry(2),
        0xfffaca,
        -14,
        25,
        13,
        0.7,
        1.6,
        0.8,
        -0.32,
    );
}
