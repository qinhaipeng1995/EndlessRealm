import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 将每组刚性零件烘焙为一个带顶点色的网格，只保留需要独立运动的关节。
export class Parts {
    readonly compact: boolean;
    constructor(compact = false) {
        this.compact = compact;
    }
    pieces: T.BufferGeometry[] = [];
    ball(
        color: number,
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        rz = 0,
        rx = 0,
        ry = 0,
        detail = 12,
    ) {
        // 小怪的眼睛、斑点和装饰通常仅占数个屏幕像素。
        if (this.compact && detail <= 12) {
            const extent = Math.max(w, h, d);
            detail = Math.min(
                detail,
                extent <= 2 ? 6 : extent <= 5 ? 8 : extent <= 9 ? 10 : 12,
            );
        }
        const geo = new T.SphereGeometry(
            1,
            detail,
            Math.max(this.compact ? 4 : 6, (detail * 0.7) | 0),
        );
        this.put(geo, color, x, y, z, w, h, d, rz, rx, ry);
    }
    put(
        geo: T.BufferGeometry,
        color: number,
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        rz = 0,
        rx = 0,
        ry = 0,
    ) {
        geo.scale(w, h, d)
            .rotateZ(rz)
            .rotateX(rx)
            .rotateY(ry)
            .translate(x, y, z);
        const rgb = new T.Color(color);
        const colors = new Float32Array(geo.attributes.position.count * 3);
        for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
        geo.setAttribute('color', new T.BufferAttribute(colors, 3));
        if (!geo.index)
            geo.setIndex(
                Array.from(
                    { length: geo.attributes.position.count },
                    (_, i) => i,
                ),
            );
        this.pieces.push(geo);
    }
    finish() {
        const geo = mergeGeometries(this.pieces);
        this.pieces.forEach((g) => g.dispose());
        return geo;
    }
}
