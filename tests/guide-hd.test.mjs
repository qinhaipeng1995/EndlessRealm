import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { Hd } from '../client/mini/hd.ts';

function setup(platform, network = 'wifi', missing = false) {
    const groups = [],
        decoded = [],
        events = {};
    const files = {},
        images = {};
    for (const [group, list] of Object.entries({
        guide: ['guide_book'],
        monsters: ['boss_states', 'creature_states'],
        heroes: ['mage', 'hero_moves', 'hero_states'],
    })) {
        for (const n of list) {
            files[n] = { group, path: n + '.webp', w: 256, h: 256 };
            images[n] = { width: 64 };
        }
    }
    const device = {
        getSystemInfoSync: () => ({ pixelRatio: 2 }),
        getNetworkType: ({ success }) => success({ networkType: network }),
        getStorageSync: () => '',
        loadSubpackage({ name, success, fail }) {
            groups.push(name);
            if (missing) fail();
            else success();
        },
        onMemoryWarning: (cb) => (events.memory = cb),
        createImage: () => ({
            set src(path) {
                decoded.push(path.split('/').pop().split('.')[0]);
                this.width = this.height = 256;
                this.onload();
            },
        }),
    };
    const hd = new Hd(
        device,
        { files, base: '' },
        platform,
        () => {},
        () => {},
    );
    hd.attach(images);
    return { groups, decoded, images, events, hd };
}
for (const platform of ['wx', 'tt']) {
    test(
        platform +
            ' 静态手册只加载书页，演示按职业与招式补图，离开释放并复用已下载的包',
        async () => {
            const { groups, decoded, images, events, hd } = setup(platform);
            hd.update('guide', false);
            await tick();
            assert.deepEqual(groups, ['guide']);
            assert.deepEqual(decoded, ['guide_book']);
            hd.update('guide', false, 'queen');
            await tick();
            assert.deepEqual(groups, ['guide', 'monsters', 'heroes']);
            assert.deepEqual(decoded, [
                'guide_book',
                'boss_states',
                'hero_moves',
            ]);
            hd.update('guide', true, 'sprinter');
            await tick();
            assert.equal(images.boss_states.width, 64);
            assert.equal(images.hero_moves.width, 64);
            assert.deepEqual(decoded.slice(-2), ['creature_states', 'mage']);
            hd.update('guide', true, 'jelly');
            await tick();
            assert.equal(images.creature_states.width, 64);
            hd.update('guide', true);
            await tick();
            assert.equal(images.mage.width, 64);
            assert.equal(images.guide_book.width, 256);
            assert.equal(groups.length, 3);
            events.memory();
            hd.update('guide', false, 'king');
            await tick();
            assert.ok(Object.values(images).every((i) => i.width === 64));
            assert.equal(groups.length, 3);
        },
    );
    test(
        platform + ' 非 Wi-Fi 或分包缺失时保留基础图，快速退出不会换入过期图',
        async () => {
            for (const [net, missing] of [
                ['4g', false],
                ['wifi', true],
            ]) {
                const { hd, images, groups } = setup(platform, net, missing);
                hd.update('guide', false, 'king');
                await tick();
                assert.ok(Object.values(images).every((i) => i.width === 64));
                if (net === '4g') assert.equal(groups.length, 0);
            }
            const { hd, images } = setup(platform);
            hd.update('guide', false, 'elder');
            hd.update('guide', false);
            await tick();
            assert.equal(images.guide_book.width, 256);
            assert.equal(images.boss_states.width, 64);
            assert.equal(images.hero_moves.width, 64);
        },
    );
}
