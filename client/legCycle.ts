import { MOTION } from '../configs/motion.ts';

// 以腰带为原点，444 坐标。前脚触地、支撑、蹬离、屈膝、摆出、伸展。
const STEPS = [
    [43, 104, -0.1], [24, 108, 0], [5, 109, 0.04],
    [-14, 107, 0.16], [-33, 98, 0.42], [-55, 83, 0.78],
    [-72, 65, 1.05], [-64, 54, 1.04], [-36, 57, 0.78],
    [1, 68, 0.38], [36, 79, 0.03], [55, 93, -0.18],
];

export function legFrame(phase: number) {
    return Math.floor(phase * 3 / MOTION.stepMs) % STEPS.length;
}

export const LEGS = STEPS.map((_, i) => [true, false].map(near => {
    const [x, y, roll] = STEPS[(i + (near ? 0 : 6)) % STEPS.length];
    const hipX = near ? -18 : 18;
    const ankleX = x + hipX;
    const ankleY = y + (near ? 2 : -8);
    const distance = Math.hypot(x, y);
    const bend = Math.sqrt(Math.max(0, 60 ** 2 - distance ** 2 / 4));
    return {
        hipX, ankleX, ankleY, roll,
        kneeX: hipX + x / 2 + y * bend / distance,
        kneeY: ankleY - y / 2 - x * bend / distance,
    };
}));
