import { Battle } from '../shared/battle.ts';
import { MINI } from '../configs/mini.ts';
import { drawField } from './mini/field.ts';
import { beat, view, remains } from './actionPolish.ts';
import { gait } from './motion.ts';
import type { Peer } from './partyView.ts';

declare const media: Record<string,string>;
const g = document.querySelector('canvas')!.getContext('2d')!;
const nav = document.querySelector('nav')!;
const status = document.querySelector('output')!;
const rounds = document.querySelector('select')!;
const images: Record<string, HTMLImageElement> = {};
const sounds = { hit: new Audio(media.hit), heavy: new Audio(media.heavy) };
const jobs = ['血怒战士','御剑使','元素术士','星界召唤师'] as const;
const kinds = ['jelly','sprinter','shell','spark','ram','guard','king','elder','queen'] as const;
let job = 0, dir = 1, frame = 0, cue = '';
const flags = new Set<string>();
const on = (key: string) => flags.has(key);
function create() {
    const battle = Battle.practice(job < 2 ? '剑士' : '法师', 2);
    battle.job = jobs[job];
    battle.started = true;
    battle.enemies = [1,2].map(id => ({ ...battle.enemies[0], id, hp: 999999, max: 999999,
        kind:'jelly', boss:false, elite:false }));
    beat.last = beat.shake = -Infinity;
    frame = 0;
    return battle;
}
let b = create();
function step() {
    frame++;
    if (Math.abs(b.player.x - 195) > 100) dir = b.player.x > 195 ? -1 : 1;
    b.advanceActor(1000 / 60, { x:on('待机') ? 0 : dir, y:0 });
    gait(b);
    const [front, back] = b.enemies;
    const free = on('待机') || on('只跑步');
    front.x = b.player.x + b.facing * (on('背射') || free ? 480 : 77);
    back.x = b.player.x - b.facing * (free ? 480 : 72);
    front.y = back.y = b.player.y;
    for (const e of b.enemies) e.flash = Math.max(0, e.flash - 1000 / 60);
    b.act();
    cue = beat.update(b);
    if (cue && on('声音')) {
        const sound = sounds[cue as keyof typeof sounds];
        sound.currentTime = 0;
        void sound.play().catch(() => status.value = '声音不可用');
    }
}
function render() {
    const round = rounds.selectedIndex + 1;
    view.reduced = on('减动');
    view.clean = on('关特效');
    const p = b.player;
    const peers: Peer[] = on('队友') ? [1,2,3].map(seat => ({seat, hp:10, maxHealth:10,
        player:{x:p.x + (seat - 2) * 97,y:p.y + 76},level:1,job:jobs[seat],facing:-1,
        moving:true,downMs:0,rescueMs:0})) : [];
    const original = b.enemies;
    if (b.effects.some(f=>remains.has(f))) b.enemies = original.slice(1);
    if (on('密集预警')) {
        b.enemies = original.concat(Array.from({length:27}, (_,i) => ({
            ...original[0], id:i+3, kind:kinds[i%9], flash:0,
            x:p.x + (i%9-4)*50, y:p.y + [-105,105,-166][Math.floor(i/9)],
            warning:i ? undefined : { ...p, type:'slam' as const, left:450,total:900,radius:58 }
        })));
    }
    const atlas = on('旧图集') ? Object.fromEntries(Object.entries(images).filter(([k]) => k !== 'run_legs')) : images;
    const gear = b.inventory;
    if (on('八槽')) b.inventory = { ...gear, worn:[1,2,3,4,5,6,7,8],
        items:Array.from({length:8},(_,slot) => ({id:slot+1,slot,set:1,quality:4,level:1,
            plus:0,fail:0,affix:'hp',amount:1,enchant:null})) };
    try {
        for (let side = 0; side < 2; side++) {
            view.round = round - 1 + side;
            const s = on('近景') ? 4 : 2;
            g.save();
            g.beginPath();
            g.rect(side*720,0,720,640);
            g.clip();
            g.setTransform(s,0,0,s,360+720*side-195*s,320-327*s);
            drawField(g,b,atlas,b.timer,peers.length ? peers : undefined);
            g.restore();
        }
    } finally {
        b.enemies = original;
        b.inventory = gear;
    }
    g.fillStyle = '#fff6d8';
    g.fillRect(718,0,4,640);
    const arc = b.effects.find(f => f.kind === 'star' || (f.kind === 'arc' && f.stage));
    status.value = jobs[job] + (b.facing > 0 ? ' → ' : ' ← ') + '第 ' + frame + ' 帧　' +
        (b.pending ? '蓄力' : arc ? (arc.stage ?? '星弹') + ' · +' + Math.round(arc.time) + ' ms' : '自由') +
        (cue ? '　命中 / ' + (cue === 'heavy' ? '重音' : '轻音') : '');
}
async function start() {
    await Promise.all(MINI.assets.map(async key => {
        const img = new Image();
        img.src = media[key];
        await img.decode();
        images[key] = img;
    }));
    for (const name of ['一 · 接触','二 · 步态','三 · 群怪','四 · 惯性','五 · 职业'])
        rounds.add(new Option(name));
    rounds.onchange = render;
    for (const key of ['切职业','暂停','下一帧','半速','近景','转向','背射','待机','只跑步','密集预警','队友','八槽','旧图集','减动','关特效','声音','退场','换怪']) {
        const button = document.createElement('button');
        button.textContent = key;
        button.onclick = () => {
            if (key === '退场') {
                const e = b.enemies[0];
                if (e) {
                    b.effects.push({ x:e.x,y:e.y,time:0,kind:'burst',angle:dir>0?0:Math.PI,amount:1 });
                    remains.set(b.effects.at(-1)!,{ ...e, hp:e.max, flash:0 });
                }
            } else if (key === '换怪') {
                for (const e of b.enemies) e.kind = kinds[(kinds.indexOf(e.kind)+1)%kinds.length];
            } else if (key === '切职业') {
                job = (job+1)%4;
                b = create();
                step();
            } else if (key === '转向') {
                dir *= -1;
                step();
            } else if (key === '下一帧') {
                flags.add('暂停');
                step();
            } else if (on(key)) flags.delete(key);
            else flags.add(key);
            for (const el of nav.querySelectorAll('button')) el.classList.toggle('active',on(el.textContent!));
            render();
        };
        nav.append(button);
    }
    let last = performance.now(), debt = 0;
    function tick(now: number) {
        if (!on('暂停')) {
            debt += Math.min(80,now-last)*(on('半速') ? 0.5 : 1);
            while (debt >= 1000/60) {
                step();
                debt -= 1000/60;
            }
            render();
        }
        last = now;
        requestAnimationFrame(tick);
    }
    step();
    render();
    requestAnimationFrame(tick);
}
void start().catch(error => { status.value = String(error); console.error(error); });
