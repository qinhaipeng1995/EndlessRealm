import { makeTone } from './mini-tones.mjs';
import { build } from 'esbuild';
import { copyFile, readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';

const partyUrl = process.env.MINI_PARTY_URL || 'http://127.0.0.1:4399/party';
if (
    partyUrl !== 'http://127.0.0.1:4399/party' &&
    !/^https:\/\/[\w.-]+(:\d+)?\/party$/.test(partyUrl)
)
    throw Error('联机测试地址需使用 HTTPS 并以 /party 结尾');
const sounds = ['pickup', 'rare', 'equip', 'level', 'hit', 'burst'].map(
    (name) => ({ path: 'assets/' + name + '.wav', bytes: makeTone(name) }),
);
for (const platform of ['wx', 'tt']) {
    const dir = 'build/mini/' + platform;
    await mkdir(dir + '/assets', { recursive: true });
    const file = dir + '/game.js';
    await build({
        entryPoints: ['client/mini/start.ts'],
        platform: 'neutral',
        bundle: true,
        format: 'iife',
        target: 'es2018',
        minify: true,
        inject: ['client/mini/compat.ts'],
        define: {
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
    await json('game', { deviceOrientation: 'portrait', showStatusBar: false });
    let size = 0;
    for (const name of MINI.assets) {
        const path = 'assets/' + name + '.webp';
        await copyFile('client/mini/' + path, dir + '/' + path);
        size += (await stat(dir + '/' + path)).size;
    }
    for (const { path, bytes } of sounds) {
        await writeFile(dir + '/' + path, bytes);
        size += bytes.length;
    }
    console.log(platform, '代码及资源字节数', size + (await stat(file)).size);
}
const textures = {};
for (const { path, bytes } of sounds)
    textures[path] = 'data:audio/wav;base64,' + bytes.toString('base64');
for (const name of MINI.assets) {
    const path = 'assets/' + name + '.webp';
    textures[path] =
        'data:image/webp;base64,' +
        (await readFile('build/mini/wx/' + path)).toString('base64');
}
for (const platform of ['wx', 'tt']) {
    const source = await readFile(
        'build/mini/' + platform + '/game.js',
        'utf8',
    );
    const preview = (await readFile('client/mini/preview.html', 'utf8'))
        .replace('/*TEXTURES*/{}', () => JSON.stringify(textures))
        .replace('/*GAME*/', () => source.replaceAll('</script', '<\\/script'));
    await writeFile('build/mini/mini-' + platform + '.html', preview);
    if (platform === 'wx')
        await writeFile('build/mini/晨曦谷-触控试玩.html', preview);
}
