import { spawnSync } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { refine, basicSound, exitSound } from './refine-game-audio.mjs';

// 只编码有实际触发点的声音。保留 WAV 母版，构建可直接复用压缩结果。
const files = [
    'bgcamp bgfield bgfieldb bgfieldc bgfieldd bgboss breeze phase',
    'cut_1 cut_2 cut_3 spark_0 spark_1 spark_2 sweep',
    'elite chain_0 chain_1',
    'hit_0 hit_1 hit_2 hit_3 burst_0 burst_1 pop_0 pop_1 pop_2 pop_3',
    'rage_0 rage_1 rage_2 blade_0 blade_1 blade_2 orb_0 orb_1 orb_2 pet_0 pet_1 pet_2',
    'slam triple wind ice bolt spin flame meteor mark call rageup bladeup orbup petup',
    'plain green blue purple gold epic xp level appear warn defeat hurt down revive danger',
    'chest spring coin pin travel accept menu back error openbag closebag equip remove fitting',
    'salvage forge enhance unlock rescue join leave',
].join(' ').split(' ');

const additions = new Set(['bgfieldc','bgfieldd','phase','pet_1','meteor','elite','epic','coin']);
export async function gameAudio() {
    // 公共打包使用随源码交付的音频库，不依赖本机临时目录或付费生成。
    if (!process.argv.includes('--reencode-audio')) {
        const bank = JSON.parse(await readFile('client/mini/audioBank.json', 'utf8'));
        return files.map(name => {
            const path = 'assets/' + name + '.mp3';
            const bytes = Buffer.from(bank[path], 'base64');
            const nativeBytes = name.startsWith('bg')
                ? Buffer.from(bank['assets/' + name + '-mobile.mp3'], 'base64') : bytes;
            if (!nativeBytes.length || !bytes.length) throw Error(path);
            return { path, bytes, nativeBytes };
        });
    }
    if (!process.env.FFMPEG) throw Error('重新编码需要 FFMPEG 和音频母版');
    const root = 'build/sfx/game/encoded/';
    await mkdir(root, { recursive: true });
    const sounds = [];
    for (const name of files) {
        const file = root + name + '.mp3';
        if (process.env.FFMPEG) {
            const source = name === 'bgfieldb' ? 'clips/bgfield_2' : 'selected/' + name;
            const input = additions.has(name) ? await readFile('build/sfx/wave12/' + name + '.wav')
                : await exitSound(name, key => readFile('build/sfx/wave4/selected/' + key + '.wav'))
                ?? await basicSound(name, async key =>
                refine(key, await readFile('build/sfx/wave4/selected/' + key + '.wav')))
                ?? refine(name, await readFile('build/sfx/wave4/' + source + '.wav'));
            const result = spawnSync(process.env.FFMPEG, [
                '-nostdin', '-loglevel', 'error', '-y', '-i', 'pipe:0',
                '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame',
                '-b:a', name.startsWith('bg') ? '32k' : '40k',
                '-map_metadata', '-1', file,
            ], { windowsHide: true, input });
            if (result.status !== 0) throw result.error ?? Error(result.stderr.toString());
        }
        const bytes = await readFile(file);
        if (!bytes.length) throw Error(file);
        let nativeBytes = bytes;
        if (name.startsWith('bg')) {
            const short = root + name + '-mobile.mp3';
            if (process.env.FFMPEG) {
                // 原生版控制包体，用一秒交叠处理循环边界。
                const wav = await readFile(additions.has(name) ? 'build/sfx/wave12/' + name + '.wav'
                    : name === 'bgfieldb' ? 'build/sfx/wave4/clips/bgfield_2.wav'
                    : 'build/sfx/wave4/selected/' + name + '.wav');
                const rate = 32000;
                if (wav.readUInt32LE(24) !== rate || wav.readUInt16LE(22) !== 1 ||
                    wav.readUInt16LE(34) !== 16 || wav.toString('ascii', 36, 40) !== 'data')
                    throw Error('配乐母版格式不符：' + name);
                const end = 44 + (name.startsWith('bgfield') ? 28 : 32) * rate;
                const input = wav.subarray(44, end);
                for (let i = 0; i < rate; i++) {
                    const t = i / (rate - 1);
                    const a = wav.readInt16LE(end + 2 * i);
                    const b = input.readInt16LE(2 * i);
                    input.writeInt16LE(Math.round(a * (1 - t) + b * t), 2 * i);
                }
                const result = spawnSync(process.env.FFMPEG, [
                    '-nostdin', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', '32000', '-ac', '1', '-i', 'pipe:0',
                    '-ar','22050','-ac','1','-c:a','libmp3lame','-b:a','24k',short,
                ], { windowsHide: true, input });
                if (result.status !== 0) throw result.error ?? Error(result.stderr.toString());
            }
            nativeBytes = await readFile(short);
        }
        sounds.push({ path: 'assets/' + name + '.mp3', bytes, nativeBytes });
    }
    return sounds;
}
