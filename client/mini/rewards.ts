import { atlasItem } from './swapPanel.ts';
import { Spoils } from './spoils.ts';
import { CombatPulse } from './combatPulse.ts';
import { pickupQuality } from '../dropGlow.ts';
import type { Battle } from '../../shared/battle.ts';
import { RecentGear } from '../recentGear.ts';
import {
    comparePiece,
    jobName,
    pieceName,
    jobIcon,
    bagSize,
} from '../../shared/equipment.ts';
import { GEAR } from '../../configs/equipment.ts';
import { FEEDBACK } from '../../configs/feedback.ts';
import { icon } from './icon.ts';
import { label, pill } from './hud.ts';
import type { Tones } from './tones.ts';
import type { GameAudio } from './gameAudio.ts';

const COLORS = [
    '#ecf4f8',
    '#92ffb6',
    '#81deff',
    '#e2b1ff',
    '#ffc58b',
    '#ffe36e',
];
const PREFIX = ['', 'star_', 'jade_'];
type Pen = CanvasRenderingContext2D;

export class Rewards {
    readonly recent = new RecentGear();
    readonly spoils = new Spoils();
    private previousTime = -1;
    private previousAwake = 0;
    private level = 0;
    private kills = 0;
    readonly pulse = new CombatPulse();
    private shown = false;
    private summary = false;
    private signature = '';
    private detail = '';
    private title = '';
    private art = '';
    private quality = 0;
    private full = false;
    private soundKey: string;
    private tones: Tones;
    private readonly mix?: GameAudio;
    enabled = true;
    constructor(
        tones: Tones,
        platform: string,
        storage: { getStorageSync(key: string): unknown },
        mix?: GameAudio,
    ) {
        this.tones = tones;
        this.mix = mix;
        this.soundKey = 'endless-realm.mini.' + platform + '.sound.v1';
        try {
            this.enabled = storage.getStorageSync(this.soundKey) !== 'off';
        } catch {}
        this.mix?.mute(!this.enabled, false);
    }
    toggle(storage: { setStorageSync(key: string, value: string): void }) {
        this.enabled = !this.enabled;
        if (this.mix) this.mix.mute(!this.enabled);
        else if (this.enabled) this.tones.play('pickup');
        else this.tones.stop();
        try {
            storage.setStorageSync(this.soundKey, this.enabled ? 'on' : 'off');
            return true;
        } catch {
            return false;
        }
    }
    equipped() {
        if (this.enabled) this.tones.play('equip');
    }
    observe(b: Battle, reset = false, audible = true, rate = 1) {
        const fresh =
            reset ||
            this.previousTime < 0 ||
            b.timer < this.previousTime ||
            !b.hp;
        const recent = this.recent;
        if (fresh) {
            this.signature = '';
            this.shown = false;
        }
        const elapsed = (b.timer - this.previousTime) / rate;
        if (!fresh && (this.shown || this.summary)) recent.advance(elapsed);
        const bounty = this.spoils.observe(
            b,
            fresh,
            elapsed,
        );
        const best = recent.observe(b, fresh);
        if (this.spoils.pieceId && this.spoils.pieceId === recent.focus)
            recent.remaining = 0;
        const cue = this.pulse.observe(b, fresh);
        if (this.mix) {
            this.mix.observe(b, reset || b.timer < this.previousTime ? -1 : this.previousTime,
                audible, best?.quality, b.level > this.level, b.kills - this.kills);
        } else if (!fresh && audible && this.enabled) {
            if (bounty || (best && best.quality >= FEEDBACK.rareFrom))
                this.tones.play('rare');
            else if (b.awakened > this.previousAwake)
                this.tones.play(b.isMage ? 'level' : 'burst');
            else if (b.level > this.level || cue === 'level') this.tones.play('level');
            else if (best) this.tones.play('pickup');
            else if (b.kills - this.kills >= 2) this.tones.play('burst');
            else if (cue) this.tones.play(cue);
        }
        this.previousTime = b.timer;
        this.previousAwake = b.awakened;
        this.level = b.level;
        this.kills = b.kills;
        this.full = bagSize(b.inventory) >= GEAR.capacity;
    }
    get occupied(){return this.shown||this.summary}
    show(allowed: boolean) {
        this.spoils.show(allowed);
        this.shown =
            allowed &&
            !this.spoils.visible &&
            this.recent.remaining > 0 &&
            !!this.recent.focus;
        this.summary = allowed && !this.shown && !this.spoils.visible && this.recent.stones > 0;
    }
    hit(x: number, y: number) {
        return (
            this.shown && (this.recent.action
                ? Math.abs(x - 195) <= 168 && Math.abs(y - 638) <= 35
                : Math.abs(x - 195) <= 142 && Math.abs(y - 496) <= 32)
        );
    }
    drawBadge(g: Pen) {
        if (!this.recent.ids.size && !this.full) return;
        pill(g, 305, 66, 32, 21, 10, this.full ? '#a8362a' : '#ff6844');
        label(
            g,
            this.full ? '满' : String(this.recent.ids.size),
            321,
            77,
            13,
            '#fff',
        );
    }
    draw(g: Pen, b: Battle, atlas: HTMLImageElement, wardrobe?:HTMLImageElement) {
        if (this.spoils.visible) return;
        const r = this.recent;
        if (this.summary) {
            const w = 244 + String(r.stones).length * 15;
            g.save();
            pill(g, 195 - w / 2, 605, w, 42, 21, '#fff4bd');
            pill(g, 196 - w / 2, 606, w - 2, 40, 20, '#153e47f5');
            icon(g, atlas, 'stone', 218 - w / 2, 626, 27);
            label(g, '已分解普通装备 ×' + r.stones, 170, 626, 15, '#fff', w - 142);
            label(g, '晶石 +' + r.stones, 275, 626, 16, '#ffde7c', 88);
            g.restore();
            return;
        }
        if (!this.shown) return;
        const key = [r.focus, b.inventory.revision, b.job].join('/');
        if (this.signature !== key) {
            const p = b.inventory.items.find((it) => it.id === r.focus);
            if (!p || b.inventory.worn.includes(p.id) !== r.equipped) {
                this.shown = false;
                return;
            }
            this.signature = key;
            this.title =
                pickupQuality(p) +
                ' · ' +
                jobName(pieceName(p), b.job);
            this.detail = r.equipped ? r.delta : r.delta || comparePiece(b.inventory, p, b.job);
            this.art = PREFIX[p.set] + jobIcon(p.slot, b.job);
            this.quality = p.quality;
        }
        const c = COLORS[this.quality],
            rare = this.quality >= FEEDBACK.rareFrom;
        if (r.action) {
            // 避开左下摇杆及觉醒按钮，仍在安全内容区内。
            const rim = r.action === 'keep' ? '#ffe29d' : r.action === 'fill' ? '#bef9bd' : c;
            const tag = r.action === 'fill' ? '已穿上' : r.action === 'upgrade' ? '已换上' : '已留包';
            const swap = r.action === 'upgrade' && b.inventory.swaps?.some(v=>v.current===r.focus);
            const detail = swap ? this.detail + ' · 旧装已保护' : this.detail;
            g.save();
            g.translate(0, 12);
            pill(g, 27, 591, 336, 70, 20, rim);
            const ink = g.createLinearGradient(30, 591, 361, 661);
            ink.addColorStop(0, '#134b56');
            ink.addColorStop(1, '#153748f7');
            pill(g, 29, 593, 332, 66, 18, ink);
            pill(g, 39, 602, 48, 48, 14, c);
            if (wardrobe && (swap || this.detail.includes('移速'))) atlasItem(g,wardrobe,b.inventory.items.find(p=>p.id===r.focus)!,b.isMage,63,626,44);
            else icon(g, atlas, this.art, 63, 626, 43);
            pill(g, 96, 604, 52, 22, 8, rim);
            label(g, tag, 122, 615, 13, '#143841');
            if (swap || this.detail.includes('移速') || this.detail.includes('预留')) {
                pill(g,287,607,64,42,14,'#b17531');
                pill(g,287,604,64,42,14,'#ffdf8c');
                label(g,'对比 ›',319,625,15,'#623516');
            } else label(g, r.action === 'keep' ? '对比 ›' : '查看 ›', 328, 623, 14, '#fff', 44);
            g.textAlign = 'left';
            label(g, this.title, 154, 615, 15, rim, swap?127:145);
            const parts = detail.split(' · ');
            if (!r.equipped && parts.length === 2 && !detail.includes('移速')) {
                parts.forEach((part, i) => label(g, part, 97 + i * 92, 640, 14,
                    part.includes('-') ? '#ffc1a2' : '#bcffae', 88));
            } else label(g, detail, 97, 640, 14, r.equipped ? '#c0ffbc' : '#fff5d9', swap||r.action==='keep'?182:246);
            g.restore();
            return;
        }
        const t = r.remaining / (rare ? FEEDBACK.rareMs : FEEDBACK.pickupMs);
        g.save();
        pill(g, 53, 464, 284, 64, 20, c);
        pill(g, 55, 466, 280, 60, 18, '#12384cee');
        pill(g, 62, 472, 48, 48, 14, c);
        icon(g, atlas, this.art, 86, 496, 43);
        g.textAlign = 'left';
        label(g, this.title, 119, 483, 16, c, 149);
        label(g, this.detail, 119, 506, 13, '#f3fff8', 205);
        g.textAlign = 'right';
        label(
            g,
            r.ids.size > 1 ? r.ids.size + ' 件 ›' : '查看 ›',
            322,
            483,
            13,
            '#eefffc',
            54,
        );
        pill(g, 119, 518, 193 * Math.min(1, t), 3, 1.5, c);
        g.restore();
    }
}
