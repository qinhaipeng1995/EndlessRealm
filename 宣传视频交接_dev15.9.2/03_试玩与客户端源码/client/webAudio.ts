import bank from './mini/audioBank.json';
import { GameAudio } from './mini/gameAudio.ts';

const SETTINGS = 'endless-realm.preview.audio.v1';
const tracks: Record<string, string> = bank;
export const mix = new GameAudio({
    createInnerAudioContext() {
        const a = new Audio();
        return {
            set src(path: string) { a.src = 'data:audio/mpeg;base64,' + tracks[path]; },
            set loop(value: boolean) { a.loop = value; },
            set volume(value: number) { a.volume = value; },
            get duration() { return a.duration; },
            get currentTime() { return a.currentTime; },
            play() { a.currentTime = 0; return a.play(); },
            stop() { a.pause(); a.currentTime = 0; },
            onError(fn: () => void) { a.onerror = fn; },
            destroy() { a.onerror = null; a.pause(); a.removeAttribute('src'); a.load(); },
        };
    },
});
const groups = ['音乐', '普攻', '技能', '界面'];
export let sound = true;
try {
    const data = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
    sound = data.sound !== false;
    if (Array.isArray(data.levels)) groups.forEach((_, i) => mix.setLevel(i, data.levels[i]));
} catch { /* 存储不可用时沿用默认混音 */ }
mix.mute(!sound, false);
function store() {
    try {
        localStorage.setItem(SETTINGS, JSON.stringify({sound, levels:groups.map((_, i) => mix.level(i))}));
        return true;
    } catch { return false; }
}
export function toggleSound() {
    sound = !sound;
    mix.mute(!sound);
    return store();
}
export function volumeControls(panel: HTMLElement, notice: (text: string) => void) {
    groups.forEach((name, i) => {
        const row = document.createElement('label');
        row.style.cssText = 'display:grid;grid-template-columns:3em 1fr 3em;gap:10px;align-items:center;padding:12px 4px';
        const input = document.createElement('input');
        input.type = 'range';
        input.step = '5';
        input.value = String(mix.level(i));
        input.style.cssText = 'width:100%;accent-color:#147867';
        const value = document.createElement('output');
        value.textContent = input.value + '%';
        input.oninput = () => {
            mix.endPreview();
            mix.setLevel(i, input.valueAsNumber);
            value.textContent = input.value + '%';
        };
        input.onchange = () => {
            if (!store()) notice('音量设置仅本次有效');
            mix.preview(i);
        };
        row.append(name, input, value);
        panel.append(row);
    });
}
export function unlock() { if (!document.hidden && sound) mix.unlock(); }
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', unlock, true);
window.addEventListener('pagehide', () => mix.stop());
document.addEventListener('visibilitychange', () => {
    if (document.hidden) mix.stop();
    else unlock();
});
