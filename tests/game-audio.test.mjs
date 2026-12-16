import test from 'node:test';
import assert from 'node:assert/strict';
import { GameAudio } from '../client/mini/gameAudio.ts';
import { Battle } from '../shared/battle.ts';
import { SkillTrial } from '../shared/skillTrial.ts';
import { AudioPanel } from '../client/mini/audioPanel.ts';

test('普攻附带音不抢烈焰环，连续冰阵只占持续声部', t => {
    t.mock.timers.enable({apis:['Date'],now:1000});
    for (const job of ['元素术士','星界召唤师']) {
        const b = new Battle('法师');
        b.job = job;
        const { mix, played } = setup();
        mix.observe(b, -1, true, undefined, false, 0);
        b.timer = 20;
        b.effects = [{kind:'star',time:0},{kind:'hit',time:0}];
        mix.observe(b, 0, true, undefined, false, 0);
        t.mock.timers.tick(50);
        b.timer = 70;
        b.effects = [{kind:'ice',stage:2,time:0},{kind:'ring',time:0},{kind:'hit',time:0}];
        mix.observe(b, 20, true, undefined, false, 0);
        assert.ok(played.some(([s]) => s.endsWith('/flame.mp3')));
        assert.ok(played.some(([s]) => s.endsWith(job === '元素术士' ? '/meteor.mp3' : '/mark.mp3')));
    }
});

test('稀有掉落可被更高品质升级，史诗一秒内不会被普通装备打断', t => {
    t.mock.timers.enable({apis:['Date'],now:1000});
    const b = new Battle();
    const {mix,played} = setup();
    mix.observe(b,-1,true,undefined,false,0);
    for (const [dt,q] of [[20,3],[80,5],[320,0],[690,4],[200,1]]) {
        t.mock.timers.tick(dt);
        b.timer += dt;
        mix.observe(b, b.timer-dt, true, q, false, 0);
    }
    assert.deepEqual(played.map(([s])=>s),['assets/purple.mp3','assets/epic.mp3','assets/green.mp3']);
});

test('首领狂暴与预警同帧优先预警，重连不补播', () => {
    const {mix,played} = setup();
    const b = new Battle();
    b.waves.phase='boss';
    const e=Object.assign(b.enemies[0],{boss:true});
    mix.observe(b,-1,true,undefined,false,0);
    e.enraged=true;
    e.warning={left:1200};
    b.timer=20;
    mix.observe(b,0,true,undefined,false,0);
    mix.observe(b,-1,true,undefined,false,0);
    mix.observe(b,20,true,undefined,false,0);
    assert.equal(played.filter(([s])=>s.endsWith('phase.mp3')).length,1);
    assert.ok(played.find(([s])=>s.endsWith('phase.mp3'))[1]<played.find(([s])=>s.endsWith('warn.mp3'))[1]);
});

test('音量重载隔离平台，损坏设置回退，音乐交叉淡化遵循音量，预警独立', t => {
    t.mock.timers.enable({apis:['Date','setTimeout'],now:1000});
    const mem = new Map();
    const storage = {getStorageSync:k=>mem.get(k),setStorageSync:(k,v)=>mem.set(k,v)};
    const {mix,live,played} = setup();
    const panel = new AudioPanel(mix,storage,'wx');
    panel.start(1,195,201);
    for (let i=0;i<4;i++){
        panel.start(1,i===0?207:122,234+74*i);
        panel.end(1);
    }
    panel.close();
    const copy = setup().mix;
    new AudioPanel(copy,storage,'wx');
    assert.deepEqual([0,1,2,3].map(i=>copy.level(i)),[50,0,0,0]);
    const other=setup().mix;
    new AudioPanel(other,storage,'tt');
    assert.equal(other.level(0),100);
    new AudioPanel(other,{...storage,getStorageSync:()=> '[null,0,1,2]'},'tt');
    assert.equal(other.level(0),100);
    mix.scene(false,false,false,false);
    const b=new Battle();
    b.waves.phase='boss';
    mix.observe(b,-1,true,undefined,false,0);
    mix.scene(false,false,false,false);
    t.mock.timers.tick(640);
    assert.equal([...live].find(v=>v.src.endsWith('bgboss.mp3')).volume,.105);
    Object.assign(b.enemies[0],{boss:true,warning:{left:300}});
    b.timer=10;
    mix.observe(b,0,true,undefined,false,0);
    assert.equal(played.at(-1)[1],.9);
});

