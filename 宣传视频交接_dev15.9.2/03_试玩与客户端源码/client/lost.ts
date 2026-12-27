import type { Lost } from '../shared/lost.ts';

function chest(g: CanvasRenderingContext2D, x: number, y: number) {
    g.save();
    g.translate(x, y);
    const glow = g.createRadialGradient(0, 0, 1, 0, 0, 28);
    glow.addColorStop(0, '#ffffbf');
    glow.addColorStop(1, '#ffd13d00');
    g.fillStyle = glow;
    g.fillRect(-28, -28, 56, 56);
    g.lineWidth = 2;
    g.strokeStyle = '#fff7b9';
    g.fillStyle = '#b95724';
    g.beginPath();
    g.roundRect(-14, -13, 28, 23, [7, 7, 4, 4]);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffd653';
    g.fillRect(-10, -12, 3, 21);
    g.fillRect(7, -12, 3, 21);
    g.fillRect(-14, -4, 28, 3);
    g.fillStyle = '#204e6c';
    g.beginPath();
    g.roundRect(-4, -6, 8, 9, 2);
    g.fill();
    g.stroke();
    g.restore();
}

// 与场景共享世界变换。屏外宝箱只绘制方向和距离，相近的标记错开。
export function drawLost(
    g: CanvasRenderingContext2D,
    lost: Lost,
    player: { x: number; y: number },
) {
    if (!lost.chests.length) return;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 12px system-ui';
    const labels: { x: number; y: number }[] = [];
    for (let i = lost.chests.length - 1; i >= 0; i--) {
        const c = lost.chests[i],
            dx = c.x - player.x,
            dy = c.y - player.y;
        const off = Math.abs(dx) > 173 || dy < -245 || dy > 247;
        if (!off) chest(g, c.x, c.y);
        const dist = Math.hypot(dx, dy);
        const text = off ? '遗失 ' + Math.ceil(dist / 10) + 'm' : '遗失宝箱';
        const w = g.measureText(text).width + 29;
        const factor = Math.min(
            1,
            (185 - w / 2) / Math.abs(dx),
            207 / Math.abs(dy),
        );
        let x = player.x + dx * factor,
            y = player.y + dy * factor;
        if (!off) y -= 29;
        if (Math.abs(x - player.x) < 70 && Math.abs(y - player.y) < 78)
            y = player.y - 78;
        const sign = y > player.y ? -1 : 1;
        while (
            labels.some(
                (a) => Math.abs(a.x - x) < w + 7 && Math.abs(a.y - y) < 25,
            )
        )
            y += sign * 27;
        labels.push({ x, y });
        g.fillStyle = '#654126ef';
        g.strokeStyle = '#ffe895';
        g.lineWidth = 1.3;
        g.beginPath();
        g.roundRect(x - w / 2, y - 11, w, 22, 11);
        g.fill();
        g.stroke();
        g.fillStyle = '#fff7c7';
        g.fillText(text, x + 6, y);
        g.save();
        g.translate(x - w / 2 + 11, y);
        g.rotate(Math.atan2(c.y - y, c.x - x));
        g.fillStyle = '#ffda68';
        g.beginPath();
        g.moveTo(6, 0);
        g.lineTo(-5, -5);
        g.lineTo(-2, 0);
        g.lineTo(-5, 5);
        g.closePath();
        g.fill();
        g.restore();
    }
    g.restore();
}
