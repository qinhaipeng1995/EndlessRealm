// 浏览器图集和触控版共用动作锚点。局部坐标以 444 像素图格为准。
const DYES = [
    ['#324e80', '#73aada', '#fff7df'],
    ['#322649', '#745394', '#dcbff7'],
    ['#205342', '#609456', '#d6ec94'],
];
export function cloth(
    g: CanvasRenderingContext2D,
    slot: number,
    set: number,
    quality: number,
    pose: number[],
    mage: boolean,
) {
    if (set < 0 || !slot || slot > 4) return;
    const [shade, mid, light] = DYES[set];
    const i = slot * 2 + (slot ? 2 : 0);
    g.save();
    g.translate(pose[i], pose[i + 1]);
    g.lineJoin = 'round';
    g.lineWidth = quality >= 4 ? 3 : 2;
    g.strokeStyle = quality >= 1 ? '#ffce65' : shade;
    if (slot === 1) {
        g.translate(mage ? -18 : -27, 0);
        g.fillStyle = '#f3c16c';
        if (set === 1) {
            g.beginPath();
            g.arc(0, -6, 21, 0.35, 5.16);
            g.quadraticCurveTo(-22, 6, 19, 0);
            g.fill();
        } else {
            for (let n = 0; n < (set === 2 ? 3 : 2); n++) {
                g.rotate(0.57);
                g.fillStyle = n ? light : mid;
                g.beginPath();
                g.moveTo(0, 6);
                g.quadraticCurveTo(-19, -12, -10, -31);
                g.quadraticCurveTo(5, -17, 0, 6);
                g.fill();
                g.stroke();
            }
        }
        g.fillStyle = set === 2 ? '#60ebb4' : '#50bdff';
        g.beginPath();
        g.arc(0, 10, quality >= 3 ? 10 : 7, 0, 2 * Math.PI);
        g.fill();
        g.stroke();
    }
    if (slot === 2) {
        g.save();
        const cape = g.createLinearGradient(0, -24, 0, 56);
        cape.addColorStop(0, light);
        cape.addColorStop(0.24, mid);
        cape.addColorStop(0.52, shade);
        cape.addColorStop(1, mid);
        g.fillStyle = cape;
        g.beginPath();
        g.moveTo(12, -15);
        g.bezierCurveTo(-55, -22, -84, -72, -151, -6);
        g.quadraticCurveTo(-110, -28, -73, 14);
        if (!set) g.quadraticCurveTo(-120, 3, -141, 49);
        else g.quadraticCurveTo(-139, 0, -145, 54);
        g.quadraticCurveTo(-101, 22, -70, 40);
        g.quadraticCurveTo(-38, 51, 14, 10);
        g.closePath();
        g.fill();
        if (quality >= 3) g.stroke();
        g.beginPath();
        g.moveTo(-128, -19);
        g.bezierCurveTo(-80, -50, -71, -6, -24, -12);
        g.quadraticCurveTo(-46, -6, -85, -23);
        g.quadraticCurveTo(-107, -29, -128, -19);
        g.fillStyle = '#ffffff52';
        g.fill();
        if (set === 1 && quality >= 2) {
            g.fillStyle = light;
            for (let k = 0; k < 5; k++) {
                g.beginPath();
                g.arc(
                    -112 + k * 16,
                    -9 + Math.sin(k * 1.6) * 9,
                    k % 2 ? 2 : 3,
                    0,
                    7,
                );
                g.fill();
            }
        }
        g.restore();
    }
    if (slot === 2 || slot === 3) {
        const dx = pose[8] - pose[14],
            dy = pose[9] - pose[15];
        if (slot === 2) g.translate(pose[14] - pose[6], pose[15] - pose[7]);
        g.rotate(Math.atan2(-dx, dy));
        const h =
            slot === 2 ? Math.min(69, Math.hypot(dx, dy) + 9) : mage ? 43 : 31;
        const w = slot === 2 ? 37 : quality >= 3 ? 54 : 43;
        const grad = g.createLinearGradient(-w, 0, w, 0);
        grad.addColorStop(0, shade);
        grad.addColorStop(0.29, mid);
        grad.addColorStop(0.42, shade);
        grad.addColorStop(0.68, mid);
        grad.addColorStop(0.77, mid);
        grad.addColorStop(1, shade);
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(-27, -4);
        g.quadraticCurveTo(0, 7, 23, -4);
        g.quadraticCurveTo(25, h * 0.42, w, h - 9);
        g.quadraticCurveTo(w + 1, h + 1, w - 13, h + 2);
        g.quadraticCurveTo(0, h + 12, -w + 8, h);
        g.quadraticCurveTo(-w - 4, h - 2, -w, h - 8);
        g.quadraticCurveTo(-28, h * 0.48, -27, -4);
        g.closePath();
        g.fill();
        g.stroke();
        if (quality >= 2) {
            g.strokeStyle = light;
            g.beginPath();
            g.moveTo(-19, 0);
            g.quadraticCurveTo(-14, h * 0.48, 0, h * 0.72);
            g.quadraticCurveTo(14, h * 0.48, 16, 0);
            g.stroke();
        }
    }
    if (slot === 4 && quality >= 2) {
        for (const foot of [10, 12]) {
            g.save();
            g.translate(pose[foot] - pose[10], pose[foot + 1] - pose[11]);
            g.rotate(foot === 10 ? 0.52 : -0.24);
            g.fillStyle = shade;
            g.beginPath();
            g.moveTo(-22, -17);
            g.lineTo(20, -19);
            g.quadraticCurveTo(29, 14, 15, 16);
            g.lineTo(-17, 16);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
        }
    }
    g.restore();
}
