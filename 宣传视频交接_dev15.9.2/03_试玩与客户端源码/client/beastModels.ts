import * as T from 'three';
import type { Parts } from './modelParts.ts';

const MINT = 0x45e8af;
const CORAL = 0xff4459;
const LILAC = 0xae54fa;
const GOLD = 0xffb936;
const STEEL = 0xaca8c8;
const SLATE = 0x534664;
const PINK = 0xff769e;

// 保持与原画相同的眼距和嘴部高光。五官沿椭球表面排布，侧转时仍贴合脸颊。
function face(p: Parts, y: number) {
    for (const s of [-1, 1]) {
        p.ball(
            0x432136,
            s * 5.2,
            y + 1,
            12.4,
            1.85,
            2.65,
            1.2,
            0,
            0,
            s * 0.3,
            9,
        );
        p.ball(
            0xffffff,
            s * 5.2 - 0.25,
            y + 2,
            13.43,
            0.72,
            0.83,
            0.48,
            0,
            0,
            0,
            7,
        );
        p.ball(
            PINK,
            s * 8.2,
            y - 1.7,
            11.05,
            2.6,
            1.68,
            0.84,
            0,
            0,
            s * 0.52,
            9,
        );
    }
    p.ball(0x762138, 0, y - 2, 13.05, 2.9, 2.65, 0.96);
    p.ball(0xff697e, 0, y - 3.06, 13.79, 2.14, 1.38, 0.45);
}

function horn(p: Parts, s: number) {
    const nodes: T.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
        const a = Math.PI * (1 - i / 6);
        const radius = 6.9 - i * 0.43;
        nodes.push(
            new T.Vector3(
                s * (12.2 + radius * Math.cos(a)),
                26 + radius * Math.sin(a),
                2 + i * 0.58,
            ),
        );
    }
    const path = new T.CatmullRomCurve3(nodes);
    const tube = new T.TubeGeometry(path, 24, 3.4, 9, false);
    const v = tube.attributes.position;
    const point = new T.Vector3();
    for (let i = 0; i <= 24; i++) {
        const center = path.getPointAt(i / 24);
        const radius = (1.18 - i * 0.029) * (i % 4 === 2 ? 0.93 : 1);
        for (let j = i * 10; j < i * 10 + 10; j++) {
            point
                .fromBufferAttribute(v, j)
                .sub(center)
                .multiplyScalar(radius)
                .add(center);
            v.setXYZ(j, point.x, point.y, point.z);
        }
    }
    tube.computeVertexNormals();
    p.put(tube, 0xffc488, 0, 0, 0, 1, 1, 1);
    const tip = nodes[12];
    p.ball(0xffcf95, tip.x, tip.y, tip.z, 1.7, 1.7, 1.7);
}

function helmet(p: Parts) {
    p.ball(SLATE, 0, 19, -3, 16, 14, 15, 0, 0, 0, 18);
    p.ball(STEEL, 0, 23, -1, 16.7, 9.5, 16, 0, 0, 0, 20);
    for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
            p.ball(
                SLATE,
                s * (2.7 + i * 4),
                25,
                14.45 - i * i * 0.91,
                1.12,
                3.1 - i * 0.34,
                0.85,
                -s * 0.14,
                -0.25,
                s * i * 0.29,
                8,
            );
        }
        p.ball(GOLD, s * 15.6, 21, 2, 2, 4, 4);
        p.ball(STEEL, s * 16.6, 21, 2, 1.6, 2.9, 3);
    }
    p.ball(0xf2e9ff, 0, 26, 11, 1.1, 7.1, 4.4, 0, -0.72);
    p.ball(SLATE, 0, 32, -2, 4.4, 2.3, 4.2);
    for (const s of [-1, 1]) {
        p.ball(0xd231e3, s * 2.6, 35.4, -6, 3.2, 4.5, 7.7, 0, 0.52, -s * 0.4);
    }
}

function guardArms(left: Parts, right: Parts) {
    left.ball(LILAC, -14, 10, 7, 4, 4.5, 5);
    left.ball(STEEL, -14.5, 14, 6, 4.6, 3.4, 4.8);
    left.put(
        new T.OctahedronGeometry(1),
        0xdef4ff,
        -18,
        22,
        11,
        3.8,
        9,
        2.5,
        0.24,
    );
    left.ball(GOLD, -16, 14, 11, 5.5, 1.6, 1.7, 0.24);
    left.ball(GOLD, -15, 10, 11, 1.4, 5.4, 1.45, 0.24);
    left.ball(LILAC, -15, 10, 12, 3.2, 3.2, 3.2);
    left.put(new T.OctahedronGeometry(2.2), 0xc51673, -16, 14, 13, 1, 1, 0.7);
    const shape = new T.Shape();
    shape.moveTo(0, -9);
    shape.quadraticCurveTo(-8, -6, -8, 2);
    shape.lineTo(-8, 6);
    shape.lineTo(0, 9);
    shape.lineTo(8, 6);
    shape.lineTo(8, 2);
    shape.quadraticCurveTo(8, -6, 0, -9);
    const rim = new T.ExtrudeGeometry(shape, {
        depth: 1.5,
        bevelSize: 0.7,
        bevelThickness: 0.7,
        bevelSegments: 2,
        curveSegments: 4,
    });
    right.put(rim.clone(), SLATE, 13, 10, 14, 0.82, 0.82, 0.44);
    right.put(rim, STEEL, 13, 10, 12, 1, 1, 1);
    for (const angle of [0, Math.PI / 2]) {
        right.put(
            new T.OctahedronGeometry(1),
            GOLD,
            13,
            10,
            15,
            2.1,
            5,
            2,
            angle,
        );
    }
    for (const s of [-1, 1]) right.ball(GOLD, 13 + s * 6.6, 15, 14.6, 1, 1, 1);
}

export function beastParts(
    kind: 'sprinter' | 'ram' | 'guard',
    body: Parts,
    left: Parts,
    right: Parts,
): void {
    const bunny = kind === 'sprinter';
    const guard = kind === 'guard';
    const color = bunny ? MINT : guard ? LILAC : CORAL;
    body.ball(color, 0, 14, 0, 15, 12.6, 13, 0, 0, 0, 18);
    face(body, guard ? 14.7 : 16.6);
    if (guard) {
        helmet(body);
        guardArms(left, right);
    } else {
        body.ball(0xfff9e2, -3.6, 24.2, 7.3, 2.4, 1.1, 1.5, 0.2, -0.5);
        if (bunny) body.ball(0xa3ffda, 0, 10, -13, 5, 5, 5);
    }
    for (const s of [-1, 1]) {
        const limb = s < 0 ? left : right;
        if (bunny) {
            limb.ball(MINT, s * 8, 30, -4, 4.9, 12.3, 4.6, -s * 0.34, -0.47);
            limb.ball(PINK, s * 8, 30, -0.41, 2.9, 8.8, 1.6, -s * 0.34, -0.47);
        } else if (!guard) horn(body, s);
        if (!guard) limb.ball(color, s * 13, 10, 5, 4, 3.9, 4.7, s * 0.27);
        const foot = guard ? body : limb;
        foot.ball(color, s * 7.5, 4, 4.4, 4.3, 4, 6, 0, 0.12);
        if (kind === 'ram') limb.ball(color, s * 7.6, 4, -6.3, 4.2, 4, 4.4);
    }
}
