import { hitHud } from '../client/mini/hud.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    actorFrame,
    anchors,
    drawActor,
    hurtAge,
    DOWN,
    HURT,
    IDLE,
} from '../client/mini/heroPose.ts';
import { Battle } from '../shared/battle.ts';

test('两职业十一格的八槽坐标全部在格内，图集取样无越界', () => {
    const images = {
        hero_states: { width: 768, height: 512 },
        mage: { width: 1024, height: 512 },
        hero_moves: { width: 1024, height: 512 },
    };
    const cells = new Set();
    for (const mage of [false, true]) {
        for (let frame = 0; frame <= DOWN; frame++) {
            const pose = anchors(mage, frame);
            assert.equal(pose.length, 20);
            assert.ok(pose.every((n) => n >= 0 && n < 444));
            drawActor(
                {
                    drawImage(img, x, y, w, h) {
                        assert.ok(
                            x >= 0 &&
                                y >= 0 &&
                                x + w <= img.width &&
                                y + h <= img.height,
                        );
                        assert.equal(w, h);
                        const id = Object.keys(images).find(
                            (k) => images[k] === img,
                        );
                        cells.add([id, x, y].join());
                    },
                },
                images,
                mage,
                frame,
            );
        }
    }
    assert.equal(cells.size, 22);
});
test('倒地优先，受击不吞出招，结束后按移动状态恢复', () => {
    const b = new Battle();
    b.started = true;
    b.takeHit(10);
    assert.equal(hurtAge(b), 0);
    assert.equal(
        actorFrame(false, false, undefined, true, 50, hurtAge(b)),
        HURT,
    );
    assert.equal(actorFrame(false, true, undefined, true, 50, 0), 4);
    assert.equal(actorFrame(false, false, 40, true, 50, 0), 6);
    assert.equal(actorFrame(true, true, 40, true, 50, 0), DOWN);
    b.advanceActor(150, { x: 0, y: 0 });
    assert.equal(hurtAge(b), Infinity);
    assert.equal(
        actorFrame(false, false, undefined, false, 150, hurtAge(b)),
        IDLE,
    );
    assert.equal(actorFrame(false, false, undefined, true, 150, hurtAge(b)), 1);
});

test('倒地后旧触点不再复活，救援窗口内不下发复活', () => {
    const b = new Battle();
    b.hp = 0;
    const state = { paused: false, online: '房间' };
    assert.equal(hitHud(195, 412, b, state), null);
    assert.equal(hitHud(195, 577, b, state), 'revive');
    b.downMs = 4000;
    assert.equal(hitHud(195, 577, b, state), null);
});
