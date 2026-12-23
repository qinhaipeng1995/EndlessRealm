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
    observe(b: Battle, reset = false, audible = true) {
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
        if (this.shown)
            recent.remaining = Math.max(
                0,
                recent.remaining - (b.timer - this.previousTime),
            );
        const bounty = this.spoils.observe(
            b,
            fresh,
            b.timer - this.previousTime,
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
    show(allowed: boolean) {
        this.spoils.show(allowed);
        this.shown =
            allowed &&
            !this.spoils.visible &&
            this.recent.remaining > 0 &&
            !!this.recent.focus;
    }
    hit(x: number, y: number) {
        return (
            this.shown && Math.abs(x - 195) <= 142 && Math.abs(y - 496) <= 32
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
    draw(g: Pen, b: Battle, atlas: HTMLImageElement) {
        if (this.spoils.visible) return this.spoils.draw(g, atlas);
        const r = this.recent;
        if (!this.shown) return;
        const key = [r.focus, b.inventory.revision, b.job].join('/');
        if (this.signature !== key) {
            const p = b.inventory.items.find((it) => it.id === r.focus);
            if (!p || b.inventory.worn.includes(p.id)) {
                this.shown = false;
                return;
            }
            this.signature = key;
            this.title =
                pickupQuality(p) +
                ' · ' +
                jobName(pieceName(p), b.job);
            this.detail = comparePiece(b.inventory, p, b.job);
            this.art = PREFIX[p.set] + jobIcon(p.slot, b.job);
            this.quality = p.quality;
        }
        const c = COLORS[this.quality],
            rare = this.quality >= FEEDBACK.rareFrom;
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
