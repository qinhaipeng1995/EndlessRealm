import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { Hd } from '../client/mini/hd.ts';

function setup(platform, hold = '') {
    const groups = [],
        decoded = [],
        pending = [],
        files = {},
        images = {};
    let memory;
    for (const [group, names] of Object.entries({
        heroes: ['hero_moves', 'hero_states', 'mage'],
        monsters: [
            'creatures',
            'creature_states',
            'bosses',
            'boss_states',
            'region_forms',
            'enemy_fx',
        ],
        guide: ['guide_book'],
    })) {
        for (const name of names) {
            files[name] = { group, path: name + '.webp', w: 256, h: 256 };
            images[name] = { width: 64 };
        }
    }
    const device = {
        getStorageSync: () => '',
        getSystemInfoSync: () => ({ pixelRatio: 2 }),
        getNetworkType: ({ success }) => success({ networkType: 'wifi' }),
        loadSubpackage({ name, success, fail }) {
            groups.push(name);
            if (name === hold && pending.length === 0)
                pending.push({ success, fail });
            else success();
        },
        onMemoryWarning(fn) {
            memory = fn;
        },
        createImage: () => ({
            set src(path) {
                const name = path.split('/').pop().split('.')[0];
                decoded.push(name);
                this.width = this.height = 256;
                if (name === hold && !pending.length)
                    pending.push({ success: this.onload, fail: this.onerror });
                else this.onload();
            },
        }),
    };
    files.jade = { group: 'heroes', path: 'jade.webp', w: 256, h: 256 };
    const hd = new Hd(
        device,
        { base: '', files },
        platform,
        () => {},
        () => {},
    );
    hd.attach(images);
    async function field(...enemies) {
        hd.update('field', false, undefined, [], enemies);
        await tick();
    }
    return { groups, decoded, images, hd, pending, field, memory };
}

for (const platform of ['wx', 'tt']) {
    test(platform + ' 御剑使按本人或队友职业解码，离场与内存告警恢复主包', async () => {
        const { hd, images, memory, field, decoded, groups } = setup(platform);
        await field();
        assert.ok(!decoded.includes('jade'));
        hd.update('field', false, undefined, [{job:'御剑使'}], [], '剑士');
        await tick();
        assert.equal(images.jade.width, 256);
        await field();
        assert.ok(!images.jade);
        hd.update('field', false, undefined, [], [], '御剑使');
        await tick();
        assert.equal(images.jade.width, 256);
        assert.deepEqual(groups, ['heroes']);
        memory();
        assert.ok(!images.jade);
        assert.equal(images.hero_moves.width, 64);
    });
    test(
        platform + ' 果冻与远程怪不请求怪物包，首领与地域仅解码用到的图',
        async () => {
            const { groups, decoded, images, field, memory } = setup(platform);
            await field({ kind: 'jelly' }, { kind: 'spark', ranged: true });
            assert.deepEqual(groups, ['heroes']);
            assert.equal(images.enemy_fx.width, 64);
            await field({ kind: 'jelly', variant: 4 });
            assert.equal(images.region_forms.width, 256);
            assert.equal(images.creatures.width, 64);
            await field({ kind: 'guard' });
            assert.equal(images.creatures.width, 256);
            assert.equal(images.creature_states.width, 256);
            assert.equal(images.enemy_fx.width, 256);
            assert.equal(images.boss_states.width, 64);
            await field({ kind: 'king', boss: true });
            assert.equal(images.boss_states.width, 256);
            assert.equal(images.bosses.width, 256); // 果冻王常态已迁入首领图集
            await field({ kind: 'queen', boss: true });
            assert.equal(images.bosses.width, 256);
            await field();
            assert.equal(images.boss_states.width, 64);
            assert.equal(images.bosses.width, 64);
            assert.equal(images.region_forms.width, 256);
            assert.equal(decoded.filter((n) => n === 'creatures').length, 1);
            assert.deepEqual(groups, ['heroes', 'monsters']);
            memory();
            assert.ok(Object.values(images).every((img) => img.width === 64));
        },
    );
    for (const hold of ['heroes', 'hero_moves']) {
        test(platform + ' 后台恢复不被旧请求阻塞 ' + hold, async () => {
            const { hd, pending, images, field } = setup(platform, hold);
            await field({ kind: 'jelly' });
            assert.equal(pending.length, 1);
            hd.suspend(true);
            hd.suspend(false);
            hd.update('guide', true, 'region');
            await tick();
            const ready = images.mage.width;
            pending[0].success();
            await tick();
            assert.equal(ready, 256);
            assert.equal(images.hero_moves.width, 64);
            assert.equal(images.region_forms.width, 256);
            assert.equal(images.mage.width, 256);
        });
    }
    test(platform + ' 切到手册后迟到的怪物包不再触发后台解码', async () => {
        const { hd, field, pending, decoded, images } = setup(
            platform,
            'monsters',
        );
        await field({ kind: 'guard' });
        hd.update('guide', false);
        await tick();
        const width = images.guide_book.width;
        pending[0].success();
        await tick();
        assert.equal(width, 256);
        assert.ok(
            !decoded.includes('creatures') &&
                !decoded.includes('creature_states'),
        );
        await field({ kind: 'guard' });
        assert.equal(images.creatures.width, 256);
    });
}
