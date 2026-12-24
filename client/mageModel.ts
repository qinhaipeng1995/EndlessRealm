import * as T from 'three';
import { Parts } from './modelParts.ts';

const VIOLET = 0x7652bb;
const GOLD = 0xffc04a;

// 利用逐圈偏移的帽冠形成柔软的弯尖轮廓。局部原点在帽檐中心。
export function mageHat(p: Parts, dye?: {main: number; deep: number; gem: number}) {
    const INDIGO = dye?.deep ?? 0x49347e;
    const VIOLET = dye?.main ?? 0x7652bb;
    const CYAN = dye?.gem ?? 0x22cced;
    p.ball(INDIGO, 0, -0.9, 0, 30.5, 2.4, 26, 0, 0, 0, 36);
    p.ball(VIOLET, 0, 0, 0, 30, 2.3, 25.8, 0, 0, 0, 36);
    const rings = [
        [0, 0, 19],
        [0, 5, 17],
        [-1, 11, 14],
        [-4, 16, 10],
        [-9, 19, 7],
        [-15, 19, 5],
        [-21, 16, 3],
        [-25, 11, 0.45],
    ];
    const path = new T.CatmullRomCurve3(
        rings.map(([x, y]) => new T.Vector3(x, y, x * 0.45)),
    );
    const vertices: number[] = [],
        indices: number[] = [];
    const steps = 28,
        sides = 32;
    for (let i = 0; i <= steps; i++) {
        const u = i / steps,
            center = path.getPoint(u),
            tangent = path.getTangent(u);
        const right = new T.Vector3()
            .crossVectors(tangent, new T.Vector3(0, 0, 1))
            .normalize();
        const front = new T.Vector3().crossVectors(right, tangent);
        const k = Math.min(
            rings.length - 2,
            Math.floor(u * (rings.length - 1)),
        );
        const r = T.MathUtils.lerp(
            rings[k][2],
            rings[k + 1][2],
            u * (rings.length - 1) - k,
        );
        for (let j = 0; j < sides; j++) {
            const a = (j * Math.PI * 2) / sides;
            const point = center
                .clone()
                .addScaledVector(right, r * Math.cos(a))
                .addScaledVector(front, r * Math.sin(a));
            vertices.push(point.x, point.y, point.z);
            const n = i * sides + j,
                m = i * sides + ((j + 1) % sides);
            if (i < steps)
                indices.push(n, n + sides, m, m, n + sides, m + sides);
        }
    }
    const cone = new T.BufferGeometry();
    cone.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    cone.setAttribute(
        'uv',
        new T.Float32BufferAttribute(
            new Float32Array((vertices.length / 3) * 2),
            2,
        ),
    );
    cone.setIndex(indices);
    cone.computeVertexNormals();
    p.put(cone, INDIGO, 0, 0, 0, 1, 1, 1);
    p.ball(GOLD, -25, 11, -11, 1.9, 2.2, 1.9);
    p.put(
        new T.CylinderGeometry(16.7, 19.6, 6, 36),
        CYAN,
        -0.45,
        5,
        0,
        1,
        1,
        1,
    );
    for (const y of [2, 8])
        p.put(
            new T.TorusGeometry(y === 2 ? 19.4 : 16.65, 0.58, 6, 36),
            GOLD,
            -0.45,
            y,
            0,
            1,
            1,
            1,
            0,
            Math.PI / 2,
        );
    if (dye) return;
    const moon = new T.Shape();
    moon.moveTo(3, 6);
    moon.bezierCurveTo(-9, 7, -9, -7, 3, -6);
    moon.bezierCurveTo(-3, -4, -3, 4, 3, 6);
    p.put(
        new T.ExtrudeGeometry(moon, {
            depth: 1,
            bevelSegments: 2,
            bevelSize: 0.5,
            bevelThickness: 0.5,
        }),
        GOLD,
        -3,
        8,
        18.6,
        1,
        1,
        1,
        0.12,
        -0.22,
    );
    p.put(new T.OctahedronGeometry(1), 0xfff4a2, 1, 8, 19, 2, 3, 1.8);
}

export function mageCape(p: Parts) {
    for (const s of [-1, 0, 1]) {
        const len = s ? 12 : 15;
        p.ball(
            GOLD,
            s * 7,
            -6,
            -11,
            6.6,
            1.4,
            len,
            -s * 0.18,
            -0.46,
            -s * 0.21,
        );
        p.ball(
            VIOLET,
            s * 7,
            -5,
            -10,
            6.6,
            1.6,
            len,
            -s * 0.18,
            -0.46,
            -s * 0.21,
        );
    }
}
