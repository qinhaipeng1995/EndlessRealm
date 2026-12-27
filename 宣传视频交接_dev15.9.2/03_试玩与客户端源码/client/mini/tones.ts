type Voice = {
    src: string;
    play(): void | Promise<void>;
    stop(): void;
    onError?(fn: () => void): void;
    destroy?(): void;
};
export interface AudioHost {
    createInnerAudioContext?(): Voice;
}
const GAP_MS = {
    pickup: 300,
    rare: 760,
    equip: 280,
    level: 720,
    hit: 160,
    burst: 230,
};
export type Tone = keyof typeof GAP_MS;

function release(voice: Voice) {
    try {
        voice.stop();
    } catch {
        /* 音频可能已失效 */
    }
    try {
        voice.destroy?.();
    } catch {
        /* 清理不阻塞后台切换 */
    }
}

export class Tones {
    private readonly host: AudioHost;
    private readonly voices = new Map<Tone, Voice>();
    private readonly last = new Map<Tone, number>();
    private quietUntil = 0;
    constructor(host: AudioHost) {
        this.host = host;
    }
    private drop(name: Tone, voice: Voice) {
        if (this.voices.get(name) !== voice) return;
        this.voices.delete(name);
        release(voice);
    }
    play(name: Tone) {
        if (!this.host.createInnerAudioContext) return;
        const now = Date.now();
        const elapsed = now - (this.last.get(name) ?? -Infinity);
        if (elapsed >= 0 && elapsed < GAP_MS[name]) return;
        if (now < this.quietUntil && (name === 'hit' || name === 'burst'))
            return;
        this.last.set(name, now);
        let voice = this.voices.get(name);
        try {
            if (!voice) {
                const fresh = this.host.createInnerAudioContext();
                if (!fresh) return;
                voice = fresh;
                this.voices.set(name, fresh);
                fresh.onError?.(() => this.drop(name, fresh));
                fresh.src = 'assets/' + name + '.wav';
                if (this.voices.get(name) !== fresh) return;
            } else {
                voice.stop();
            }
            const playing = voice.play();
            if (playing) {
                const active = voice;
                playing.catch(() => this.drop(name, active));
            }
            if (name === 'rare' || name === 'level')
                this.quietUntil = now + 440;
        } catch {
            if (voice) this.drop(name, voice);
        }
    }
    stop() {
        this.last.clear();
        this.quietUntil = 0;
        for (const [name, voice] of this.voices) this.drop(name, voice);
    }
}
