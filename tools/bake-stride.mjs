// 原创双关节步态，离线正交渲染。运行时只读一张透明图集。
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { LEGS } from '../client/legCycle.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
    const page = await browser.newPage();
    const code = await build({
        stdin: { contents: "export * from 'three'", resolveDir: process.cwd() },
        bundle: true, write: false, globalName: 'T',
    });
    await page.addScriptTag({ content: code.outputFiles[0].text });
    const url = await page.evaluate(legs => {
        const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(384, 224);
        const camera = new T.OrthographicCamera(-192, 192, 36, -188, 1, 1000);
        camera.position.z = 500;
        const atlas = document.createElement('canvas');
        atlas.width = 1152;
        atlas.height = 448;
        const g = atlas.getContext('2d');
        const sphere = new T.SphereGeometry(1, 28, 20);
        const materials = new Map();
        for (let cell = 0; cell < 24; cell++) {
            const mage = cell >= 12;
            const scene = new T.Scene();
            const sun = new T.DirectionalLight(0xfff1d8, 2.15);
            sun.position.set(2, 4, 3);
            const edge = new T.DirectionalLight(0xffebcb, 1.6);
            edge.position.set(-3, 2, -3);
            scene.add(sun, edge, new T.HemisphereLight(0xfffaff, 0xc4a9d3, 1.65));
            function oval(parent, color, x, y, z, w, h, d, angle = 0) {
                if (!materials.has(color)) materials.set(color,
                    new T.MeshPhongMaterial({ color, shininess: 21, specular: 0x18151a }));
                const mesh = new T.Mesh(sphere, materials.get(color));
                mesh.position.set(x, -y, z);
                mesh.rotation.z = -angle;
                mesh.scale.set(w, h, d);
                parent.add(mesh);
            }
            for (const [i, l] of legs[cell % 12].entries()) {
                const z = i ? -32 : 32;
                const pant = i ? 0xb8a79e : 0xeaded0;
                const leather = i ? 0x594348 : mage ? 0x895844 : 0x69535a;
                const { hipX, kneeX, kneeY, ankleX, ankleY, roll } = l;
                function limb(x, y, u, v, r, color) {
                    oval(scene, color, (x+u)/2, (y+v)/2, z, r,
                        Math.hypot(u-x,v-y)/2 + 14, r, Math.atan2(x-u,v-y));
                }
                limb(hipX, 4, kneeX, kneeY, 30, pant);
                limb(kneeX, kneeY, ankleX, ankleY, 22, pant);
                const shoe = new T.Group();
                shoe.position.set(ankleX, -ankleY, z);
                shoe.rotation.z = -roll;
                scene.add(shoe);
                oval(shoe, leather, 0, -9, 0, 24, 32, 24);
                oval(shoe, mage ? 0xb78650 : 0x604851, 0,-24,0,25,7,25);
                oval(shoe, 0x392933, 9, 17, 0, 35, 9, 25);
                oval(shoe, 0xb08b68, 9, 20, 0, 34, 5, 24);
                oval(shoe, leather, 10, 8, 0, 35, 17, 26);
                if (mage) oval(shoe, 0xfbb950, 2,-13,23,5,5,3);
            }
            oval(scene, 0xd4c2b1, 0, 18, 29, 55, 28, 22);
            const hem = mage ? 0x79519b : 0x564958;
            for (const side of [-1, 1]) {
                oval(scene, mage ? 0xe5b35b : 0xe0d4c6,
                    side*33, 17, 58, 39, 19, 8, side*0.55);
                oval(scene, hem, side*33, 11, 60, 39, 20, 8, side*0.55);
            }
            renderer.render(scene, camera);
            g.drawImage(renderer.domElement, cell%6*192, Math.floor(cell/6)*112, 192, 112);
        }
        renderer.dispose();
        return atlas.toDataURL('image/webp', 0.94);
    }, LEGS);
    if (!url.startsWith('data:image/webp;')) throw Error('图集编码失败');
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    for (const folder of ['client/assets', 'client/mini/assets'])
        await writeFile(folder + '/run_legs.webp', bytes);
    console.log(bytes.length);
} finally {
    await browser.close();
}