test('固定靶三段命中逐步加重，群攻每刀只补一层', t => {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const { mix, played } = setup();
    const trial = new SkillTrial('剑士', 2, 0);
    const b = trial.battle;
    mix.observe(b, -1, true, undefined, false, 0);
    for (let i = 0; i < 75; i++) {
        const since = b.timer;
        t.mock.timers.tick(20);
        trial.tick();
        mix.observe(b, since, true, undefined, false, 0);
    }
    const cuts = played.filter(([src]) => src.includes('/cut_'));
    assert.deepEqual(cuts.map(([src]) => src), [1,2,3].map(i => 'assets/cut_' + i + '.mp3'));
    assert.ok(cuts[0][1] < cuts[1][1] && cuts[1][1] < cuts[2][1]);
    assert.equal(played.filter(([src]) => src.includes('triple')).length, 1);
    assert.equal(played.filter(([src]) => src.includes('sweep')).length, 3);
});

test('挥空无命中，技能先响也不会吞掉第三斩，宠物不计入群攻', t => {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const { mix, played } = setup();
    const b = new Battle();
    mix.observe(b, -1, true, undefined, false, 0);
    const frame = (...effects) => {
        t.mock.timers.tick(50);
        b.timer += 50;
        b.effects = effects.map(e => ({ time: 0, ...e }));
        mix.observe(b, b.timer - 50, true, undefined, false, 0);
    };
    frame({kind:'arc'});
    assert.equal(played.length, 0);
    frame({kind:'bolt'}, {kind:'hit'});
    frame({kind:'arc',stage:3}, {kind:'hit'}, {kind:'pet'}, {kind:'hit'});
    assert.deepEqual(played.map(([s]) => s), ['assets/bolt.mp3','assets/hit_0.mp3',
        'assets/cut_3.mp3','assets/triple.mp3']);
});

test('法师星弹使用独立音色，重连首包、静音和重复帧不会补播', () => {
    const { mix, played } = setup();
    const b = new Battle('法师');
    b.timer = 120;
    b.effects = [{kind:'star',time:0},{kind:'hit',time:0}];
    mix.observe(b, -1, true, undefined, false, 0);
    assert.equal(played.length, 0);
    mix.observe(b, 100, true, undefined, false, 0);
    mix.observe(b, 120, true, undefined, false, 0);
    mix.mute(true);
    b.timer += 600;
    mix.observe(b, 120, true, undefined, false, 0);
    assert.deepEqual(played.map(([s]) => s), ['assets/spark_0.mp3']);
});

test('剑士与法师普攻保持低音量，技能主音高于附带撞击', () => {
    for (const job of ['剑士', '法师']) {
        const b = new Battle(job);
        const { mix, played } = setup();
        mix.observe(b, -1, true, undefined, false, 0);
        b.timer = 100;
        b.effects = [{kind:'charge', time:0}];
        mix.observe(b, 0, true, undefined, false, 0);
        assert.ok(played[0][1] < .21);
        b.timer += 120;
        b.effects = [{kind:b.isMage ? 'star' : 'arc', stage:3, time:0}, {kind:'hit', time:0}];
        mix.observe(b, 100, true, undefined, false, 0);
        assert.ok(played[1][1] > .25 && played[1][1] < .35);
        if (!b.isMage) assert.ok(played[2][1] < .15);
        b.timer += 500;
        b.effects = [{kind:'bolt', time:0}, {kind:'hit', time:0}];
        mix.observe(b, 220, true, undefined, false, 0);
        assert.equal(played.at(-2)[0], 'assets/bolt.mp3');
        assert.ok(played.at(-2)[1] > played.at(-1)[1]);
    }
});

test('觉醒与首领预警同帧均可播，音乐渐弱后原位恢复', t => {
    t.mock.timers.enable({ apis: ['Date','setTimeout'], now: 1000 });
    const { mix, live, played } = setup();
    const b = new Battle();
    b.waves.phase = 'boss';
    mix.observe(b, -1, true, undefined, false, 0);
    const scene = () => mix.scene(false, false, false, false);
    scene();
    const music = [...live].find(v => v.src.endsWith('/bgboss.mp3'));
    b.awakened = 6500;
    Object.assign(b.enemies[0], {boss:true, warning:{left:900}});
    b.timer = 20;
    mix.observe(b, 0, true, undefined, false, 0);
    for (let i = 0; i < 4; i++) {
        t.mock.timers.tick(40);
        scene();
    }
    assert.equal(music.volume, .105);
    assert.ok(played.find(([src]) => src.endsWith('/warn.mp3'))[1] >
        played.find(([src]) => src.endsWith('/bladeup.mp3'))[1]);
    b.enemies[0].warning = undefined;
    b.timer += 900;
    mix.observe(b, 20, true, undefined, false, 0);
    for (let i = 0; i < 35; i++) {
        t.mock.timers.tick(40);
        scene();
    }
    assert.equal(music.volume, .21);
    assert.equal(played.filter(([src]) => src.endsWith('/bgboss.mp3')).length, 1);
});

