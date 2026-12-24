// 构建脚本直接引用相同顺序与格宽，避免切图错位。
const PARTS = [
    'sword',
    'helmet',
    'armor',
    'pants',
    'boots',
    'necklace',
    'ring',
    'bracelet',
    'staff',
];
export const ICON_NAMES = [
    ...PARTS,
    ...PARTS.map((name) => 'star_' + name),
    ...PARTS.map((name) => 'jade_' + name),
    'bag',
    'coin',
    'stone',
    'fire',
    'shield',
    'xp',
    'bolt',
    'frost',
    'heart',
    'moon',
    'star',
    'wind',
    'ember',
    'lotus',
    'glacier','volta','blaze','twin',
] as const;
export const ICON_COLUMNS = 8;
export const ICON_CELL = 100;
export const ICON_INSET = 2;

export function icon(
    g: CanvasRenderingContext2D,
    atlas: HTMLImageElement | HTMLCanvasElement,
    name: string,
    x: number,
    y: number,
    size: number,
): void {
    const index = ICON_NAMES.indexOf(name);
    if (index < 0) return;
    const source = ICON_CELL - ICON_INSET * 2;
    g.drawImage(
        atlas,
        (index % ICON_COLUMNS) * ICON_CELL + ICON_INSET,
        Math.floor(index / ICON_COLUMNS) * ICON_CELL + ICON_INSET,
        source,
        source,
        x - size / 2,
        y - size / 2,
        size,
        size,
    );
}
