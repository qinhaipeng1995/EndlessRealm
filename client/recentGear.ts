import type { Battle } from '../shared/battle.ts';
import type { Piece } from '../shared/equipment.ts';
import { FEEDBACK } from '../configs/feedback.ts';

// 仅在本次游玩内记录本人拾取的物品编号。重连首包只建立基线，不重播旧动画。
export class RecentGear {
    readonly ids = new Set<number>();
    private active = new Set<number>();
    private revision = -1;
    focus = 0;
    action?: 'fill' | 'upgrade' | 'keep';
    delta = '';
    stones = 0;
    stoneMs = 0;

    get equipped() {
        return this.action === 'fill' || this.action === 'upgrade';
    }
    advance(ms: number) {
        if (this.remaining > 0) this.remaining = Math.max(0, this.remaining - ms);
        else if (this.stoneMs > 0) {
            this.stoneMs = Math.max(0, this.stoneMs - ms);
            if (!this.stoneMs) this.stones = 0;
        }
    }
    remaining = 0;

    observe(b: Battle, reset = false) {
        const inventory = b.inventory;
        if (reset || !b.hp) {
            this.active.clear();
            this.action = undefined;
            this.stones = this.stoneMs = 0;
            this.ids.clear();
            this.focus = this.remaining = 0;
            this.revision = -1;
        }
        if (inventory.revision === this.revision) return;
        this.revision = inventory.revision;
        const available = (id: number) =>
            inventory.items.find(
                (p) => p.id === id && inventory.worn[p.slot] !== p.id,
            );
        for (const id of this.ids) if (!available(id)) this.ids.delete(id);
        const live = new Set<number>();
        let best: Piece | undefined;
        let choice: typeof this.action;
        let delta = '';
        for (const f of b.effects) {
            const id = f.pieceId;
            if (f.kind !== 'loot' || !id) continue;
            live.add(id);
            if (reset || !b.hp || this.active.has(id) || this.ids.has(id))
                continue;
            if (f.automatic === 'salvage') {
                this.stones += f.amount;
                this.stoneMs = 2100;
                continue;
            }
            const auto = f.automatic === 'fill' || f.automatic === 'upgrade';
            const p = auto ? inventory.items.find(it => it.id === id && inventory.worn[it.slot] === id) : available(id);
            if (!p) continue;
            if (!auto) this.ids.add(id);
            if (!best || best.quality < p.quality ||
                (best.quality === p.quality && (auto || !choice))) {
                best = p;
                choice = f.automatic;
                delta = f.delta ?? '';
            }
        }
        this.active = live;
        if (!(this.equipped ? inventory.worn.includes(this.focus) : this.ids.has(this.focus))) {
            this.focus = this.remaining = 0;
            this.action = undefined;
        }
        if (best) {
            const old = inventory.items.find(it => it.id === this.focus);
            if (!this.remaining || !old || old.quality <= best.quality) {
                this.focus = best.id;
                this.action = choice;
                this.delta = delta;
                this.remaining =
                    best.quality >= FEEDBACK.rareFrom
                        ? FEEDBACK.rareMs
                        : FEEDBACK.pickupMs;
            }
        }
        return best;
    }
    read(id: number) {
        this.ids.delete(id);
        if (this.focus === id) this.focus = this.remaining = 0;
    }
    open(b: Battle) {
        this.observe(b);
        let next = b.inventory.items.find((p) => p.id === this.focus && (!this.equipped || this.remaining > 0));
        if (!next)
            for (const item of b.inventory.items) {
                if (
                    this.ids.has(item.id) &&
                    (!next || item.quality >= next.quality)
                )
                    next = item;
            }
        this.remaining = 0;
        if (!next) return;
        return {
            focus: next.id,
            ids: this.ids,
            read: (id: number) => this.read(id),
        };
    }
}
