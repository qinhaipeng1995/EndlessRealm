import * as T from 'three';
import { Parts } from './modelParts.ts';
import { mageCape, mageHat } from './mageModel.ts';
import { outfit, starterStaff } from './modelWear.ts';
const dark = 0x30253a,
    hair = 0x36293c,
    light = 0x534052,
    skin = 0xffbc85,
    white = 0xfff9e8,
    sea = 0x00bcca,
    gold = 0xffb23c;
const satin = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 20,
    specular: 0x26232c,
});
const gloss = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 45,
    specular: 0x66636b,
});
function part(
    parent: T.Object3D,
    parts: Parts,
    x = 0,
    y = 0,
    z = 0,
    material = satin,
) {
    const child = new T.Mesh(parts.finish(), material);
    child.position.set(x, y, z);
    parent.add(child);
    return child;
}
function face(mage: boolean) {
    const hairTone = mage ? 0x29214b : hair;
    const highlights = mage ? 0x473570 : light;
    const p = new Parts();
    p.ball(hairTone, 0, 1, -2, 20.5, 19.8, 18, 0, 0, 0, 28);
    p.ball(skin, 0, -2, 3, 18.5, 16.7, 16, 0, 0, 0, 28);
    for (const sign of [-1, 1]) {
        p.ball(skin, sign * 18, -5, 3, 3.2, 4.4, 3);
        p.ball(
            mage ? 0x18365e : 0x492432,
            sign * 7.1,
            -4,
            17.3,
            2.85,
            4.35,
            1.5,
            0,
            0,
            sign * 0.35,
        );
        p.ball(
            mage ? 0x12bede : 0x9a5037,
            sign * 7.1,
            -5.75,
            18.3,
            1.9,
            1.85,
            0.72,
        );
        p.ball(0xffffff, sign * 7.1 - 0.75, -2.45, 18.7, 1.08, 1.14, 0.55);
        p.ball(
            0xfe8e7d,
            sign * 11.6,
            -8.1,
            13.9,
            3.1,
            1.3,
            1,
            0,
            0,
            sign * 0.57,
        );
        p.ball(0x4c2630, sign * 7.5, 1.9, 16.8, 3.4, 0.8, 0.7, sign * 0.22);
        p.ball(hairTone, sign * 16, 4, 7, 4.1, 11.5, 6, sign * 0.28);
        p.ball(highlights, sign * 8, 13, -3, 9.7, 8.4, 14, sign * 0.25);
    }
    p.ball(0x89373e, 0, -9, 17.55, 2.3, 1.5, 0.66);
    p.ball(0xff7a78, 0, -9.6, 18, 1.5, 0.68, 0.4);
    p.ball(hairTone, -6, 11, 11, 14.8, 7.6, 7, 0.62);
    p.ball(highlights, -6, 12, 12, 13.3, 5.2, 6.5, 0.7);
    p.ball(hairTone, 12, 11, 10, 10, 6, 6, -0.87);
    if (mage) {
        for (const side of [-1, 1]) {
            p.ball(hairTone, side * 15, -7, -2, 6.8, 10, 12, side * 0.3);
            p.ball(highlights, side * 16, -9, 6, 4.4, 7, 6, side * 0.22);
            p.ball(0x0889ae, side * 14, -11, 9, 2.4, 5, 3.5, side * 0.3);
        }
        return p;
    }
    p.ball(hairTone, 0, 18, -13, 6, 7, 6);
    p.ball(sea, 0, 20, -16, 6.5, 4.4, 6);
    return p;
}
export function makeHero(mage = false) {
    const cloth = mage ? 0x7453af : sea;
    const root = new T.Group();
    const coat = new Parts();
    coat.put(new T.CylinderGeometry(7, 12, 17, 20), white, 0, 0, 0, 1, 1, 1);
    coat.ball(white, 0, 6, 0, 8.8, 6.2, 7.8);
    coat.put(
        new T.CylinderGeometry(10, 11, 3, 20),
        0x573340,
        0,
        -2,
        0,
        1,
        1,
        1,
    );
    coat.ball(gold, 0, -2, 10.6, 2.6, 2.2, 0.9);
    coat.ball(cloth, 0, 9, 0, 12, 5, 11);
    coat.ball(mage ? 0xa987ef : 0x3de1dc, 0, 10, 1, 11.5, 3, 11.6, 0.09);
    const body = part(root, coat, 0, 26);
    const head = part(body, face(mage), 0, 26, 0);
    const pony = new Parts();
    if (mage) mageHat(pony);
    else {
        pony.ball(hair, 0, 2, -8, 7, 8, 11, 0, 0.2);
        pony.ball(light, -1, -2, -16, 6.5, 7, 11, 0, -0.68);
        pony.ball(hair, 0, -7, -23, 5.3, 4.8, 9, 0, -0.4);
    }
    const tail = mage
        ? part(head, pony, 0, 12, -1)
        : part(head, pony, 0, 20, -17);
    const scarf = new Parts();
    if (mage) mageCape(scarf);
    else {
        scarf.ball(sea, 0, 0, -12, 5, 2.4, 15, 0, 0.18);
        scarf.ball(0x14dae1, -3, 4, -25, 5, 1.9, 10, 0, -0.16, 0.3);
        scarf.ball(0x088baf, 6, -1, -12, 3.6, 2, 15, 0, -0.17, -0.29);
    }
    const ribbon = part(body, scarf, 0, 9, -8);
    const legs = [],
        arms = [];
    for (const side of [-1, 1]) {
        const leg = new Parts();
        leg.ball(0x403548, 0, -4, 0, 5, 8, 5);
        leg.ball(0x683c32, 0, -10, 0, 4.7, 6, 4.6);
        leg.ball(gold, 0, -8, 0, 4.85, 1.4, 4.85);
        leg.ball(0x523333, 0, -14, 2, 5, 4, 7);
        legs.push(part(root, leg, side * 5.6, 18));
        const sleeve = new Parts();
        sleeve.ball(mage ? cloth : white, 0, -3, 0, 5, 8.5, 5);
        sleeve.ball(0x205361, 0, -9, 0, 4.6, 3, 4.8);
        sleeve.ball(gold, 0, -10, 0, 4.65, 1.2, 4.75);
        sleeve.ball(skin, 0, -13, 0, 4.1, 4.3, 4.1);
        arms.push(part(body, sleeve, side * 9, 6, 0));
    }
    const pivot = new T.Group();
    pivot.position.set(0, -13, 0);
    arms[mage ? 1 : 0].add(pivot);
    const metal = new Parts();
    if (mage) starterStaff(metal);
    else {
        metal.ball(dark, 0, 0, 0, 1.8, 8, 1.8);
        metal.ball(gold, 0, 5, 0, 7.8, 1.6, 2.3);
        metal.ball(gold, 0, -7, 0, 2.5, 2.6, 2.5);
        metal.put(
            new T.OctahedronGeometry(1),
            0xaff3ff,
            0,
            20,
            0,
            3.5,
            16,
            1.65,
        );
        metal.ball(0x06c2d7, 0, 6, 1.8, 2.4, 2.4, 1.8);
    }
    const starter = part(pivot, metal, 0, 0, 0, gloss);
    const rig = { root, body, head, legs, arms, pivot, ribbon, tail };
    return { ...rig, ...outfit(rig, starter, mage) };
}
export function jellyParts(p: Parts, royal: boolean) {
    p.ball(0xff962b, 0, 14, 0, 19, 15, 16, 0, 0, 0, 16);
    for (const s of [-1, 1]) {
        p.ball(0xffb942, s * 17, 10, 2, 4.3, 4, 4);
        p.ball(0xbc50f9, s * 10, 26, 0, 3.6, 5, 3.8, -s * 0.43);
        p.ball(0x422336, s * 6.8, 16, 14.7, 1.95, 2.9, 1.3);
        p.ball(0xffffff, s * 6.8 - 0.52, 17, 15.8, 0.8, 0.8, 0.5);
        p.ball(0xff6869, s * 10.8, 12, 13, 3.1, 1.65, 1.2);
    }
    p.ball(0x7f2936, 0, 11.8, 15.5, 2.6, 2.3, 1);
    p.ball(0xff9080, 0, 11, 16.2, 1.8, 1, 0.6);
    p.ball(0xffefbc, -4, 24, 11, 3.1, 1.4, 0.85, 0.2, -0.55);
    if (!royal) return;
    p.ball(0xc52450, 0, 12, -8, 22, 12, 13);
    for (const side of [-1, 1]) {
        p.ball(0xc52450, side * 17, 9, 2, 7.8, 10, 11, -side * 0.5);
        p.ball(0xfff4db, side * 16, 14, 8, 7.8, 2.7, 7, side * 0.34);
        p.ball(gold, side * 11.5, 12, 13.5, 2.7, 2.7, 2.5);
        p.ball(0xfff4db, side * 20, 4, 3, 6, 2, 10);
        p.ball(gold, side * 6, 8, 15, 7, 0.85, 1, side * 0.27);
    }
    p.put(new T.OctahedronGeometry(3), 0xe50037, 0, 6.5, 17, 1, 1.2, 0.8);
    p.put(new T.CylinderGeometry(9, 7, 5, 12), gold, 0, 30, 0, 1, 1, 1);
    for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        p.ball(
            0xffda65,
            8 * Math.sin(a),
            38,
            8 * Math.cos(a),
            1.55,
            1.55,
            1.55,
        );
        p.put(
            new T.ConeGeometry(3.6, 7, 6),
            gold,
            8 * Math.sin(a),
            35,
            8 * Math.cos(a),
            1,
            1,
            1,
        );
    }
    p.put(new T.OctahedronGeometry(3), 0xff2658, 0, 32, 10.3, 1, 1.35, 0.7);
}