test('觉醒脉冲按职业播放，普通火环保持原音', () => {
    for (const [job, name, angle] of [['御剑使','wind',1],['元素术士','meteor',1],['元素术士','flame',0]]) {
        const { mix, played } = setup();
        const b = new Battle();
        b.job = job;
        b.awakened = 6000;
        mix.observe(b, -1, true, undefined, false, 0);
        b.timer = 100;
        b.effects = [{kind:'ring',angle,time:0}];
        mix.observe(b, 0, true, undefined, false, 0);
        assert.deepEqual(played.map(([src]) => src), ['assets/' + name + '.mp3']);
    }
});

function killReplay(t) {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const { mix, played } = setup();
    const b = new Battle();
    mix.observe(b, -1, true, undefined, false, 0);
    function frame(kills, rank = 1, ms = 400, bounty = false, reset = false) {
        const since = b.timer;
        b.timer += ms;
        t.mock.timers.tick(ms);
        b.effects = Array.from({ length: kills }, () => ({ kind: 'burst', time: 0, amount: rank }));
        if (bounty) b.effects.push({ kind: 'bounty', time: 0 });
        mix.observe(b, reset ? -1 : since, true, undefined, false, kills);
    }
    return { b, mix, frame, sounds: () => played.map(([s]) => s.slice(7, -4)) };
}

test('连杀跨档仅取最高提示，持续清场不反复升调，停顿后恢复', t => {
    const { frame, sounds } = killReplay(t);
    frame(1);
    frame(2);
    frame(3);
    frame(8);
    frame(8, 1, 1101);
    assert.deepEqual(sounds(), ['pop_0','chain_0','chain_1','burst_0','chain_1']);
});

test('连杀后立即击败精英仍可听见，首领与奖励合并，队友奖励单独触发', t => {
    const { frame, sounds } = killReplay(t);
    frame(3);
    frame(1, 2, 50);
    frame(3, 3, 400, true);
    frame(0, 1, 1200, true);
    assert.deepEqual(sounds(), ['chain_0','elite','defeat','defeat']);
});

test('重连不继承连杀，不重放旧奖励，重复帧和危险预警不会触发连杀提示', t => {
    const { b, mix, frame, sounds } = killReplay(t);
    frame(2);
    frame(4, 3, 400, true, true);
    frame(1);
    mix.observe(b, b.timer, true, undefined, false, 1);
    Object.assign(b.enemies[0], { boss: true, warning: { left: 800 } });
    frame(2);
    assert.deepEqual(sounds(), ['burst_0','pop_0','warn','burst_1']);
});

function setup() {
    const played = [];
    const live = new Set();
    const mix = new GameAudio({
        createInnerAudioContext() {
            const v = {
                play() {
                    played.push([this.src, this.volume, this.loop]);
                },
                stop() { this.stopped = true; },
                destroy() { live.delete(this); },
            };
            live.add(v);
            return v;
        },
    });
    mix.unlock();
    return { mix, played, live };
}

test('重连首包不重放，拾取与命中同帧独立，音色轮换复用播放器', t => {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const { mix, played, live } = setup();
    const b = new Battle();
    b.timer = 500;
    b.effects = [{ kind:'hit', time:0 }];
    mix.observe(b, -1, true, 5, true, 3);
    assert.equal(played.length, 0);
    mix.observe(b, 480, true, 5, false, 0);
    assert.deepEqual(played.map(p => p[0]), ['assets/epic.mp3','assets/hit_0.mp3']);
    mix.observe(b, 500, true, undefined, false, 0);
    assert.equal(played.length, 2);
    t.mock.timers.tick(600);
    b.timer += 600;
    mix.observe(b, 500, true, undefined, false, 0);
    assert.equal(played[2][0], 'assets/hit_1.mp3');
    assert.ok(played[1][1] < played[2][1]);
    assert.equal(live.size, 2);
});

test('循环声不重复启动，静音和后台释放，失败操作没有成功音', () => {
    const { mix, played, live } = setup();
    for (let i=0; i<50; i++) mix.scene(false, false, false, false);
    assert.equal(played.length, 2);
    assert.ok(played.every(p => p[2]));
    mix.gear('enhance', false, false);
    assert.equal(played.at(-1)[0], 'assets/error.mp3');
    mix.mute(true);
    mix.scene(true, true, false, true);
    mix.gear('toggle', true, true);
    assert.equal(played.length, 3);
    assert.equal(live.size, 0);
    mix.mute(false);
    mix.scene(true, true, false, false);
    assert.equal(played.at(-2)[0], 'assets/bgcamp.mp3');
    mix.stop();
    assert.equal(live.size, 0);
});

