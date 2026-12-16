// 原创建模。仅烘焙治愈泉，地面投影由战场统一绘制。
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const bundle = await build({
    stdin: {
        contents: `import * as T from 'three';
        import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
        window.resources = {T, RoundedBoxGeometry};`,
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
    const result = await page.evaluate(async () => {
        const { T, RoundedBoxGeometry } = window.resources;
        const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(1280, 1280, false);
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(
            -3.85,
            3.85,
            3.85,
            -3.85,
            0.1,
            80,
        );
        camera.position.set(0, 13.2, 16);
        camera.lookAt(0, 1.2, 0);
        const sun = new T.DirectionalLight(0xffefd5, 2.15);
        sun.position.set(5, 10, 4);
        const rim = new T.DirectionalLight(0xfff9ea, 2.6);
        rim.position.set(-4, 4, -6);
        const glow = new T.PointLight(0x53ffda, 7, 4);
        glow.position.set(0, 1.9, 0);
        scene.add(
            sun,
            rim,
            glow,
            new T.HemisphereLight(0xc3e6ff, 0xffc09a, 1.7),
        );
        function shape(geometry, color, x, y, z, options = {}) {
            const obj = new T.Mesh(
                geometry,
                new T.MeshStandardMaterial({ color, ...options }),
            );
            obj.position.set(x, y, z);
            scene.add(obj);
            return obj;
        }
        const sphere = new T.SphereGeometry(1, 30, 18);
        function bead(x, y, z, w, h, d, color, options) {
            const m = shape(sphere, color, x, y, z, options);
            m.scale.set(w, h, d);
            return m;
        }
        const tau = 2 * Math.PI;
        shape(
            new T.CylinderGeometry(2.97, 2.87, 0.31, 72),
            0x647450,
            0,
            0.18,
            0,
        );
        shape(
            new T.CylinderGeometry(2.61, 2.65, 0.27, 72),
            0x196779,
            0,
            0.41,
            0,
        );
        // 内圈深色衬底与青碧水面。
        for (let i = 0; i < 15; i++) {
            const r = 2.46 - i * 0.143,
                f = i / 14;
            const color = new T.Color(0x086789).lerp(new T.Color(0x46ffde), f);
            shape(new T.CircleGeometry(r, 80), color, 0, 0.56 + i * 0.002, 0, {
                emissive: color,
                emissiveIntensity: 0.25,
            }).rotation.x = -Math.PI / 2;
        }
        for (let i = 0; i < 8; i++) {
            const radius = [0.47, 0.86, 1.43, 1.94][i % 4];
            const arc = shape(
                new T.TorusGeometry(radius, 0.03, 10, 64, 1.1 + i * 0.18),
                0xe0ffff,
                0,
                0.61,
                0,
                { emissive: 0x9cfff3 },
            );
            arc.rotation.set(-Math.PI / 2, 0, i * 1.15 + (i >= 4 ? 1.1 : 0));
        }
        const stoneColors = [0xe9dcc4, 0xb8af9d, 0xe2d0b7, 0xd0b6a2, 0xf1e7d2];
        for (let i = 0; i < 16; i++) {
            const a = (tau * i) / 16;
            const h = 0.74 + 0.08 * Math.sin(i * 6.8);
            const m = shape(
                new RoundedBoxGeometry(1.095, h, 0.84, 6, 0.17),
                stoneColors[i % 5],
                2.74 * Math.sin(a),
                h / 2,
                2.74 * Math.cos(a),
            );
            m.rotation.set(0.05 * Math.sin(i), a, 0.04 * Math.cos(i));
        }
        function bloom(x, y, z, s, pink) {
            for (let i = 0; i < 6; i++) {
                const t = (tau * i) / 6;
                bead(
                    x + s * 0.56 * Math.sin(t),
                    y + s * 0.42 * Math.cos(t),
                    z - s * 0.41 * Math.cos(t),
                    s * 0.38,
                    s * 0.37,
                    s * 0.38,
                    pink ? 0xff7397 : 0xfff3e8,
                );
            }
            bead(
                x,
                y + 0.12 * s,
                z + 0.14 * s,
                0.42 * s,
                0.4 * s,
                0.42 * s,
                0xffb42a,
            );
        }
        for (const [a, n] of [
            [1.52, 5],
            [-1.87, 6],
            [-0.72, 3],
            [0.44, 3],
            [2.73, 5],
        ]) {
            const x = 2.66 * Math.sin(a),
                z = 2.66 * Math.cos(a);
            for (let i = 0; i < n; i++) {
                const angle = (i - (n - 1) / 2) * 0.58;
                const h = 0.37 + 0.073 * n + 0.11 * Math.sin(i * 5);
                const leaf = bead(
                    x + 0.16 * Math.sin(angle),
                    0.62 + h * 0.38,
                    z - 0.17 * Math.cos(i),
                    0.32,
                    h,
                    0.26,
                    [0x6bad37, 0x8fc632, 0x449753][i % 3],
                );
                leaf.rotation.set(-0.46 * Math.cos(i), 0, -angle);
            }
            bloom(x, 1.03, z + 0.48, 0.46, n > 3);
            if (n >= 5) bloom(x + 0.47, 1.3, z + 0.37, 0.32, false);
        }
        // 半空中的两层水晶及面向镜头的白色爱心。
        const crystal = new T.Group();
        scene.add(crystal);
        crystal.position.set(0, 2.75, -0.27);
        crystal.rotation.x = -Math.atan(0.75);
        function gem(r, h, y, color, emissive, up) {
            const m = shape(new T.ConeGeometry(r, h, 7), color, 0, y, 0, {
                roughness: 0.18,
                emissive,
                flatShading: true,
            });
            crystal.add(m);
            if (!up) m.rotation.z = Math.PI;
        }
        gem(1.04, 1.27, -0.635, 0x06b49d, 0x006d60, false);
        gem(1.04, 1.38, 0.69, 0x25f0ad, 0x00895f, true);
        const heart = new T.Shape();
        heart.moveTo(0, -0.53);
        heart.bezierCurveTo(-1.25, 0.27, -0.43, 0.82, 0, 0.36);
        heart.bezierCurveTo(0.43, 0.82, 1.25, 0.27, 0, -0.53);
        const emblem = shape(
            new T.ExtrudeGeometry(heart, {
                depth: 0.06,
                bevelSize: 0.04,
                bevelThickness: 0.03,
                bevelSegments: 4,
            }),
            0xffffff,
            0,
            0,
            0.99,
            { emissive: 0xffffff },
        );
        crystal.add(emblem);
        for (const [x, y, s] of [
            [1.46, 0.63, 0.26],
            [-1.35, -0.35, 0.22],
            [1.76, -0.33, 0.13],
            [-1.62, 0.97, 0.13],
        ]) {
            const star = shape(new T.OctahedronGeometry(s), 0xffec80, x, y, 0, {
                emissive: 0xffda48,
            });
            star.scale.set(0.76, 1.42, 0.75);
            crystal.add(star);
        }
        renderer.render(scene, camera);
        const g = document.createElement('canvas').getContext('2d');
        g.canvas.width = g.canvas.height = 320;
        g.imageSmoothingQuality = 'high';
        g.drawImage(renderer.domElement, 0, 0, 320, 320);
        renderer.dispose();
        const webp = g.canvas.toDataURL('image/webp', 0.97);
        const img = new Image();
        img.src = webp;
        await img.decode();
        g.clearRect(0, 0, 320, 320);
        g.drawImage(img, 0, 0);
        const data = g.getImageData(0, 0, 320, 320).data;
        let left = 320,
            right = 0,
            top = 320,
            bottom = 0;
        for (let i = 0; i < 320 * 320; i++)
            if (data[4 * i + 3] > 20) {
                left = Math.min(left, i % 320);
                right = Math.max(right, i % 320);
                top = Math.min(top, Math.floor(i / 320));
                bottom = Math.max(bottom, Math.floor(i / 320));
            }
        const preview = document.createElement('canvas').getContext('2d');
        preview.canvas.width = 420;
        preview.canvas.height = 320;
        preview.fillStyle = '#b9d76c';
        preview.fillRect(0, 0, 420, 320);
        preview.drawImage(img, 0, 0);
        preview.imageSmoothingQuality = 'high';
        preview.drawImage(img, 325, 120, 80, 80);
        return {
            webp,
            preview: preview.canvas.toDataURL(),
            left,
            right,
            top,
            bottom,
        };
    });
    const { webp, preview, left, right, top, bottom } = result;
    console.log({ left, right, top, bottom });
    assert.ok(webp.startsWith('data:image/webp;base64,'));
    assert.ok(
        left > 0 && right < 319 && top > 0 && bottom >= 267 && bottom <= 293,
    );
    await writeFile(
        'client/mini/assets/spring.webp',
        Buffer.from(webp.split(',')[1], 'base64'),
    );
    await writeFile(
        'docs/art/spring.png',
        Buffer.from(preview.split(',')[1], 'base64'),
    );
} finally {
    await browser.close();
}
