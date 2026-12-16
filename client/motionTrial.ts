import { Battle } from '../shared/battle.ts';
import { drawField } from './mini/field.ts';
import { MINI } from '../configs/mini.ts';

declare const textures: Record<string, string>;
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const images: Record<string, HTMLImageElement> = {};
const status = document.querySelector('output')!;
const input = { x: 1, y: 0 };
let mage = false, rear = false, slow = false, paused = false;
let close = false;
let resting = false, jogging = false;
const still = { x: 0, y: 0 };

function create() {
    const b = Battle.practice(mage ? '法师' : '剑士', 2);
    b.started = true;
    b.enemies = [1, 2].map(id => ({
        ...b.enemies[0], id, hp: 999999, max: 999999, kind: 'jelly',
        boss: false, elite: false,
    }));
    return b;
}

let b = create();
function step() {
    // 两只陪练跟随玩家。每次普攻仍由战斗模块选敌和结算。
    if (Math.abs(b.player.x - 195) > 95) input.x = b.player.x > 195 ? -1 : 1;
    b.advanceActor(1000 / 60, resting ? still : input);
    const [front, back] = b.enemies;
    front.x = b.player.x + b.facing * (rear || resting || jogging ? 390 : 90);
    back.x = b.player.x - b.facing * (resting || jogging ? 390 : 62);
    front.y = back.y = b.player.y;
    b.act();
}

function render() {
    const scale = close ? 4 : 2;
    g.setTransform(scale, 0, 0, scale, 390 - 195 * scale, 280 - (close ? 326 : 345) * scale);
    drawField(g, b, images, b.timer);
    const action = b.pending ? '蓄力' : b.effects.some(
        f => (f.kind === 'arc' || f.kind === 'star') && f.time < 240,
    ) ? '出招' : resting ? '待机' : '跑动';
    const label = (b.facing > 0 ? '向右 →' : '← 向左') + '　' + action;
    if (status.value !== label) status.value = label;
}

async function start() {
    await Promise.all(MINI.assets.map(async name => {
        const img = new Image();
        img.src = textures[name];
        await img.decode();
        images[name] = img;
    }));
    for (const button of document.querySelectorAll('button')) {
        button.onclick = () => {
            switch (button.id) {
                case 'rest':
                case 'run':
                    resting = button.id === 'rest' && !resting;
                    jogging = button.id === 'run' && !jogging;
                    document.querySelector('#rest')!.textContent = resting ? '恢复走攻' : '待机';
                    document.querySelector('#run')!.textContent = jogging ? '恢复走攻' : '只跑步';
                    step();
                    break;
                case 'hit':
                    b.effects.push({ ...b.player, kind: 'hurt', amount: 1, time: 0, angle: 0 });
                    break;
                case 'zoom':
                    close = !close;
                    button.textContent = close ? '看全景' : '看近景';
                    break;
                case 'job':
                    mage = !mage;
                    button.textContent = mage ? '法师' : '剑士';
                    b = create();
                    step();
                    break;
                case 'rear':
                    rear = !rear;
                    button.textContent = rear ? '仅身后' : '前后夹击';
                    break;
                case 'speed':
                    slow = !slow;
                    button.textContent = slow ? '慢放 ×0.35' : '正常速度';
                    break;
                case 'pause':
                    paused = !paused;
                    button.textContent = paused ? '继续' : '暂停';
                    break;
                case 'next':
                    paused = true;
                    document.querySelector('#pause')!.textContent = '继续';
                    step();
                    break;
                case 'turn':
                    input.x *= -1;
                    step();
                    break;
            }
            render();
        };
    }
    let last = performance.now(), debt = 0;
    function frame(now: number) {
        if (!paused) {
            debt += Math.min(now - last, 80) * (slow ? 0.35 : 1);
            while (debt >= MINI.frameMs) {
                debt -= MINI.frameMs;
                step();
            }
            render();
        }
        last = now;
        requestAnimationFrame(frame);
    }
    step();
    requestAnimationFrame(frame);
}
void start().catch(() => { status.value = '加载失败，请重新打开'; });
