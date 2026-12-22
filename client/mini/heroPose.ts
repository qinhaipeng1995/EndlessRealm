import { clipCape } from '../cape.ts';
import { SWORD, WIZARD } from '../wearPoses.ts';
import type { Battle } from '../../shared/battle.ts';

// 0～7 是原动作，8～10 在独立的三列双职业状态图集。
export const IDLE = 8,
    HURT = 9,
    DOWN = 10;
// 图集原格 512，转成穿戴共用的 444 坐标。槽位顺序见 wearPoses。
const STATES = [
    [
        401, 255, 484, 175, 264, 99, 234, 289, 312, 318, 214, 430, 345, 428,
        304, 274, 200, 338, 209, 315,
    ],
    [
        367, 236, 475, 162, 175, 87, 215, 279, 308, 285, 222, 430, 381, 384,
        251, 255, 168, 326, 192, 309,
    ],
    [
        354, 410, 468, 466, 290, 151, 230, 351, 199, 371, 124, 436, 307, 427,
        282, 342, 241, 467, 232, 446,
    ],
    [
        411, 209, 437, 177, 248, 78, 254, 295, 336, 315, 213, 430, 346, 437,
        325, 266, 222, 336, 231, 312,
    ],
    [
        390, 208, 426, 176, 149, 71, 234, 264, 320, 271, 224, 431, 370, 373,
        297, 229, 176, 283, 198, 278,
    ],
    [
        349, 406, 420, 443, 293, 133, 218, 375, 220, 392, 115, 454, 321, 435,
        280, 343, 241, 474, 229, 458,
    ],
].map((row) => row.map((n) => (n * 444) / 512));

export function anchors(mage: boolean, frame: number) {
    if (frame >= IDLE) return STATES[(mage ? 3 : 0) + frame - IDLE];
    return mage ? WIZARD[frame] : SWORD[frame + 1];
}
export function actorFrame(
    down: boolean,
    ready: boolean,
    swingMs: number | undefined,
    moving: boolean,
    time: number,
    hurtMs = Infinity,
) {
    if (down) return DOWN;
    if (swingMs !== undefined && swingMs < 260)
        return swingMs < 85 ? 6 : swingMs < 175 ? 5 : 7;
    if (ready) return 4;
    if (hurtMs < 150) return HURT;
    return moving ? Math.floor(time / 86) % 4 : IDLE;
}
export function hurtAge(b: Battle) {
    for (let i = b.effects.length - 1; i >= 0; i--) {
        const f = b.effects[i];
        if (f.kind === 'hurt' && f.time < 150) return f.time;
    }
    return Infinity;
}
export function drawActor(
    g: CanvasRenderingContext2D,
    images: Record<string, HTMLImageElement>,
    mage: boolean,
    frame: number,
    cape = false,
) {
    const state = frame >= IDLE;
    const img = state
        ? images.hero_states
        : mage
          ? images.mage
          : images.hero_moves;
    const w = img.width / (state ? 3 : 4),
        h = img.height / 2;
    const col = state ? frame - IDLE : frame % 4;
    const row = state ? Number(mage) : Math.floor(frame / 4);
    if (cape) {
        g.save();
        clipCape(g, mage, frame);
    }
    g.drawImage(img, col * w, row * h, w, h, 0, 0, 444, 444);
    if (cape) g.restore();
}
