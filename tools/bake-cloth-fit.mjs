import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
const root = 'build/cloth_fit';
mkdirSync(root, { recursive: true });
const bundle = await build({
    bundle: true,
    write: false,
    stdin: {
        resolveDir: process.cwd(),
        contents: `
import * as T from 'three';
import {Parts} from './client/modelParts.ts';
import {robe,drape,hairpin,FABRICS,strand} from './client/tailoring.ts';
window.kit={T,Parts,robe,drape,hairpin,FABRICS,strand};`,
    },
});
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const { png, webp } = await page.evaluate(() => {
        const { T, Parts, robe, drape, hairpin, FABRICS, strand } = window.kit;
        const scene = new T.Scene(),
            camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
        camera.position.z = 150;
        const renderer = new T.WebGLRenderer({
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
        });
        renderer.setSize(384, 384, false);
        const sun = new T.DirectionalLight(0xfff3df, 2.08),
            rim = new T.DirectionalLight(0xffedcf, 2.95);
        sun.position.set(-5, 8, 6);
        rim.position.set(5, 5, -6);
        scene.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xffdecb, 1.55));
        const material = new T.MeshPhongMaterial({
            vertexColors: true,
            shininess: 30,
            specular: 0x373344,
        });
        const c = document.createElement('canvas'),
            tile = 96;
        c.width = c.height = tile * 6;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        for (let row = 0; row < 6; row++)
            for (let col = 0; col < 6; col++) {
                const set = row % 3,
                    mage = row > 2,
                    p = new Parts(),
                    f = FABRICS[set],
                    gold = 0xefba63;
                function jewel(x, y, z, r) {
                    p.ball(gold, x, y, z, r, r * 1.06, r * 0.55);
                    p.ball(
                        f.gem,
                        x,
                        y,
                        z + r * 0.37,
                        r * 0.71,
                        r * 0.78,
                        r * 0.42,
                    );
                    p.ball(
                        0xffffff,
                        x - r * 0.21,
                        y + r * 0.23,
                        z + r * 0.74,
                        r * 0.19,
                        r * 0.19,
                        r * 0.06,
                    );
                }
                function crest(x, y, z, s) {
                    if (set === 1) {
                        p.put(
                            new T.TorusGeometry(3, 0.64, 10, 32, 4.92),
                            gold,
                            x,
                            y,
                            z,
                            s,
                            s,
                            s,
                            1.42,
                        );
                        p.put(
                            new T.OctahedronGeometry(),
                            0xffefab,
                            x + s,
                            y + s,
                            z + 0.4,
                            s,
                            2.3 * s,
                            s,
                        );
                    } else {
                        for (let k = 0; k < (set === 2 ? 3 : 2); k++) {
                            const a = 0.14 + k * 0.56;
                            p.ball(
                                k === 0 ? gold : f.light,
                                x - 2.8 * s * Math.sin(a),
                                y + 2.8 * s * Math.cos(a),
                                z + 0.15 * k,
                                1.1 * s,
                                3.7 * s,
                                0.96 * s,
                                a,
                            );
                        }
                    }
                }
                if (col === 0) robe(p, set, 5, mage, !mage && set === 0);
                if (col === 1) drape(p, set, 5, true, !mage && set === 0);
                if (col === 2) hairpin(p, set, 5, mage);
                if (col === 3) {
                    p.ball(f.deep, 0, -1, 0, 8, 4.8, 6.5);
                    p.ball(gold, 0, 0, 0, 8.4, 4.5, 6.7);
                    p.ball(f.main, 0, 1, 0, 8.2, 4.3, 6.5);
                    crest(-4, 2, 2, mage ? 0.87 : 1.1);
                    jewel(0.6, 0.6, 6.2, 2.6);
                }
                if (col === 4) {
                    p.ball(f.deep, 0, 0, 0, 10, 2.35, 7);
                    for (const y of [-1.6, 1.6])
                        p.ball(gold, 0, y, 0, 9.9, 0.55, 7.1);
                    for (const sign of [-1, 1]) {
                        const l = set === 1 ? 10 : set === 2 ? 7 : 5;
                        strand(
                            p,
                            sign === 1 ? f.light : f.main,
                            [
                                [0, 0, 6],
                                [sign * 4, -2, 7],
                                [sign * 6, -l, 8],
                            ],
                            1.8,
                            0.15,
                            0.44,
                        );
                        if (set === 1)
                            p.put(
                                new T.OctahedronGeometry(),
                                gold,
                                sign * 6,
                                -l,
                                8,
                                0.88,
                                1.45,
                                0.65,
                            );
                    }
                    jewel(0, 0, 7.4, 2.7);
                }
                if (col === 5) {
                    p.ball(f.deep, 0, -1, 0, 6.1, 4.2, 5.5);
                    p.ball(gold, 0, -1, 0, 6.55, 2.45, 5.9);
                    p.ball(f.main, 0, 0.45, 0, 6.5, 2.6, 5.9);
                    p.ball(f.light, 0, 1.85, 0, 6.36, 0.85, 5.75);
                    crest(-4, 1, 3, 0.89);
                    jewel(0, 0, 5.9, 1.85);
                }
                const geo = p.finish(),
                    mesh = new T.Mesh(geo, material);
                mesh.rotation.set(
                    col === 1 ? 0.1 : 0.22,
                    col === 1 ? 0.23 : col === 2 ? 0 : 0.41,
                    0,
                );
                const box = new T.Box3().setFromObject(mesh, true),
                    center = box.getCenter(new T.Vector3()),
                    span = box.getSize(new T.Vector3());
                mesh.position.sub(center);
                const zoom = Math.max(span.x, span.y) * 0.535;
                camera.left = camera.bottom = -zoom;
                camera.top = camera.right = zoom;
                camera.updateProjectionMatrix();
                scene.add(mesh);
                renderer.render(scene, camera);
                g.drawImage(
                    renderer.domElement,
                    col * tile,
                    row * tile,
                    tile,
                    tile,
                );
                scene.remove(mesh);
                geo.dispose();
            }
        renderer.dispose();
        return { png: c.toDataURL(), webp: c.toDataURL('image/webp', 0.85) };
    });
    if (!webp.startsWith('data:image/webp')) throw Error('需要 WebP 编码');
    const raw = Buffer.from(webp.split(',')[1], 'base64');
    writeFileSync(
        root + '/cloth_fit.png',
        Buffer.from(png.split(',')[1], 'base64'),
    );
    writeFileSync('client/mini/assets/cloth_fit.webp', raw);
    console.log('36 格服装贴图', raw.length);
} finally {
    await browser.close();
}
