import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { setImmediate as tick } from 'node:timers/promises';
import { Hd } from '../client/mini/hd.ts';

const files = JSON.parse(readFileSync('build/hd/cdn/manifest.json'));
const f = files.hero_states;
const raw = readFileSync('build/hd/cdn/' + f.path);
const target = 'user/erhd_' + f.path;
test('检查清单和全部高清文件', () => {
    assert.equal(Object.keys(files).length, 13 + Number(!!files.region_forms) + Number(!!files.enemy_fx));
    if (files.enemy_fx) assert.deepEqual([files.enemy_fx.w, files.enemy_fx.h], [504, 504]);
    for (const entry of Object.values(files)) {
        const bytes = readFileSync('build/hd/cdn/' + entry.path);
        assert.equal(crc32(bytes), entry.crc);
        assert.equal(bytes.length, entry.bytes);
    }
});
function setup(platform, options = {}) {
    const data = new Map([
        ['user/save', 123],
        ['user/erhd_old_0123456789abcdef.webp', raw],
    ]);
    const storage = {};
    const events = {};
    const requests = [];
    const base = { width: 768 };
    const images = { hero_states: base };
    const device = {
        env: { USER_DATA_PATH: 'user' },
        getStorageSync: (k) => storage[k],
        setStorageSync: (k, v) => {
            storage[k] = v;
        },
        getSystemInfoSync: () => ({ pixelRatio: 3 }),
        onNetworkStatusChange(fn) {
            events.net = fn;
        },
        onMemoryWarning(fn) {
            events.warn = fn;
        },
        getNetworkType: ({ success }) =>
            success({ networkType: options.net || 'wifi' }),
        getFileSystemManager: () => ({
            readdirSync: () => [...data.keys()].map((k) => k.slice(5)),
            readFileSync: (k) => data.get(k),
            unlinkSync: (k) => data.delete(k),
            copyFileSync: (a, b) => {
                if (options.full) throw Error();
                data.set(b, data.get(a));
            },
        }),
        downloadFile({ success, url, fail }) {
            requests.push(url);
            data.set('tmp', options.corrupt ? Buffer.alloc(raw.length) : raw);
            events.finish = () =>
                success({
                    statusCode: options.code || 200,
                    tempFilePath: 'tmp',
                });
            if (!options.delay) events.finish();
            return { abort: fail };
        },
        createImage: () => ({
            set src(path) {
                this.width = options.bad ? 1 : f.w;
                this.height = f.h;
                this.onload();
            },
        }),
    };
    const hd = new Hd(
        device,
        { base: 'https://example.invalid/', files },
        platform,
        () => {},
        () => {},
    );
    hd.attach(images);
    const load = async () => {
        hd.update('roster', false);
        await tick();
    };
    return { hd, data, events, base, images, requests, load, storage };
}
for (const platform of ['wx', 'tt']) {
    test(platform + ' 缓存复用、过期清理、损坏恢复和内存降级', async () => {
        const { hd, data, events, images, base, requests, load, storage } =
            setup(platform);
        assert.equal(data.size, 1);
        assert.equal(data.get('user/save'), 123);
        await load();
        assert.equal(images.hero_states.width, f.w);
        assert.equal(data.get(target), raw);
        hd.suspend(true);
        assert.equal(images.hero_states, base);
        hd.suspend(false);
        await load();
        assert.equal(requests.length, 1);
        data.set(target, Buffer.alloc(raw.length));
        events.net();
        await load();
        assert.equal(requests.length, 2);
        hd.change(3, false);
        assert.equal(hd.dpr(3), 3);
        assert.deepEqual(Object.keys(storage), [
            'endless-realm.mini.' + platform + '.hd.v1',
        ]);
        events.warn();
        await load();
        assert.equal(hd.dpr(3), 1.5);
        assert.equal(images.hero_states, base);
    });
    test(
        platform + ' 非 Wi-Fi 禁止下载、切换后重试、迟到结果不覆盖',
        async () => {
            const options = { net: '4g', delay: true };
            const { hd, events, images, base, requests, load } = setup(
                platform,
                options,
            );
            await load();
            assert.equal(requests.length, 0);
            options.net = 'wifi';
            events.net();
            await load();
            assert.equal(requests.length, 1);
            hd.change(1, true);
            events.finish();
            await tick();
            assert.equal(images.hero_states, base);
        },
    );
    test(platform + ' 失败回退和磁盘满时临时使用', async () => {
        for (const options of [
            { code: 404 },
            { corrupt: true },
            { bad: true },
            { full: true },
        ]) {
            const { load, images, data, base } = setup(platform, options);
            await load();
            assert.equal(images.hero_states === base, !options.full);
            assert.equal(data.has(target), false);
        }
    });
}
