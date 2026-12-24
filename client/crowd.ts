import type { Enemy } from '../shared/waves.ts';
import type { Point, Battle } from '../shared/battle.ts';
import { warningEdge } from './eliteStrike.ts';
import { drawRegionSignal } from './mini/regionSignal.ts';
import { CONTACT } from '../configs/contact.ts';
import { body } from '../shared/contact.ts';

export const DENSE = 60;

// 本体完全离开裁剪框才跳过。预警、命中和冲锋箭头仍独立按原世界坐标画。
export function outsideBody(e: Enemy, p: Point, half: number) {
    if (e.boss || e.elite || e.affix || e.ranged) return false;
    // 最大普通本体 62，另留受击、起跳、血条和镜头余量。长屏始终取实际半高。
    return Math.abs(e.x - p.x) > 255 || Math.abs(e.y - p.y) > half + 76;
}

// 只在本机附近补前缘，保留原锁定范围与倒计时。返回是否还需画首领或精英。
export function warningFront(g: CanvasRenderingContext2D, b: Battle, time: number, quiet: boolean) {
    const p = b.player, dense = b.enemies.length >= DENSE;
    let leaders = false, arrows = false;
    g.save();
    for (const e of b.enemies) {
        if (e.hp <= 0) continue;
        if (e.boss || e.affix) {
            if (e.warning) leaders = true;
            continue;
        }
        if (dense && e.swing && Math.abs(e.x-p.x) < 84 && Math.abs(e.y-p.y) < 84) {
            const a = e.swing.angle;
            g.beginPath();
            g.arc(e.x, e.y, body(e) + CONTACT.hero + CONTACT.reach,
                a - CONTACT.halfArc, a + CONTACT.halfArc);
            g.lineWidth = 4;
            g.strokeStyle = '#803816';
            g.stroke();
            g.lineWidth = 2;
            g.strokeStyle = e.swing.left <= 100 ? '#fff' : '#ffdc65';
            g.stroke();
        }
        if (e.warning) warningEdge(g, e, p, dense);
        if (e.variant === 5 && e.kind === 'ram' && (e.warning || e.followUp)) arrows = true;
    }
    if (arrows) for (const e of b.enemies) {
        if (e.variant !== 5 || e.kind !== 'ram' || e.hp <= 0 || e.boss || e.affix || (!e.warning && !e.followUp)) continue;
        drawRegionSignal(g, e, 5, e.elite ? 75 : 57, 0,
            Math.sign((e.warning?.x ?? p.x) - e.x) || (e.x > p.x ? -1 : 1), p, time, quiet);
    }
    g.restore();
    return leaders;
}

// 仅对流畅档四人密集战斗限绘。时钟以宿主帧时间累加，错过整帧时直接重置。
export class CrowdPace {
    private deadline = 0;
    ready(t: number, active: boolean) {
        const step = 1000 / 30;
        if (!active || !Number.isFinite(t)) {
            this.deadline = 0;
            return true;
        }
        if (!this.deadline || t < this.deadline - step - 1 || t >= this.deadline + step)
            this.deadline = t;
        if (t + 1 < this.deadline) return false;
        this.deadline += step;
        return true;
    }
}

// 只让有空间的数字落在原命中点。保留所有火花，不改伤害、治疗、掉落和飘字时间。
type Seats = readonly {player: Point}[];
export class CrowdText {
    private count = 0;
    private xs = new Float32Array(9);
    private ys = new Float32Array(9);
    private seats?: Seats;
    begin(b: Battle, peers?: Seats) {
        this.count = 0;
        this.seats = undefined;
        if (peers?.length !== 3 || b.enemies.length < DENSE || b.effects.length <= 9) return;
        let hits = 0;
        for (const f of b.effects)
            if (f.kind === 'hit' && ++hits > 9) {
                this.seats = peers;
                break;
            }
    }
    visible(f: Battle['effects'][number], p: Point) {
        if (!this.seats || f.kind !== 'hit') return true;
        const x = f.x, y = f.y - 45 - f.time / 16;
        if (this.count === this.xs.length || Math.abs(x-p.x) > 184 || Math.abs(y-p.y) > 340) return false;
        for (let i = -1; i < this.seats.length; i++) {
            const q = i < 0 ? p : this.seats[i].player;
            if (Math.abs(x - q.x) < 74 && y > q.y - 89 && y < q.y + 26) return false;
        }
        for (let i = 0; i < this.count; i++)
            if (Math.abs(x-this.xs[i]) < 83 && Math.abs(y-this.ys[i]) < 21) return false;
        this.xs[this.count] = x;
        this.ys[this.count++] = y;
        return true;
    }
}
