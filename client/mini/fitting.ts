import type { createFittingRenderer } from './fittingEngine.ts';
import { appearance, type Appearance } from '../../shared/appearance.ts';
import type { Battle } from '../../shared/battle.ts';
import type { Piece } from '../../shared/equipment.ts';
import type { Host } from './host.ts';

// esbuild 将这个静态路径打进同一文件。延迟初始化，缺少引擎能力时仍可启动和换装。
declare function require(
    name: './fittingEngine.ts',
): typeof import('./fittingEngine.ts');

// 每个宿主只建立一次独立画布，不请求主画布的第二种上下文。
export class Fitting {
    private studio?: ReturnType<typeof createFittingRenderer>;
    private failed = false;
    private revision = -1;
    private source?: Battle;
    private preview = -1;
    private look?: Appearance;
    constructor(
        private host: Host,
        private surface: HTMLCanvasElement,
    ) {}
    draw(
        g: CanvasRenderingContext2D,
        b: Battle,
        preview: Piece | undefined,
        angle: number,
        now: number,
        bounce: number,
        wide: boolean,
    ) {
        if (this.failed) return false;
        g.save();
        try {
            if (!this.studio) {
                const offscreen =
                    this.host.createOffscreenCanvas?.({
                        type: 'webgl',
                        width: 288,
                        height: 288,
                    }) ?? this.host.createCanvas();
                if (!offscreen || offscreen === this.surface) {
                    this.failed = true;
                    return false;
                }
                const engine = require('./fittingEngine.ts');
                this.studio = engine.createFittingRenderer(
                    offscreen,
                    288,
                    true,
                );
                if (!this.studio) {
                    this.failed = true;
                    return false;
                }
            }
            const inv = b.inventory;
            const id = preview?.id ?? 0;
            if (
                !this.look ||
                this.source !== b ||
                this.revision !== inv.revision ||
                id !== this.preview
            ) {
                this.source = b;
                this.revision = inv.revision;
                this.preview = id;
                if (preview) {
                    const worn = inv.worn.slice();
                    worn[preview.slot] = worn[preview.slot] === id ? 0 : id;
                    this.look = appearance({ ...inv, worn }, true);
                } else this.look = appearance(inv, true);
            }
            const side = (wide ? 278 : 185) + 8 * bounce;
            g.translate(195 - side / 2, (wide ? 310 : 238) - side * 0.905);
            g.scale(side / 444, side / 444);
            const ok = this.studio(g, b.isMage, this.look, angle, now / 1000);
            if (!ok) this.failed = true;
            return ok;
        } catch {
            this.failed = true;
            return false;
        } finally {
            g.restore();
        }
    }
}
