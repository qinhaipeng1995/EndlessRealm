import { drawWaymark } from '../waymarks.ts';
import { BRIDGE_STEP, isMeadow, pathY } from '../../shared/navigation.ts';
import { regionAt, terrainHash } from '../../shared/world.ts';
import type { Battle } from '../../shared/battle.ts';

type Step = {
    x: number;
    y: number;
    width: number;
    flip: boolean;
    biome: number;
};
const cache = new Map<string, Step[]>();

// 以整列路石为单位缓存。相机跨区时复用已生成的世界坐标，不改变碰撞。
function stones(b: Battle, band: number, column: number) {
    const world = b.world;
    const key = world.seed + '/' + band + '/' + column;
    const hit = cache.get(key);
    if (hit) return hit;
    const items: Step[] = [];
    for (let k = column * 8; k < column * 8 + 8; k++) {
        const h = terrainHash(world.seed, k, band);
        const x = k * 32 + (h % 9),
            y = pathY(x, band, world.seed) + ((h >>> 9) & 15);
        if (isMeadow(x, y, 12)) continue;
        const biome = regionAt(world, { x, y }).index;
        items.push({ x, y, width: 25 + (h % 13), flip: !!(h & 1), biome });
    }
    if (cache.size >= 64) cache.delete(cache.keys().next().value!);
    cache.set(key, items);
    return items;
}

export function drawRoad(
    g: CanvasRenderingContext2D,
    b: Battle,
    images: Record<string, HTMLImageElement>,
    half = 590,
) {
    const p = b.player;
    const band = Math.round((p.y + p.x - 460) / BRIDGE_STEP);
    for (let row = band - 2; row <= band + 2; row++) {
        for (
            let col = Math.floor((p.x - 290) / 256);
            col <= Math.floor((p.x + 290) / 256);
            col++
        ) {
            for (const stone of stones(b, row, col)) {
                const { x, y, width, flip, biome } = stone;
                if (Math.abs(x - p.x) > 272 || Math.abs(y - p.y) > half)
                    continue;
                g.save();
                g.translate(x, y);
                if (flip) g.scale(-1, 1);
                if (!drawWaymark(g, biome, 2, width, images.waymarks))
                    g.drawImage(
                        images.flora,
                        (images.flora.width * 2) / 3,
                        0,
                        (images.flora.width / 3),
                        (images.flora.width / 3),
                        -width / 2,
                        -width * 0.74,
                        width,
                        width * 0.74,
                    );
                g.restore();
            }
        }
    }
}
