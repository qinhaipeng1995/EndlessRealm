import { compactKeys } from './compact-keys.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gameAudio } from './game-audio.mjs';
import { createHash } from 'node:crypto';
import { build, transform } from 'esbuild';
import { copyFile, readFile, mkdir, writeFile, stat, rm, unlink } from 'node:fs/promises';
import { MINI } from '../configs/mini.ts';
import { compactShaders } from './compact-shaders.mjs';
import { fitShaders } from './fit-shaders.mjs';

// 微信端素材统一转成调色板 PNG；转换后自检不得残留 webp 文件或引用。
function pngify(dir) {
    const before = readdirSync(dir, { recursive: true }).filter((name) => String(name).endsWith('.webp')).length;
    try {
        execFileSync(process.env.PYTHON || 'python', ['tools/webp-for-wechat.py', dir], { stdio: 'inherit' });
    } catch (error) {
        throw new Error('微信端 webp→png 转换失败（需要 Python + Pillow）：' + error.message);
    }
    const left = readdirSync(dir, { recursive: true }).filter((name) => String(name).endsWith('.webp'));
    const game = readFileSync(dir + '/game.js', 'utf8');
    if (left.length || game.includes('.webp'))
        throw new Error(
            'webp 转换自检失败：剩余文件 ' + left.length + ' 个，game.js 仍含 webp 引用 ' + game.includes('.webp'),
        );
    console.log('wx 素材已转为 PNG：' + before + ' 个 webp，残留 0');
}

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
if (!existsSync('build/hd/cdn/fb01.json')) await import('./pack-fb01.mjs');
if(split)Object.assign(files,JSON.parse(await readFile('build/hd/cdn/fb01.json','utf8')));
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
                const source = await readFile(path, 'utf8');
                const { code } = await transform(path.endsWith('three.module.js') ? fitShaders(compactShaders(source)) : source, {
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
    // 先清空平台目录：旧版音乐与图集会残留到主包，导致体积核算和真机包不一致。
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir + '/assets', { recursive: true });
    if (split) await split.writePacks(dir, files);
    if(split)for(const name of ['jade-fit.json','jade-skin.webp'])
        await copyFile('client/assets/'+name,dir+'/packs/wardrobe/assets/'+name);
    if(split){
        for(const name of ['rage-fit.json','rage-skin.webp'])
            await copyFile('client/assets/'+name,dir+'/packs/music/assets/'+name);
        await copyFile('client/assets/rage-moves.json',dir+'/packs/monsters/assets/rage-moves.json');
    }
    const adUnit=(process.env[platform==='wx'?'WX_REWARDED_AD_UNIT_ID':'TT_REWARDED_AD_UNIT_ID']||'').trim();
    if(adUnit&&!/^[a-zA-Z0-9_-]{4,128}$/.test(adUnit))throw Error('激励视频广告位格式错误');
    // 旧测试构建参数不再启用模拟视频。宿主能力与本端广告位必须同时具备。
    const giftPath=(split?'packs/guide/':'')+'assets/gifts.webp';
    await copyFile('client/assets/gifts.webp',dir+'/'+giftPath);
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
            AD_UNIT:JSON.stringify(adUnit),
            HD_PACK: hd ? JSON.stringify({base,files,music:split?.MUSIC}) : "undefined",
            AUDIO_PREVIEW: String(audioPreview),
            PARTY_URL: JSON.stringify(partyUrl),
            PLATFORM: JSON.stringify(platform),
        },
        outfile: file,
    });
    if (split) await writeFile(file, compactKeys(await readFile(file, 'utf8')));
    const manifest = {
        description: '无尽荒境 · 晨曦谷联机技术预览',
        projectname: 'endless-realm-trial',
        compileType: 'game',
        setting: { es6: false, minified: false, urlCheck: true },
    };
    // 真机上传需要小游戏 AppID，由构建环境注入；微信 AppID 不写入抖音包。
    if (platform === 'wx' && process.env.MINI_APPID) manifest.appid = process.env.MINI_APPID;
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
        // 沿用上版构建目录时只清理内容一致、已移到分包的旧风声副本。
        const old = dir + '/' + path;
        if (split && path === 'assets/breeze.mp3' && split.soundPath(path) !== path &&
            existsSync(old) && (await readFile(old)).equals(nativeBytes)) await unlink(old);
        size += nativeBytes.length;
    }
    if(split) for(const name of ['courtyard','gate','friends','hazards'])await writeFile(dir+'/assets/'+name+'.webp',small[name]);
    await copyFile('client/assets/speed_book.webp',dir+'/assets/speed_book.webp');
    await copyFile('client/assets/blade_lite.webp',dir+'/assets/blade_lite.webp');
    // 微信真机对 webp 支持不稳定（Android/透明通道常直接 onerror），会把整包素材判定为加载失败。
    // 分包构建统一转成调色板 PNG，并把 game.js 里的引用一起改掉；抖音包保持 webp。
    if (platform === 'wx' && split) pngify(dir);
    if (split) await split.measure(dir);
    else {
        const bytes = size + (await stat(file)).size;
        console.log(platform, '未分包预览的常规资源字节数（不含专项纹理）', bytes);
        // 未分包时全部资源都在主包，微信小游戏主包上限 4MB，超限只提示，避免阻断本地预览。
        if (!hd && !trial && !audioPreview && bytes >= 4 * 1024 * 1024)
            console.warn(
                platform +
                    ' 主包 ' +
                    bytes +
                    ' 字节，超出微信小游戏 4MB 上限，不能上传；请运行 node tools/build-hd.mjs，再运行 node tools/build-mini.mjs --public-split',
            );
    }
}
const textures = {'assets/speed_book.webp':'data:image/webp;base64,'+(await readFile('client/assets/speed_book.webp')).toString('base64')};
textures['assets/blade_lite.webp']='data:image/webp;base64,'+(await readFile('client/assets/blade_lite.webp')).toString('base64');
textures[(split?'packs/guide/':'')+'assets/gifts.webp']='data:image/webp;base64,'+(await readFile('client/assets/gifts.webp')).toString('base64');
const artSrc={'hazards.png':'fb01_c/hazards.png','friends.png':'fb01_b/friends.png','courtyard.png':'fb01_b/courtyard.png','itemsHD.webp':'fb01_b/wardrobe_items_hd.webp','gate.png':'fb01/camp_r1.png'};
for(const [dest,source] of Object.entries(artSrc)){
    const src=dest==='hazards.png'?'client/assets/hazards.png':'docs/art/'+source;
    const name=dest.split('.')[0];
    const key='assets/'+name+'.webp';
    if(split){
        if(small[name])textures[key]='data:image/webp;base64,'+small[name].toString('base64');
        continue;
    }
    for(const p of ['wx','tt']){
        if(name!=='itemsHD')await copyFile('build/subpackages/base/'+name+'.webp',root+'/'+p+'/'+key);
    }
    textures[key]='data:image/'+dest.split('.')[1]+';base64,'+(await readFile(src)).toString('base64');
}
// 离线预览使用内嵌资源，平台包只保留清单。
for (const { path, group } of Object.values(files))
    textures[split ? 'packs/'+group+'/assets/'+path : '../cdn/' + path] = 'data:image/webp;base64,' +
        (await readFile('build/hd/cdn/' + path)).toString('base64');
