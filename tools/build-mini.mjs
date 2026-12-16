import { existsSync } from 'node:fs';
import { gameAudio } from './game-audio.mjs';
import { createHash } from 'node:crypto';
import { build, transform } from 'esbuild';
import { copyFile, readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';

const audioPreview = process.argv.includes('--audio-preview');
const trial = process.argv.includes('--split');
const publicSplit = process.argv.includes('--public-split') ||
    (!trial && !audioPreview && !process.argv.includes('--hd') && existsSync('build/mini/wx/packs'));
if (publicSplit && (audioPreview || trial || process.argv.includes('--hd'))) throw Error('公共构建禁止混用专项参数');
const split = (publicSplit || trial) ? await import('./subpackages.mjs') : undefined;
const hd = !!split || process.argv.includes('--hd');
const base = (split ? process.env.MINI_QINIU_URL : process.env.MINI_HD_URL) || '';
if (hd && base && !/^https:\/\/[a-z0-9.-]+(?:\/[a-z0-9_-]+)*\/$/i.test(base))
    throw Error('高清资源地址需使用 HTTPS 并以 / 结尾');
const files = hd ? JSON.parse(await readFile('build/hd/cdn/manifest.json','utf8')) : {};
const small = split ? await split.prepare(files,process.argv.includes('--reuse')) : {};
const root = publicSplit ? 'build/mini' : split ? split.ROOT : hd ? 'build/hd/mini' : audioPreview ? 'build/sfx/game' : 'build/mini';

const partyUrl = process.env.MINI_PARTY_URL || 'http://127.0.0.1:4399/party';
if (
    partyUrl !== 'http://127.0.0.1:4399/party' &&
    !/^https:\/\/[\w.-]+(:\d+)?\/party$/.test(partyUrl)
)
    throw Error('联机测试地址需使用 HTTPS 并以 /party 结尾');
const sounds = await gameAudio();
const packed = JSON.parse(await readFile('client/mini/native/sources.json', 'utf8'));
const license = await readFile('client/three-license.txt', 'utf8');
// 仅适配 Three.js 的浏览器默认路径，宿主画布始终由 Fitting 传入。
// 若内部功能请求额外 DOM 节点，由 Fitting 捕获并降级，保留项目的无 DOM 检查。
const miniThree = {
    name: 'mini-three',
    setup(builder) {
        builder.onLoad(
            { filter: /[\\/]three[\\/]build[\\/]three(\.core|\.module)?\.js$/ },
            async ({ path }) => {
                const { code } = await transform(await readFile(path, 'utf8'), {
                    define: {
                        window: 'undefined',
                        'document.createElementNS': 'unsupportedElement',
                    },
                });
                return {
                    contents:
                        'function unsupportedElement(){throw Error("当前宿主不支持额外页面节点")}\n' +
                        code,
                };
            },
        );
    },
};
for (const platform of ['wx', 'tt']) {
    const dir = root + '/' + platform;
    await mkdir(dir + '/assets', { recursive: true });
    if (split) await split.writePacks(dir, files);
    const file = dir + '/game.js';
    await build({
        entryPoints: ['client/mini/start.ts'],
        plugins: [miniThree],
        banner: { js: '/*!\n' + license + '\n*/' },
        platform: 'neutral',
        bundle: true,
        format: 'iife',
        target: 'es2018',
        minify: true,
        charset: hd ? 'utf8' : 'ascii',
        inject: ['client/mini/compat.ts'],
        define: {
            HD_PACK: hd ? JSON.stringify({base,files,music:split?.MUSIC}) : "undefined",
            AUDIO_PREVIEW: String(audioPreview),
            PARTY_URL: JSON.stringify(partyUrl),
            PLATFORM: JSON.stringify(platform),
        },
        outfile: file,
    });
    const manifest = {
        description: '无尽荒境 · 晨曦谷联机技术预览',
        projectname: 'endless-realm-trial',
        compileType: 'game',
        setting: { es6: false, minified: false, urlCheck: true },
    };
    const json = (name, data) =>
        writeFile(
            dir + '/' + name + '.json',
            JSON.stringify(data, null, 4) + '\n',
        );
    await json('project.config', manifest);
    await json('game', { deviceOrientation: 'portrait', showStatusBar: false, subPackages: split?.PACKAGES });
    let size = 0;
    for (const name of MINI.assets) {
        const path = 'assets/' + name + '.webp';
        const source = 'client/mini/' + path;
        const digest = packed[name + '.webp'];
        const current = digest && createHash('sha256').update(await readFile(source)).digest('hex') === digest;
        if (small[name]) await writeFile(dir + '/' + path, small[name]);
        else await copyFile(current ? 'client/mini/native/' + name + '.webp' : source, dir + '/' + path);
        size += (await stat(dir + '/' + path)).size;
    }
    for (const { path, bytes, nativeBytes = bytes } of sounds) {
        await writeFile(dir + '/' + (split ? split.soundPath(path) : path), nativeBytes);
        size += nativeBytes.length;
    }
    if (split) await split.measure(dir);
    else console.log(platform, '代码及资源字节数', size + (await stat(file)).size);
}
const textures = {};
// 离线预览使用内嵌资源，平台包只保留清单。
for (const { path, group } of Object.values(files))
    textures[split ? 'packs/'+group+'/assets/'+path : '../cdn/' + path] = 'data:image/webp;base64,' +
        (await readFile('build/hd/cdn/' + path)).toString('base64');
for (const { path, bytes } of sounds)
    textures[split ? split.soundPath(path) : path] = 'data:audio/mpeg;base64,' + bytes.toString('base64');
for (const name of MINI.assets) {
    const path = 'assets/' + name + '.webp';
    textures[path] =
        'data:image/webp;base64,' +
        (small[name] ?? await readFile('client/mini/' + path)).toString('base64');
}
for (const platform of ['wx', 'tt']) {
    const source = await readFile(
        root + '/' + platform + '/game.js',
        'utf8',
    );
    const preview = (await readFile('client/mini/preview.html', 'utf8'))
        .replaceAll('browser-only.', publicSplit ? 'browser-only.' : split ? 'split-preview.' : hd ? 'hd-preview.' : 'browser-only.')
        .replace('const wx={', split ? "const wx={splitPreview:true,getNetworkType:o=>o.success({networkType:'wifi'}),loadSubpackage:o=>setTimeout(o.success,20)," : hd ? "const wx={hdPreview:'../cdn/'," : 'const wx={')
        .replace('/*TEXTURES*/{}', () => JSON.stringify(textures))
        .replace('/*GAME*/', () => source.replaceAll('</script', '<\\/script'));
    await writeFile(root + '/mini-' + platform + '.html', preview);
    if (platform === 'wx')
        await writeFile(root + '/晨曦谷-触控试玩.html', preview);
}
