import type { Battle } from '../shared/battle.ts';
import type { Career } from '../configs/skills.ts';

export const CHORDS = {
    血怒战士: [146, 110, 73, 55],
    御剑使: [440, 659, 880, 1318],
    元素术士: [784, 1175, 587, 392],
    星界召唤师: [523, 659, 784, 1047],
};

export class CareerSound {
    private ctx?: AudioContext;
    private bus?: GainNode;
    private noise?: AudioBuffer;
    private next = 0;
    private nextHit = 0;
    enabled = false;

    async toggle() {
        if (this.enabled) {
            this.enabled = false;
            this.reset();
            return;
        }
        const ctx = (this.ctx ??= new AudioContext());
        await ctx.resume();
        if (ctx.state !== 'running') throw Error('音频未启动');
        if (!this.noise) {
            this.noise = ctx.createBuffer(
                1,
                Math.ceil(ctx.sampleRate * 0.2),
                ctx.sampleRate,
            );
            const samples = this.noise.getChannelData(0);
            for (let i = 0; i < samples.length; i++)
                samples[i] = Math.random() * 2 - 1;
        }
        this.enabled = true;
        this.reset();
        this.note(659, 880, 0.1, 0.07);
    }

    reset() {
        this.next = this.nextHit = 0;
        this.bus?.disconnect();
        if (!this.ctx || !this.enabled) return;
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.52;
        this.bus.connect(this.ctx.destination);
    }

    private note(
        from: number,
        to: number,
        length: number,
        volume: number,
        delay = 0,
        air = false,
    ) {
        const c = this.ctx!;
        const t = c.currentTime + delay;
        const env = c.createGain();
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(volume, t + 0.009);
        env.gain.exponentialRampToValueAtTime(0.0001, t + length);
        env.connect(this.bus!);
        if (air) {
            const source = c.createBufferSource();
            source.buffer = this.noise!;
            const filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(from, t);
            filter.frequency.exponentialRampToValueAtTime(to, t + length);
            source.connect(filter).connect(env);
            source.start(t);
            source.stop(t + length);
        } else {
            const osc = c.createOscillator();
            osc.type = from < 300 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(from, t);
            osc.frequency.exponentialRampToValueAtTime(to, t + length);
            osc.connect(env);
            osc.start(t);
            osc.stop(t + length);
        }
    }

    awaken(job: Career) {
        if (!this.enabled) return;
        this.reset();
        CHORDS[job].forEach((hz, i) =>
            this.note(hz, hz * 0.99, 0.62, 0.17, i * 0.095),
        );
        this.note(450, 3200, 0.19, 0.21, 0, true);
        this.note(150, 48, 0.48, 0.28, 0.26);
    }

    tick(b: Battle) {
        if (!this.enabled) return;
        for (const f of b.effects) {
            if (f.time !== 0) continue;
            if (f.kind === 'hit' && b.timer >= this.nextHit) {
                this.nextHit = b.timer + 115;
                this.note(330, 108, 0.095, 0.13);
            }
            if (b.timer < this.next) continue;
            switch (f.kind) {
                case 'arc':
                    this.note(2600, 250, 0.16, 0.38, 0, true);
                    if (f.stage === 3) this.note(154, 48, 0.26, 0.24);
                    break;
                case 'pet':
                case 'star':
                    this.note(660, f.kind === 'pet' ? 988 : 1320, 0.21, 0.08);
                    break;
                case 'bolt':
                case 'ice':
                    this.note(1820, 1180, 0.23, 0.065);
                    this.note(3800, 640, 0.14, 0.18, 0, true);
                    break;
                case 'ring':
                case 'moon':
                    this.note(570, 155, 0.21, 0.12);
                    break;
                default:
                    continue;
            }
            this.next = b.timer + 100;
        }
    }
}
