import * as T from 'three';
import type { Parts } from './modelParts.ts';

// 零件合并前记录反光类型，避免为每条滚边增加绘制调用。
const GOLD = new Set([0xe9b665, 0xe7ae5d, 0xffb23c, 0xffc04a, 0xffe0a1]);
const GLASS = new Set([
    0x99ecff, 0xe3bcff, 0x92ffd4, 0x38bbff, 0xa970fa, 0x31ce98, 0xaff3ff,
    0x4ec4ff, 0x5acaff, 0x32db9e, 0x24bde9, 0xb662ff,
]);

type Zone = 'head' | 'body' | 'leg' | 'other';
export function finishHero(p: Parts, zone: Zone = 'other') {
    const tint = new T.Color();
    for (const piece of p.pieces) {
        const { color, position, normal } = piece.attributes;
        const hex = tint.fromBufferAttribute(color, 0).getHex();
        const spec = GOLD.has(hex) ? 1 : GLASS.has(hex) ? 2 : 0;
        piece.setAttribute(
            'finish',
            new T.Uint8BufferAttribute(
                new Uint8Array(color.count).fill(spec),
                1,
            ),
        );
        // 烘焙下巴、腰封和裤脚下的遮蔽，离屏画布也能保留明暗。
        if (zone === 'other') continue;
        for (let i = 0; i < position.count; i++) {
            const y = position.getY(i);
            let ao = 1;
            if (zone === 'body') {
                ao -= 0.36 * T.MathUtils.smoothstep(y, 3, 10);
                ao -=
                    0.24 * (1 - T.MathUtils.smoothstep(Math.abs(y + 4), 0, 4));
            } else if (zone === 'leg') {
                ao -= 0.38 * T.MathUtils.smoothstep(y, -10, -1);
                ao -= 0.18 * (1 - T.MathUtils.smoothstep(y, -18, -14));
            } else if (hex === 0xffc599) {
                ao -= 0.29 * T.MathUtils.smoothstep(y, 0, 7);
                ao -= 0.14 * Math.abs(normal.getX(i));
            }
            color.setXYZ(
                i,
                color.getX(i) * ao,
                color.getY(i) * ao,
                color.getZ(i) * ao,
            );
        }
    }
    return p.finish();
}

export function heroMaterial(shininess: number, specular: number) {
    const material = new T.MeshPhongMaterial({
        vertexColors: true,
        shininess,
        specular,
    });
    material.onBeforeCompile = (program) => {
        program.vertexShader =
            'attribute float finish; varying float vFinish;\n' +
            program.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nvFinish=finish;',
            );
        program.fragmentShader =
            'varying float vFinish;\n' +
            program.fragmentShader
                .replace(
                    '#include <lights_phong_fragment>',
                    `#include <lights_phong_fragment>
                float metal = step(0.5,vFinish);
                float glass = step(1.5,vFinish);
                material.specularShininess=mix(shininess,46.0,metal);
                material.specularColor=mix(specular,mix(vec3(0.32,0.21,0.085),vec3(0.21,0.28,0.34),glass),metal);`,
                )
                .replace(
                    '#include <opaque_fragment>',
                    `
                float edge=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
                outgoingLight += edge*edge*(0.022+metal*0.10)*vec3(1.0,0.89,0.83);
                outgoingLight += glass*diffuseColor.rgb*0.19;
                vec3 peak=max(outgoingLight-0.72,vec3(0.0));
                outgoingLight -= metal*peak*peak/(peak+0.31);
                #include <opaque_fragment>`,
                );
    };
    return material;
}

// 两个相差四分之一周期的相对形变合成行进波。所有刺绣和滚边使用同一空间函数。
export function prepareDrape(mesh: T.Mesh) {
    const geo = mesh.geometry;
    if (!geo.morphAttributes.position) {
        const { position, normal } = geo.attributes;
        geo.morphTargetsRelative = true;
        geo.morphAttributes.position = [];
        geo.morphAttributes.normal = [];
        for (const phase of [0, Math.PI / 2]) {
            const delta = new T.BufferAttribute(
                new Float32Array(position.count * 3),
                3,
            );
            const tilt = new T.BufferAttribute(
                new Float32Array(position.count * 3),
                3,
            );
            for (let i = 0; i < position.count; i++) {
                const x = position.getX(i),
                    z = position.getZ(i);
                const d = Math.hypot(x, z);
                if (d <= 6) continue;
                const w = Math.min(1, (d - 6) / 30);
                const a = phase - d * 0.17;
                const s = Math.sin(a),
                    c = Math.cos(a);
                delta.setXYZ(i, 0, 2.7 * w * w * s, 1.55 * w * w * c);
                // 用位移梯度修正法线，使高光随波峰移动。
                const k = d < 36 ? w / 15 : 0;
                const slope =
                    2.7 * (k * s - 0.17 * w * w * c) * normal.getY(i) +
                    1.55 * (k * c + 0.17 * w * w * s) * normal.getZ(i);
                tilt.setXYZ(i, (-slope * x) / d, 0, (-slope * z) / d);
            }
            geo.morphAttributes.position.push(delta);
            geo.morphAttributes.normal.push(tilt);
        }
    }
    mesh.updateMorphTargets();
}
