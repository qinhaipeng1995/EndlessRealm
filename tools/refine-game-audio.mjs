// 只处理项目导出的单声道 32 kHz PCM。原文件保持不变，所有增益按整段能量匹配。
const RATE = 32000;
const TAU = Math.PI * 2;
const HITS = [246, 288, 264, 314];

// 从原始退场音裁出短促的主体，后移避开命中峰值。连杀提示取代普通退场音。
export async function exitSound(name, read) {
    if (!/^(pop_[0-3]|burst_[01]|elite|chain_[01])$/.test(name)) return;
    const elite = name === 'elite', chain = name.startsWith('chain');
    const burst = name.startsWith('burst'), high = name === 'chain_1';
    const src = await read(elite ? 'burst_0' : chain ? 'pop_2' : name);
    if (src.readUInt32LE(24) !== RATE || src.readUInt16LE(22) !== 1 ||
        src.readUInt16LE(34) !== 16 || src.toString('ascii', 36, 40) !== 'data')
        throw Error('退场音母版格式不符：' + name);
    const length = 32 * (elite ? 322 : chain ? 196 : burst ? 239 : 168);
    const out = Buffer.alloc(44 + length * 2);
    src.copy(out, 0, 0, 44);
    out.writeUInt32LE(out.length - 8, 4);
    out.writeUInt32LE(length * 2, 40);
    const data = new Float64Array(length);
    let energy = 0, peak = 0;
    for (let i = 0; i < length; i++) {
        const t = i / RATE - .032;
        if (t < 0) continue;
        const p = 44 + 2 * (i - 1024);
        let x = p + 2 <= src.length ? src.readInt16LE(p) / 32768 : 0;
        if (elite) {
            x += .29 * pulse(t, 186, .057, 3.2) + .18 * pulse(t - .079, 372, .075, .3);
        } else if (chain) {
            const hz = high ? 784 : 587;
            x = .57 * x + .19 * pulse(t, hz * .75, .024, .17)
                + .21 * pulse(t - .049, hz, .038, .15);
        } else if (burst) {
            x = Math.tanh(x * 1.4) + .17 * pulse(t - .027, 327, .034, 1.8)
                + .13 * pulse(t - .072, 498, .026, 1.2);
        } else {
            x = x * Math.exp(-t * 7) + .12 * pulse(t, 385, .025, 1.4);
        }
        x *= Math.min(1, (length - i - 1) / 320, t * 1200);
        data[i] = x;
        peak = Math.max(peak, Math.abs(x));
        energy += x * x;
    }
    const scale = Math.min(.75 / peak, .075 * Math.sqrt(length / energy));
    for (let i = 0; i < length; i++) out.writeInt16LE(Math.round(data[i] * scale * 32767), 44 + i * 2);
    return out;
}

