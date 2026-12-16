import {
    regionAt,
    terrainHash,
    type Position,
    type WorldState,
} from '../shared/world.ts';

// 原图并非严格等宽网格。记录可见轮廓，向四周保留 4 像素透明边缘。
export const BIOME_CROPS = [
    [
        [20, 14, 276, 275],
        [288, 46, 510, 264],
        [536, 14, 750, 274],
        [768, 31, 1024, 266],
        [1045, 43, 1288, 265],
        [1311, 14, 1517, 278],
    ],
    [
        [13, 308, 259, 544],
        [272, 302, 514, 539],
        [528, 299, 750, 539],
        [774, 304, 1014, 538],
        [1034, 326, 1285, 535],
        [1296, 300, 1516, 536],
    ],
    [
        [15, 581, 266, 786],
        [297, 574, 491, 794],
        [527, 586, 753, 784],
        [783, 582, 1010, 785],
        [1042, 576, 1272, 783],
        [1300, 578, 1521, 785],
    ],
    [
        [15, 844, 253, 1001],
        [281, 839, 503, 1003],
        [531, 856, 744, 991],
        [781, 858, 1008, 992],
        [1042, 833, 1269, 993],
        [1297, 855, 1524, 991],
    ],
] as const;
export type Scenery = Position & {
    size: number;
    flip: boolean;
    radius: number;
    id: number;
};
export function biomeSprite(world: WorldState, o: Scenery) {
    const region = regionAt(world, o).index;
    if (!region) return;
    const variant = terrainHash(world.seed + 73, o.x | 0, o.y | 0);
    const solid = o.radius > 0;
    const row = solid
        ? variant % 5 < 3
            ? 0
            : 1
        : (o.id === 1 && variant % 5 < 3) || o.id === 2 || variant % 3 === 0
          ? 3
          : 2;
    const [x, y, endX, endY] = BIOME_CROPS[row][region - 1];
    const w = endX - x + 8,
        h = endY - y + 8;
    // 让障碍底部覆盖碰撞圆心，贴地小物保持低矮。取锚点所在区而非当前绘制区块。
    const width = solid
        ? Math.max(o.size, o.radius * 3)
        : Math.min(o.size, row === 3 ? 39 : 49);
    return {
        region,
        row,
        x: x - 4,
        y: y - 4,
        w,
        h,
        width,
        height: (width * h) / w,
    };
}
export function paintBiomeSprite(
    g: CanvasRenderingContext2D,
    atlas: HTMLImageElement,
    world: WorldState,
    o: Scenery,
    left: number,
    top: number,
) {
    const sprite = biomeSprite(world, o);
    if (!sprite) return false;
    const { x, y, w, h, width, height } = sprite;
    g.save();
    g.translate(o.x - left, o.y - top);
    g.fillStyle = o.radius ? '#20133642' : '#24193a29';
    g.beginPath();
    g.ellipse(-width * 0.045, 0, width * 0.43, width * 0.126, 0, 0, 7);
    g.fill();
    if (o.flip) g.scale(-1, 1);
    const sx = atlas.naturalWidth / 1536,
        sy = atlas.naturalHeight / 1024;
    g.drawImage(
        atlas,
        x * sx,
        y * sy,
        w * sx,
        h * sy,
        -width / 2,
        -height * 0.86,
        width,
        height,
    );
    g.restore();
    return true;
}
