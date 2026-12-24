import type { createFittingRenderer } from './fittingEngine.ts';
import { appearance, type Appearance } from '../../shared/appearance.ts';
import type { Battle } from '../../shared/battle.ts';
import type { Piece } from '../../shared/equipment.ts';
import type { Host } from './host.ts';
import type { Hd } from './hd.ts';
import type { JadeData } from '../jadeFitting.ts';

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
    private jade?:JadeData;
    private warrior=false;
    private prepared = false;
    private warm = 0;
    private resumeAt = 0;
    private generation=-1;
    constructor(
        private host: Host,
        private surface: HTMLCanvasElement,
        private hd?:Hd,
        private redraw?:()=>void,
    ) {}
    dropJade(){
        this.source = this.look = undefined;
        this.prepared = false;
        this.warm = this.resumeAt = 0;
        this.jade=undefined;
        this.studio?.dropJade();
        this.generation=-1;
    }
    // 仅在衣装包已在本地、角色空闲时逐步准备，不在战斗中补帧，也不绘制到主画布。
    prime(b: Battle) {
        if (this.warm >= 0 && this.redraw && b.job === '御剑使' && this.hd?.fittingLocal)
            this.draw(undefined, b, undefined, 0, 0, 0, false);
    }
    draw(
        g: CanvasRenderingContext2D | undefined,
        b: Battle,
        preview: Piece | undefined,
        angle: number,
        now: number,
        bounce: number,
        wide: boolean,
    ) {
        if (this.failed) return false;
        const rage=b.job==='血怒战士', jade=rage||b.job==='御剑使';
        if(rage!==this.warrior){this.dropJade();this.warrior=rage}
        if(jade){
            const hd=this.hd;
            if(!hd||hd.quality===1)return false;
            if(!this.jade){
                if(this.generation!==hd.generation){
                    this.generation=hd.generation;
                    const epoch = this.generation;
                    hd.jadeFitting(rage).then(data => {
                        if (rage!==this.warrior || epoch !== this.generation || epoch !== hd.generation || hd.quality === 1) return;
                        this.jade = data;
                        this.redraw?.();
                    }, () => {});
                }
                return false;
            }
        }
        g?.save();
        try {
            if (jade && Date.now() < this.resumeAt) return false;
            const start = Date.now();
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
                // 初次进页先画可操作的图集。分帧建立上下文、网格和首帧，给联机回执留出时间。
                if (jade && this.redraw) {
                    this.yieldFrame(start);
                    return false;
                }
            }
            if (jade && this.jade && !this.prepared && this.redraw) {
                this.studio.prepareJade(this.jade);
                this.prepared = true;
                this.yieldFrame(start);
                return false;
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
            if (jade && this.redraw && this.warm >= 0) {
                const done = this.studio.warmJade(this.look, this.warm);
                this.warm = done ? -1 : this.warm + 6;
                this.yieldFrame(start);
                return false;
            }
            if (!g) return false;
            const side = (jade ? (wide ? 240 : 167) : (wide ? 278 : 185)) + 8 * bounce;
            g.translate(195 - side / 2, (wide ? 310 : 238) - side * 0.905);
            g.scale(side / 444, side / 444);
            const ok = this.studio(g, b.isMage, this.look, angle, now / 1000,0,jade?this.jade:undefined,b.job);
            if (!ok) this.failed = true;
            return ok;
        } catch {
            this.failed = true;
            return false;
        } finally {
            if (!g) this.source = undefined;
            g?.restore();
        }
    }
    private yieldFrame(start: number) {
        // 繁忙时先让联机回执与触控通过。正常设备直接准备下一帧。
        const now = Date.now();
        if (now - start > 80) {
            this.resumeAt = now + 100;
            setTimeout(() => this.redraw?.(), 105);
        } else this.redraw?.();
    }
}
