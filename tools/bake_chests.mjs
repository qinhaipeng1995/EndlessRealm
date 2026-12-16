// 原创几何建模。左格为林间宝箱，右格为遗失宝箱，落地阴影由游戏绘制。
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const bundle = await build({
    stdin: {
        contents: `import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
window.model={T,RoundedBoxGeometry};`,
        resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    minify: true,
});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const result = await page.evaluate(() => {
        const { T, RoundedBoxGeometry } = window.model;
        const renderer = new T.WebGLRenderer({
            alpha: true,
            antialias: true,
            preserveDrawingBuffer: true,
        });
        renderer.setSize(768, 768, false);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFShadowMap;
        const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 80);
        camera.position.set(4, 7, 12);
        camera.lookAt(0, 1, 0);
        const scene = new T.Scene();
        scene.add(new T.HemisphereLight(0xfffaff, 0xffbcad, 1.45));
        function sun(color, power, x, y, z) {
            const light = new T.DirectionalLight(color, power);
            light.position.set(x, y, z);
            scene.add(light);
            return light;
        }
        const key = sun(0xfff6e6, 2.25, 3, 8, 5);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.normalBias = 0.012;
        key.shadow.radius = 4;
        sun(0xfff1d4, 3, -3, 5, -5);
        sun(0x9edcff, 0.64, -5, 1, 2);
        const atlas = document.createElement('canvas');
        atlas.width = 512;
        atlas.height = 256;
        const out = atlas.getContext('2d');
        out.imageSmoothingQuality = 'high';
        const tmp = document.createElement('canvas');
        tmp.width = tmp.height = 768;
        const pen = tmp.getContext('2d', { willReadFrequently: true });
        for (const lost of [false, true]) {
            const group = new T.Group();
            scene.add(group);
            function add(shape, c, x, y, z) {
                const mesh = new T.Mesh(
                    shape,
                    new T.MeshStandardMaterial({ color: c, roughness: 0.31 }),
                );
                mesh.castShadow = mesh.receiveShadow = true;
                mesh.position.set(x, y, z);
                group.add(mesh);
                return mesh;
            }
            function box(c, x, y, z, w, h, d, r) {
                return add(new RoundedBoxGeometry(w, h, d, 5, r), c, x, y, z);
            }
            function orb(c, x, y, z, w, h = w, d = w) {
                const m = add(new T.SphereGeometry(1, 36, 24), c, x, y, z);
                m.scale.set(w, h, d);
                return m;
            }
            const dark = lost ? 0x261d5c : 0x87330e,
                body = lost ? 0x6c47c5 : 0xe27623,
                top = lost ? 0x885cef : 0xff9730,
                trim = lost ? 0x39d7eb : 0xffc429,
                edge = lost ? 0x2476b9 : 0xcb600b,
                shine = lost ? 0xb2fff9 : 0xffef95;
            // 箱体由有色板材和深色内衬组成。用弧面箱盖连接两道外箍。
            box(dark, 0, 0.63, 0, 2.34, 1.02, 1.57, 0.17);
            for (const y of [0.46, 0.79])
                box(body, 0, y, 0, 2.39, 0.321, 1.61, 0.09);
            box(edge, 0, 0.17, 0, 2.42, 0.24, 1.66, 0.1);
            box(trim, 0, 0.245, 0, 2.46, 0.18, 1.7, 0.08);
            box(edge, 0, 0.97, 0, 2.46, 0.12, 1.69, 0.05);
            box(top, 0, 1.315, 0, 2.36, 0.82, 1.59, 0.38);
            for (const s of [-1, 1]) {
                box(edge, s * 0.91, 1.32, 0, 0.39, 0.9, 1.66, 0.18);
                box(trim, s * 0.91, 1.35, 0, 0.34, 0.92, 1.72, 0.17);
                box(edge, s * 0.91, 0.63, 0, 0.37, 0.82, 1.67, 0.08);
                box(trim, s * 0.91, 0.63, 0, 0.29, 0.82, 1.75, 0.08);
                for (const y of [0.49, 1.34])
                    orb(shine, s * 0.91, y, 0.874, 0.067);
                for (const t of [-1, 1])
                    box(trim, s, 0.155, t * 0.64, 0.45, 0.31, 0.48, 0.125);
            }
            box(dark, 0, 1.04, 0, 2.47, 0.09, 1.75, 0.04);
            box(trim, 0, 1.145, 0, 2.51, 0.16, 1.79, 0.07);
            if (lost) {
                add(
                    new T.TorusGeometry(0.249, 0.084, 20, 48),
                    shine,
                    0,
                    1.23,
                    0.96,
                );
                box(edge, 0, 0.9, 0.93, 0.89, 0.72, 0.28, 0.135);
                box(trim, 0, 0.93, 1, 0.83, 0.7, 0.24, 0.11);
                orb(dark, 0, 1, 1.12, 0.129, 0.135, 0.04);
                box(dark, 0, 0.85, 1.13, 0.123, 0.25, 0.05, 0.025);
                for (const s of [-1, 1])
                    for (let i = 0; i < 2; i++)
                        orb(
                            i ? trim : shine,
                            s * (0.33 - i * 0.04),
                            1.88 - i * 0.08,
                            0.02 + i * 0.12,
                            0.136,
                            0.391 - i * 0.08,
                            0.105,
                        ).rotation.z = -s * (0.84 + i * 0.43);
                box(trim, 0, 1.93, 0.17, 0.4, 0.4, 0.25, 0.09).rotation.z =
                    Math.PI / 4;
            } else {
                orb(edge, 0, 1.01, 0.9, 0.5, 0.51, 0.14);
                orb(trim, 0, 1.045, 0.93, 0.466, 0.466, 0.145);
                orb(0x087978, 0, 1.045, 0.98, 0.352, 0.353, 0.123);
                box(shine, 0, 1.045, 1.11, 0.36, 0.36, 0.15, 0.065).rotation.z =
                    Math.PI / 4;
                orb(
                    0x52b22b,
                    0.22,
                    1.927,
                    0.06,
                    0.176,
                    0.38,
                    0.135,
                ).rotation.z = -1.01;
                orb(0x9adc27, -0.165, 1.99, 0, 0.209, 0.423, 0.153).rotation.z =
                    0.66;
                orb(0xfbd630, 0, 1.81, 0.167, 0.135);
            }
            renderer.render(scene, camera);
            pen.clearRect(0, 0, 768, 768);
            pen.drawImage(renderer.domElement, 0, 0);
            const pixels = pen.getImageData(0, 0, 768, 768).data;
            let l = 768,
                r = 0,
                t = 768,
                b = 0;
            for (let y = 0; y < 768; y++)
                for (let x = 0; x < 768; x++)
                    if (pixels[(y * 768 + x) * 4 + 3]) {
                        l = Math.min(x, l);
                        r = Math.max(x, r);
                        t = Math.min(y, t);
                        b = Math.max(y, b);
                    }
            if (!l || !t || r >= 767 || b >= 767 || r - l < 300)
                throw Error('模型越界');
            const w = r - l + 1,
                h = b - t + 1,
                scale = Math.min(225 / w, 205 / h);
            out.drawImage(
                tmp,
                l,
                t,
                w,
                h,
                256 * Number(lost) + 128 - (w * scale) / 2,
                216 - h * scale,
                w * scale,
                h * scale,
            );
            scene.remove(group);
        }
        renderer.dispose();
        return {
            png: atlas.toDataURL(),
            webp: atlas.toDataURL('image/webp', 0.98),
        };
    });
    assert.ok(result.webp.startsWith('data:image/webp;base64,'));
    for (const [key, file] of [
        ['png', 'docs/art/chests.png'],
        ['webp', 'client/mini/assets/chests.webp'],
    ]) {
        const buf = Buffer.from(result[key].split(',')[1], 'base64');
        await writeFile(file, buf);
        console.log(file, buf.length);
    }
} finally {
    await browser.close();
}
