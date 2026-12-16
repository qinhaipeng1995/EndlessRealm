import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { createGear } from '../shared/equipment.ts';

// 独立全局环境，无浏览器对象。触及加载画面即说明主包初始化不依赖 DOM。
for (const platform of ['wx', 'tt']) {
    const source = await readFile(
        (process.argv.includes('--split') ? 'build/subpackages/' : 'build/mini/') + platform + '/game.js',
        'utf8',
    );
    const labels = [];
    const battle = new Battle();
    battle.started = true;
    battle.level = 12;
    battle.inventory = createGear(true);
    const key = 'endless-realm.mini.' + platform + '.v1';
    const store = { [key]: JSON.stringify({ version: 1, platform, battle }) };
    let touch, frame;
    const requestAnimationFrame = (fn) => {
        frame = fn;
    };
    const pen = new Proxy(
        {
            createLinearGradient: () => ({ addColorStop() {} }),
            createRadialGradient: () => ({ addColorStop() {} }),
            measureText: (text) => ({ width: String(text).length * 12 }),
            fillText: (text) => labels.push(text),
        },
        { get: (obj, key) => obj[key] ?? (() => {}) },
    );
    const host = {
        createCanvas: () => ({ getContext: () => pen }),
        createImage: () => ({
            width: 512,
            height: 512,
            set src(path) {
                this.onload();
            },
        }),
        getStorageSync: (k) => store[k],
        setStorageSync: (k, v) => {
            store[k] = v;
        },
        getSystemInfoSync: () => ({
            windowWidth: 390,
            windowHeight: 693,
            pixelRatio: 1,
        }),
        onTouchStart(fn) {
            touch = fn;
        },
        onTouchMove() {},
        onTouchEnd() {},
        onTouchCancel() {},
        onHide() {},
        onShow() {},
    };
    try {
        runInNewContext(
            source,
            {
                [platform]: host,
                console,
                setTimeout,
                clearTimeout,
                requestAnimationFrame,
            },
            { timeout: 5000 },
        );
        await new Promise((resolve) => setImmediate(resolve));
        frame(0);
        let time = 0;
        const press = (clientX, clientY) => {
            touch({ changedTouches: [{ identifier: 1, clientX, clientY }] });
            frame((time += 17));
        };
        press(195, 412);
        press(345, 103);
        assert.ok(labels.includes('穿戴'));
        press(261, 662);
        assert.ok(labels.includes('卸下'));
        assert.equal(JSON.parse(store[key]).battle.inventory.worn[0], 1);
    } catch (error) {
        throw Error(platform + ' 初始化失败 ' + error.message);
    }
    assert.ok(labels.includes('晨 曦 谷'));
    console.log(platform + ' 无 DOM 初始化、图集回退和穿戴保存通过');
}
