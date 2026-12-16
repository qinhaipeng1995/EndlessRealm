import * as T from 'three';
import type { Appearance } from '../shared/appearance.ts';
import { Parts } from './modelParts.ts';

type Rig = {
    head: T.Object3D;
    body: T.Object3D;
    legs: T.Object3D[];
    arms: T.Object3D[];
    pivot: T.Object3D;
};
const GOLD = 0xffb933;
const SIDES = [-1, 1];
const STAFF_HEIGHTS = [26, 30, 24];
const COLORS = [
    { main: 0x00bed5, deep: 0x14619d, light: 0xcafcff, gem: 0x17f3ec },
    { main: 0x9a5beb, deep: 0x522887, light: 0xffd3fd, gem: 0xff4c9a },
    { main: 0x35c679, deep: 0x06786e, light: 0xd9ffb1, gem: 0xff6750 },
];

const enamel = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 38,
    specular: 0x504152,
});
function bevel(path: T.Shape, depth: number, size: number) {
    const mesh = new T.ExtrudeGeometry(path, {
        depth,
        bevelSegments: 2,
        bevelSize: size,
        bevelThickness: size,
        curveSegments: 5,
    });
    return mesh.translate(0, 0, -depth * 0.5);
}
function jewel(
    p: Parts,
    set: number,
    x: number,
    y: number,
    z: number,
    r: number,
    points = set === 1 ? 5 : 4,
) {
    const shape = new T.Shape();
    for (let i = 0; i < points * 2; i++) {
        const a = (Math.PI * i) / points;
        const scale = i % 2 === 0 ? 1 : points === 5 ? 0.57 : 0.69;
        const dx = Math.sin(a) * scale,
            dy = Math.cos(a) * scale;
        if (i) shape.lineTo(dx, dy);
        else shape.moveTo(dx, dy);
    }
    shape.closePath();
    p.put(bevel(shape, 0.32, 0.1), GOLD, x, y, z, r, r, r);
    p.ball(COLORS[set].gem, x, y, z + 0.25 * r, 0.47 * r, 0.55 * r, 0.29 * r);
    p.ball(
        0xffffff,
        x - 0.12 * r,
        y + 0.2 * r,
        z + 0.51 * r,
        0.12 * r,
        0.12 * r,
        0.05 * r,
    );
}

function diadem(p: Parts, set: number) {
    const c = COLORS[set];
    // 沿发际线倾斜的细环，后侧留出马尾位置，前侧不遮眼睛。
    p.put(
        new T.TorusGeometry(19.3, 2.25, 7, 32),
        c.deep,
        0,
        9,
        0,
        1,
        0.91,
        1,
        0,
        1.78,
    );
    p.put(
        new T.TorusGeometry(20, 1.1, 7, 32),
        GOLD,
        0,
        8.1,
        0,
        1,
        0.94,
        1,
        0,
        1.78,
    );
    for (const s of SIDES) {
        if (set === 1) {
            p.ball(c.light, s * 9, 10, 19.5, 5, 1.3, 1.5, s * 0.4);
            p.ball(GOLD, s * 15, 19, 17.5, 1.65, 1.65, 1.65);
        } else {
            const leaf = set === 2;
            for (let i = 0; i < (leaf ? 2 : 3); i++) {
                const x = leaf ? 10 + i * 6 : 13 + i * 3;
                const y = leaf ? 15 - i * 2 : 14 - i * 3;
                p.ball(
                    i === 0 ? c.main : c.light,
                    s * x,
                    y,
                    16 - i * 2,
                    leaf ? 4.8 : 3.5,
                    leaf ? 10 : 11,
                    2.5,
                    -s * (0.46 + i * 0.32),
                );
                p.ball(
                    i === 0 ? c.light : c.main,
                    s * x,
                    y - 1,
                    18 - i * 2,
                    0.85,
                    7,
                    1,
                    -s * (0.46 + i * 0.32),
                );
            }
        }
        p.ball(c.main, s * 19, 3, 8, 3.2, 5, 3);
        p.ball(GOLD, s * 19, 2, 10, 2.4, 2.4, 2);
        p.ball(c.main, s * 6, 8, 18, 8, 2, 2, s * 0.34);
    }
    if (set === 1) {
        const crown = new T.Shape();
        crown.moveTo(-13, 10);
        crown.lineTo(-15, 19);
        crown.lineTo(-7, 14);
        crown.lineTo(0, 24);
        crown.lineTo(7, 14);
        crown.lineTo(15, 19);
        crown.lineTo(13, 10);
        crown.lineTo(0, 6);
        crown.closePath();
        p.put(bevel(crown, 1.6, 0.8), c.main, 0, 0, 17.5, 1, 1, 1);
        p.put(new T.OctahedronGeometry(1), c.light, 0, 17, 19, 2.8, 4.5, 1.1);
    }
    jewel(p, set, 0, 8, 20, 6.2);
}

