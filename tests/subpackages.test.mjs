import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import { Hd } from '../client/mini/hd.ts';

const root = 'build/subpackages/';
// 独立分包预览可能仍是旧版，缺少营地贴图时核对当前公共构建。
const output = process.env.TEST_PUBLIC_SPLIT==='1' || !existsSync(root+'wx/assets/gate.webp') ? 'build/mini/' : root;
const json = (path) => JSON.parse(readFileSync(root + path));
const files = json('qiniu/manifest.json');
const f = files.hero_states;
const raw = readFileSync(root + 'qiniu/' + f.path);
const music = ['breeze', 'bgcamp', 'bgfieldb', 'bgfieldc', 'bgfieldd', 'bgboss'];

for (const platform of ['wx', 'tt']) {
    test(platform + ' 六个资源包、主包和资源一致性', () => {
        const dir = output + platform + '/';
        const ext = platform === 'wx' ? '.png' : '.webp';
        const packs = JSON.parse(readFileSync(dir+'game.json')).subPackages;
        assert.deepEqual(packs.map((p) => p.name).sort(), [
            'guide',
            'heroes',
            'monsters',
            'music',
            'terrain',
            'wardrobe',
        ]);
        for (const pack of packs)
            assert.ok(statSync(dir + pack.root + 'game.js').isFile());
        assert.deepEqual([files.cloth_fit.group,files.cloth_fit.w,files.cloth_fit.h],['wardrobe',864,864]);
        assert.equal(Object.keys(files).length, 20 + Number(!!files.region_forms) + Number(!!files.enemy_fx) + Number(!!files.jade) + Number(!!files.vanguard) + Number(!!files.astral) + Number(!!files.rage));
        assert.equal(files.hazards.group,'terrain');
        assert.equal(files.enemy_fx.group, 'monsters');
        for (const [name, entry] of Object.entries(files)) {
            const b = readFileSync(
                dir + 'packs/' + entry.group + '/assets/' + entry.path.replace(/\.webp$/, ext),
            );
            if (platform === 'tt') assert.deepEqual(b, readFileSync(root + 'qiniu/' + entry.path));
            else assert.equal(b.subarray(1, 4).toString(), 'PNG');
            if (name === 'rage') {
                assert.equal(entry.group, 'monsters');
                if (platform === 'tt')
                    assert.deepEqual(b, readFileSync('client/assets/rage.webp'));
            } else if (name === 'vanguard') {
                assert.equal(entry.group, 'guide');
                if (platform === 'tt')
                    assert.deepEqual(b, readFileSync('client/assets/vanguard.webp'));
            } else if (name === 'astral') {
                assert.deepEqual([entry.group, entry.w, entry.h], ['heroes', 512, 256]);
                assert.equal(existsSync(dir + 'assets/astral' + ext), false);
            } else if (name === 'jade') {
                assert.equal(entry.group, 'heroes');
                assert.ok(statSync(dir + 'assets/hero_moves' + ext).size > 0);
            } else assert.ok(statSync(dir + 'assets/' + name + ext).size > 0);
        }
        for (const n of music)
            assert.ok(
                statSync(dir + 'packs/music/assets/' + n + '.mp3').size > 0,
            );
        let total = 0,
            main = 0;
        for (const p of readdirSync(dir, { recursive: true })) {
            const info = statSync(dir + p);
            if (!info.isFile()) continue;
            total += info.size;
            if (
                !packs.some((pack) =>
                    p.replaceAll('\\', '/').startsWith(pack.root),
                )
            )
                main += info.size;
        }
        // 微信小游戏主包上限 4MB、总包 20MB；项目 3MB 为主包目标值，只告警不阻断。
        assert.ok(main < 4 * 1024 * 1024 && total < 20000000);
        const sizes=JSON.parse(readFileSync(output+platform+'-sizes.json'));
        assert.equal(main,sizes.main);
        assert.equal(total,sizes.total);
    });

    function setup(opts = {}) {
        const groups = [],
            urls = [],
            paths = [],
            cache = new Map([['tmp', raw]]);
        const base = { width: 480 },
            images = { hero_states: base };
        const device = {
            getSystemInfoSync: () => ({ pixelRatio: 3 }),
            getNetworkType: ({ success }) =>
                success({ networkType: opts.net ?? 'wifi' }),
            getStorageSync: () => '',
            setStorageSync() {},
            env: { USER_DATA_PATH: 'user' },
            getFileSystemManager: () => ({
                readdirSync: () => [],
                readFileSync: (p) => cache.get(p),
                unlinkSync: (p) => cache.delete(p),
                copyFileSync: (p, t) => cache.set(t, cache.get(p)),
            }),
            loadSubpackage: ({ name, success, fail }) => {
                groups.push(name);
                if (opts.hold) opts.finish = success;
                else if (opts.fail) fail();
                else success();
            },
            downloadFile: ({ url, success }) => {
                urls.push(url);
                success({ statusCode: 200, tempFilePath: 'tmp' });
            },
            createImage: () => ({
                set src(path) {
                    paths.push(path);
                    this.width =
                        opts.bad && path.startsWith('packs/') ? 0 : f.w;
                    this.height = f.h;
                    this.onload();
                },
            }),
        };
        if (opts.legacy) delete device.loadSubpackage;
        const hd = new Hd(
            device,
            {
                files,
                music,
                base: opts.off ? '' : 'https://cdn.example.invalid/v1/',
            },
            platform,
            () => {},
            () => {},
        );
        hd.attach(images);
        const load = async () => {
            hd.update('roster', false);
            await tick();
        };
        return { hd, groups, urls, paths, images, base, load };
    }
    test(platform + ' 分包优先、重复进入不重下、音乐先使用主包', async () => {
        const { hd, groups, urls, paths, load } = setup();
        await load();
        hd.suspend(true);
        hd.suspend(false);
        await load();
        assert.equal(hd.soundPath('bgcamp'), 'assets/bgfield.mp3');
        hd.track('bgcamp');
        await tick();
        assert.equal(hd.soundPath('bgcamp'), 'packs/music/assets/bgcamp.mp3');
        assert.deepEqual(groups, ['heroes', 'music']);
        assert.equal(paths[0], 'packs/heroes/assets/' + f.path);
        assert.deepEqual(urls, []);
    });
    test(
        platform + ' 分包失败、旧宿主和图片尺寸异常走七牛回退且复用缓存',
        async () => {
            for (const options of [
                { fail: true },
                { legacy: true },
                { bad: true },
            ]) {
                const { hd, images, urls, load } = setup(options);
                await load();
                assert.equal(images.hero_states.width, f.w);
                hd.suspend(true);
                hd.suspend(false);
                await load();
                assert.deepEqual(urls, [
                    'https://cdn.example.invalid/v1/' + f.path,
                ]);
                assert.equal(images.hero_states.width, f.w);
            }
        },
    );
    test(platform + ' 禁止流量、无域名、迟到响应都保留基础图', async () => {
        for (const opts of [
            { net: '4g' },
            { fail: true, off: true },
            { hold: true },
        ]) {
            const { hd, images, base, groups, urls, load } = setup(opts);
            await load();
            if (opts.net) assert.equal(groups.length, 0);
            if (opts.hold) {
                hd.change(1, true);
                opts.finish();
                await tick();
            }
            assert.equal(images.hero_states, base);
            assert.deepEqual(urls, []);
        }
    });
}
