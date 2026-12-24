import { GEAR } from '../../configs/equipment.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import type { Battle } from '../../shared/battle.ts';
import { bossDrops, dropTime, type BossReceipt } from '../../shared/drops.ts';
import { bagSize, jobName, pieceName, type Piece } from '../../shared/equipment.ts';
import { regionAt } from '../../shared/world.ts';
import { canExplore } from './exploration.ts';

type Destination = 'bag' | 'map' | 'clear' | 'dismiss';
// 战利品只读取本人回执。当前所处世界、地面编号及装备编号一起确定定位目标。
export class Spoils {
    private stamp = -Infinity;
    private seed = 0;
    private dropId?: number;
    private expiry?: number;
    receipt?: BossReceipt;
    remaining = 0;
    title = '';
    piece?: Piece;
    status = '';
    detail = '';
    action = '';
    destination: Destination = 'dismiss';
    visible = false;
    expanded = false;
    compact = false;
    get showsFull() {
        return this.visible && this.destination === 'clear';
    }
    get pieceId() {
        return this.receipt?.pieceId;
    }
    observe(b: Battle, fresh: boolean, dt: number) {
        if (fresh || (b.world.seed !== this.seed && this.receipt)) {
            this.stamp = b.timer;
            this.dismiss();
            return false;
        }
        if (this.visible) this.remaining -= dt;
        let gained = false;
        for (const f of b.effects) {
            if (f.kind !== 'bounty' || !f.receipt) continue;
            const stamp = b.timer - f.time;
            if (stamp <= this.stamp + 0.01) continue;
            this.stamp = stamp;
            this.seed = b.world.seed;
            this.expanded = false;
            this.dropId = this.expiry = undefined;
            this.receipt = f.receipt;
            this.remaining = FEEDBACK.bountyMs;
            gained = true;
        }
        if (!this.receipt) return false;
        if (this.remaining <= 0) {
            this.dismiss();
            return false;
        }
        this.refresh(b);
        return gained;
    }
    refresh(b: Battle) {
        const r = this.receipt;
        if (!r || this.seed !== b.world.seed) {
            this.dismiss();
            return;
        }
        const id = r.pieceId;
        const item = id ? b.inventory.items.find((p) => p.id === id) : undefined;
        const drop = id && !item ? bossDrops(b.drops).get(id) : undefined;
        const live =
            drop && (this.dropId === undefined || drop.id === this.dropId) && dropTime(b.drops, drop) > 0
                ? drop
                : undefined;
        const p = (this.piece = item ?? live?.piece);
        this.action = '收起';
        this.destination = 'dismiss';
        this.detail = '';
        if (!p) {
            this.title =
                r.blank !== undefined
                    ? GEAR.qualities[r.blank] + '装备胚'
                    : id
                      ? '首领掉落'
                      : '首领材料已入账';
            this.status =
                r.blank !== undefined
                    ? '已入材料袋 · 可抵纹章'
                    : !id
                      ? '已领取'
                      : this.expiry !== undefined && (b.drops.clockMs ?? 0) >= this.expiry
                        ? '已过期 · 未拾取'
                        : '装备状态已变化';
            return;
        }
        this.title = GEAR.qualities[p.quality] + ' · ' + jobName(pieceName(p), b.job);
        if (item) {
            this.status = b.inventory.worn[p.slot] === id ? '已穿戴' : '已入包';
            this.action = '查看 ›';
            this.destination = 'bag';
        } else if (live) {
            this.dropId = live.id;
            this.expiry = live.expiresAt;
            const { cx, cy } = regionAt(b.world, live);
            const locate = canExplore(b) && b.world.explored[cx + ',' + cy];
            const full = bagSize(b.inventory) >= GEAR.capacity;
            this.status = full
                ? '满包 · 留在地面'
                : '地面 · ' + Math.ceil(Math.hypot(live.x - b.player.x, live.y - b.player.y) / 10) + ' 米';
            this.detail = id === 1 ? '首剑保留' : '余 ' + Math.ceil(dropTime(b.drops, live) / 1000) + ' 秒';
            this.destination = full ? 'clear' : locate ? 'map' : 'dismiss';
            this.action = full ? '整理 ›' : locate ? '定位 ›' : '走近拾取';
        }
    }
    show(allowed: boolean) {
        this.visible = allowed && this.remaining > 0 && !!this.receipt;
    }
    hit(x: number, y: number) {
        return this.visible && x >= 23 && x <= 367 && y >= 402 && y <= 515;
    }
    dismiss() {
        this.receipt = undefined;
        this.piece = undefined;
        this.visible = false;
        this.remaining = 0;
    }
    open() {
        const result = { action: this.destination, pieceId: this.pieceId };
        if (this.destination === 'dismiss') this.dismiss();
        else this.visible = false;
        return result;
    }
}