if(split)textures['packs/wardrobe/assets/jade-skin.webp']='data:image/webp;base64,'+
    (await readFile('client/assets/jade-skin.webp')).toString('base64');
if(split)textures['packs/music/assets/rage-skin.webp']='data:image/webp;base64,'+
    (await readFile('client/assets/rage-skin.webp')).toString('base64');
const fitPreview=split?'wx.rageFit='+await readFile('client/assets/rage-fit.json','utf8')+
    ';wx.rageMoves='+await readFile('client/assets/rage-moves.json','utf8')+';wx.jadeFit='+await readFile('client/assets/jade-fit.json','utf8')+';\n':'';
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
    if(!split)textures['assets/wardrobe_items.webp']=textures['assets/itemsHD.webp'];
    // 微信包的素材已转成 PNG，预览页的内联贴图键名要跟着换成 .png，否则整页素材取不到。
    const inline = platform === 'wx' && split
        ? Object.fromEntries(Object.entries(textures).map(([key, value]) => [key.replace(/\.webp$/, '.png'), value]))
        : textures;
    const preview = (await readFile('client/mini/preview.html', 'utf8'))
        .replaceAll('browser-only.', publicSplit ? 'browser-only.' : split ? 'split-preview.' : hd ? 'hd-preview.' : 'browser-only.')
        .replace('const wx={', split ? "const wx={splitPreview:true,getNetworkType:o=>o.success({networkType:'wifi'}),loadSubpackage:o=>setTimeout(o.success,20)," : hd ? "const wx={hdPreview:'../cdn/'," : 'const wx={')
        .replace('/*TEXTURES*/{}', () => JSON.stringify(inline))
        .replace('/*GAME*/', () => fitPreview+source.replaceAll('</script', '<\\/script'));
    await writeFile(root + '/mini-' + platform + '.html', preview);
    if (platform === 'wx')
        await writeFile(root + '/晨曦谷-触控试玩.html', preview);
}
