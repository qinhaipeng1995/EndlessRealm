import * as T from 'three';
import { Parts } from './modelParts.ts';

// 软糖外缘、腹部透光与高光都烘焙到同一网格，避免逐只透明排序。
export function candyJelly(hurt: boolean) {
    const p = new Parts();
    p.ball(0xffb441, 0, 16, 0, 19, 17, 17, 0, 0, 0, 32);
    const skin = p.pieces[0];
    const colors = skin.attributes.color,
        pos = skin.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const y = (pos.getY(i) - 16) / 17;
        const rim = Math.max(0, -y);
        colors.setXYZ(
            i,
            1,
            0.31 + 0.43 * rim + 0.09 * y * y,
            0.075 + 0.16 * rim + 0.09 * Math.max(0, y),
        );
        const w = 1 - y * 0.14;
        pos.setXYZ(
            i,
            pos.getX(i) * w,
            Math.max(1, pos.getY(i)),
            pos.getZ(i) * w,
        );
    }
    skin.computeVertexNormals();
    for (const s of [-1, 1]) {
        p.ball(0xffab47, s * 18, 10, 4, 4.5, 4.8, 4.2);
        p.ball(0xc266ea, s * 10, 30, 0, 4.1, 6.2, 4, s * 0.39);
        p.ball(0xf5befb, s * 10 - 1, 33, 2, 1, 1.4, 0.9);
        if (hurt) {
            for (const k of [-1, 1])
                p.ball(
                    0x53243b,
                    s * 6.4,
                    17 + k * 1.2,
                    16.5,
                    2.45,
                    0.8,
                    0.75,
                    k * s * 0.57,
                );
        } else {
            p.ball(0x422030, s * 6.4, 17, 16.2, 1.85, 2.65, 1.15);
            p.ball(0xfffdf2, s * 6.4 - 0.55, 18.15, 17.2, 0.65, 0.78, 0.5);
        }
        p.ball(0xff6482, s * 10.2, 13.4, 14.6, 2.6, 1.75, 1.1, 0, 0, s * 0.46);
    }
    const smile = new T.Shape();
    smile.moveTo(-3.2, 1.6);
    smile.quadraticCurveTo(0, hurt ? 4 : 0.6, 3.2, 1.6);
    smile.bezierCurveTo(3, -4.3, -3, -4.3, -3.2, 1.6);
    p.put(new T.ShapeGeometry(smile), 0x581f2d, 0, 14, 17.8, 1, 1, 1);
    p.ball(0xff7794, 0, 12.65, 17.9, 1.8, 0.82, 0.25);
    p.ball(0xfff6da, 5.3, 27.9, 10.6, 2.15, 1.15, 1.9, -0.3, -0.6);
    return p;
}

export function jellyResponse(flash: number) {
    if (flash <= 0) return 0;
    const t = Math.max(0, Math.min(1, 1 - flash / 165));
    return Math.sin(t * Math.PI * 2) * (1 - t);
}
