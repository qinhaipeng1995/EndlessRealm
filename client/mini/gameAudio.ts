import type { AudioHost } from './tones.ts';
import { lootDanger } from '../dropGlow.ts';
import type { Battle } from '../../shared/battle.ts';
import type { GearCommand } from './gearCommand.ts';
import type { Peer } from '../partyView.ts';

type Voice = ReturnType<NonNullable<AudioHost['createInnerAudioContext']>> & {
    volume?: number;
    loop?: boolean;
    duration?: number;
    currentTime?: number;
};
type Slot = { voice: Voice; name: string; serial: number; gain: number };
const QUALITY = ['plain', 'green', 'blue', 'purple', 'gold', 'epic'];
const LOOT_GAIN = [.29, .34, .4, .58, .65, .72];
const FIELDS = ['bgfield', 'bgfieldc', 'bgfieldb', 'bgfieldd'];
const TRACKS = [...FIELDS, 'bgcamp', 'bgboss'];
const GROUPS: Record<string, number> = {
    air: 0, cast: 1, basic: 1, peer: 1, sweep: 1, finish: 1, attached: 1,
    skill: 2, hit: 2, pulse: 2, awakening: 2, ui: 3, loot: 3, collect: 3, level: 3,
};
// 音色序列独立于战斗随机数。相邻不重复，跨轮次改变排列。
const ORDERS = [
    [], [], [0, 1],
    [0, 1, 2, 1, 0, 2, 0, 2, 1, 2, 0, 1],
    [0, 1, 3, 2, 1, 2, 0, 3, 2, 3, 1, 0, 3, 0, 2, 1],
];
const JOB = {
    剑士: 'blade', 法师: 'orb', 血怒战士: 'rage', 御剑使: 'blade',
    元素术士: 'orb', 星界召唤师: 'pet',
};

