import type { Battle } from '../../shared/battle.ts';
import type { Host } from './host.ts';
import { propAt, riverIndex, riverX } from '../../shared/navigation.ts';
import { biomeSprite } from '../biomeArt.ts';

type Atlas = Record<string, HTMLImageElement>;
type Pen = CanvasRenderingContext2D;
const LAYERS = ['turf','land','waymarks','flora','headwater','brook','meadow','bridge'];

// 共用一张底图。四席流畅档剑士可把固定河岸和桥面一起绘入，树冠与机关仍按帧更新。
export class CrowdFloor {
    // 只记住当前视口覆盖的格子，坐标变化时仍逐帧计算遮挡透明度。
    private col = Infinity;
    private row = Infinity;
    private range = 0;
    private scenerySeed?: number;
    private items: { prop: NonNullable<ReturnType<typeof propAt>>; art: ReturnType<typeof biomeSprite> }[] = [];

    props(w: Battle['world'], col: number, row: number, range: number) {
        if (this.col === col && this.row === row && this.range === range && this.scenerySeed === w.seed)
            return this.items;
        this.col = col;
        this.row = row;
        this.range = range;
        this.scenerySeed = w.seed;
        this.items.length = 0;
        for (let j = row - range; j <= row + range; j++) {
            for (let k = col - 3; k <= col + 3; k++) {
                const prop = propAt(w, k, j);
                if (!prop || (!prop.radius && Math.abs(prop.x - riverX(w.seed, riverIndex(prop.x), prop.y)) < 58))
                    continue;
                this.items.push({ prop, art: biomeSprite(w, prop) });
            }
        }
        return this.items;
    }

    private tile?: HTMLCanvasElement;
    private x = Infinity;
    private y = Infinity;
    private seed?: number;
    private atlas?: Atlas;
    private failed = false;
    private host: Host;
    private ratio = 1;
    private roads = false;
    private sources: HTMLImageElement[] = [];

    // 高清分包可能逐张替换原对象中的图片，任一铺底素材变动都要刷新。
    private changed(images: Atlas) {
        for (let i = 0; i < LAYERS.length; i++)
            if (this.sources[i] !== images[LAYERS[i]]) return true;
        return false;
    }

    // 高清沿用屏幕采样密度。同一时刻只保留一张底图，超出约 6 MiB 时回到直绘。
    atScale(ratio: number) {
        if (!(ratio > 0 && ratio <= 2)) {
            if (this.tile) this.drop();
            return undefined;
        }
        if (ratio !== this.ratio) {
            this.drop();
            this.ratio = ratio;
        }
        return this;
    }

    constructor(host: Host) {
        this.host = host;
    }

    drop() {
        this.items.length = 0;
        this.scenerySeed = undefined;
        this.tile = this.atlas = undefined;
        this.sources.length = 0;
        this.seed = undefined;
        this.x = Infinity;
    }

    draw(g: Pen, b: Battle, images: Atlas, paint: (g: Pen, b: Battle, images: Atlas, half: number) => void, roads = false) {
        if (this.failed || !this.host.createOffscreenCanvas) return false;
        try {
            const z = this.ratio, width = Math.ceil(480 * z), height = Math.ceil(800 * z);
            const c = this.tile ??= this.host.createOffscreenCanvas({ type: '2d', width, height });
            if (!c || c === g.canvas || c.width !== width || c.height !== height) throw Error();
            const p = b.player;
            if (this.atlas !== images || this.seed !== b.world.seed ||
                this.roads !== roads || this.changed(images) ||
                Math.abs(p.x - this.x) > 36 || Math.abs(p.y - this.y) > 42) {
                const ctx = c.getContext('2d');
                if (!ctx) throw Error();
                this.x = Math.round(p.x);
                this.y = Math.round(p.y);
                this.seed = b.world.seed;
                this.atlas = images;
                this.roads = roads;
                for (let i = 0; i < LAYERS.length; i++) this.sources[i] = images[LAYERS[i]];
                ctx.clearRect(0, 0, width, height);
                ctx.save();
                if (z !== 1) ctx.scale(z, z);
                ctx.translate(240 - this.x, 400 - this.y);
                paint(ctx, b, images, 406);
                ctx.restore();
            }
            if (z === 1) g.drawImage(c, this.x - 240, this.y - 400);
            else g.drawImage(c, this.x - 240, this.y - 400, width / z, height / z);
            return true;
        } catch {
            this.drop();
            this.failed = true;
            return false;
        }
    }
}
