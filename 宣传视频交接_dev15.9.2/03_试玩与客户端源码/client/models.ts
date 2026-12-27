import * as T from 'three';
import { robe, drape, strand } from './tailoring.ts';
import { Parts } from './modelParts.ts';
import { mageCape, mageHat } from './mageModel.ts';
import { outfit, starterStaff } from './modelWear.ts';
import { finishHero, heroMaterial } from './heroFinish.ts';
import { portraitFace, portraitHair } from './wardrobePortrait.ts';
const dark = 0x30253a,
    hair = 0x36293c,
    light = 0x534052,
    skin = 0xffc599,
    white = 0xfff9e8,
    sea = 0x00bcca,
    gold = 0xffb23c;
const satin = heroMaterial(16, 0x24212b);
const gloss = heroMaterial(48, 0x625971);
const locks = heroMaterial(30, 0x443647);
function part(
    parent: T.Object3D,
    parts: Parts,
    x = 0,
    y = 0,
    z = 0,
    material = satin,
    zone: Parameters<typeof finishHero>[1] = 'other',
) {
    const child = new T.Mesh(finishHero(parts, zone), material);
    child.position.set(x, y, z);
    parent.add(child);
    return child;
}
function face(mage: boolean, eyes?: Parts) {
    const hairTone = mage ? 0x29214b : hair;
    const highlights = mage ? 0x473570 : light;
    const p = new Parts();
    p.ball(hairTone, 0, 1, -2, 20.5, 19.8, 18, 0, 0, 0, 28);
    if (eyes) portraitFace(p, eyes, mage);
    else p.ball(skin, 0, -2, 3, 18.5, 16.7, 16, 0, 0, 0, 28);
    for (const sign of [-1, 1]) {
        p.ball(skin, sign * 18, -5, 3, 3.2, 4.4, 3);
        p.ball(hairTone, sign * 16, 4, 7, 4.1, 11.5, 6, sign * 0.28);
        p.ball(highlights, sign * 8, 13, -3, 9.7, 8.4, 14, sign * 0.25);
        if (eyes) continue;
        p.ball(
            0xfff5df,
            sign * 7.15,
            -4,
            16.85,
            3.55,
            4.65,
            1.45,
            0,
            0,
            sign * 0.35,
        );
        p.ball(
            mage ? 0x18365e : 0x492432,
            sign * 7.1,
            -4,
            17.3,
            2.98,
            4.15,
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
        p.ball(
            0xffffff,
            sign * 7.1 - 0.75,
            -2.45,
            18.7,
            1.08,
            1.14,
            0.55,
        );
        p.ball(
            0xf89581,
            sign * 11.6,
            -8.1,
            13.9,
            2.8,
            1.05,
            1,
            0,
            0,
            sign * 0.57,
        );
        p.ball(0x4c2630, sign * 7.5, 1.9, 16.8, 3.4, 0.8, 0.7, sign * 0.22);
    }
    strand(
        p,
        0x8d4041,
        [
            [-2.15, -9, 17.6],
            [0, -9.85, 17.6],
            [2.15, -9, 17.6],
        ],
        0.38,
        0.35,
    );
    p.ball(0xffb783, 0, -7, 18.15, 0.55, 0.46, 0.56);
    strand(
        p,
        hairTone,
        [
            [-19, 2, 5],
            [-13, 7, 11],
            [-5, 15, 12],
            [4, 16, 9],
            [8, 12, 8],
        ],
        6.3,
        0.33,
    );
    strand(
        p,
        highlights,
        [
            [-21, 3, 9],
            [-14, 5, 14],
            [-4, 13, 15],
            [4, 15, 11],
            [8, 11, 9],
        ],
        4.2,
        0.05,
    );
    strand(
        p,
        hairTone,
        [
            [-15, 0, 12],
            [-11, 4, 16],
            [-2, 9, 17],
            [5, 14, 13],
            [8, 10, 10],
        ],
        3.3,
        0.04,
    );
    strand(
        p,
        hairTone,
        [
            [4, 13, 11],
            [10, 13, 12],
            [15, 7, 11],
            [20, 2, 7],
        ],
        5,
        0.15,
    );
    strand(
        p,
        highlights,
        [
            [6, 16, 9],
            [12, 13, 12],
            [17, 6, 12],
            [22, 4, 10],
        ],
        2.4,
        0.06,
    );
    if (mage) {
        for (const side of [-1, 1]) {
            p.ball(hairTone, side * 15, -7, -2, 6.8, 10, 12, side * 0.3);
            p.ball(highlights, side * 16, -9, 6, 4.4, 7, 6, side * 0.22);
            p.ball(0x0889ae, side * 14, -11, 9, 2.4, 5, 3.5, side * 0.3);
        }
        return p;
    }
    p.ball(hairTone, 0, 18, -13, 6, 7, 6);
    p.ball(0xffe0a1, 0, 20, -16, 6.5, 4.4, 6);
    return p;
}
export function makeHero(mage = false, blinking = false) {
    const cloth = mage ? 0x7453af : sea;
    const root = new T.Group();
    const coat = new Parts();
    robe(coat, 3, 1, mage, blinking && !mage);
    const body = part(root, coat, 0, 26, 0, satin, 'body');
    const pupils = blinking ? new Parts() : undefined;
    const features = face(mage, pupils);
    const pony = new Parts();
    if (mage) mageHat(pony);
    else {
        strand(
            pony,
            hair,
            [
                [0, 0, 0],
                [6, 5, -4],
                [15, 3, -10],
                [22, -6, -14],
                [32, -7, -16],
            ],
            7,
            0.12,
        );
        strand(
            pony,
            light,
            [
                [1, 1, 2],
                [7, 7, -2],
                [15, 6, -8],
                [22, 0, -11],
                [27, -2, -15],
            ],
            3.8,
            0.1,
        );
        strand(
            pony,
            hair,
            [
                [1, 0, 0],
                [7, 2, -8],
                [12, -4, -14],
                [21, -11, -17],
                [27, -10, -18],
            ],
            5.5,
            0.06,
        );
        strand(
            pony,
            light,
            [
                [1, -1, 1],
                [6, 1, -2],
                [15, -5, -7],
                [20, -9, -11],
                [24, -8, -13],
            ],
            2.8,
            0.06,
        );
        strand(
            pony,
            0x483443,
            [
                [1, 1, 2],
                [9, 5, -1],
                [18, 2, -7],
                [23, -3, -10],
                [28, -3, -11],
            ],
            2.4,
            0.03,
        );
        strand(
            pony,
            hair,
            [
                [3, 0, 0],
                [12, -3, -4],
                [16, -11, -9],
                [24, -15, -12],
                [29, -13, -13],
            ],
            3.6,
            0.02,
        );
    }
    if (pupils) portraitHair(features, pony, mage);
    const head = part(body, features, 0, 28, 0, locks, 'head');
    const eyes = pupils && part(head, pupils, 0, -4);
    eyes?.geometry.translate(0, 4, 0);
    const tail = mage
        ? part(head, pony, 0, 12, -1)
        : part(head, pony, 0, 20, -17, locks);
    const scarf = new Parts();
    if (mage) mageCape(scarf);
    else drape(scarf, 3, 0, false);
    const ribbon = part(body, scarf, 0, 9, -8);
    const legs = [],
        arms = [];
    for (const side of [-1, 1]) {
        const leg = new Parts();
        leg.ball(0x403548, 0, -4, 0, 5, 8, 5);
        leg.ball(0x683c32, 0, -10, 0, 4.7, 6, 4.6);
        leg.ball(gold, 0, -8, 0, 4.85, 1.4, 4.85);
        leg.ball(0x523333, 0, -14, 2, 5, 4, 7);
        leg.ball(0x37242a, 0, -16.8, 2, 5.1, 1.55, 7.2);
        legs.push(part(root, leg, side * 5.6, 18, 0, satin, 'leg'));
        const sleeve = new Parts();
        sleeve.ball(mage ? cloth : white, 0, -3, 0, 5, 8.5, 5);
        sleeve.ball(0x205361, 0, -9, 0, 4.6, 3, 4.8);
        sleeve.ball(gold, 0, -10, 0, 4.65, 1.2, 4.75);
        sleeve.ball(skin, 0, -13, 0, 3.95, 4.3, 4.1);
        sleeve.ball(skin, -side * 2.4, -12.8, 2.5, 1.8, 2.3, 1.9, side * 0.43);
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
    return { ...rig, eyes, ...outfit(rig, starter, mage, blinking) };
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
