import * as T from 'three';
import type { Appearance } from '../shared/appearance.ts';
import type { Armor } from '../shared/equipment.ts';
import { ARMOR_TONES } from './armorTrim.ts';
import { GEAR } from '../configs/equipment.ts';
import { Parts } from './modelParts.ts';
import { FABRICS as COLORS, robe, drape, hairpin } from './tailoring.ts';
import { finishHero, heroMaterial, prepareDrape } from './heroFinish.ts';

type Rig = {
    head: T.Object3D;
    body: T.Mesh;
    ribbon: T.Mesh;
    tail: T.Mesh;
    legs: T.Object3D[];
    arms: T.Object3D[];
    pivot: T.Object3D;
};
const GOLD = 0xe7ae5d;
const SIDES = [-1, 1];
const STAFF_HEIGHTS = [26, 30, 24];
const enamel = heroMaterial(28, 0x392e3e);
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

function arm(
    p: Parts,
    side: number,
    coat: number,
    ring: number,
    cuff: number,
    q: number,
    mage: boolean,
    jade: boolean,
    armor?: Armor,
) {
    if (coat >= 0) {
        const c = armor ? ARMOR_TONES[armor] : COLORS[coat];
        p.ball(jade ? 0xfff5e4 : c.main, 0, -3, 0, 5.42, 8.75, 5.42);
        p.ball(c.deep, 0, -8.6, 0, 5.3, 3.4, 5.3);
        p.ball(q >= 2 ? GOLD : c.light, 0, -10.8, 0, 5.1, 0.75, 5.1);
        if (armor === 'heavy' || armor === 'light') {
            const w = armor === 'heavy' ? 8.2 : 6.6;
            p.ball(GOLD, side, -1, 0, w, 4, w);
            p.ball(c.main, side, 0, 0, w - 0.15, w * 0.7, w - 0.15);
            jewel(p, coat, side, 0, w - 0.2, 2.1);
            if (armor === 'heavy') p.ball(c.light, 0, -6, 0, 6, 1, 6);
        } else if (armor === 'leather') {
            p.ball(c.light, 0, -2, 0, 5.7, 1.3, 5.7, side * 0.4);
        } else if (!armor && !jade && side === (mage ? -1 : 1) && q >= 2) {
            p.ball(GOLD, side, 0, 0, 6.55, 4.8, 6.35);
            p.ball(c.deep, side, 0.75, 0, 6.62, 5.05, 6.45);
            if (coat !== 1)
                for (let i = 0; i < (q >= 4 ? 3 : 1); i++)
                    p.ball(
                        i === 1 ? c.main : c.light,
                        side * (4 + i),
                        3 - i,
                        3,
                        2.1,
                        6,
                        1.9,
                        -side * (0.7 + i * 0.3),
                    );
            if (q >= 4) jewel(p, coat, side, 1, 6.4, 2.25);
        }
    }
    if (cuff >= 0) {
        const c = COLORS[cuff];
        p.put(
            new T.CylinderGeometry(5.45, 5.25, 4.4, 14),
            jade ? 0x603f32 : c.main,
            0,
            -9,
            0,
            1,
            1,
            1,
        );
        for (const s of SIDES) p.ball(GOLD, 0, -9 + s * 1.95, 0, 5.6, 0.6, 5.6);
        jewel(p, cuff, 0, -9, 5.35, 1.6);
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

function leg(
    p: Parts,
    side: number,
    pants: number,
    boot: number,
    lower: number,
    shoe: number,
    jade: boolean,
    pantsType?: Armor,
    bootType?: Armor,
) {
    if (pants >= 0) {
        const c = pantsType ? ARMOR_TONES[pantsType] : COLORS[pants];
        p.ball(pantsType ? c.main : pants === 1 ? c.deep : 0xf2e6d3, 0, -4, 0, 5.5, 8.3, 5.6);
        if (pantsType === 'heavy' || pantsType === 'light') {
            p.ball(GOLD, 0, -5, 4.9, 5.1, 4.9, 2);
            p.ball(c.deep, 0, -5, 5.2, 4.6, 4.4, 2);
        }
        if (lower >= 1) p.ball(c.main, 0, -6, 0, 5.6, 1.4, 5.7);
        if (lower >= 3) p.ball(GOLD, side * 4, -6, 3, 1, 1, 1);
    }
    if (boot >= 0) {
        const c = bootType ? ARMOR_TONES[bootType] : COLORS[boot];
        const leather =
            bootType ? c.main : boot === 0 ? 0x784830 : boot === 2 ? 0x465436 : 0x483254;
        p.ball(leather, 0, -11, 0, 5.25, 6.5, 5.4);
        p.ball(leather, 0, -14, 2, 5.3, 4.3, 7.6);
        p.ball(0x352339, 0, -16.8, 2, 5.45, 1.85, 7.7);
        p.ball(jade ? GOLD : c.main, 0, -8.4, 0, 5.6, 1.8, 5.8);
        if (jade) {
            p.ball(GOLD, 0, -16.2, 2, 5.52, 0.65, 7.8);
            p.ball(GOLD, side * 3, -12, 4.8, 1.35, 2.7, 1.1, side * 0.46);
        }
        if (shoe >= 2) p.ball(GOLD, 0, -9.6, 0, 5.55, 0.68, 5.75);
        if (shoe >= 4)
            p.put(
                new T.OctahedronGeometry(),
                GOLD,
                side * 2,
                -9.4,
                5.15,
                1.7,
                2.3,
                0.9,
            );
    }
}

function blade(p: Parts, set: number, q: number) {
    const c = COLORS[set];
    const shape = new T.Shape();
    shape.moveTo(-3, 6);
    if (set === 2) {
        shape.quadraticCurveTo(-5, 22, 6, 39);
        shape.quadraticCurveTo(4, 30, 5, 20);
        shape.quadraticCurveTo(6, 13, 3, 6);
    } else {
        const width = set === 1 ? 3.1 : 2.7;
        shape.lineTo(-width, 24);
        shape.lineTo(0, set === 1 ? 41 : 39);
        shape.lineTo(width, 24);
        shape.lineTo(3, 6);
    }
    shape.closePath();
    p.put(
        bevel(shape, 0.7, 0.48),
        [0x99ecff, 0xe3bcff, 0x92ffd4][set],
        0,
        0,
        0,
        1,
        1,
        1,
    );
    p.put(
        new T.OctahedronGeometry(1),
        [0x38bbff, 0xa970fa, 0x31ce98][set],
        set === 2 ? 1 : 0,
        20,
        0,
        set === 1 ? 3.2 : 2.8,
        17,
        2.6,
        set === 2 ? -0.17 : 0,
    );
    p.ball(c.deep, 0, -1, 0, 1.8, 8.8, 1.8);
    p.ball(GOLD, 0, -7, 0, 2.6, 2.6, 2.6);
    for (const s of SIDES) {
        p.ball(GOLD, s * 3.4, 6, 0, 4.7, 1.35, 1.6, s * 0.24);
        if (q >= 4) p.ball(c.gem, s * 7, 7, 0, 1, 1.3, 1);
    }
    if (q >= 1) jewel(p, set, 0, 6, 1.8, q === 5 ? 3 : 2.2);
    p.ball(c.gem, 0, 6, -1.8, 2, 2, 1);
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
function layer(
    parent: T.Object3D,
    material = enamel,
    zone: 'leg' | 'other' = 'other',
) {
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
        current = new T.Mesh(finishHero(pieces, zone), material);
        current.castShadow = parent.castShadow;
        current.receiveShadow = parent.receiveShadow;
        parent.add(current);
    };
}

// 只替换几何，保留关节与子节点。
function garment(mesh: T.Mesh, cape = false) {
    const original = mesh.geometry;
    if (cape) prepareDrape(mesh);
    let previous = 0;
    return (code: number, build: (p: Parts) => void) => {
        if (previous === code) return;
        if (mesh.geometry !== original) mesh.geometry.dispose();
        if (code) {
            const p = new Parts();
            build(p);
            mesh.geometry = finishHero(p, cape ? 'other' : 'body');
        } else mesh.geometry = original;
        if (cape) prepareDrape(mesh);
        previous = code;
    };
}

export function outfit(
    rig: Rig,
    starter: T.Mesh,
    mage = false,
    fitting = false,
) {
    const steel = heroMaterial(54, 0x574d64);
    const weaponLayer = layer(rig.pivot, steel);
    const crown = layer(mage ? rig.tail : rig.head);
    const halo = new T.Group();
    const gold = new T.MeshBasicMaterial({ color: 0xffcd43 });
    if (mage) {
        const ring = new T.Mesh(new T.TorusGeometry(13, 0.8, 6, 36), gold);
        ring.position.y = 26;
        halo.add(ring);
    } else {
        for (const side of SIDES) {
            const flare = new T.Mesh(new T.OctahedronGeometry(1), gold);
            flare.scale.set(0.58, 11, 0.6);
            flare.position.set(side * 4.6, 25, 0);
            flare.rotation.z = side * 0.075;
            halo.add(flare);
        }
    }
    halo.visible = false;
    rig.pivot.add(halo);
    const body = garment(rig.body);
    const cape = garment(rig.ribbon, true);
    const pendant = layer(rig.body);
    const stars = new T.Group();
    const sparkle = new T.OctahedronGeometry(1);
    const gleam = new T.MeshBasicMaterial({ color: 0xffefaa });
    for (let i = 0; i < 6; i++) stars.add(new T.Mesh(sparkle, gleam));
    stars.visible = false;
    rig.body.add(stars);
    let tier = 0;
    const grades = Array<number>(8).fill(0);
    const codes = Array<number>(8).fill(0);
    const materials = Object.keys(ARMOR_TONES);
    const arms = rig.arms.map((obj) => layer(obj));
    const legs = rig.legs.map((obj) => layer(obj, enamel, 'leg'));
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
        halo.visible = weapon >= 0 && look.glow >= 10;
        let changed = false;
        for (let i = 0; i < slots.length; i++) {
            const grade = look.qualities?.[i] ?? 0;
            const set = look.sets[i];
            const material = materials.indexOf(look.armor?.[i] ?? '') + 1;
            const code = set < 0 ? 0 : 1 + set * 6 + grade + 32 * material;
            if (codes[i] === code) continue;
            changed = true;
            slots[i] = set;
            grades[i] = grade;
            codes[i] = code;
        }
        if (!changed) return;
        const counts = GEAR.sets.map(
            (_, set) => slots.filter((s) => s === set).length,
        );
        const most = Math.max(...counts);
        tier = GEAR.setBonus.filter((n) => most >= n).length;
        stars.visible = tier > 0;
        gleam.color.setHex(COLORS[counts.indexOf(most)].light);
        starter.visible = weapon === -1;
        curved = weapon === 2;
        rig.pivot.scale.setScalar(weapon === -1 || mage ? 1 : 1.22);
        if (weapon >= 0) {
            steel.emissive.setHex(COLORS[weapon].main);
            glimmer.material.color.setHex(COLORS[weapon].light);
        }
        weaponLayer(codes[0], (p) => {
            if (mage) {
                staff(p, weapon);
                if (grades[0] >= 3)
                    for (const side of SIDES) {
                        p.ball(
                            COLORS[weapon].light,
                            side * 9,
                            29,
                            0,
                            2.2,
                            7,
                            2,
                            -side * 0.6,
                        );
                        if (grades[0] === 5)
                            jewel(p, weapon, side * 12, 34, 0, 2.6);
                    }
            } else blade(p, weapon, grades[0]);
        });
        const armor = look.armor;
        crown(codes[1], (p) => {
            hairpin(p, head, grades[1], mage);
            const helmet = armor?.[1];
            if (helmet) {
                const w = helmet === 'heavy' ? 5 : 3.4;
                p.ball(ARMOR_TONES[helmet].main, mage ? -14 : 12, mage ? 6 : 13, 15, w, w + 1, 1.7);
            }
        });
        const jade = fitting && !mage && coat === 0 && !armor?.[2];
        body(codes[2], (p) => robe(p, coat, grades[2], mage, jade, armor?.[2]));
        cape(codes[2], (p) => drape(p, coat, grades[2], mage, jade));
        pendant(codes[5], (p) => {
            for (const s of SIDES)
                p.ball(GOLD, s * 3, 5, 9.9, 4.4, 0.4, 0.5, s * 0.55);
            jewel(p, neck, 0, 4, 10, grades[5] >= 3 ? 1.75 : 1.25);
        });
        for (let i = 0; i < 2; i++) {
            const slot = i ? 6 : 7;
            arms[i](codes[2] * 32 + codes[slot], (p) => {
                arm(
                    p,
                    SIDES[i],
                    coat,
                    i ? ring : -1,
                    i ? -1 : cuff,
                    grades[2],
                    mage,
                    jade,
                    armor?.[2],
                );
                if (codes[slot] && grades[slot] >= 3 && i)
                    jewel(p, slots[slot], 0, -14, 6, 1.3);
            });
            legs[i](codes[3] * 256 + codes[4], (p) =>
                leg(
                    p,
                    SIDES[i],
                    pants,
                    boots,
                    grades[3],
                    grades[4],
                    fitting && !mage && boots === 0,
                    armor?.[3],
                    armor?.[4],
                ),
            );
        }
    }
    function shine(seconds: number) {
        const waveWeights = rig.ribbon.morphTargetInfluences!;
        const step = Math.abs(rig.legs[0].rotation.x - rig.legs[1].rotation.x);
        const amplitude = 0.68 + Math.min(step, 1) * 0.35;
        const wind = seconds * 3.1 + 0.22 * Math.sin(seconds * 1.7);
        waveWeights[0] = amplitude * Math.cos(wind);
        waveWeights[1] = amplitude * Math.sin(wind);
        steel.emissiveIntensity =
            strength * (0.22 + 0.09 * Math.sin(seconds * 4));
        if (stars.visible)
            stars.children.forEach((star, i) => {
                star.visible = i < 2 * tier;
                if (!star.visible) return;
                const a = seconds * 0.85 + i * 2.4;
                const size = 0.75 + 0.45 * Math.sin(seconds * 3 + i * 5);
                star.position.set(
                    26 * Math.cos(a),
                    3 + 12 * Math.sin(a * 2 + i),
                    20 * Math.sin(a),
                );
                star.scale.set(size, size * 2, size);
            });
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
