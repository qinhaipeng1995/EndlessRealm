import * as T from 'three';
import type { Parts } from './modelParts.ts';

const IVORY = 0xffedc8;
const GOLD = 0xffb436;
const INK = 0x2a173a;

function eyes(p: Parts, x: number, y: number, z: number, iris: number) {
    for (const s of [-1, 1]) {
        p.ball(INK, s * x, y, z, 2.65, 3.55, 1.65, 0, 0, s * 0.31);
        p.ball(iris, s * x, y - 1, z + 1.32, 1.53, 1.52, 0.52, 0, 0, s * 0.25);
        p.ball(0xffffff, s * x - 0.55, y + 1.3, z + 1.38, 0.93, 0.99, 0.51);
    }
}

// 玄武岩围住火山口，熔珠和橙黄内芯露在岩壳外。
function lava(p: Parts) {
    const basalt = 0x402d44;
    p.ball(0xff4723, 0, 14, 0, 18, 14, 15, 0, 0, 0, 18);
    p.ball(0xff9721, 0, 12, 4, 15.7, 10.9, 11.8, 0, 0, 0, 16);
    p.ball(0xffd33b, 0, 6, 0, 19, 5.5, 15.6);
    for (const s of [-1, 1]) {
        p.ball(basalt, s * 16, 11, 0, 5, 6.8, 7, -s * 0.44);
        p.ball(0xfe6630, s * 17, 13, 4, 3.5, 2.3, 3.5, -s * 0.44);
        p.ball(
            0xff4855,
            s * 10.1,
            11.7,
            12.65,
            2.5,
            1.54,
            1.12,
            0,
            0,
            s * 0.54,
        );
    }
    eyes(p, 6, 15.6, 14.38, 0x884155);
    for (const s of [-1,1]) p.ball(INK, s * 6.5, 18.5, 14.3, 3.7, .75, .91, s * .48);
    p.ball(INK, 0, 11, 15.8, 2.75, 2.68, 0.89);
    p.ball(0xff6573, 0, 10.1, 16.47, 2, 1.29, 0.4);
    p.put(new T.CylinderGeometry(7, 12, 8, 9), basalt, 0, 25, -2, 1, 1, 1);
    p.ball(0xff651d, 0, 29, -2, 7.5, 1.65, 7.5);
    for (const s of [-1, 1]) {
        p.ball(
            0xff6721,
            s * 5,
            25,
            5,
            2.3,
            s < 0 ? 5 : 3.7,
            2.5,
            -s * 0.38,
            -0.47,
        );
        p.ball(basalt, s * 10, 23, -1, 4.3, 3.7, 4.6);
    }
    p.ball(0xff950d, -1.1, 32, -2, 4.8, 5.1, 4.6, -0.37);
    p.ball(0xfff3b2, 5.9, 37, -1.3, .85, .8, .8);
    p.ball(0xffe85b, -1.1, 31, 1.3, 2.7, 4.1, 1.5, -0.37);
    p.ball(0xff932d, 6.8, 36, -3, 2.25, 2.8, 2.2, -0.41);
    p.ball(GOLD, -8, 32, -1, 1.6, 1.8, 1.6);
}

// 龙骨面具与双角随身体前倾，冲刺时仍能看见眼窝和鼻尖。
function dragon(p: Parts, left: Parts, right: Parts) {
    const hide = 0xd75a39;
    p.ball(hide, 0, 14, -1, 15, 12.6, 14, 0, 0, 0, 16);
    p.ball(IVORY, 0, 19, 1, 15.7, 12.3, 14, 0, 0, 0, 18);
    p.ball(0xffcf86, 0, 13, 13, 8.4, 4.7, 4.1);
    p.ball(INK, 0, 9.2, 14.3, 4, 1.7, 0.9);
    for (const s of [-1, 1]) {
        const arm = s < 0 ? left : right;
        arm.ball(hide, s * 13, 10, 4, 4.6, 5.1, 5.2, s * 0.28);
        arm.ball(IVORY, s * 14, 12, 5, 4.6, 2.3, 5.4, s * 0.28);
        arm.ball(0x673948, s * 8, 4, 5, 4.6, 4, 5.8);
        arm.ball(hide, s * 8, 4, -6, 4.2, 4, 4.3);
        p.ball(
            0x643444,
            s * 6.9,
            18.6,
            13.2,
            4.9,
            5.1,
            2.15,
            -s * 0.22,
            0,
            s * 0.43,
        );
        p.ball(
            IVORY,
            s * 7.8,
            23.1,
            11.4,
            6.9,
            1.9,
            2.1,
            s * 0.32,
            0,
            s * 0.48,
        );
        p.ball(0x82403a, s * 2.6, 13.8, 16.79, 1, 1.3, 0.46, -s * 0.37);
        p.put(
            new T.ConeGeometry(1.45, 3.6, 7),
            IVORY,
            s * 4,
            9,
            15.5,
            1,
            1,
            1,
            Math.PI,
        );
        p.ball(0xec9429, s * 12, 26, -1, 5.4, 4.8, 5.5);
        p.put(new T.TorusGeometry(4.47, .89, 6, 14), GOLD, s*14, 27, -1, 1,1,1,0,Math.PI/2,s*.78);
        p.ball(IVORY, s * 16, 29, -2, 4.1, 8.4, 4.3, -s * 0.7, -0.24);
        p.put(
            new T.ConeGeometry(3.35, 9, 8),
            IVORY,
            s * 20,
            35,
            -3,
            1,
            1,
            1,
            -s * 0.26,
        );
        p.ball(0xdd6035, s * 15, 18, -2, 6.8, 2.6, 3.6, s * 0.37);
    }
    eyes(p, 6.5, 18.5, 14.46, 0xffc228);
    p.put(
        new T.OctahedronGeometry(1),
        0xe93210,
        0,
        26,
        12,
        3.3,
        5.3,
        2,
        0,
        -0.48,
    );
}