test('没有音频能力或者播放器初始化失败不打断战斗', () => {
    for (const host of [{}, { createInnerAudioContext() { throw Error(); } }]) {
        const mix = new GameAudio(host);
        mix.unlock();
        mix.scene(false, false, false, true);
        mix.ui('accept');
        mix.stop();
    }
});

test('首领预警期间觉醒和队友救援不截断预警', () => {
    const { mix, live, played } = setup();
    const b = new Battle();
    mix.observe(b, -1, true, undefined, false, 0);
    b.timer = 100;
    Object.assign(b.enemies[0], { boss: true, warning: { left: 800 } });
    mix.observe(b, 80, true, undefined, true, 0);
    const warning = [...live].find(v => v.src === 'assets/warn.mp3');
    assert.ok(warning);
    b.timer += 100;
    b.awakened = 5000;
    mix.observe(b, 100, true, undefined, false, 0);
    mix.scene(false, false, false, true);
    assert.ok(played.some(([src]) => src === 'assets/bladeup.mp3'));
    assert.ok(played.some(([src]) => src === 'assets/rescue.mp3'));
    assert.ok(!warning.stopped);
    mix.stop();
    assert.ok(warning.stopped);
});

test('打开和关闭背包不从头重播环境声', () => {
    const { mix, played } = setup();
    for (const bag of [false, true, false]) mix.scene(false, bag, false, false);
    assert.equal(played.filter(([s]) => s === 'assets/breeze.mp3').length, 1);
    mix.stop();
});

test('同帧只取最近队友，首包、重复、过远和重连动作不补播，自己独立轮换', t => {
    t.mock.timers.enable({ apis: ['Date'], now: 1000 });
    const { mix, played } = setup();
    const b = new Battle();
    mix.observe(b, -1, true, undefined, false, 0);
    const peer = (seat, x, kind, time = 0) => ({
        seat, hp: 10, player: { x: b.player.x + x, y: b.player.y }, swing: { kind, time },
    });
    const group = [peer(2, 160, 'star'), peer(3, 40, 'arc')];
    mix.peers(b, group, 10, true, true);
    assert.equal(played.length, 0);
    mix.peers(b, group, 11, false, true);
    assert.ok(played[0][1] < .112);
    b.timer = 50;
    b.effects = [{ kind: 'charge', time: 0 }];
    mix.observe(b, 0, true, undefined, false, 0);
    t.mock.timers.tick(500);
    mix.peers(b, group, 11, false, true);
    mix.peers(b, [peer(3, 40, 'arc', 50)], 12, false, true);
    mix.peers(b, [peer(3, 300, 'arc')], 13, false, true);
    mix.peers(b, group, 30, false, true);
    assert.deepEqual(played.map(p => p[0]), ['assets/blade_0.mp3', 'assets/blade_0.mp3']);
});

test('战场两曲交替，宿主未提供进度时维持原循环', t => {
    t.mock.timers.enable({ apis: ['Date','setTimeout'], now: 1000 });
    const { mix, live } = setup();
    const scene = () => mix.scene(false, false, false, false);
    const music = () => [...live].filter(v => v.src.includes('/bg'));
    scene();
    t.mock.timers.tick(20000);
    scene();
    assert.deepEqual(music().map(v => v.src), ['assets/bgfield.mp3']);
    for (const name of ['bgfieldc', 'bgfieldb', 'bgfieldd', 'bgfield']) {
        Object.assign(music()[0], { duration: 18, currentTime: 17.3 });
        scene();
        assert.equal(music().length, 2);
        t.mock.timers.tick(640);
        assert.deepEqual(music().map(v => v.src), ['assets/' + name + '.mp3']);
    }
});

test('首领场景交叉淡化，连续切换最多两首，静音后不再启动', t => {
    t.mock.timers.enable({ apis: ['Date','setTimeout'], now: 1000 });
    const { mix, live } = setup();
    const music = () => [...live].filter(v => v.src.includes('/bg'));
    mix.scene(false, false, false, false);
    const b = new Battle();
    b.waves.phase = 'boss';
    mix.observe(b, -1, true, undefined, false, 0);
    mix.scene(false, false, false, false);
    assert.equal(music().length, 2);
    t.mock.timers.tick(320);
    for (const m of music()) assert.ok(m.volume > .14 && m.volume < .16);
    t.mock.timers.tick(320);
    assert.deepEqual(music().map(m => m.src), ['assets/bgboss.mp3']);
    for (let i = 0; i < 10; i++) {
        mix.scene(false, i % 2 === 0, false, false);
        t.mock.timers.tick(64);
        assert.ok(music().length <= 2);
    }
    mix.mute(true);
    t.mock.timers.tick(1000);
    assert.equal(live.size, 0);
});