function torso(p: Parts, coat: number, neck: number) {
    if (coat >= 0) {
        const c = COLORS[coat];
        p.put(
            new T.CylinderGeometry(7.9, 12.8, 17.5, 18),
            c.main,
            0,
            -0.4,
            0,
            1,
            1,
            1,
        );
        p.put(
            new T.CylinderGeometry(12.7, 13, 1.7, 18),
            c.deep,
            0,
            -8.5,
            0,
            1,
            1,
            1,
        );
        p.put(
            new T.CylinderGeometry(10.9, 11.7, 3, 18),
            c.deep,
            0,
            -2,
            0,
            1,
            1,
            1,
        );
        for (const s of SIDES) {
            p.ball(c.light, s * 4, 2, 9, 2.1, 7, 1.2, -s * 0.54);
            p.ball(GOLD, s * 5.5, -6, 10.7, 1.1, 3.2, 1, -s * 0.34);
        }
        p.ball(GOLD, 0, -2, 11.7, 2.4, 1.8, 1);
    }
    if (neck >= 0) {
        for (const s of SIDES)
            p.ball(GOLD, s * 5.4, 7, 11.3, 6.6, 1, 1, s * 0.55);
        jewel(p, neck, 0, 4, 12.6, 4);
    }
}

function arm(p: Parts, side: number, coat: number, ring: number, cuff: number) {
    if (coat >= 0) {
        const c = COLORS[coat];
        p.ball(c.deep, 0, -3, 0, 5.45, 8.7, 5.45);
        p.ball(GOLD, side * 0.9, 0.2, 0, 6.5, 5.6, 6.5);
        p.ball(c.main, side * 1.1, 1.5, 0, 6.9, 5.6, 6.7);
        p.ball(c.light, side * 2.8, 2.2, 5, 3.2, 1.4, 1.8, -side * 0.3);
    }
    if (cuff >= 0) {
        const c = COLORS[cuff];
        p.put(
            new T.CylinderGeometry(5.45, 5.25, 4.4, 14),
            c.main,
            0,
            -9,
            0,
            1,
            1,
            1,
        );
        for (const s of SIDES) p.ball(GOLD, 0, -9 + s * 1.95, 0, 5.6, 1, 5.6);
        jewel(p, cuff, 0, -9, 5.35, 2.6);
    }
    if (ring >= 0) {
        p.put(
            new T.TorusGeometry(4, 0.92, 6, 16),
            GOLD,
            0,
            -14,
            0,
            1,
            1,
            1,
            0,
            Math.PI * 0.5,
        );
        p.ball(COLORS[ring].main, 1, -14, 4.1, 2.25, 2.25, 1.9);
        p.ball(COLORS[ring].light, 0.8, -13.4, 5.6, 1.15, 1.15, 0.72);
    }
}

function leg(p: Parts, side: number, pants: number, boot: number) {
    if (pants >= 0) {
        const c = COLORS[pants];
        p.ball(c.deep, 0, -4, 0, 5.45, 8.3, 5.55);
        p.ball(c.main, side * 2.3, -4, 3, 3.9, 5.5, 3);
        p.ball(c.light, side * 3.4, -4.5, 5, 1, 3, 1);
    }
    if (boot >= 0) {
        const c = COLORS[boot];
        p.ball(c.main, 0, -11, 0, 5.3, 6.5, 5.4);
        p.ball(GOLD, 0, -8.8, 0, 5.65, 1.6, 5.8);
        p.ball(c.deep, 0, -14.3, 2, 5.45, 4.4, 7.55);
        p.ball(c.light, 0, -14.2, 5, 5.15, 3.85, 5.2);
        p.ball(c.main, 0, -12.1, 5.1, 5, 1.6, 2, 0.06);
    }
}

