export const MAP_ICON = {
    camp: 0,
    chest: 1,
    lost: 2,
    spring: 3,
    patrol: 4,
    ruin: 5,
    origin: 6,
    bridge: 7,
};
type Pen = CanvasRenderingContext2D;
const CELLS = [0, 1, 2, 3, -1, 4, -1, 5];
export function mapSymbol(
    g: Pen,
    frame: HTMLImageElement,
    id: number,
    x: number,
    y: number,
    size: number,
) {
    const cell = id === 14 ? 6 : CELLS[id];
    const k = frame.width / 780;
    if (cell === undefined || cell < 0) return false;
    g.save();
    g.shadowColor = '#183b3c88';
    g.shadowOffsetY = 3;
    g.shadowBlur = 4;
    g.drawImage(
        frame,
        (518 + (cell % 2) * 130) * k,
        (1386 + Math.floor(cell / 2) * 128) * k,
        124 * k,
        124 * k,
        x - size / 2,
        y - size / 2,
        size,
        size,
    );
    g.restore();
    return true;
}
// 四块共用一幅草地，保持树冠向上，负坐标与正坐标同样取模。
export function meadow(
    g: Pen,
    frame: HTMLImageElement,
    cx: number,
    cy: number,
    index: number,
) {
    const k = frame.width / 780;
    g.save();
    const x = cx & 1,
        y = cy & 1;
    g.drawImage(
        frame,
        x * 256 * k,
        (1386 + y * 256) * k,
        256 * k,
        256 * k,
        -0.2,
        -0.2,
        100.4,
        100.4,
    );
    if (index === 1) {
        g.fillStyle = '#056e5359';
        g.fillRect(0, 0, 100, 100);
    }
    g.strokeStyle = '#fff9ac80';
    g.lineWidth = 0.7;
    g.setLineDash([3, 3]);
    g.strokeRect(0, 0, 100, 100);
    g.restore();
}
// 在同一条实际河道路径上分层绘制岸线、浅滩和深水。
export function riverPaint(g: Pen, radius: number) {
    g.lineCap = g.lineJoin = 'round';
    for (const [width, color] of BANKS) {
        g.lineWidth = radius * width;
        g.strokeStyle = color;
        g.stroke();
    }
}
const BANKS = [
    [2.44, '#48763638'],
    [2.2, '#ac985f'],
    [2.08, '#f2dfaa'],
    [1.93, '#beffec'],
    [1.78, '#71e1db'],
    [1.59, '#4ccede'],
    [1.36, '#3cc1de'],
    [1.08, '#36b7da'],
    [0.7, '#32afd6'],
] as const;
export function sprite(
    g: Pen,
    img: HTMLImageElement,
    id: number,
    x: number,
    y: number,
    size: number,
) {
    g.drawImage(
        img,
        (id % 4) * 64,
        Math.floor(id / 4) * 64,
        64,
        64,
        x - size / 2,
        y - size / 2,
        size,
        size,
    );
}
export function marker(
    g: Pen,
    img: HTMLImageElement,
    id: number,
    x: number,
    y: number,
    size: number,
) {
    g.save();
    g.shadowColor = '#15342988';
    g.shadowOffsetY = 3;
    g.shadowBlur = 4;
    sprite(g, img, id, x, y, size);
    g.restore();
}
export function scenery(
    g: Pen,
    img: HTMLImageElement,
    index: number,
    color: string,
    seed: number,
) {
    const sky = index < 0;
    g.fillStyle = sky
        ? '#d0e3e5'
        : index === 0
          ? '#acd55c'
          : index === 1
            ? '#78bb71'
            : color;
    g.fillRect(-0.5, -0.5, 101, 101);
    if (sky) {
        sprite(g, img, 12, 35 + (seed % 33), 45 + (seed % 18), 105);
        return;
    }
    const glow = g.createRadialGradient(48, 46, 4, 48, 46, 56);
    glow.addColorStop(0, '#fffaa260');
    glow.addColorStop(1, '#fffaa200');
    g.fillStyle = glow;
    g.fillRect(0, 0, 100, 100);
    g.save();
    g.strokeStyle = '#fff9ac88';
    g.lineWidth = 0.85;
    g.setLineDash([3, 3]);
    g.strokeRect(0, 0, 100, 100);
    g.restore();
    for (let i = 0; i < 9; i++) {
        const n = Math.imul(seed + i, 2654435761) >>> 0;
        const tree = i < 2;
        const x = tree ? 18 + 63 * i : 8 + (n % 84),
            y = tree ? 18 + ((n >>> 16) % 63) : 8 + ((n >>> 12) % 84);
        const id = tree
            ? index > 1
                ? 11
                : index === 1
                  ? 13
                  : n % 4
                    ? 8
                    : 9
            : n % 5
              ? 10
              : 11;
        if (tree) {
            const shade = g.createRadialGradient(
                x + 4,
                y + 9,
                1,
                x + 4,
                y + 9,
                17,
            );
            shade.addColorStop(0, '#25462b95');
            shade.addColorStop(1, '#25462b00');
            g.fillStyle = shade;
            g.fillRect(x - 13, y - 8, 34, 34);
        }
        sprite(g, img, id, x, y, tree ? 35 : 8 + (n % 9));
    }
}
