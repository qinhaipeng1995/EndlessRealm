type Layer = 'music' | 'ambient';
type Voice = { key: string; source: AudioBufferSourceNode; gain: GainNode };

export function createMixer(audio: AudioContext, master: GainNode, sounds: Record<string, AudioBuffer[]>) {
    const input = (id: string) => document.querySelector<HTMLInputElement>('#' + id)!;
    const voices = new Map<Layer, Voice>();
    const effects = audio.createGain();
    effects.connect(master);
    let scene = '';
    function update(layer: Layer, key: string) {
        const old = voices.get(layer);
        const t = audio.currentTime;
        if (old && old.key !== key) {
            old.gain.gain.cancelAndHoldAtTime(t);
            old.gain.gain.linearRampToValueAtTime(0, t + (key ? .55 : .05));
            old.source.stop(t + (key ? .55 : .05));
            voices.delete(layer);
        }
        if (!key) return;
        if (!voices.has(layer)) {
            const source = audio.createBufferSource();
            const gain = audio.createGain();
            source.buffer = sounds[key][0];
            source.loop = true;
            gain.gain.value = 0;
            source.connect(gain).connect(master);
            source.start();
            voices.set(layer, { key, source, gain });
        }
        const level = voices.get(layer)!.gain.gain;
        level.cancelAndHoldAtTime(t);
        level.linearRampToValueAtTime(Number(input(layer + 'Gain').value) / 100, t + .25);
    }
    function sync() {
        const song = input('song').value;
        update('music', scene ? (song === 'auto' ? scene : song) : '');
        update('ambient', scene ? input('nature').value : '');
        effects.gain.value = Number(input('fxGain').value) / 100;
    }
    for (const key of ['song', 'nature', 'musicGain', 'ambientGain', 'fxGain']) input(key).oninput = sync;
    sync();
    return {
        effects,
        change(key: string) {
            if (scene === key) return;
            scene = key;
            sync();
        },
    };
}
