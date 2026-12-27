import type { Parts } from './modelParts.ts';
import { strand } from './tailoring.ts';

// 眼部各层沿脸部椭球弯曲。
function surface(x: number, y: number) {
    return (
        3 +
        16 * Math.sqrt(Math.max(0, 1 - (x / 18.5) ** 2 - ((y + 2) / 16.7) ** 2))
    );
}

export function portraitFace(head: Parts, eyes: Parts, mage: boolean) {
    head.ball(0xffc599, 0, -2, 3, 18.5, 16.7, 16, 0, 0, 0, 44);
    const { position, color } = head.pieces.at(-1)!.attributes;
    for (let i = 0; i < position.count; i++) {
        if (position.getZ(i) < 6) continue;
        const dx = (Math.abs(position.getX(i)) - 11) / 4.1;
        const dy = (position.getY(i) + 8.4) / 2.6;
        const rose = Math.exp(-dx * dx - dy * dy);
        color.setY(i, color.getY(i) * (1 - 0.69 * rose));
        color.setZ(i, color.getZ(i) * (1 - 0.32 * rose));
    }
    for (const s of [-1, 1]) {
        const x = 7.5 * s;
        const ink = mage ? 0x201b43 : 0x301b27;
        eyes.ball(0xfff6ec, x, -4, 0, 4.05, 4.55, 0.22);
        eyes.ball(ink, x, -3.72, 0.19, 3.46, 4.43, 0.3);
        eyes.ball(mage ? 0x149abe : 0xa4512e, x, -5.12, 0.36, 2.78, 2.7, 0.24);
        eyes.ball(ink, x, -3.61, 0.52, 2.35, 3.04, 0.18);
        eyes.ball(0xffffff, x - 1.16, -2.38, 0.7, 1.02, 1.03, 0.18);
        eyes.ball(0xfff8df, x + 1.36, -5.92, 0.65, 0.44, 0.48, 0.15);
        strand(
            eyes,
            ink,
            [
                [s * 3.85, -2.7, 0.3],
                [x, 0.32, 0.32],
                [s * 10.7, -0.87, 0.32],
                [s * 12.3, -2.4, 0.22],
            ],
            0.57,
            0.04,
            0.5,
        );
        strand(
            head,
            ink,
            [
                [s * 3.1, 1.8, surface(3.1, 1.8)],
                [x, mage ? 3.3 : 3.8, surface(x, mage ? 3.3 : 3.8)],
                [s * 11.9, 2.65, surface(11.9, 2.65)],
            ],
            0.88,
            0.12,
        );
    }
    for (const piece of eyes.pieces) {
        const pos = piece.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i),
                y = -4 + (pos.getY(i) + 4) * 0.91;
            pos.setXYZ(i, x, y, pos.getZ(i) + surface(x, y));
        }
        piece.computeVertexNormals();
    }
}

// 闭眼时只留弧形眼线。预烘焙两套顶点，睁眼待机期间不上传缓冲区。
export function prepareBlink(geometry: import('three').BufferGeometry) {
    const { position, color } = geometry.attributes;
    const open = position.array.slice();
    const closed = open.slice();
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i);
        const y = position.getY(i);
        const lid = color.getX(i) < 0.04 && color.getZ(i) < 0.08;
        const arc = -0.45 + 0.05 * (Math.abs(x) - 7.5) ** 2;
        closed[i * 3 + 1] = arc + y * 0.114;
        const depth = position.getZ(i) - surface(x, y - 4);
        closed[i * 3 + 2] =
            surface(x, arc - 4) + (lid ? 0.2 + depth * 0.3 : -0.55);
    }
    let previous = 0;
    return (amount: number) => {
        if (previous === amount) return;
        previous = amount;
        for (let i = 0; i < open.length; i++) {
            position.array[i] = open[i] + amount * (closed[i] - open[i]);
        }
        position.needsUpdate = true;
    };
}

export function portraitHair(head: Parts, pony: Parts, mage: boolean) {
    const shade = mage ? 0x2b2147 : 0x302534;
    const light = mage ? 0x654693 : 0x674a52;
    // 发梢向外翻出，侧转时仍能看见内层鬓发。
    for (const s of [-1, 1]) {
        strand(
            head,
            shade,
            [
                [s * 13, 11, 10],
                [s * 16, 5, 12],
                [s * 16.4, -1, 11],
                [s * 18.7, -4, 9],
            ],
            2.65,
            0.04,
        );
    }
    strand(
        head,
        shade,
        [
            [7, 12, 11],
            [0, 10, 17],
            [-7, 5, 17],
            [-14, 2, 14],
            [-20, 4, 10],
        ],
        2.36,
        0.04,
    );
    strand(
        head,
        light,
        [
            [5, 15, 13],
            [0, 14, 18.4],
            [-6, 10, 19],
            [-12, 6.8, 18],
        ],
        0.72,
        0.03,
    );
    strand(
        head,
        light,
        [
            [8, 15, 12],
            [13, 11, 16],
            [17, 6, 14],
            [21, 5, 10],
        ],
        0.91,
        0.03,
    );
    if (mage) {
        // 帽檐中心在头部上方 12，给帽子摆动留出余量，避免发梢穿过帽带。
        for (const piece of head.pieces) {
            const pos = piece.attributes.position;
            let changed = false;
            for (let i = 0; i < pos.count; i++) {
                const y = pos.getY(i);
                if (y <= 8) continue;
                pos.setY(i, 8 + 3 * Math.tanh((y - 8) / 3));
                changed = true;
            }
            if (changed) piece.computeVertexNormals();
        }
        return;
    }
    strand(
        pony,
        shade,
        [
            [0, 2, 0],
            [9, 9, -4],
            [17, 6, -8],
            [25, -4, -11],
            [33, -2, -12],
        ],
        3.7,
        0.08,
    );
    strand(
        pony,
        light,
        [
            [0, 1, 2],
            [7, 7, 1.6],
            [16, 5, -3],
            [25, -4, -8],
        ],
        1.13,
        0.07,
    );
    strand(
        pony,
        shade,
        [
            [2, -2, 1],
            [10, -8, -5],
            [19, -17, -9],
            [27, -16, -13],
        ],
        2.48,
        0.04,
    );
}
