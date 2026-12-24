import { MOTION } from '../configs/motion.ts';

// 每帧按原图 444 格描出旧披风外缘。下边界绕开屈膝和手腕。
const CUTS = [
    [
        [174, 175, 135, 275],
        [172, 171, 138, 271],
        [170, 175, 132, 266],
        [159, 159, 130, 259],
        [189, 164, 126, 287],
        [164, 139, 106, 265],
        [182, 145, 112, 273],
        [192, 128, 98, 277],
        [185, 178, 144, 303],
        [191, 148, 123, 298],
        [217, 201, 126, 339],
    ],
    [
        [213, 152, 97, 301],
        [211, 147, 93, 304],
        [213, 144, 92, 299],
        [212, 144, 95, 289],
        [239, 131, 98, 344],
        [226, 104, 72, 318],
        [230, 116, 80, 320],
        [234, 97, 72, 312],
        [222, 164, 180, 345],
        [217, 137, 178, 349],
        [251, 156, 142, 343],
    ],
];

export function hasCape(sheet: HTMLImageElement | undefined, set?: number) {
    return (
        !!sheet && (sheet.width === 576 || sheet.width === 324 || sheet.width === 864) &&
        sheet.height === sheet.width &&
        set !== undefined &&
        Number.isInteger(set) &&
        set >= 0 &&
        set <= 2
    );
}

export function clipCape(
    g: CanvasRenderingContext2D,
    mage: boolean,
    frame: number,
) {
    const [top, inner, heel, bottom] = CUTS[Number(mage)][frame];
    g.beginPath();
    g.moveTo(-16, -16);
    g.lineTo(460, -16);
    g.lineTo(460, 460);
    g.lineTo(-16, 460);
    // 倒地法师后脚紧贴披风下摆，向外多留一个转折以保留靴尖。
    if (mage && frame === 10) {
        g.lineTo(-16, 362);
        g.lineTo(68, 362);
    } else g.lineTo(-16, bottom);
    const run = mage && frame < 4;
    g.lineTo(run ? 145 : heel, run ? bottom + 18 : bottom);
    g.lineTo(inner, top + 33);
    g.quadraticCurveTo(inner + 1, top + 10, inner - 23, top);
    g.lineTo(-16, top);
    g.closePath();
    g.clip();
}

export function capeSwing(time: number, step?: number) {
    const breath = Math.sin(time * 0.003) * 0.035;
    if (step === undefined) return breath;
    const phase = (step * Math.PI) / (2 * MOTION.stepMs);
    return breath + 0.08 + 0.085 * Math.sin(phase - 0.8);
}
