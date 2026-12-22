import { capeSwing } from '../cape.ts';
// 与 tools/bake-cloth-fit.mjs 共用布局。仅按真实图片尺寸裁取，所有坐标为角色的 444 格。
type Pen = CanvasRenderingContext2D;
function part(
    g: Pen,
    sheet: HTMLImageElement,
    row: number,
    col: number,
    x: number,
    y: number,
    w: number,
    h = w,
) {
    const cell = sheet.width / 6;
    g.drawImage(
        sheet,
        col * cell,
        row * cell,
        cell,
        cell,
        x - w / 2,
        y - h / 2,
        w,
        h,
    );
}
function stone(g: Pen, gem: string, x: number, y: number, r: number) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = gem;
    g.fill();
    g.beginPath();
    g.arc(x - r * 0.27, y - r * 0.29, r * 0.28, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
}
export function drawClothFit(
    g: Pen,
    sheet: HTMLImageElement,
    slot: number,
    set: number,
    quality: number,
    pose: number[],
    mage: boolean,
    gem: string,
    time?: number,
    step?: number,
) {
    const row = set + (mage ? 3 : 0);
    const dx = pose[8] - pose[14],
        dy = pose[9] - pose[15];
    const angle = Math.max(-0.44, Math.min(0.58, Math.atan2(-dx, dy)));
    const waistX = pose[14] + Math.max(-29, Math.min(29, dx));
    g.save();
    if (slot === 1) {
        g.translate(pose[4] - (mage ? 19 : 28), pose[5] - 3);
        g.rotate(mage ? 0.12 : 0.45);
        const size = quality >= 4 ? 69 : 54;
        part(g, sheet, row, 2, 0, 0, size);
    } else if (slot === 2) {
        // 披风跟随肩部，衣领与腰带之间的间距由当前帧的躯干决定。
        const size = quality >= 3 ? 188 : 174;
        g.save();
        g.translate(pose[6], pose[7]);
        g.rotate(
            angle * 0.2 +
                0.16 +
                (time === undefined ? 0 : capeSwing(time, step)),
        );
        part(g, sheet, row, 1, -size * 0.4, set === 0 ? -5 : 12, size);
        g.restore();
        g.save();
        g.translate((pose[14] + waistX) * 0.5, (pose[15] + pose[9]) * 0.5);
        g.rotate(angle);
        const length = Math.max(
            32,
            Math.min(63, Math.hypot(waistX - pose[14], dy)),
        );
        const height = length + (mage ? 74 : 61);
        part(
            g,
            sheet,
            row,
            0,
            -3,
            height * 0.5 - length * 0.5 - 17,
            mage ? 132 : 121,
            height,
        );
        g.restore();
        part(g, sheet, row, 3, pose[6] - 4, pose[7] - 4, mage ? 61 : 71);
        stone(g, gem, pose[6] + 8, pose[7] + 2, 5);
        if (time !== undefined && quality >= 4) {
            const t = ((time + set * 440) % 2600) / 520;
            if (t < 1) {
                const radius =
                    Math.sin(t * Math.PI) * (quality === 5 ? 16 : 11);
                g.save();
                g.translate(pose[6] + 8, pose[7] + 2);
                g.fillStyle = quality === 5 ? '#fffac2' : '#fff2e4';
                g.beginPath();
                for (let i = 0; i < 4; i++) {
                    g.moveTo(0, -radius);
                    g.quadraticCurveTo(1, -1, radius, 0);
                    g.lineTo(0, 0);
                    g.closePath();
                    g.rotate(Math.PI / 2);
                }
                g.fill();
                g.restore();
            }
        }
    } else if (slot === 3) {
        g.translate(waistX, pose[9] + 2);
        g.rotate(angle);
        part(g, sheet, row, 4, 0, set === 1 ? 13 : 7, 84, 62);
        stone(g, gem, 12, 1, 4);
    } else if (slot === 4) {
        for (let i = 10; i <= 12; i += 2) {
            g.save();
            g.translate(pose[i], pose[i + 1]);
            g.rotate(i === 10 ? 0.32 : -0.15);
            part(g, sheet, row, 5, 0, -4, mage ? 57 : 53, 51);
            stone(g, gem, 9, 1, 3.5);
            g.restore();
        }
    }
    g.restore();
}
