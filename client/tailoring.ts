import * as T from 'three';
import { Parts } from './modelParts.ts';
import type { Armor } from '../shared/equipment.ts';
import { ARMOR_TONES } from './armorTrim.ts';

const GOLD = 0xe9b665;
export const FABRICS = [
    { main: 0x4d85e0, deep: 0x233e85, light: 0xfff6df, gem: 0x4ec4ff },
    { main: 0x713bb0, deep: 0x391c60, light: 0xc593ff, gem: 0xb662ff },
    { main: 0x468144, deep: 0x1c533a, light: 0xb9d678, gem: 0x32db9e },
    { main: 0xfff5e4, deep: 0x4d3740, light: 0xbad9df, gem: 0x16bfc2 },
];
type V = [number, number, number];
// 沿空间曲线逐截面收尖，发束和滚边共用。
export function strand(
    p: Parts,
    color: number,
    path: V[],
    width: number,
    taper = 0.1,
    depth = 1,
) {
    const curve = new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v)));
    const n = path.length * 4;
    const tube = new T.TubeGeometry(curve, n, 1, 10, false);
    const pos = tube.attributes.position;
    for (let i = 0; i <= n; i++) {
        const t = i / n,
            center = curve.getPointAt(t);
        const r =
            width *
            (taper + (1 - taper) * Math.pow(Math.sin(Math.PI * t), 0.58));
        for (let j = 0; j <= 10; j++) {
            const k = i * 11 + j;
            pos.setXYZ(
                k,
                center.x + (pos.getX(k) - center.x) * r,
                center.y + (pos.getY(k) - center.y) * r,
                center.z + (pos.getZ(k) - center.z) * r * depth,
            );
        }
    }
    tube.computeVertexNormals();
    const normals = tube.attributes.normal;
    const n0 = new T.Vector3(),
        n1 = new T.Vector3();
    for (let i = 0; i <= n; i++) {
        const start = i * 11;
        n0.fromBufferAttribute(normals, start);
        n1.fromBufferAttribute(normals, start + 10);
        n0.add(n1).normalize();
        for (const j of [start, start + 10])
            normals.setXYZ(j, n0.x, n0.y, n0.z);
    }
    p.put(tube, color, 0, 0, 0, 1, 1, 1);
    if (width > 1.8) {
        const rgb = tube.attributes.color;
        for (let i = 0; i < rgb.count; i++) {
            const value =
                0.76 + 0.38 * Math.sin((Math.PI * Math.floor(i / 11)) / n);
            rgb.setXYZ(
                i,
                value * rgb.getX(i),
                value * rgb.getY(i),
                value * rgb.getZ(i),
            );
        }
    }
}
type Surface = (u: number, v: number) => V;
// 正反两面分别计算法线，转身时也能看见披风内衬。
function panel(p: Parts, color: number, at: Surface, trim: boolean) {
    const cols = 20,
        rows = 12;
    const xyz: number[] = [],
        tri: number[] = [];
    for (let y = 0; y <= rows; y++)
        for (let x = 0; x <= cols; x++) {
            xyz.push(...at(x / cols, y / rows));
            if (x && y) {
                const i = y * (cols + 1) + x,
                    j = i - cols - 1;
                tri.push(j - 1, j, i, j - 1, i, i - 1);
            }
        }
    for (const reverse of [false, true]) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
        const uv = [];
        for (let y = 0; y <= rows; y++)
            for (let x = 0; x <= cols; x++) uv.push(x / cols, y / rows);
        geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        geo.setIndex(reverse ? tri.slice().reverse() : tri);
        geo.computeVertexNormals();
        p.put(geo, color, 0, 0, 0, 1, 1, 1);
        const attr = geo.attributes.color;
        for (let i = 0; i < attr.count; i++) {
            const k = 0.58 + (0.48 * Math.floor(i / (cols + 1))) / rows;
            attr.setXYZ(
                i,
                k * attr.getX(i),
                k * attr.getY(i),
                k * attr.getZ(i),
            );
        }
    }
    if (trim)
        strand(
            p,
            GOLD,
            Array.from({ length: 11 }, (_, i) => at(i / 10, 1)),
            0.28,
            1,
        );
}
export function robe(
    p: Parts,
    set: number,
    q: number,
    mage: boolean,
    jade = false,
    armor?: Armor,
    role = -1,
) {
    const c =
            armor && role < 0 ? { ...ARMOR_TONES[armor], gem: FABRICS[set].gem }
            : jade && set === 0
                ? {
                      main: 0xf7f1e1,
                      light: 0xfff9ec,
                      deep: 0x1a999a,
                      gem: 0x35e6bf,
                  }
                : FABRICS[set],
        accent = jade
            ? 0x10b4b6
            : set === 3
              ? mage
                  ? 0x785cb7
                  : 0x14acb6
              : c.main;
    const lining = role >= 0 && set !== 1 && (set === 2 || role === 0 || mage);
    const facing = armor ? ARMOR_TONES[armor].main : c.light;
    p.put(
        new T.CylinderGeometry(9.3, 8.9, 13, 24),
        lining ? (set === 2 ? 0xe2f0cf : 0xf9f2dd) : c.main,
        0,
        3,
        0,
        1,
        1,
        0.91,
    );
    p.ball(c.main, 0, 7, 0, 10, 5, 8.7);
    const count = role === 1 ? 6 : set === 2 ? 8 : 5;
    const drop = role < 0 ? 0 : [9,9,13,16,14,7][role] +
        (armor === "cloth" ? 1.6 : armor === "leather" ? -1.2 : 0);
    for (let i = 0; i < count; i++) {
        const a = ((i + 0.5) * 2 * Math.PI) / count;
        const cut: Surface = (u, v) => {
            const theta =
                a +
                (u - 0.5) * ((2 * Math.PI) / count) * (1.29 - 0.27 * v) +
                0.32 * (1 - v);
            // 在原裁片上形成从腰间散开的褶，边缘保持原半径，滚边跟随同一曲面。
            const arch = Math.sin(Math.PI * u);
            const fold = arch * Math.cos(4 * Math.PI * u + 0.7 * v);
            const flare = role >= 0 ? [6,7,8,10,9,6][role] : armor === 'leather' ? 4 : armor === 'cloth' ? 9 : 7;
            const r = 8.6 + v * (flare + arch * 1.6 + fold * 0.68) + (i % 2) * 0.5;
            const tip = role === 1 ? 1.5 * arch :
                set === 2 ? 4 * arch :
                set === 1 || role === 4 ? (1 - Math.abs(2*u - 1)) * 4 : 1.7 * arch;
            return [
                Math.sin(theta) * r,
                -2 -
                    v *
                        ((drop || (armor === 'cloth' ? 16 : armor === 'leather' ? 7 :
                            armor ? 11 : mage ? 14 : jade ? 13 : 10)) +
                            tip -
                            2.6 * Math.cos(theta)),
                Math.cos(theta) * r * 0.78,
            ];
        };
        panel(
            p,
            lining && (i === 0 || i === count - 1) ? 0xfff1d9 :
                i % 2 === 0 ? c.main : set === 3 ? c.light : c.deep,
            cut,
            role >= 0 || q >= 1,
        );
        if ((jade || armor === 'cloth' || (role >= 0 && set === 0)) && (i === 0 || i === count - 1)) {
            // 金线沿裁片卷回，转身时纹样与褶皱保持同一深度。
            const cloud: V[] = [];
            for (const [u, v] of [
                [0.08, 0.88],
                [0.26, 0.78],
                [0.44, 0.81],
                [0.59, 0.68],
                [0.76, 0.71],
                [0.75, 0.82],
                [0.64, 0.8],
            ]) {
                const [x, y, z] = cut(i ? 1 - u : u, v);
                cloud.push([x * 1.021, y, z * 1.021]);
            }
            strand(p, GOLD, cloud, 0.3, 0.16);
        }
    }
    if (role === 1) {
        // Rounded cuirass. The narrow centre inlay follows the worn armour material.
        p.ball(GOLD,0,3,4,10.8,6.1,6.8);
        p.ball(c.deep,0,3.4,4.3,10.6,5.5,6.7);
        p.put(new T.OctahedronGeometry(),facing,0,3,10.5,8,4.4,1.7);
    } else if (role === 5) {
        p.ball(0x734125,0,3,0,9.8,6,9);
        p.put(new T.BoxGeometry(),0x613421,6,-4,9,6,6,3,-.18);
        p.put(new T.BoxGeometry(),0xb66d37,6,-2.8,10.6,6.4,3,1,-.18);
        p.ball(GOLD,6,-3.7,11.1,1,1,.45);
    }
    if ((role < 0 ? q >= 3 : set === 2 || role === 4 || role === 1) && !jade)
        for (const s of [-1, 1]) {
            panel(
                p,
                set === 2 ? c.main : c.light,
                (u, v) => {
                    const theta = s * (0.12 + u * 1.28 + v * 0.35);
                    const r = 9 + (role === 5 ? 8 : 10) * v;
                    return [
                        r * Math.sin(theta),
                        -2 - v * (6 + 3 * Math.sin(Math.PI * u)),
                        r * 0.8 * Math.cos(theta),
                    ];
                },
                role >= 0 || q >= 4,
            );
        }
    for (const s of [-1, 1]) {
        strand(
            p,
            c.light,
            [
                [s * 7, 10, 5],
                [s * 4, 6, 7.8],
                [-s * 2, 0, 8.3],
            ],
            1.5,
            0.86,
            0.55,
        );
        strand(
            p,
            GOLD,
            [
                [s * 6, 10, 6],
                [s * 3, 6, 8.2],
                [-s * 3, 0, 8.6],
            ],
            0.42,
            1,
        );
    }
    p.put(
        new T.CylinderGeometry(10.1, 10.6, 3.8, 24),
        armor && role >= 0 ? facing : set === 1 ? c.deep : 0x654236,
        0,
        -1.6,
        0,
        1,
        1,
        0.91,
    );
    p.ball(accent, 0, -2, 0, 10.8, 1.9, 10, 0.08);
    if (q >= 2) {
        for (const s of [-1, 1]) {
            strand(
                p,
                GOLD,
                [
                    [s * 10.2, -2 + s * 0.8, 2],
                    [s * 8.3, -2.5 + s * 0.7, 6.4],
                    [s * 5, -2.9 + s * 0.4, 8.7],
                    [s * 1.7, -3.2, 9.6],
                ],
                0.37,
                0.7,
            );
        }
    }
    p.ball(GOLD, 0, -2, 10, 2.9, 2.6, 1);
    p.put(new T.OctahedronGeometry(), c.gem, 0, -2, 11, 2.1, 2.4, 1.1);
    if (jade || role === 2 || (mage && role !== 5)) {
        for (const s of [-1, 1]) {
            p.ball(jade ? 0x11ac99 : c.main, s * 2.15, -2, 10.95, 1.85, 1.55, 0.86);
            strand(
                p,
                GOLD,
                [
                    [s * 4, -1, 9.5],
                    [s * 7, 0, 7.7],
                    [s * 9, 0.6, 4.8],
                ],
                0.38,
                0.6,
            );
        }
        p.ball(jade ? 0x7bffe0 : c.gem, 0, -1.6, 12.2, 1.45, 1.55, 0.7);
        p.ball(GOLD, 0, -5.6, 12, 1.25, 1.3, 1.25);
        for (let i = -2; i <= 2; i++)
            strand(
                p,
                i % 2 ? 0xffc24a : 0xe99023,
                [
                    [0, -6, 12],
                    [i * 0.52, -9, 13],
                    [i * 0.95, -12, 14],
                ],
                0.62,
                0.8,
            );
    }
    if (set === 1 && (role >= 0 || q >= 3)) {
        p.put(new T.OctahedronGeometry(), GOLD, 0, -2, 11, 4.1, 1.6, 0.7);
        p.put(new T.OctahedronGeometry(), GOLD, 0, -2, 11, 1.6, 4.1, 0.7);
        p.put(new T.OctahedronGeometry(), c.gem, 0, -2, 12, 2.3, 2.6, 0.9);
    }
    if ((!jade && set === 3) || ((q >= 2 || role >= 0) && set === 2))
        for (const s of [-1, 1])
            p.ball(accent, s * 2, -6, 11, 1.6, 4.6, 0.9, s * 0.43);
    p.ball(accent, 0, 9, -1, 11, 3.3, 10.7, -0.12);
    p.ball(set === 3 || jade ? accent : c.deep, 0, 8, 0, 11.1, 2.7, 10.6, 0.17);
    strand(
        p,
        jade ? 0x008d96 : set === 3 ? accent : c.main,
        [
            [-9, 7.4, 5.5],
            [-5, 6.5, 9.4],
            [1, 6.5, 10.5],
            [8, 8.6, 7.1],
        ],
        0.72,
        0.15,
    );
}
export function drape(
    p: Parts,
    set: number,
    q: number,
    mage: boolean,
    jade = false,
    role = -1,
) {
    const c = jade
            ? { main: 0x13bdca, deep: 0x03878d, light: 0x93f4e4 }
            : FABRICS[set],
        sign = mage ? -1 : 1;
    const ribbons = role < 0 ? set === 0 || set === 3 : role === 2;
    const length = role >= 0 ? [14,12,38,22,18,24][role] : q >= 3 || set === 3 || jade ? 35 : 29;
    p.ball(set === 3 ? 0x009caa : c.deep, 0, 0, -1, 5.3, 3.2, 4.1);
    for (let i = 0; i < (ribbons ? 2 : 1); i++) {
        const at: Surface = (u, v) => {
            const wave = Math.sin(v * 7 + u * 1.1 + i * 1.6);
            const width = ribbons ? 5 + 4 * v : 5 + 20 * v;
            const edge = role >= 0 ? (set===2 ? 3.1 : 1.9) * Math.sin(Math.PI*u) :
                set === 2
                    ? Math.sin(u * 10) * 3.5
                    : set === 1
                      ? Math.cos(u * 12) * 2
                      : 3 * Math.cos(u * 4);
            return [
                sign * (v * (length - i * 5 + edge) + (1 - v) * (u - 0.5) * 4),
                -v * (ribbons ? 1 + i * 14 : 12) +
                    (u - 0.5) * width +
                    (wave - 0.4) * 3.2 * Math.min(1, v * 3),
                -2 - 15 * v + 2.2 * Math.sin(u * 7 + v * 3) * v + i * 2,
            ];
        };
        panel(
            p,
            set === 3 ? (i ? 0x008b99 : 0x16c4c9) : i ? c.deep : c.main,
            at,
            q >= 3 && !ribbons,
        );
        if (set === 1 && (q >= 2 || role >= 0)) {
            const points: V[] = [];
            for (let j = 0; j < 5; j++) {
                const pt = at(0.44 + 0.14 * Math.sin(j * 2), 0.46 + j * 0.11);
                pt[2] += 0.15;
                points.push(pt);
                p.put(
                    new T.OctahedronGeometry(),
                    0xffecff,
                    ...pt,
                    0.68,
                    1.2,
                    0.8,
                );
            }
            strand(p, 0xd7bbfa, points, 0.13, 1);
            const reverse: V[] = points.map(([x, y, z]) => [x, y, z - 0.46]);
            strand(p, 0xc09ce8, reverse, 0.12, 1);
        }
        if (set === 2)
            for (const u of [0.28, 0.73])
                strand(
                    p,
                    c.light,
                    [at(0.5, 0.28), at(u, 0.7), at(u, 0.95)],
                    0.38,
                    0.25,
                );
    }
}
export function hairpin(p: Parts, set: number, q: number, mage: boolean) {
    const c = FABRICS[set],
        s = mage ? -1 : 1;
    const x = s * (mage ? 14 : 12),
        y = mage ? 6 : 13,
        z = mage ? 15 : 15.4;
    if (!mage) p.ball(c.deep, x, y, 12, 2.4, 2.4, 4);
    if (set === 1) {
        p.put(
            new T.TorusGeometry(3.9, 1.1, 8, 24, 4.4),
            GOLD,
            x,
            y + 3,
            z,
            1,
            1,
            1,
            1.57,
        );
        p.put(new T.OctahedronGeometry(), GOLD, x, y - 2, z, 2.3, 3, 1.2);
    } else {
        for (let j = 0; j < (set === 2 ? 3 : 2); j++) {
            p.ball(
                set === 0 ? 0xfff9ef : j ? c.light : c.main,
                x + s * (j * 3 - 1),
                y + 3,
                z,
                1.8,
                5,
                1.3,
                -s * (j - 0.6) * 0.73,
            );
        }
    }
    p.ball(GOLD, x, y - 1, z + 1, 2.5, 2.5, 1.4);
    p.ball(c.gem, x, y - 1, z + 2, 1.9, 1.9, 1.1);
    if (q >= 3)
        p.ball(c.light, x + s * 1.4, y - 4, z + 1, 0.85, 2.5, 0.8, s * 0.38);
    if (q === 5) p.ball(0xffffff, x - 0.5, y - 0.3, z + 3, 0.55, 0.55, 0.3);
}