// 以同一音频时钟合成起音和落点，避免暂停、切图时遗留定时器。
export async function basicSound(name, read) {
    const swing = /^(blade|rage)_/.test(name);
    const cut = name.startsWith('cut_');
    const spark = name.startsWith('spark_');
    if (!swing && !cut && !spark && name !== 'sweep') return;
    const k = Number(name.at(-1)) || 0;
    const src = await read(swing ? name : 'hit_' + (cut ? [0, 0, 1, 2][k] : k));
    const orb = spark ? await read('orb_' + k) : undefined;
    const length = 32 * (swing ? 210 : spark ? 270 : cut ? 144 : 168);
    const y = new Float64Array(length);
    const out = Buffer.alloc(44 + length * 2);
    src.copy(out, 0, 0, 44);
    out.writeUInt32LE(out.length - 8, 4);
    out.writeUInt32LE(length * 2, 40);
    function at(wav, t, speed) {
        const pos = t * speed * RATE;
        const i = Math.floor(pos);
        const p = 44 + i * 2;
        if (i < 0 || p + 4 > wav.length) return 0;
        return (wav.readInt16LE(p) * (1 - pos + i) + wav.readInt16LE(p + 2) * (pos - i)) / 32768;
    }
    let energy = 0, peak = 0;
    for (let i = 0; i < length; i++) {
        const t = i / RATE;
        if (swing) {
            const u = t - .042;
            y[i] = at(src, u, [1.08, 1, .9][k]) * Math.min(1, Math.max(0, u / .06)) ** 1.4;
        } else if (cut) {
            y[i] = at(src, t, [1, 1.07, 1, .9][k]) +
                (.055 + .045 * k) * pulse(t - .001, 205 - k * 11, .023, 2.8);
        } else if (spark) {
            y[i] = .7 * at(orb, t, 1.25) + .48 * at(src, t, 1.18) +
                .76 * at(src, t - .094, 1.35) +
                .119 * pulse(t - .103, 1130 + k * 42, .037, 8.3) +
                .16 * pulse(t - .105, 660 + k * 20, .032, 3.55);
        } else {
            y[i] = at(src, t - .026, 1.28) + .62 * at(src, t - .057, .96);
        }
        y[i] *= Math.min(1, (length - i - 1) / 192);
        energy += y[i] ** 2;
        peak = Math.max(peak, Math.abs(y[i]));
    }
    // 以能量匹配避免补白、延长尾音改变整体响度。
    const scale = Math.min(.83 / peak, .075 * Math.sqrt(32 * (swing ? 168 : spark ? 165 : 118) / energy));
    for (let i = 0; i < length; i++) out.writeInt16LE(Math.round(y[i] * scale * 32767), 44 + 2 * i);
    return out;
}

function pulse(t, hz, decay, bend) {
    if (t <= 0) return 0;
    const phase = hz * t + bend * (1 - Math.exp(-90 * t));
    return Math.sin(TAU * phase) * Math.min(1, t * 700) * Math.exp(-t / decay);
}

export function refine(name, source) {
    if (!/^(hit_[0-3]|danger|gold|epic)$/.test(name)) return source;
    if (source.readUInt32LE(24) !== RATE || source.readUInt16LE(22) !== 1 ||
        source.readUInt16LE(34) !== 16 || source.toString('ascii', 36, 40) !== 'data')
        throw Error('音效母版格式不符：' + name);
    const out = Buffer.from(source);
    const samples = new Float64Array((out.length - 44) / 2);
    let inputEnergy = 0, outputEnergy = 0, peak = 0;
    const hit = HITS[Number(name.at(-1))];
    for (let i = 0; i < samples.length; i++) {
        const x = source.readInt16LE(44 + i * 2) / 32768;
        const t = i / RATE;
        let y = x;
        if (hit) {
            // 四种击打保留原来的材质，突出前 35 毫秒，收掉第一个样本的二次撞击。
            y *= name === 'hit_0' ? Math.exp(-Math.max(0, t - .04) * 26) : 1;
            y += .195 * pulse(t, hit, .025, 2.5) + .124 * pulse(t, hit * 3.16, .012, 1.3);
        } else if (name === 'danger') {
            // 跟随原始心跳的两个重音，补一层小扬声器易发出的中频。
            y = .72 * x + .245 * pulse(t, 690, .062, 1.6) +
                .19 * pulse(t - .293, 560, .054, 1.35);
        } else if (name === 'gold') {
            y += .105 * pulse(t, 784, .105, 0) + .085 * pulse(t - .107, 1175, .14, 0);
        } else {
            y += .12 * pulse(t, 587, .18, 0) + .11 * pulse(t - .105, 880, .19, 0) +
                .1 * pulse(t - .214, 1175, .23, 0) + .07 * pulse(t - .316, 1480, .21, 0);
        }
        y *= Math.min(1, (samples.length - 1 - i) / 160);
        inputEnergy += x * x;
        outputEnergy += y * y;
        peak = Math.max(peak, Math.abs(y));
        samples[i] = y;
    }
    const scale = Math.min(.84 / peak, Math.sqrt(inputEnergy / outputEnergy));
    for (const [i,y] of samples.entries()) out.writeInt16LE(Math.round(y * scale * 32767), 44 + i * 2);
    return out;
}
