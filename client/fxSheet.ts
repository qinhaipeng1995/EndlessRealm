type Pen = CanvasRenderingContext2D;
type Sheet = HTMLImageElement;
export function tile(g: Pen, img: Sheet, n: number, x: number, y: number,
    w: number, h = w, rotation = 0) {
    const s = img.width / 3;
    g.save();
    g.translate(x, y);
    if (rotation) g.rotate(rotation);
    g.drawImage(img, n % 3 * s, Math.floor(n / 3) * s, s, s, -w / 2, -h / 2, w, h);
    g.restore();
}

export function stroke(g: Pen, color: string, width: number) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
}