function blade(p: Parts, set: number) {
    const c = COLORS[set];
    const shape = new T.Shape();
    shape.moveTo(-3, 6);
    if (set === 2) {
        shape.quadraticCurveTo(-5, 22, 6, 39);
        shape.quadraticCurveTo(4, 30, 5, 20);
        shape.quadraticCurveTo(6, 13, 3, 6);
    } else {
        const width = set === 1 ? 5.5 : 3;
        shape.lineTo(-width, 24);
        shape.lineTo(0, 39);
        shape.lineTo(width, 24);
        shape.lineTo(3, 6);
    }
    shape.closePath();
    p.put(bevel(shape, 1, 0.9), c.light, 0, 0, 0, 1, 1, 1);
    p.put(
        new T.OctahedronGeometry(1),
        c.main,
        set === 2 ? 1 : 0,
        20,
        0,
        set === 1 ? 4.2 : 2.7,
        15,
        2.6,
        set === 2 ? -0.17 : 0,
    );
    p.ball(c.deep, 0, -1, 0, 1.8, 8.8, 1.8);
    p.ball(GOLD, 0, -7, 0, 2.6, 2.6, 2.6);
    for (const s of SIDES) {
        p.ball(GOLD, s * 5, 7, 0, 6.85, 1.9, 2.1, s * 0.38);
        p.ball(c.main, s * 8, 9.5, 0, 2, 4.7, 1.95, -s * 0.46);
        p.ball(c.gem, s * 10, 13.2, 0, 1.35, 1.6, 1.35);
    }
    jewel(p, set, 0, 6, 2.1, 5.2);
    // 剑身翻转时也能看见背面的镶嵌。
    p.ball(GOLD, 0, 6, -2.2, 4.15, 4.15, 2.3);
    p.ball(c.gem, 0, 6, -3.9, 2.8, 2.8, 1.7);
}

// 以掌心为原点，杖首沿局部 Y 轴。初始装备和换装均使用同一握点。
function handle(p: Parts, color: number, gem: number) {
    p.put(new T.CylinderGeometry(2, 1.65, 28, 12), color, 0, 5, 0, 1, 1, 1);
    for (const y of [-8, -5, 6, 16, 18]) p.ball(GOLD, 0, y, 0, 2.35, 1, 2.35);
    p.ball(gem, 0, -9.6, 0, 2.4, 2.5, 2.4);
}

export function starterStaff(p: Parts) {
    handle(p, 0x654093, 0x70defa);
    p.ball(GOLD, 0, 20, 0, 5, 2.6, 4);
    p.ball(0x24bde9, 0, 26, 0, 6, 6.6, 6);
    p.ball(0xc5ffff, -1.6, 28.7, 4.8, 1.6, 1.6, 1.1);
    p.put(
        new T.TorusGeometry(6, 0.85, 6, 24),
        GOLD,
        0,
        26,
        0,
        1,
        1,
        1,
        0,
        1.13,
    );
}

function staff(p: Parts, set: number) {
    const c = COLORS[set];
    handle(p, set === 2 ? GOLD : 0x714aaa, c.gem);
    if (set === 0) {
        p.put(
            new T.TorusGeometry(10, 1.45, 8, 20, Math.PI),
            GOLD,
            0,
            27,
            0,
            1,
            0.9,
            1,
            Math.PI,
        );
        jewel(p, 0, 0, 26, 0, 10, 5);
    } else if (set === 1) {
        const moon = new T.Shape();
        moon.moveTo(-6, 36);
        moon.bezierCurveTo(-21, 25, -1, 7, 11, 25);
        moon.bezierCurveTo(0, 19, -10, 26, -6, 36);
        p.put(bevel(moon, 2.7, 0.8), GOLD, 0, 0, 0, 1, 1, 1);
        p.ball(c.main, -7, 24, 1.8, 1.9, 6, 1.4, 0.7);
        jewel(p, 1, 2, 30, 0, 6.6);
    } else {
        for (const side of SIDES) {
            p.ball(c.deep, side * 6, 24, 0, 3.6, 8.5, 3, -side * 0.72);
            p.ball(c.main, side * 5.6, 25, 1, 3.3, 8.4, 3, -side * 0.72);
            p.ball(c.light, side * 6, 25, 3.8, 0.75, 5.6, 0.7, -side * 0.72);
        }
        p.ball(c.main, 0, 29, 0, 4.2, 8.5, 3);
        jewel(p, 2, 0, 24, 2, 6.6);
    }
    p.ball(c.gem, 0, 17, 2, 1.9, 1.9, 1.5);
}

