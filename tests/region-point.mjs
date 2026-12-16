import { centerOf } from '../shared/world.ts';
import { isWalkable, GRID, propAt } from '../shared/navigation.ts';
import { biomeSprite } from '../client/biomeArt.ts';
import assert from 'node:assert/strict';
export function viewpoint(world, index) {
    if (!index) return centerOf(0, 0);
    const r = index * 2;
    let best = -Infinity,
        point;
    for (const cx of [-r, r])
        for (let cy = -r + 1; cy < r; cy++) {
            const p = centerOf(cx, cy);
            if (!isWalkable(world, p)) continue;
            const seen = new Set();
            let score = 0;
            for (
                let i = Math.floor(p.x / GRID) - 2;
                i <= Math.floor(p.x / GRID) + 2;
                i++
            )
                for (
                    let j = Math.floor(p.y / GRID) - 4;
                    j <= Math.floor(p.y / GRID) + 4;
                    j++
                ) {
                    const o = propAt(world, i, j);
                    if (
                        !o ||
                        Math.abs(o.x - p.x) > 169 ||
                        Math.abs(o.y - p.y) > 253
                    )
                        continue;
                    const sprite = biomeSprite(world, o);
                    if (sprite?.region !== index) continue;
                    if (Math.hypot(o.x - p.x, o.y - p.y) < 62) score -= 10;
                    if (!seen.has(sprite.row)) score += sprite.row < 2 ? 5 : 2;
                    seen.add(sprite.row);
                    score += o.radius ? 1 : 0.2;
                }
            if (score > best) {
                best = score;
                point = p;
            }
        }
    assert.ok(point);
    return point;
}