// 每个声部复用一个播放器，换音色只换资源。过期的异步失败不能关闭后续播放。
export class GameAudio {
    private slots = new Map<string, Slot>();
    private last = new Map<string, number>();
    private variants = new Map<string, number>();
    private music = '';
    private fieldTrack = 'bgfield';
    private enraged = false;
    private lootUntil = 0;
    private lootRank = -1;
    private readonly levels = [100, 100, 100, 100];
    level(index: number) { return this.levels[index]; }
    private factor(channel: string) {
        const group = channel.startsWith('bg') ? 0 : GROUPS[channel];
        return group === undefined ? 1 : this.levels[group] / 100;
    }
    setLevel(index: number, value: number) {
        if (!Number.isInteger(index) || index < 0 || index > 3 || !Number.isFinite(value)) return;
        this.levels[index] = Math.min(100, Math.max(0, Math.round(value)));
        for (const [key, slot] of this.slots) {
            try { slot.voice.volume = slot.gain * this.factor(key); } catch { this.release(key); }
        }
    }
    preview(index: number) {
        this.play('sample', ['bgfieldc', 'cut_2', 'bolt', 'accept'][index], .26 * this.levels[index] / 100);
    }
    endPreview() { this.release('sample'); }
    private peerTick = -1;
    private readonly peerSwings = new Map<number, number>();
    private lastCombat = -Infinity;
    private nextCleanup = 0;
    private density = 0;
    private streak = 0;
    private lastKill = -Infinity;
    private fade?: ReturnType<typeof setTimeout>;
    private bag = false;
    private warning = false;
    private rescue = false;
    private boss = false;
    private alive = false;
    private low = false;
    private awake = false;
    private priorityUntil = 0;
    private musicTime = 0;
    private unlocked = false;
    private muted = false;
    private readonly host: AudioHost;
    private readonly resources?: {track(name:string):string; soundPath(name:string):string};
    constructor(host: AudioHost, resources?: {track(name:string):string; soundPath(name:string):string}) {
        this.resources=resources;
        this.host = host;
    }
    unlock() {
        this.unlocked = true;
    }
    private release(channel: string) {
        const slot = this.slots.get(channel);
        if (!slot) return;
        this.slots.delete(channel);
        try { slot.voice.stop(); } catch {}
        try { slot.voice.destroy?.(); } catch {}
    }
    stop() {
        this.cancelFade();
        for (const key of this.slots.keys()) this.release(key);
        this.music = '';
        this.peerTick = -1;
        this.peerSwings.clear();
        this.density = 0;
        this.streak = 0;
        this.lastKill = -Infinity;
        this.lastCombat = -Infinity;
        this.nextCleanup = 0;
        this.bag = this.rescue = false;
        this.priorityUntil = 0;
        this.musicTime = 0;
        this.lootUntil = 0;
        this.last.clear();
        this.unlocked = false;
    }
    mute(off: boolean, feedback = true) {
        this.muted = off;
        if (off) this.stop();
        else if (feedback) {
            this.unlock();
            this.ui('accept');
        }
    }
    private play(channel: string, name: string, volume: number, gap = 0, count = 1, loop = false) {
        const now = Date.now();
        if (!this.unlocked || this.muted || !this.host.createInnerAudioContext) return;
        const elapsed = now - (this.last.get(channel) ?? -Infinity);
        if (elapsed >= 0 && elapsed < gap) return;
        this.last.set(channel, now);
        if (count > 1) {
            const order = ORDERS[count];
            const sequence = channel === 'peer' ? 'peer:' + name : name;
            const next = (this.variants.get(sequence) ?? 0) % order.length;
            this.variants.set(sequence, next + 1);
            name += '_' + order[next];
        }
        let slot = this.slots.get(channel);
        try {
            if (!slot) {
                const voice: Voice = this.host.createInnerAudioContext();
                if (!voice) return;
                slot = { voice, name: '', serial: 0, gain: 0 };
                this.slots.set(channel, slot);
                voice.onError?.(() => {
                    if (this.slots.get(channel) === slot) this.release(channel);
                });
                voice.loop = loop;
            } else slot.voice.stop();
            if (slot.name !== name) {
                slot.name = name;
                slot.voice.src = this.resources?.soundPath(name) ?? 'assets/' + name + '.mp3';
            }
            if (this.slots.get(channel) !== slot) return;
            const active = slot;
            const serial = ++active.serial;
            active.gain = volume;
            active.voice.volume = volume * this.factor(channel);
            const pending = active.voice.play();
            if (pending) pending.catch(() => {
                if (active.serial === serial && this.slots.get(channel) === active)
                    this.release(channel);
            });
        } catch {
            this.release(channel);
        }
    }
    ui(name: string) {
        this.play('ui', name, .48);
    }
    gear(action: GearCommand['action'], worn: boolean, success: boolean) {
        if (!success) return this.ui('error');
        this.ui(action === 'toggle' ? (worn ? 'equip' : 'remove')
            : action === 'batch' || action === 'salvage' ? 'salvage'
            : action === 'reroll' ? 'forge' : action === 'lock' ? 'unlock' : 'enhance');
    }
    private cancelFade() {
        if (this.fade !== undefined) clearTimeout(this.fade);
        this.fade = undefined;
    }
    private changeMusic(next: string) {
        this.cancelFade();
        const prior = this.music;
        this.music = next;
        // 快速往返时最多保留两首。暂停、静音和后台不保留淡出尾声。
        for (const name of TRACKS) {
            if (!next || (name !== next && name !== prior)) this.release(name);
        }
        this.last.delete(next);
        if (!next) return;
        const previous = this.slots.get(prior);
        if (!this.slots.has(next)) this.play(next, next, previous ? 0 : .21, 0, 1, true);
        const incoming = this.slots.get(next);
        if (!previous || !incoming) {
            if (previous) this.release(prior);
            return;
        }
        const start = Date.now();
        const outgoingGain = previous.gain;
        const incomingGain = incoming.gain;
        const step = () => {
            this.fade = undefined;
            if (this.music !== next) return;
            const progress = Math.min(1, Math.abs(Date.now() - start) / 640);
            const angle = Math.PI * .5 * progress;
            try {
                previous.gain = outgoingGain * Math.cos(angle);
                incoming.gain = incomingGain + (.21 - incomingGain) * Math.sin(angle);
                previous.voice.volume = previous.gain * this.factor(prior);
                incoming.voice.volume = incoming.gain * this.factor(next);
            } catch {
                this.release(prior);
                this.release(next);
                return;
            }
            if (progress < 1) this.fade = setTimeout(step, 32);
            else this.release(prior);
        };
        this.fade = setTimeout(step, 32);
    }
    // 仅消费已经收到的队友动作，按服务器帧与动作年龄去重。首包和重连不补播。
    peers(b: Battle, peers: readonly Peer[], tick: number, first: boolean, audible: boolean) {
        const reset = first || this.peerTick < 0 || tick < this.peerTick || tick - this.peerTick > 10;
        if (!reset && tick === this.peerTick) return;
        if (reset) this.peerSwings.clear();
        this.peerTick = tick;
        let nearest = 240, sound = '';
        for (const peer of peers) {
            const swing = peer.swing;
            if (!swing) continue;
            const start = tick - Math.round(swing.time / 50);
            if ((this.peerSwings.get(peer.seat) ?? -Infinity) >= start) continue;
            this.peerSwings.set(peer.seat, start);
            if (reset || !audible || !peer.hp || swing.time > 100) continue;
            const distance = Math.hypot(peer.player.x - b.player.x, peer.player.y - b.player.y);
            if (distance >= nearest) continue;
            nearest = distance;
            sound = swing.kind === 'star' ? 'orb' : 'blade';
        }
        if (!sound || this.warning || this.rescue || this.low || !b.hp || Date.now() < this.priorityUntil) return;
        this.play('peer', sound, .078 * (1 - nearest / 260), 360, 3);
    }
    scene(camp: boolean, bag: boolean, paused: boolean, rescue: boolean) {
        if (this.muted || !this.unlocked) return;
        if (bag !== this.bag) this.ui(bag ? 'openbag' : 'closebag');
        this.bag = bag;
        if (rescue && !this.rescue) this.play('rescue', 'rescue', this.warning ? .38 : .85);
        this.rescue = rescue;
        const field = !bag && !camp && !paused && !this.boss;
        if (field && this.music === this.fieldTrack && this.fade === undefined) {
            const voice = this.slots.get(this.music)?.voice;
            try {
                const duration = voice?.duration ?? 0;
                if (duration > 1 && (voice?.currentTime ?? 0) >= duration - .8)
                    this.fieldTrack = FIELDS[(FIELDS.indexOf(this.fieldTrack) + 1) % FIELDS.length];
            } catch { /* 不支持读取进度时沿用宿主自身循环。 */ }
        }
        const requested = bag || camp ? 'bgcamp' : paused ? '' : this.boss ? 'bgboss' : this.fieldTrack;
        const next = this.resources?.track(requested) ?? requested;
        if (this.music !== next) {
            this.changeMusic(next);
            if (!next || next === 'bgboss') {
                this.last.delete('air');
                this.release('air');
            }
        }
        if (!next) return;
        if (!this.slots.has(next)) this.play(next, next, .21, 1200, 1, true);
        // 交叉淡化结束后平滑让出预警和觉醒的空间，不另起定时器。
        const now = Date.now();
        const elapsed = Math.max(0, Math.min(50, now - this.musicTime));
        // 间歇出现的提示播完后释放，常用声部继续复用。
        if (now >= this.nextCleanup) {
            this.nextCleanup = now + 1000;
            for (const key of this.slots.keys()) {
                if (key !== 'air' && !key.startsWith('bg') && now - (this.last.get(key) ?? now) > 5000)
                    this.release(key);
            }
        }
        this.musicTime = now;
        const track = this.slots.get(next);
        if (track && this.fade === undefined && next !== 'bgcamp') {
            const target = this.warning ? .105 : now < this.priorityUntil ? .145 : .21;
            if (target !== track.gain && elapsed) {
                const value = target < track.gain ? Math.max(target, track.gain - elapsed * .001)
                    : Math.min(target, track.gain + elapsed * .00025);
                try { track.gain = value; track.voice.volume = value * this.factor(next); } catch { /* 宿主不支持播放中调音量 */ }
            }
        }
        if (next !== 'bgboss' && !this.slots.has('air') && (!this.resources || this.resources.track('breeze')==='breeze')) this.play('air', 'breeze', .08, 1200, 1, true);
    }
    observe(b: Battle, since: number, audible: boolean, quality: number | undefined, level: boolean, kills: number) {
        const alive = b.hp > 0, boss = b.waves.phase === 'boss', warning = !!b.warning;
        const awake = b.awakened > 0, low = alive && b.hp < b.maxHealth * .25;
        const job = JOB[b.job];
        let alert = '';
        if (since >= 0 && alive !== this.alive) alert = alive ? 'revive' : 'down';
        else if (warning && !this.warning) alert = 'warn';
        else if (low && !this.low) alert = 'danger';
        else if (boss && !this.boss) alert = 'appear';
        const awakening = awake && !this.awake;
        const enraged = boss && b.enemies.some(e => e.boss && e.hp > 0 && e.enraged);
        const phase = enraged && !this.enraged;
        this.enraged = enraged;
        if (since < 0) this.lootUntil = 0;
        this.alive = alive;
        this.boss = boss;
        this.warning = warning;
        this.low = low;
        this.awake = awake;
        if (since < 0 || !audible || !alive || kills < 0) {
            this.streak = 0;
            this.lastKill = -Infinity;
        }
        if (since < 0 || this.muted || !this.unlocked) return;
        if (alert === 'down') this.play('alert', alert, .8);
        if (!audible || !alive) return;
        const now = Date.now();
        let skill = '', reward = '', hit = false, charge = false;
        let basic = '', basicHits = 0, basicAge = -1, stage = 0;
        let rank = 0;
        let attached = '', pulse = '', pet = false;
        for (const f of b.effects) {
            if (b.timer - f.time <= since + .001) continue;
            // 普攻击中紧随同一帧的 arc / star。遇到新技能即结束计数，排除宠物和范围技。
            if (f.kind === 'moon' || f.kind === 'ice' || f.kind === 'bolt' ||
                f.kind === 'ring' || f.kind === 'pet') basicAge = -1;
            switch (f.kind) {
                case 'hit':
                    hit = true;
                    if (f.time === basicAge) basicHits++;
                    break;
                case 'charge': charge = true; break;
                case 'hurt': this.play('hurt', 'hurt', warning ? .16 : .47, 330); break;
                case 'pickup': reward ||= 'xp'; break;
                case 'burst': rank = Math.max(rank, f.amount); break;
                case 'bounty': rank = 3; break;
                case 'loot':
                    if (!f.pieceId) reward = f.amount ? 'spring' : f.label?.startsWith('金币') ? 'chest' : 'coin';
                    break;
                case 'arc':
                    stage = f.stage ?? 0;
                    basic = stage ? 'cut_' + stage : '';
                    basicAge = stage ? f.time : -1;
                    basicHits = 0;
                    break;
                case 'moon': if (f.stage === 1 && b.job === '御剑使') attached = 'wind'; else skill ||= 'wind'; break;
                case 'ice': if (f.stage === 1) skill ||= 'ice'; else pulse ||= 'ice'; break;
                case 'bolt': if (f.stage === 2) pulse ||= 'bolt'; else skill ||= 'bolt'; break;
                case 'ring':
                    if (awake && f.angle === 1) pulse = b.isMage ? 'meteor' : 'wind';
                    else skill = job === 'rage' ? 'spin' : 'flame';
                    break;
                case 'pet': pet = true; break;
                case 'star':
                    basic = 'spark';
                    basicAge = f.time;
                    basicHits = 0;
                    if (job === 'pet' || b.job === '元素术士') attached = job === 'pet' ? 'mark' : 'meteor';
                    break;
            }
        }
        if (hit || kills > 0) {
            const elapsed = now - this.lastCombat;
            this.density = elapsed < 0 || elapsed > 1600 ? 1 :
                Math.min(20, this.density * Math.exp(-elapsed / 5000) + 1);
            this.lastCombat = now;
        }
        const busy = Math.min(1, Math.max(0, (this.density - 6) / 8));
        if (rank === 3) {
            // 同帧首领退场和队伍奖励只响一次，胜利尾音与升级分开。
            this.play('victory', 'defeat', warning ? .21 : .76, 900);
            this.priorityUntil = now + 550;
            this.streak = 0;
        }
        if (phase && rank !== 3) {
            this.play('phase', 'phase', warning || alert || awakening ? .18 : .54, 2000);
            this.priorityUntil = now + 650;
        }
        if (awakening) {
            this.play('awakening', job + 'up', warning ? .17 : alert || rank === 3 ? .32 : .68);
            this.priorityUntil = now + 760;
        }
        if (alert) {
            // 危险预警必须播完，不能被稍后到达的觉醒、救援或升级截断。
            if (alert === 'warn') this.play('warning', alert, .9);
            else this.play('alert', alert, warning ? .21 : alert === 'appear' ? .68 : .82);
            this.priorityUntil = Math.max(this.priorityUntil, now + (alert === 'appear' ? 720 : 550));
        }
        if (quality !== undefined && this.levels[3] > 0) {
            if (now >= this.lootUntil || quality > this.lootRank) {
                this.play('loot', QUALITY[quality] ?? 'plain',
                    lootDanger(b) ? .2 : LOOT_GAIN[quality] ?? .29);
                this.lootRank = quality;
                this.lootUntil = now + ([0,0,0,380,680,1200][quality] ?? 0);
                if (quality >= 3) this.priorityUntil = Math.max(this.priorityUntil, now + 520);
            }
        } else if (reward) this.play('collect', reward, warning ? .12 : reward === 'xp' ? .19 - busy * .06 : .5,
            reward === 'xp' ? 700 + 780 * busy : 340);
        if (level) this.play('level', 'level', warning ? .18 : .65, 720);
        const gain = warning ? .26 : now < this.priorityUntil ? .42 : 1;
        // 高频普攻整体降约 5–6 dB，技能同帧时再给主音色留出空间。
        const basicGain = gain * (skill ? .43 : .53) * (1 - busy * .1);
        if (charge) this.play('cast', job, (b.isMage ? .15 : .39 - .08 * busy) * basicGain, 170, 3);
        if (skill) this.play('skill', skill, (basicHits ? .31 : hit ? .38 : .42) * gain,
            skill === 'flame' || skill === 'spin' ? 0 : 250);
        if (attached && !warning)
            this.play('attached', attached, (skill || pulse ? .09 : .16) * gain, 740);
        if (!skill && !warning && (pulse || (pet && !basicHits)))
            this.play('pulse', pulse || 'call', (pulse ? .23 : .17) * gain, 480);
        if (basic && basicHits) {
            const magic = basic === 'spark';
            this.play('basic', basic, (magic ? .56 : .47 + stage * .06) * basicGain, 160, magic ? 3 : 1);
            if (stage === 3 && !magic)
                this.play('finish', job === 'rage' ? 'slam' : 'triple', .27 * basicGain, 300);
            if (basicHits > 1 && !warning)
                this.play('sweep', 'sweep', Math.min(.20, .08 + .03 * basicHits) * basicGain, 440 + 700 * busy);
        } else if (hit) this.play('hit', 'hit', (skill || pulse || pet ? .24 : .32) * gain, 160, 4);
        if (kills <= 0 || rank === 3 || b.timer <= this.lastKill) return;
        // 连杀只用本人的击杀增量和战斗时钟，不把同伴奖励或历史特效算进去。
        const prior = b.timer - this.lastKill <= 1100 ? this.streak : 0;
        this.lastKill = b.timer;
        this.streak = Math.min(6, prior + kills);
        const step = prior < 6 && this.streak >= 6 ? 'chain_1'
            : prior < 3 && this.streak >= 3 ? 'chain_0' : '';
        if (rank === 2) this.play('elite', 'elite', (.45 - .08 * busy) * gain, 600);
        else if (step && !warning && !low && !this.rescue && now >= this.priorityUntil)
            this.play('accent', step, .43, 190);
        else this.play('kill', kills > 1 ? 'burst' : 'pop', (.32 - .06 * busy) * gain, 210 + 65 * busy, kills > 1 ? 2 : 4);
    }
}