// 每个关节仅合并一层穿戴网格。仅在相关部位的套装变化时更换并释放旧几何。
function layer(parent: T.Object3D, material = enamel) {
    let current: T.Mesh | undefined;
    let last = -1;
    return (code: number, build: (p: Parts) => void) => {
        if (last === code) return;
        last = code;
        if (current) {
            parent.remove(current);
            current.geometry.dispose();
            current = undefined;
        }
        if (!code) return;
        const pieces = new Parts();
        build(pieces);
        current = new T.Mesh(pieces.finish(), material);
        parent.add(current);
    };
}

export function outfit(rig: Rig, starter: T.Mesh, mage = false) {
    const steel = enamel.clone();
    const weaponLayer = layer(rig.pivot, steel);
    const crown = layer(rig.head);
    const body = layer(rig.body);
    const arms = rig.arms.map((obj) => layer(obj));
    const legs = rig.legs.map((obj) => layer(obj));
    const glimmer = new T.Mesh(
        new T.OctahedronGeometry(1),
        new T.MeshBasicMaterial({
            blending: T.AdditiveBlending,
            transparent: true,
            depthWrite: false,
        }),
    );
    glimmer.visible = false;
    rig.pivot.add(glimmer);
    let strength = 0;
    let curved = false;
    const slots = Array<number>(8).fill(-1);
    function dress(look: Appearance) {
        const [weapon, head, coat, pants, boots, neck, ring, cuff] = look.sets;
        strength = weapon === -1 ? 0 : Math.min(1, look.glow / 15);
        glimmer.visible = strength > 0;
        if (look.sets.every((s, i) => slots[i] === s)) return;
        for (let i = 0; i < slots.length; i++) slots[i] = look.sets[i];
        starter.visible = weapon === -1;
        curved = weapon === 2;
        rig.pivot.scale.setScalar(weapon === -1 || mage ? 1 : 1.22);
        if (weapon >= 0) {
            steel.emissive.setHex(COLORS[weapon].main);
            glimmer.material.color.setHex(COLORS[weapon].light);
        }
        weaponLayer(weapon + 1, (p) => (mage ? staff : blade)(p, weapon));
        crown(head + 1, (p) => diadem(p, head));
        body((coat + 1) * 4 + neck + 1, (p) => torso(p, coat, neck));
        for (let i = 0; i < 2; i++) {
            const wornRing = i === 1 ? ring : -1;
            const bracelet = i === 0 ? cuff : -1;
            arms[i]((coat + 1) * 16 + (wornRing + 1) * 4 + bracelet + 1, (p) =>
                arm(p, SIDES[i], coat, wornRing, bracelet),
            );
            legs[i]((pants + 1) * 4 + boots + 1, (p) =>
                leg(p, SIDES[i], pants, boots),
            );
        }
    }
    function shine(seconds: number) {
        steel.emissiveIntensity =
            strength * (0.22 + 0.09 * Math.sin(seconds * 4));
        if (!strength) return;
        const t = (seconds * (0.48 + strength * 0.33)) % 1;
        const wave = Math.sin(t * Math.PI);
        if (mage) {
            const height = STAFF_HEIGHTS[slots[0]];
            glimmer.position.set(
                slots[0] === 1 ? 2 : 0,
                height + 12 * (t - 0.5),
                4,
            );
        } else glimmer.position.set(curved ? t * 4.7 : 0, 9 + t * 29, 0);
        glimmer.scale.set(
            (3.9 + strength * 3) * wave,
            5 + 3 * strength,
            4.1 * wave,
        );
        glimmer.material.opacity = wave * (0.21 + 0.56 * strength);
    }
    function staffTip(v: T.Vector3) {
        return v
            .set(slots[0] === 1 ? 2 : 0, STAFF_HEIGHTS[slots[0]] ?? 26, 0)
            .applyMatrix4(rig.pivot.matrixWorld);
    }
    return { dress, shine, staffTip };
}
