// 每个声部依次为起点毫秒、频率、振幅、衰减毫秒、起音额外频率、噪声占比。
const SCORES = {
    pickup: [
        [0, 784, 0.24, 36, 32],
        [55, 1175, 0.21, 50, 14],
    ],
    rare: [
        [0, 587, 0.23, 100],
        [63, 880, 0.21, 117],
        [124, 1175, 0.19, 134],
        [202, 1480, 0.13, 125],
        [214, 1760, 0.09, 90],
    ],
    equip: [
        [0, 310, 0.23, 26, 610, 0.48],
        [53, 435, 0.27, 33, 180, 0.29],
        [55, 1308, 0.12, 55],
        [56, 2014, 0.05, 44],
    ],
    level: [
        [0, 392, 0.26, 89],
        [73, 494, 0.24, 95],
        [148, 587, 0.23, 97],
        [226, 784, 0.25, 118],
        [230, 1175, 0.1, 95],
    ],
    hit: [
        [0, 140, 0.29, 19, 427, 0.23],
        [3, 716, 0.08, 11, 840, 0.8],
    ],
    burst: [
        [0, 124, 0.32, 36, 359, 0.22],
        [14, 530, 0.17, 22, -310],
        [54, 720, 0.13, 23, -430],
        [82, 903, 0.09, 25, -385],
    ],
};
const RATE = 22050;
const TAU = 2 * Math.PI;
export function makeTone(name) {
    if (!Object.hasOwn(SCORES, name)) throw Error('未知音效 ' + name);
    const parts = SCORES[name];
    const duration = Math.max(
        ...parts.map(([at, , , decay]) => at + 4 * decay),
    );
    const count = Math.ceil((duration * RATE) / 1000);
    const wav = Buffer.alloc(44 + count * 2);
    wav.write('RIFF');
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(RATE, 24);
    wav.writeUInt32LE(RATE * 2, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write('data', 36);
    wav.writeUInt32LE(count * 2, 40);
    // 固定噪声序列保证每次构建字节一致，不影响战斗随机数。
    let seed = 3754;
    for (let i = 0; i < count; i++) {
        let mix = 0;
        for (const [at, hz, gain, decay, glide = 0, noise = 0] of parts) {
            const t = i / RATE - at / 1000;
            if (t < 0) continue;
            const fade = Math.exp((-t * 1000) / decay);
            const env = gain * Math.min(1, t * 500) * fade;
            const phase =
                TAU * (hz * t + glide * 0.01 * (1 - Math.exp(-100 * t)));
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const body = Math.sin(phase) + 0.19 * fade * Math.sin(2.01 * phase);
            mix += env * (body + noise * fade * (seed / 2147483648 - 1));
        }
        const tail = Math.min(1, (count - i - 1) / (RATE * 0.012));
        wav.writeInt16LE(Math.round(32767 * tail * Math.tanh(mix)), 44 + i * 2);
    }
    return wav;
}
