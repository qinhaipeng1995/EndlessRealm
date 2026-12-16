import { Battle } from '../shared/battle.ts';
import { SKILLS, type Career } from '../configs/skills.ts';
import { drawField } from './mini/field.ts';
import { createMixer } from './sfxMixer.ts';

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!;
const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const meter = document.querySelector('output')!;
const volume = document.querySelector('input')!;
const data: { images: Record<string, string>; sounds: Record<string, string[]>; catalog: [string,string,number][] } =
    JSON.parse(document.querySelector('#data')!.textContent!);
const images: Record<string, HTMLImageElement> = {};
const sounds: Record<string, AudioBuffer[]> = {};
const voices = new Set<AudioBufferSourceNode>();
const counts: Record<string, number> = {};
const jobs = Object.keys(SKILLS.branches) as Career[];
const family: Record<Career, string> = {
    血怒战士: 'rage', 御剑使: 'blade', 元素术士: 'orb', 星界召唤师: 'pet',
};
let audio: AudioContext, master: GainNode, b: Battle;
let playing = false, fresh = true, dense = false;
let job = jobs[0], id = 10, last = 0, debt = 0, nextHit = 0, nextKill = 0;
const third = data.catalog.length > 0;
const fourth = Boolean(data.sounds.bgfield);
let mixer: ReturnType<typeof createMixer> | undefined;
let inBag = false;
function syncScene() {
    mixer?.change(!fresh || document.hidden ? '' : inBag ? 'bgcamp' : !playing ? '' : bossTime >= 0 ? 'bgboss' : 'bgfield');
}
const cue = document.querySelector<HTMLElement>('#cue');
let nextSkill = 0, quietUntil = 0, lootIndex = 0, bossTime = -1;
function announce(key: string, duration = 500) {
    if (!cue) return;
    cue.textContent = data.catalog.find(row => row[0] === key)?.[1] ?? '';
    quietUntil = b.timer + duration;
    if (fresh) play(key);
}
const stop = () => {
    for (const v of voices) v.stop();
    voices.clear();
};
function play(key: string, gain = 1) {
    const [name, selection] = key.split('#');
    const list = sounds[name];
    const source = audio.createBufferSource();
    const amp = audio.createGain();
    const index = counts[key] ?? 0;
    counts[key] = index + 1;
    source.buffer = list[selection === undefined ? index % list.length : Number(selection)];
    amp.gain.value = gain * (fresh && b.timer < quietUntil && !data.catalog.some(row => row[0] === key) ? .32 : 1);
    source.connect(amp).connect(mixer?.effects ?? master);
    voices.add(source);
    source.onended = () => voices.delete(source);
    source.start();
}
function choose(next: Career) {
    stop();
    job = next;
    b = new Battle(job === '血怒战士' || job === '御剑使' ? '剑士' : '法师', 2026);
    b.level = 30;
    b.promote(job);
    b.started = true;
    b.ranks = [job === '血怒战士' ? 2 : 0, job === '元素术士' ? 2 : 0, 5];
    b.frost = job === '元素术士' ? 2 : 0;
    if (third) {
        b.energy = 100;
        b.hp = b.maxHealth - 28;
        if (job === '御剑使') b.extras[0] = 2;
        if (cue) cue.textContent = '';
        nextSkill = quietUntil = 0;
        bossTime = -1;
        button('awake').disabled = false;
        button('leader').disabled = false;
    }
    b.enemies = [];
    id = 10;
    debt = nextHit = nextKill = 0;
    for (const el of document.querySelectorAll('nav button'))
        el.setAttribute('aria-pressed', String(el.textContent === job));
    spawn();
    paint();
    syncScene();
}
function spawn() {
    while (b.enemies.length < (dense ? 38 : 15)) {
        const angle = id * 2.4;
        const r = id < 16 ? 72 : 152 + (id % 6) * 13;
        const hp = id % 3 ? 30 : 110;
        b.enemies.push({
            x: b.player.x + Math.cos(angle) * r,
            y: b.player.y + Math.sin(angle) * r,
            id: id++, hp, max: hp, flash: 0, boss: false, elite: false,
            kind: 'jelly', cooldown: 0, depth: 1,
        });
    }
}
function leaderStep() {
    const boss = b.enemies.find(e => e.boss);
    if (!boss) return;
    const t = b.timer - bossTime;
    if (t === 1100) {
        boss.warning = { ...b.player, left: 1200, total: 1200, radius: 92, type: 'slam' };
        announce('warn', 750);
    }
    if (boss.warning) boss.warning.left = 2300 - t;
    if (t === 1900) announce('rush', 400);
    if (t >= 1900 && t < 2300) boss.y += 4;
    if (t === 2300) {
        boss.warning = undefined;
        boss.strike = { ...b.player, type: 'slam', left: 260 };
        announce('quake');
    }
    if (boss.strike && (boss.strike.left -= 20) <= 0) boss.strike = undefined;
    if (t === 3200) {
        boss.flash = 380;
        announce('stun');
    }
    if (t === 4200) {
        b.enemies = b.enemies.filter(e => e !== boss);
        b.effects.push({kind:'burst', x:boss.x, y:boss.y, amount:3, angle:0, time:0});
        announce('defeat', 950);
        bossTime = -1;
        button('leader').disabled = false;
        syncScene();
    }
}
function tick() {
    b.advanceActor(20, {x: 0, y: 0});
    spawn();
    if (bossTime >= 0) leaderStep();
    for (const e of b.enemies) {
        if (e.boss) {
            e.flash = Math.max(0, e.flash - 20);
            continue;
        }
        const dx = b.player.x - e.x, dy = b.player.y - e.y;
        const r = Math.hypot(dx, dy);
        if (r > 38 + e.id % 28) {
            e.x += dx / r * 1.35;
            e.y += dy / r * 1.35;
        }
        e.flash = Math.max(0, e.flash - 20);
    }
    const before = b.kills;
    b.act();
    // 试音不积累地面物品，战斗只在本页内存运行。
    b.drops.cells = {};
    let hit = false;
    let skill = '';
    for (const f of b.effects) {
        if (f.time) continue;
        if (f.kind === 'charge' && fresh) play(family[job], .62);
        if (f.kind === 'hit') hit = true;
        if (!third || !fresh || b.timer < Math.max(nextSkill, quietUntil)) continue;
        if (f.kind === 'arc' && f.stage === 3) skill = job === '御剑使' ? 'triple' : 'slam';
        else if (f.kind === 'ice') skill ||= job === '御剑使' ? 'frost' : 'ice';
        else if (f.kind === 'moon') skill ||= f.rank ? 'wind' : 'seek';
        else if (f.kind === 'bolt') skill ||= 'bolt';
        else if (f.kind === 'ring' && !f.angle) skill ||= job === '血怒战士' ? 'spin' : 'flame';
        else if (f.kind === 'pet') skill ||= 'call';
        else if (f.kind === 'star') skill ||= job === '元素术士' ? 'meteor' : 'mark';
    }
    if (skill) {
        play(skill, .65);
        nextSkill = b.timer + 440;
    }
    if (third && b.awakened <= 0) button('awake').disabled = false;
    if (cue && cue.textContent && b.timer >= quietUntil) cue.textContent = '';
    const kills = b.kills - before;
    if (kills && b.timer >= nextKill) {
        nextKill = b.timer + 210;
        if (fresh) play(kills > 1 ? 'burst' : 'pop', .74);
        else if (kills > 1) play('oldburst');
    }
    if (hit && b.timer >= nextHit && (fresh || kills < 2)) {
        nextHit = b.timer + 160;
        play(fresh ? 'hit' : 'oldhit', fresh && kills ? .55 : 1);
    }
}
function paint() {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    drawField(ctx, b, images, b.timer);
    meter.textContent = '击杀 ' + b.kills + ' · ' + (fresh ? '新版' : '原版');
}
function frame(now: number) {
    if (playing) {
        debt += Math.min(80, now - last);
        while (debt >= 20) {
            tick();
            debt -= 20;
        }
        paint();
    }
    last = now;
    requestAnimationFrame(frame);
}
function pause() {
    playing = !playing;
    if (!playing) stop();
    else void audio.resume();
    button('play').textContent = playing ? '暂停' : '继续';
    syncScene();
}
button('go').onclick = async () => {
    button('go').disabled = true;
    try {
        audio = new AudioContext();
        await audio.resume();
        master = audio.createGain();
        master.connect(audio.createDynamicsCompressor()).connect(audio.destination);
        const adjust = () => master.gain.value = Number(volume.value) / 100;
        volume.oninput = adjust;
        adjust();
        for (const [key, files] of Object.entries(data.sounds))
            sounds[key] = await Promise.all(files.map(s =>
                audio.decodeAudioData(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer)));
        if (fourth) mixer = createMixer(audio, master, sounds);
    } catch {
        if (audio) void audio.close();
        button('go').textContent = '音频未就绪，点击重试';
        button('go').disabled = false;
        return;
    }
    document.querySelector('section')!.hidden = true;
    playing = true;
    syncScene();
    requestAnimationFrame(frame);
};
Promise.all(Object.entries(data.images).map(async ([k, src]) => {
    images[k] = new Image();
    images[k].src = src;
    await images[k].decode();
})).then(() => {
    for (const name of jobs) {
        const el = document.createElement('button');
        el.textContent = name;
        el.onclick = () => choose(name);
        document.querySelector('nav')!.append(el);
    }
    choose(job);
    button('go').textContent = '开启声音 · 开始试炼';
    button('go').disabled = false;
});
button('play').onclick = pause;
button('dense').onclick = () => {
    dense = !dense;
    button('dense').setAttribute('aria-pressed', String(dense));
    choose(job);
};
for (const key of ['old','fresh']) button(key).onclick = () => {
    fresh = key === 'fresh';
    syncScene();
    stop();
    button('fresh').setAttribute('aria-pressed', String(fresh));
    button('old').setAttribute('aria-pressed', String(!fresh));
    paint();
};
for (const key of ['crit','burst']) button(key).onclick = () => play(key);
if (third) {
    const dialog = document.querySelector('dialog')!;
    let resume = false;
    button('awake').onclick = () => {
        if (!playing) pause();
        b.energy = 100;
        b.awaken();
        if (b.awakened > 0) {
            button('awake').disabled = true;
            announce(family[job] + 'up', 900);
        }
    };
    button('leader').onclick = () => {
        if (!playing) pause();
        bossTime = b.timer;
        syncScene();
        button('leader').disabled = true;
        b.enemies.unshift({
            x:b.player.x, y:b.player.y - 152, id:id++, kind:'jelly', boss:true,
            hp:999999, max:999999, elite:false, cooldown:0, flash:0, depth:1,
        });
        announce('appear', 850);
    };
    button('loot').onclick = () => {
        const [key, name, ms] = data.catalog[20 + lootIndex++ % 6];
        if (cue) cue.textContent = '掉落 · ' + name;
        quietUntil = b.timer + Math.max(600, ms);
        play(key);
    };
    const groups = ['血怒战士','御剑使','元素术士','星界召唤师','职业觉醒','装备掉落','首领'];
    const starts = [0,4,8,12,16,20,26];
    if (fourth) {
        groups.push('背包与锻造','角色反馈','界面','探索','环境','组队','收集','命中与暴击','消散与群杀','职业出手');
        starts.push(32,40,45,51,57,62,66,68,76,82);
    }
    for (const [i, start] of starts.entries()) {
        const title = document.createElement('h3');
        title.textContent = groups[i];
        const grid = document.createElement('div');
        for (const [key,name] of data.catalog.slice(start, starts[i+1])) {
            const el = document.createElement('button');
            el.textContent = name;
            el.onclick = () => {
                stop();
                grid.parentElement?.querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed',String(btn === el)));
                play(key);
            };
            grid.append(el);
        }
        dialog.append(title, grid);
    }
    function openLibrary(bag: boolean) {
        resume = playing;
        inBag = bag;
        if (playing) pause();
        stop();
        syncScene();
        dialog.querySelector('strong')!.textContent = bag ? '背包与锻造 · 模拟试听' : '音效库 · ' + data.catalog.length + ' 条';
        for (const [i, title] of dialog.querySelectorAll('h3').entries()) {
            title.hidden = bag && i !== 7;
            (title.nextElementSibling as HTMLElement).hidden = title.hidden;
        }
        dialog.showModal();
        dialog.scrollTop = 0;
        if (bag) play('openbag');
    }
    button('library').onclick = () => openLibrary(false);
    if (fourth) {
        button('bag').onclick = () => openLibrary(true);
        button('level').onclick = () => announce('level',970);
        let rescue = true;
        button('team').onclick = () => {
            announce(rescue ? 'rescue' : 'revive', 750);
            rescue = !rescue;
            button('team').textContent = rescue ? '队友救援' : '救援成功';
        };
    }
    button('close').onclick = () => dialog.close();
    dialog.onclose = () => {
        stop();
        if (inBag && !document.hidden) play('closebag');
        inBag = false;
        if (resume && !document.hidden) pause();
        syncScene();
    };
}
document.onvisibilitychange = () => {
    if (document.hidden && playing) pause();
    if (document.hidden) stop();
    syncScene();
};