// 抗性反转时双翼展开，胸前晶体由竖菱转成横菱。
function sentinel(p: Parts, left: Parts, right: Parts, blue: boolean) {
    const armor = blue ? 0x2161b7 : 0x7231c4;
    const gem = blue ? 0x2aeaff : 0xeb54ff;
    const trim = blue ? 0xc5ffff : 0xffc650;
    p.ball(armor, 0, 16, -1, 16.3, 15.6, 15.3, 0, 0, 0, 18);
    p.ball(0x241940, 0, 15, 7, 14.1, 10.1, 9.3, 0, 0, 0, 16);
    p.ball(armor, 0, 23, 0, 16.9, 9.6, 14.9);
    p.put(
        new T.TorusGeometry(11.8, 1.42, 6, 24),
        gem,
        0,
        31,
        -5,
        1,
        0.62,
        1,
        0,
        -0.77,
    );
    p.put(new T.OctahedronGeometry(1), trim, 0, 27, 13, 4, 6.5, 2.6, 0, -0.65);
    p.put(new T.OctahedronGeometry(1), gem, 0, 27, 15, 2.5, 4.4, 2, 0, -0.65);
    for (const s of [-1, 1]) {
        const arm = s < 0 ? left : right;
        p.ball(trim, s * 7.8, 22, 12.4, 9.3, 1.5, 2, s * 0.38, 0, s * 0.43);
        p.ball(blue ? gem : 0xffb322, s * 5.4, 15.9, 15.54, 3.3, 1.76, 1.25, s * .5);
        p.ball(blue ? 0xafffff : 0xffed85, s * 5.3, 15.9, 16.47, 2.1, .94, .6, s * .5);
        p.ball(armor, s * 7, 4, 4, 4.6, 4.1, 5.6);
        for (let i = 0; i < (blue ? 3 : 2); i++) {
            const spread = blue ? .85 : 0.4;
            p.put(
                new T.OctahedronGeometry(1),
                i === 1 ? gem : trim,
                s * (blue ? 20 : 15.6),
                26 - i * 5,
                -0.5,
                4.8,
                blue ? 14 - i * 1.6 : 9 - i * 2,
                4,
                -s * (spread + i * 0.39),
            );
        }
        arm.ball(armor, s * 14, 11, 5, 5.6, 5.3, 6);
        arm.put(
            new T.OctahedronGeometry(1),
            trim,
            s * 15,
            11,
            11,
            6.5,
            9,
            4.6,
            -s * 0.13,
        );
        arm.put(
            new T.OctahedronGeometry(1),
            armor,
            s * 15,
            11,
            13,
            5.4,
            7.4,
            3.9,
            -s * 0.13,
        );
        arm.put(
            new T.OctahedronGeometry(1),
            gem,
            s * 15,
            11,
            16,
            2.3,
            4.2,
            2,
            -s * 0.13,
        );
    }
    p.put(
        new T.OctahedronGeometry(1),
        gem,
        0,
        7,
        14,
        2.8,
        4.5,
        2,
        blue ? Math.PI / 2 : 0,
    );
}

export function deepParts(
    variant: number,
    body: Parts,
    left: Parts,
    right: Parts,
) {
    if (variant === 4) lava(body);
    else if (variant === 5) dragon(body, left, right);
    else if (variant === 6 || variant === 7)
        sentinel(body, left, right, variant === 7);
}
