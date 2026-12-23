import type { Armor } from '../shared/equipment.ts';

// 同一组染色分别用于模型材质与 444 图格动作锚点，套装宝石、披风保留原色。
export const ARMOR_TONES = {
    cloth:   { main: 0xfff5df, deep: 0xf0d9b5, light: 0xfffdf7 },
    leather: { main: 0x995835, deep: 0x532f29, light: 0xd69a58 },
    light:   { main: 0xf2f6ec, deep: 0x228e85, light: 0x9de6c8 },
    heavy:   { main: 0x43527a, deep: 0x222d51, light: 0xa0b6de },
};
const colors = new Map(Object.entries(ARMOR_TONES).map(([key, tone]) =>
    [key, [tone.main, tone.deep, tone.light].map(n => '#' + n.toString(16).padStart(6, '0'))],
));

export function armorTrim(
    g: CanvasRenderingContext2D,
    slot: number,
    armor: Armor | undefined,
    pose: number[],
    mage: boolean,
) {
    if (!armor || slot < 1 || slot > 4) return;
    const [main, deep, light] = colors.get(armor)!;
    const heavy = armor === 'heavy';
    const leather = armor === 'leather';
    g.save();
    g.lineJoin = 'round';
    g.lineWidth = heavy ? 4 : 3;
    g.strokeStyle = '#edb659';
    g.fillStyle = main;
    if (slot === 1) {
        g.translate(pose[4] - (mage ? 19 : 28), pose[5]);
        g.rotate(0.45);
        g.beginPath();
        g.moveTo(-11, 2);
        g.lineTo(-4, heavy ? -25 : -17);
        g.lineTo(11, -2);
        g.lineTo(0, 8);
        g.closePath();
        g.fill();
        g.stroke();
    } else if (slot === 2) {
        g.translate(pose[6], pose[7]);
        g.rotate(-0.3);
        const w = heavy ? 42 : leather ? 27 : 31;
        g.beginPath();
        g.moveTo(-w, 10);
        g.quadraticCurveTo(-w * 0.65, heavy ? -64 : -44, w * 0.86, 0);
        g.lineTo(w * 0.72, 15);
        g.quadraticCurveTo(0, 5, -w, 10);
        g.fill();
        g.stroke();
        g.fillStyle = light;
        g.beginPath();
        g.arc(-8, -6, 7, 0, 7);
        g.fill();
        g.stroke();
        if (leather || heavy) {
            g.fillStyle = deep;
            g.rotate(leather ? -0.75 : 0);
            g.fillRect(-30, 14, 48, 9);
            g.fillStyle = '#f5c968';
            g.fillRect(0, 14, 6, 9);
        }
    } else if (slot === 3) {
        g.translate(pose[8], pose[9]);
        g.rotate(-0.1);
        g.fillStyle = deep;
        g.fillRect(-33, -6, 56, 12);
        g.fillStyle = main;
        g.beginPath();
        g.moveTo(-17, 3);
        g.lineTo(-23, armor === 'cloth' ? 49 : 27);
        g.lineTo(-5, 36);
        g.lineTo(7, 3);
        g.closePath();
        g.fill();
        g.stroke();
    } else {
        for (let i = 10; i <= 12; i += 2) {
            g.save();
            g.translate(pose[i], pose[i + 1]);
            g.rotate(i === 10 ? 0.32 : -0.15);
            g.beginPath();
            g.moveTo(-18, -10);
            g.lineTo(15, -11);
            g.lineTo(11, 3);
            g.lineTo(-3, heavy ? 15 : 8);
            g.lineTo(-17, 2);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
        }
    }
    g.restore();
}
