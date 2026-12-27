import * as T from 'three';
import { Parts } from './modelParts.ts';
import type { makeHero } from './models.ts';
import type { Battle } from '../shared/battle.ts';
import type { Career } from '../configs/skills.ts';

const GOLD = 0xffb52e;
const CREAM = 0xfff8d3;
const TEAL = 0x00baca;
const RED = 0xda3530;
const VIOLET = 0x8541ce;
const SIDES = [-1, 1];
const SATIN = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 32,
    specular: 0x444042,
});

function gem(
    p: Parts,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle = 0,
) {
    p.put(new T.OctahedronGeometry(), color, x, y, z, w, h, w, angle);
}

function emblem(job: Career) {
    const p = new Parts();
    for (const s of SIDES) {
        if (job === '血怒战士') {
            // 双层赤金护额与上挑的短角，露出马尾。
            p.ball(RED, s * 10, 7, 16, 11, 4.2, 3, s * 0.26, 0, s * 0.54);
            p.ball(GOLD, s * 17, 10, 10, 5.4, 5.4, 5.4);
            p.put(
                new T.ConeGeometry(1, 2, 10),
                CREAM,
                s * 21,
                16,
                10,
                4,
                8,
                4,
                -s * 0.38,
            );
            p.ball(RED, s * 17, 10, 14, 3, 3, 2);
        } else if (job === '御剑使') {
            for (let i = 0; i < 3; i++)
                p.ball(
                    i === 1 ? TEAL : CREAM,
                    s * (17 + i * 2),
                    12 - i * 3,
                    7 - i,
                    3.1,
                    11 - i,
                    3,
                    -s * (0.55 + i * 0.28),
                    -0.4,
                );
            p.ball(GOLD, s * 15, 6, 12, 4, 4, 4);
            gem(p, TEAL, s * 15, 6, 15, 3, 5);
        } else if (job === '元素术士') {
            gem(
                p,
                s < 0 ? 0x40cfff : 0xff6732,
                s * 16,
                9,
                10,
                5,
                12,
                -s * 0.35,
            );
            p.ball(GOLD, s * 16, 4, 10, 5, 2, 5);
            gem(p, CREAM, s * 22, 7, 7, 2.8, 7, -s * 0.65);
        } else {
            p.put(
                new T.ConeGeometry(1, 2, 12),
                VIOLET,
                s * 15,
                12,
                5,
                8,
                11,
                7,
                -s * 0.3,
            );
            p.put(
                new T.ConeGeometry(1, 2, 12),
                0xffa6a2,
                s * 15,
                12,
                8,
                5,
                8,
                5,
                -s * 0.3,
            );
            p.ball(GOLD, s * 19, 4, 10, 3.7, 3.7, 3.7);
        }
    }
    if (job === '血怒战士') {
        gem(p, GOLD, 0, 6, 21, 5, 7);
        gem(p, RED, 0, 6, 24, 3, 4);
    }
    return new T.Mesh(p.finish(), SATIN);
}

function weapon(job: Career) {
    const p = new Parts();
    if (job === '血怒战士') {
        gem(p, GOLD, 0, 22, 0, 6.8, 20);
        gem(p, RED, 0, 21, 0, 7, 16);
        for (const s of SIDES) p.ball(GOLD, s * 7, 7, 0, 5, 2, 2, s * 0.45);
        gem(p, CREAM, 0, 9, 3, 3, 5);
    } else if (job === '御剑使') {
        for (const s of SIDES) {
            p.ball(CREAM, s * 6, 9, 0, 2, 6, 2, -s * 0.72);
            p.ball(TEAL, s * 4, 8, 0, 1.5, 5, 1.5, -s * 0.48);
        }
        gem(p, TEAL, 0, 11, 2, 2, 6);
    } else if (job === '元素术士') {
        p.put(new T.TorusGeometry(9, 1.4, 6, 24), GOLD, 0, 26, 0, 1, 1, 1);
        for (const s of SIDES) gem(p, s > 0 ? RED : TEAL, s * 9, 26, 0, 3, 5);
    } else {
        for (const s of SIDES)
            p.ball(CREAM, s * 7, 25, 0, 2.6, 7, 2, -s * 0.76);
        p.ball(GOLD, 0, 16, 0, 3, 3, 3);
    }
    return new T.Mesh(p.finish(), SATIN);
}

// 装备覆盖相应部位。职业模型只创建一次，切换时只改变可见性。
export function careerDress(h: ReturnType<typeof makeHero>) {
    const cache = new Map<Career, { head: T.Mesh; hand: T.Mesh }>();
    let current: { head: T.Mesh; hand: T.Mesh } | undefined;
    return (b: Battle) => {
        if (current) current.head.visible = current.hand.visible = false;
        const job = b.job;
        if (job === '剑士' || job === '法师') return;
        current = cache.get(job);
        if (!current) {
            current = { head: emblem(job), hand: weapon(job) };
            cache.set(job, current);
            (b.isMage ? h.tail : h.head).add(current.head);
            h.pivot.add(current.hand);
        }
        current.head.visible = !b.inventory.worn[1];
        current.hand.visible = !b.inventory.worn[0];
    };
}

export function flyingSword() {
    const p = new Parts(true);
    gem(p, 0x91fffa, 0, 6, 0, 2.8, 13);
    gem(p, TEAL, 0, 6, 1, 1.7, 11);
    p.ball(GOLD, 0, -5, 0, 6, 1.6, 2);
    p.ball(0x145681, 0, -9, 0, 1.5, 5, 1.5);
    p.ball(GOLD, 0, -13, 0, 2, 2, 2);
    return new T.Mesh(p.finish(), SATIN);
}

export function starBeast() {
    const p = new Parts(true);
    p.ball(GOLD, 0, 0, 0, 12, 11, 10, 0, 0, 0, 20);
    p.ball(CREAM, 0, -1, 5, 10.5, 8.5, 6);
    for (const s of SIDES) {
        p.put(
            new T.ConeGeometry(1, 2, 10),
            VIOLET,
            s * 7,
            9,
            0,
            5,
            6,
            5,
            -s * 0.32,
        );
        p.ball(0x362056, s * 4, 0, 10.6, 1.5, 2.4, 1);
        p.ball(0xffffff, s * 4 - 0.3, 0.9, 11.4, 0.62, 0.62, 0.62);
        p.ball(0xff887e, s * 7, -2, 9.3, 1.7, 0.9, 1);
        p.ball(GOLD, s * 5, -8, 5, 3, 3, 3);
    }
    gem(p, VIOLET, 0, 5, 9, 1.6, 2.5);
    p.ball(0x71374f, 0, -2, 11, 1.1, 0.8, 0.7);
    const body = new T.Mesh(p.finish(), SATIN);
    for (const s of SIDES) {
        const w = new Parts(true);
        for (let i = 0; i < 3; i++)
            w.ball(
                i === 1 ? 0xffde8a : CREAM,
                s * (5 - i),
                4 - 3 * i,
                0,
                7 - i,
                2.6,
                2,
                s * 0.6,
            );
        const wing = new T.Mesh(w.finish(), SATIN);
        wing.position.set(s * 9, 0, -2);
        body.add(wing);
    }
    return body;
}
