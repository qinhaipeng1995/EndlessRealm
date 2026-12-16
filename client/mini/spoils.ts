import { GEAR } from '../../configs/equipment.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { WAVES } from '../../configs/waves.ts';
import type { Battle } from '../../shared/battle.ts';
import { bossDrops, type BossReceipt } from '../../shared/drops.ts';
import {
    bagSize,
    comparePiece,
    jobIcon,
    jobName,
    pieceName,
} from '../../shared/equipment.ts';
import { regionAt } from '../../shared/world.ts';
import { canExplore } from './exploration.ts';
import { icon } from './icon.ts';
import { label, pill } from './hud.ts';

type Destination = 'bag' | 'map' | 'clear' | 'dismiss';
const PREFIX = ['', 'star_', 'jade_'];
const COLORS = [
    '#f2f5fa',
    '#89f7be',
    '#87deff',
    '#ecbbff',
    '#ffbd81',
    '#ffe16e',
];

// 只观察本人战斗回执。金额和卡片从发奖当步读取，装备位置随吸附和穿戴实时变化。
export class Spoils {
    private stamp = -Infinity;
    private receipt?: BossReceipt;
    private remaining = 0;
    private title = '';
    private art = '';
    private detail = '';
    private revision = -1;
    private quality = 0;
    private status = '';
    private action = '';
    private destination: Destination = 'dismiss';
    visible = false;
    get showsFull() {
        return this.visible && this.destination === 'clear';
    }
    get pieceId() {
        return this.receipt?.pieceId;
    }
    observe(b: Battle, fresh: boolean, dt: number) {
        if (fresh) {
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
            this.receipt = f.receipt;
            this.remaining = FEEDBACK.bountyMs;
            this.revision = -1;
            gained = true;
        }
        if (!this.receipt) return false;
        if (this.remaining <= 0) {
            this.dismiss();
            return false;
        }
        const id = this.pieceId;
        const item = id
            ? b.inventory.items.find((p) => p.id === id)
            : undefined;
        const drop = id && !item ? bossDrops(b.drops).get(id) : undefined;
        const piece = item ?? drop?.piece;
        if (id && !piece) {
            this.dismiss();
            return false;
        }
        if (!piece) {
            this.title = '首领材料已入账';
            this.art = 'coin';
            this.quality = 5;
            this.detail = '达到 ' + GEAR.firstLevel + ' 级后可获得装备';
            this.status = '已领取';
            this.action = '收起';
            this.destination = 'dismiss';
            return gained;
        }
        if (b.inventory.revision !== this.revision) {
            this.title =
                GEAR.qualities[piece.quality] +
                ' · ' +
                jobName(pieceName(piece), b.job);
            this.quality = piece.quality;
            this.art = PREFIX[piece.set] + jobIcon(piece.slot, b.job);
            this.detail =
                b.inventory.worn[piece.slot] === piece.id
                    ? '已穿戴'
                    : comparePiece(b.inventory, piece);
            this.revision = b.inventory.revision;
        }
        if (item) {
            this.status =
                b.inventory.worn[piece.slot] === piece.id ? '已穿戴' : '已入包';
            this.action = '查看 ›';
            this.destination = 'bag';
        } else if (drop) {
            const { cx, cy } = regionAt(b.world, drop);
            const locate = canExplore(b) && b.world.explored[cx + ',' + cy];
            const full = bagSize(b.inventory) >= GEAR.capacity;
            this.status = full
                ? '满包 · 留在地面'
                : '地面 · ' +
                  Math.ceil(
                      Math.hypot(drop.x - b.player.x, drop.y - b.player.y) / 10,
                  ) +
                  ' 米';
            this.destination = full ? 'clear' : locate ? 'map' : 'dismiss';
            this.action = full ? '整理 ›' : locate ? '定位 ›' : '走近拾取';
        }
        return gained;
    }
    show(allowed: boolean) {
        this.visible = allowed && this.remaining > 0 && !!this.receipt;
    }
    hit(x: number, y: number) {
        return this.visible && Math.abs(x - 195) <= 156 && y >= 432 && y <= 537;
    }
    dismiss() {
        this.receipt = undefined;
        this.visible = false;
        this.remaining = 0;
    }
    open() {
        const result = { action: this.destination, pieceId: this.pieceId };
        this.dismiss();
        return result;
    }
    draw(g: CanvasRenderingContext2D, atlas: HTMLImageElement) {
        const r = this.receipt;
        if (!r || !this.visible) return;
        const c = COLORS[this.quality];
        const t = 1 - this.remaining / FEEDBACK.bountyMs;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        pill(g, 39, 432, 312, 105, 22, '#ffd272');
        pill(g, 41, 434, 308, 101, 20, '#12364bf5');
        pill(g, 49, 442, 109, 23, 11, '#ffe5a2');
        label(
            g,
            WAVES.monsters[r.source].name + ' · 击败',
            103,
            454,
            13,
            '#6b4116',
            99,
        );
        g.textAlign = 'left';
        label(
            g,
            '金币 +' +
                r.gold +
                '   强化石 +' +
                r.stones +
                '   ' +
                GEAR.cards[r.card].name +
                ' +1',
            165,
            454,
            12,
            '#fff2c4',
            174,
        );
        pill(g, 52, 474, 49, 49, 14, c);
        icon(g, atlas, this.art, 76.5, 498, 42);
        label(g, this.title, 111, 483, 16, c, 143);
        label(g, this.detail, 111, 508, 13, '#ebfffc', 145);
        g.textAlign = 'center';
        label(g, this.status, 299, 482, 12, '#fff2c4', 82);
        pill(g, 263, 493, 72, 26, 12, '#216275');
        label(g, this.action, 299, 506, 14, '#edfffb', 66);
        pill(g, 110, 524, 214 * (1 - t), 3, 1.5, c);
        if (t < 0.16) {
            g.globalAlpha = 1 - t / 0.16;
            for (let i = 0; i < 5; i++) {
                const a = i * 1.257 + t * 3;
                const x = 76 + Math.cos(a) * (30 + t * 55),
                    y = 498 + Math.sin(a) * (30 + t * 55);
                g.fillStyle = '#fff7bd';
                g.fillRect(x - 1, y - 5, 2, 10);
                g.fillRect(x - 4, y - 1, 8, 2);
            }
        }
        g.restore();
    }
}
