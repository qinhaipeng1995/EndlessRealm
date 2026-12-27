let atlas: HTMLImageElement | undefined;
export function requestWaymarks(onLoad: () => void) {
    if (atlas) return;
    atlas = new Image();
    atlas.onload = onLoad;
    atlas.src = 'client/assets/waymarks.webp';
}
const COLUMNS = [22, 313, 602, 888, 1176, 1465, 1754];
const ROWS = [
    [18, 267],
    [297, 584],
    [638, 844],
] as const;
export function drawWaymark(
    g: CanvasRenderingContext2D,
    biome: number,
    row: 0 | 1 | 2,
    width: number,
    sheet = atlas,
) {
    if (!biome || !sheet?.width) return false;
    const sx = sheet.width / 1774,
        sy = sheet.height / 887;
    const x = COLUMNS[biome - 1],
        w = COLUMNS[biome] - x;
    const [y, end] = ROWS[row];
    const h = end - y,
        height = (width * h) / w;
    g.drawImage(
        sheet,
        x * sx,
        y * sy,
        w * sx,
        h * sy,
        -width / 2,
        row === 2 ? -height : -height * 0.55,
        width,
        height,
    );
    return true;
}
