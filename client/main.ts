import {landing} from '../shared/contact.ts';
import {contactCues} from './contact.ts';
import { drawProtection, drawProtectionEdges } from './protection.ts';
import { drawHurtFlash } from './hurtFlash.ts';
import { drawVolley } from './ranged.ts';
import { view as actionView, observe, beat, depart } from './actionPolish.ts';
import { drawRuins, isRuinGoal } from './ruinView.ts';
import { mix, sound, unlock, volumeControls, toggleSound } from './webAudio.ts';
import { KillChain } from './feedback.ts';
import { pickupTray } from './pickup.ts';
import { frontKey, reportFronts } from '../shared/fronts.ts';
import { openWorlds, openVault } from './worlds.ts';
import { PartyLink, type Room } from './partyLink.ts';
import { drawPeers, showLobby, updatePartyHud } from './partyView.ts';
import type { Command } from '../shared/partyActions.ts';
import { navigator as createNavigator } from '../shared/route.ts';
const direction = createNavigator();
import { appendChoices, appendSkills } from './skillPanel.ts';
import { drawCamps, campHint, openCamp } from './campView.ts';
import { nearbyCamp, patrolInfo } from '../shared/camps.ts';
import { safePoint } from '../shared/navigation.ts';
import { SKILLS as S } from '../configs/skills.ts';
import { drawBossHud } from './boss.ts';
import { Battle, type Point } from '../shared/battle.ts';
import { RULES as R } from '../configs/battle.ts';
import { createScene } from './scene.ts';
import { restoreGear } from '../shared/equipment.ts';
import { showGear } from './gearPanel.ts';
import { drawTerrain, glints, terrainRevision } from './terrain.ts';
import { drawLandmarks } from './landmarks.ts';
import { restoreLost } from '../shared/lost.ts';
import { drawLost } from './lost.ts';
import { showMap } from './worldMap.ts';
import { regionAt } from '../shared/world.ts';
import { normalizeLegacyWaves } from '../shared/waves.ts';
import { restoreDrops } from '../shared/drops.ts';
import { drawHeading } from './heading.ts';
import { CombatPulse } from './mini/combatPulse.ts';
import { drawLoot, pickupHint } from './lootView.ts';
import { actors, actorsReady, spellLayer } from './actors.ts';
import { bagSize } from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';
const el = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
g.scale(2, 2);
const floor = document.createElement('canvas');
floor.width = 780;
floor.height = 1386;
floor.style.pointerEvents = 'none';
const bg = floor.getContext('2d')!;
bg.scale(2, 2);
const stage = document.createElement('canvas');
stage.style.pointerEvents = 'none';
canvas.before(floor, stage);
// 实验模式把动态地表放在 WebGL 角色之后，顶部画布保留预警和状态。
let scenery: CanvasRenderingContext2D | undefined;
let scene: ReturnType<typeof createScene> = null;
function mode(enable: boolean) {
    if (enable && !scene) {
        try {
            scene = createScene(stage, mage);
        } catch (error) {
            console.warn(error);
        }
    }
    stage.hidden = !(
        enable &&
        scene &&
        !stage.getContext('webgl2')?.isContextLost()
    );
    if (!stage.hidden && !scenery) {
        const layer = document.createElement('canvas');
        layer.width = 585;
        layer.height = 1040;
        layer.style.pointerEvents = 'none';
        layer.dataset.layer = 'scenery';
        scenery = layer.getContext('2d') ?? undefined;
        if (scenery) {
            scenery.scale(layer.width / 390, layer.height / 693);
            stage.before(layer);
        } else stage.hidden = true;
    }
    if (scenery) scenery.canvas.hidden = stage.hidden;
    document.documentElement.dataset.renderer = stage.hidden
        ? 'sprite'
        : 'webgl2';
}
stage.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    mode(false);
    notice('3D 显示中断，已切回原画动作');
});
const mage = new URLSearchParams(location.search).get('class') === 'mage';
mode(location.hash === '#art3d');
const newGame = () => new Battle(mage ? '法师' : '剑士');
let game = newGame();
const chain = new KillChain();
const pulse = new CombatPulse();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tray = pickupTray(el('pickup'), el('bag'));
let previousTime = -1, previousLevel = 1, previousKills = 0;
let bagVisible = false;
function observeBattle(reset = false) {
    chain.observe(game, reset);
    const picked = tray.recent.observe(game, reset);
    pulse.observe(game, reset || !game.hp);
    const first = reset || previousTime < 0 || game.timer < previousTime;
    const audible = !document.hidden && el('veil').hidden;
    mix.observe(game, first ? -1 : previousTime, audible, picked?.quality,
        game.level > previousLevel, game.kills - previousKills);
    if (online) mix.peers(game, online.peers, online.tick, first, audible && !online.rescue);
    previousTime = game.timer;
    previousKills = game.kills;
    previousLevel = game.level;
}
let online: PartyLink | undefined;
let connecting = false,
    down = false,
    dead = false;
let flash = '',
    until = 0;
const localServer =
    location.hostname === '127.0.0.1' && location.protocol === 'http:';
const directParty = localServer && location.hash === '#party';
function notice(text: string) {
    flash = text;
    until = performance.now() + 2200;
}
function exitRoom() {
    online?.leave();
    history.replaceState(null, '', location.pathname);
    location.reload();
}
function lobby(message = '') {
    show('', '');
    showLobby(
        panel,
        join,
        () => {
            if (connecting) return;
            if (online || directParty) exitRoom();
            else closePanel();
        },
        message,
    );
}
function join(options: Room) {
    if (connecting) return;
    save();
    reset();
    mode(false);
    connecting = true;
    let lastLevel = 0;
    const link = new PartyLink(
        options,
        () => (el('veil').hidden && game.hp > 0 ? input : { x: 0, y: 0 }),
        (b, first) => {
            if (first) {
                online = link;
                connecting = false;
                groundX = NaN;
                lastFront = '';
                game = b;
                canSave = true;
                el('face').classList.toggle('mage', game.isMage);
                document.documentElement.dataset.room = options.room;
                closePanel();
            }
            observeBattle(first);
            if (!first && lastLevel < b.level) {
                notice('等级提升 · 点右上角升级');
            }
            lastLevel = b.level;
            if (!b.hp) {
                reset();
                if (b.downMs > 0) {
                    if (!down) closePanel();
                    down = true;
                } else if (!dead || first) {
                    dead = true;
                    defeated();
                }
            } else if (down || dead) {
                down = dead = false;
                closePanel();
            }
        },
        (message) => {
            connecting = false;
            if (!online) {
                lobby(message);
                return;
            }
            show('连接已断开', message);
            button('重新连接', () => join(options), 'go');
            button('返回单人冒险', exitRoom);
        },
    );
    void link.join();
}
function command(cmd: Command, after?: () => void, gearReply?: (error?: string) => void) {
    const link = online;
    if (!link || link.busy || !link.active) return gearReply?.('正在同步，请稍后重试');
    const original = panel.firstChild;
    link.send(cmd, (error) => {
        if (!game.hp) return;
        if (error) notice(error);
        else {
            if (cmd.type === 'gear') mix.gear(cmd.verb, game.inventory.worn.includes(cmd.id), true);
            else if (cmd.type === 'quick') mix.ui(cmd.mode === 'recycle' ? 'salvage' : 'accept');
            else if (cmd.type === 'batch') mix.ui('salvage');
            else if (cmd.type === 'travel') mix.ui('travel');
            if (cmd.type === 'turnIn') notice('巡查奖励已领取');
            if (cmd.type === 'batch') notice('已分解选定装备');
            if (cmd.type === 'gear' && cmd.verb !== 'toggle') {
                const p = game.inventory.items.find((i) => i.id === cmd.id);
                notice(
                    cmd.verb === 'enhance' && p
                        ? p.fail
                            ? '强化失败 · 已累计保底'
                            : '强化成功 +' + p.plus
                        : '装备已更新',
                );
            }
        }
        if (original !== panel.firstChild || el('veil').hidden) return;
        if (gearReply) gearReply(error || undefined);
        else if (!error && after) after();
        else closePanel();
    });
}
window.addEventListener('pagehide', () => online?.leave());
if (mage) el('face').classList.add('mage');
const saveKey = 'endless-realm.preview.' + R.version + (mage ? '.mage' : '');
let canSave = true;
let loaded = false;
let previous: string | null = null;
function save() {
    if (online || directParty || !canSave || !loaded) return;
    try {
        if (previous !== localStorage.getItem(saveKey)) {
            canSave = false;
            return;
        }
        const raw = JSON.stringify({ ...game, effects: [] });
        localStorage.setItem(saveKey, raw);
        previous = raw;
    } catch {
        canSave = false;
    }
}
function resume() {
    try {
        const raw = localStorage.getItem(saveKey);
        previous = raw;
        if (!raw) return;
        const state = JSON.parse(raw);
        if (state.started === false) return;
        const fresh = newGame();
        if (
            !state.started ||
            !Array.isArray(state.enemies) ||
            !Array.isArray(state.ranks) ||
            state.ranks.length !== 3 ||
            !Number.isFinite(state.player?.x) ||
            !Number.isFinite(state.player?.y) ||
            !Number.isFinite(state.hp)
        )
            throw Error('试玩存档结构异常');
        for (const key of Object.keys(fresh)) {
            if (Object.hasOwn(state, key)) Reflect.set(fresh, key, state[key]);
        }
        fresh.inventory = restoreGear(
            state.inventory,
            state.gear,
            state.equipped,
        );
        fresh.drops = restoreDrops(state.drops, fresh.inventory, fresh.world);
        fresh.lost = restoreLost(state.lost, fresh.inventory, fresh.drops);
        if (!state.waves) normalizeLegacyWaves(fresh);
        if (
            fresh.isMage !== mage ||
            !Array.isArray(fresh.extras) ||
            fresh.extras.length !== 5 ||
            !fresh.extras.every((n) => Number.isSafeInteger(n) && n >= 0)
        )
            throw Error('职业或技能不匹配');
        if(fresh.hp>0)fresh.player=landing(fresh.world,fresh.player,fresh.enemies,fresh.player);
        for (const chest of fresh.lost.chests)
            Object.assign(chest, safePoint(fresh.world, chest));
        fresh.player = safePoint(fresh.world, fresh.player);
        patrolInfo(fresh.world);
        game = fresh;
        observeBattle(true);
        draw();
        if (game.hp <= 0) defeated();
        
        else pause();
    } catch {
        canSave = false;
    }
}
window.addEventListener('pagehide', save);
let input = { x: 0, y: 0 };
let hold: Point | undefined;
let pointer = -1;
const keys = new Set<string>();
function reset() {
    keys.clear();
    input = { x: 0, y: 0 };
    hold = undefined;
    pointer = -1;
}
function drag(e: PointerEvent) {
    if (!hold || pointer !== e.pointerId) return;
    const x = e.clientX - hold.x,
        y = e.clientY - hold.y;
    const d = Math.max(canvas.clientWidth * 0.09, Math.hypot(x, y));
    input = { x: x / d, y: y / d };
}
canvas.onpointerdown = (e) => {if(pointer!==-1)return;
    if (hold) return;
    unlock();
    canvas.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    const r = el('stick').getBoundingClientRect();
    const x = r.x + r.width / 2,
        y = r.y + r.height / 2;
    hold =
        Math.hypot(x - e.clientX, y - e.clientY) < r.width * 0.55
            ? { x, y }
            : { x: e.clientX, y: e.clientY };
    drag(e);
};
canvas.onpointermove = drag;
canvas.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) reset();
};
window.onkeydown = (e) => {
    if (connecting || (online && !online.active)) return;
    if (e.code === 'Escape' && directParty && !online) {
        exitRoom();
        return;
    }
    if (e.code === 'Escape' && !e.repeat) {
        if (el('veil').hidden) pause();
        else if (game.hp) closePanel();
        return;
    }
    if (
        el('veil').hidden &&
        /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)
    ) {
        unlock();
        keys.add(e.code);
        e.preventDefault();
    }
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
    reset();
    if (!online && game.started && el('veil').hidden) pause();
};
const panel = document.querySelector('section')!;
function show(title: string, desc: string) {
    bagVisible = false;
    mix.endPreview();
    reset();
    el('pickup').hidden = true;
    el('veil').hidden = false;
    panel.replaceChildren();
    for (const [tag, label] of [
        ['h1', title],
        ['p', desc],
    ]) {
        const n = document.createElement(tag);
        n.textContent = label;
        panel.append(n);
    }
}
function button(label: string, action: () => void, cls = '') {
    const b = document.createElement('button');
    b.className = cls;
    b.innerHTML = label;
    b.onclick = action;
    panel.append(b);
}
function closePanel() {
    bagVisible = false;
    mix.endPreview();
    save();
    el('veil').hidden = true;
}
function characters() {
    if (online) {
        pause();
        return;
    }
    save();
    show('冒险者', '两个本机存档独立保存，切换时保留当前进度');
    button(
        '<span class="portrait ' +
            (mage ? '' : 'mage') +
            '"></span><span>' +
            (mage ? '剑士' : '法师') +
            '<small>' +
            (mage
                ? '近身横扫 · 血怒战士 / 御剑使'
                : '远程星弹 · 元素术士 / 星界召唤师') +
            '</small></span>',
        () => {
            if (!canSave) {
                pause();
                return;
            }
            const url = new URL(location.href);
            if (mage) url.searchParams.delete('class');
            else url.searchParams.set('class', 'mage');
            location.assign(url.href);
        },
        'card',
    );
    if (localServer) button('好友冒险 · 创建或加入', () => lobby());
    button('返回 · ' + game.job + ' Lv.' + game.level, closePanel, 'go');
}
function build() {
    show(game.job + ' · Lv.' + game.level, '主动技能与被动能力');
    appendSkills(panel, game);
    button('返回', pause, 'go');
}
function invite() {
    if (!online) return;
    const o = online.opts;
    const seat = [1, 2, 3, 4].find(
        (i) => i !== o.seat && !online!.peers.some((p) => p.seat === i),
    );
    if (!seat) return;
    const url = new URL('/', location.origin);
    url.hash = 'party';
    if (!o.account) url.searchParams.set('mode', 'legacy');
    url.searchParams.set('room', o.room);
    url.searchParams.set('platform', o.platform);
    url.searchParams.set('seat', String(seat));
    window.open(url.href, '_blank', 'noopener');
}
function pause() {
    save();
    show(
        regionAt(game.world, game.player).name,
        '第 ' +
            game.wave +
            ' 波　·　已击败 ' +
            game.kills +
            ' 只　·　' +
            (online
                ? '联机中 · 战斗继续'
                : canSave
                  ? '本机存档'
                  : '存档不可用') +
            (game.syncLevel === null
                ? ''
                : '　·　区域同步至 ' +
                  game.syncLevel +
                  ' 级，仅调整伤害与防御'),
    );
    button('继续冒险', closePanel, 'go');
    button('音效　' + (sound ? '开启' : '关闭'), () => {
        if (!toggleSound()) notice('音效设置仅本次有效');
        pause();
    });
    button('音量调节', () => {
        show('音量调节', sound ? '拖动滑杆，松开试听' : '音效已关闭，设置将在开启后生效');
        volumeControls(panel, notice);
        button('返回', pause, 'go');
    });
    if (online) {
        if (game.level >= S.unlock) button('查看技能', build);
        const link = online;
        if (link.opts.account) {
            const row = document.createElement('div');
            row.className = 'world-buttons';
            panel.append(row);
            for (const label of ['共享仓库', '切换世界']) {
                const entry = document.createElement('button');
                entry.textContent = label;
                entry.onclick = () =>
                    label === '共享仓库'
                        ? openVault(panel, link, pause)
                        : openWorlds(panel, link, pause, notice);
                row.append(entry);
            }
        }
        if (online.peers.length < 3)
            button('房号 ' + online.opts.room + ' · 新开组队窗口', () =>
                invite(),
            );
        if (link.opts.account)
            button('返回账号大厅', () => {
                const { platform, room, seat } = link.opts;
                link.leave();
                location.assign(
                    '/?room=' +
                        room +
                        '&platform=' +
                        platform +
                        '&seat=' +
                        seat +
                        '#party',
                );
            });
        else button('离开好友世界', exitRoom);
        return;
    }
    button('切换角色　·　' + game.job, characters);
    if (game.level >= S.unlock) button('查看技能', build);
    button('角色外观　' + (stage.hidden ? '原画动作' : '实验 3D'), () => {
        const enable = stage.hidden;
        mode(enable);
        if (enable && stage.hidden)
            notice('当前设备无法开启 3D，已保留原画动作');
        pause();
    });
    button('重新开始', () => {
        show('重新开始？', '只清空当前角色的试玩进度');
        button('返回', pause, 'go');
        button('确认重开', () => {
            game = newGame();
            observeBattle(true);
            closePanel();
        });
    });
}
function upgrade() {
    if (game.level >= R.promotionAt && game.novice) {
        show(game.job + '转职', '选择战斗路线，当前试玩中转职后不可更换');
        for (const job of game.branches) {
            button(job + '<small>' + S.branches[job][0] + '</small>', () => {
                if (online) {
                    command({ type: 'promote', job }, () =>
                        game.points ? upgrade() : closePanel(),
                    );
                    return;
                }
                game.promote(job);
                save();
                if (game.points) upgrade();
                else closePanel();
            });
        }
        button('稍后决定', closePanel, 'go');
        return;
    }
    closePanel();
    stripUntil=game.timer+6000;
    draw();
}
const row=document.createElement('div'), branch=document.createElement('button');
row.id='slowRow';branch.id='slowBranch';branch.textContent='转职';branch.onclick=upgrade;
el('veil').before(row,branch);
let stripUntil=0,stamp='',lock=0;
function strip(){
    const key=[game.job,game.level,game.points].join('/');
    branch.hidden=!game.novice||game.level<R.promotionAt||!el('veil').hidden||!game.hp;
    if(key!==stamp){
        stamp=key;stripUntil=game.timer+6000;row.replaceChildren();
        if(game.points)appendChoices(row,game,i=>{
            if(key!==stamp || performance.now()<lock || !game.hp || !el('veil').hidden)return;
            lock=performance.now()+320;
            if(online)command({type:'learn',index:i,spent:game.level-game.points});
            else {game.learn(i);save();draw()}
        });
    }
    row.hidden=game.enemies.some(e=>e.warning && e.warning.y-game.player.y+e.warning.radius>=220)||!game.points||game.timer>=stripUntil||!el('veil').hidden||!game.hp;
}
function bag() {
    show('', '');
    bagVisible = true;
    showGear(
        panel,
        game.inventory,
        game.level,
        () => {
            const hp = game.hp;
            game.hp = Math.min(game.maxHealth, hp);
            save();
            if (!canSave || !loaded || directParty) { game.hp = hp; return false; }
            mix.ui('accept');
            return true;
        },
        closePanel,
        game.job,
        online ? (cmd, done) => command(cmd, undefined, (error) => done(game.inventory, error)) : undefined,
        tray.recent.open(game),
    );
}
el('pickup').onclick = () => {
    if (!el('veil').hidden || !game.hp || !tray.recent.focus) return;
    bag();
};
el('face').onclick = characters;
el('settings').onclick = pause;
el('later').onclick=()=>{stripUntil=row.hidden?game.timer+6000:0;draw()};
el('bag').onclick = bag;
el('awaken').onclick = () => {
    if (online) {
        command({ type: 'awaken' });
        return;
    }
    game.awaken();
    save();
};

el('camp').onclick = () => {
    if (!nearbyCamp(game)) return;
    show('', '');
    openCamp(
        panel,
        game,
        save,
        closePanel,
        bag,
        online ? (cmd) => command(cmd) : undefined,
    );
};
el('map').onclick = () => {
    show('', '');
    if (online) {
        const world = structuredClone(game.world);
        const previous = JSON.stringify(world.waypoint);
        showMap(
            panel,
            world,
            game.player,
            () => {
                if (previous !== JSON.stringify(world.waypoint))
                    command({
                        type: 'navigate',
                        target: world.waypoint ?? null,
                    });
                else closePanel();
            },
            game.lost,
            online.report,
            game.level,
        );
    } else
        showMap(
            panel,
            game.world,
            game.player,
            closePanel,
            game.lost,
            reportFronts({
                ...game.resting,
                [game.front || frontKey(game.player)]: game,
            }),
            game.level,
        );
};
let lastFront = '';
let groundX = NaN,
    groundY = NaN,
    groundSeed = NaN,
    groundRevision = -1;
function draw() {
    const { player: p, world, waves } = game;
    if (
        game.front &&
        lastFront &&
        game.front !== lastFront &&
        game.hp &&
        !game.warning
    )
        notice('区域 (' + game.front + ') · 第 ' + game.wave + ' 波');
    lastFront = game.front;
    const dx = 195 - p.x,
        dy = 345 - p.y;
    const now = performance.now();
    if (
        groundX !== dx ||
        groundY !== dy ||
        world.seed !== groundSeed ||
        terrainRevision !== groundRevision
    ) {
        bg.save();
        bg.translate(dx, dy);
        drawTerrain(bg, world, p);
        bg.restore();
        groundX = dx;
        groundY = dy;
        groundSeed = world.seed;
        groundRevision = terrainRevision;
    }
    let staffOffset: Point | undefined;
    if (!stage.hidden && scene) {
        try {
            staffOffset = scene(game, input, now);
        } catch (error) {
            console.warn(error);
            mode(false);
        }
    }
    g.clearRect(0, 0, 390, 693);
    g.save();
    actionView.reduced = reduced.matches;
    const calm = reduced.matches || game.enemies.length > 24 || game.enemies.some(e => !!e.warning);
    observe(game, calm);
    const shake = beat.camera(game.timer, calm);
    stage.style.translate = shake ? `0 ${shake}px` : "";
    g.translate(dx, dy + shake);
    const ground = stage.hidden ? g : scenery!;
    if (ground !== g) {
        ground.clearRect(0, 0, 390, 693);
        ground.save();
        ground.translate(dx, dy + shake);
    }
    glints(ground, world, p, now);
    drawCamps(ground, game);
    drawLandmarks(ground, world, p);
    const ruinHint = drawRuins(ground, game, now, reduced.matches);
    const detail = spellLayer(ground, game, now, reduced.matches, staffOffset, !stage.hidden);
    if (!detail.quiet) for (const f of game.effects)
        if (f.kind === 'burst') depart(ground, f);
    drawLoot(ground, game);
    const protectedNow = game.shield > 0 && !online?.status;
    if (protectedNow) drawProtectionEdges(ground, game, detail.quiet, online?.peers);
    drawHeading(ground, game, detail.quiet);
    if (!detail.quiet) pulse.draw(ground, game);
    if (ground !== g) ground.restore();
    if (online) drawPeers(g, game, online.peers, now, detail.quiet);
    actors(g, game, input, now, !stage.hidden, detail);
    if (protectedNow) drawProtection(g, game, online?.peers);
    contactCues(g,game);
    drawVolley(g,game);
    drawLost(g, game.lost, p);
    g.restore();
    if (!reduced.matches && el('veil').hidden && !document.hidden)
        drawHurtFlash(g, game, 390, 693, online?.hurtMs);
    drawBossHud(g, game.enemies);
    if (!game.warning) chain.draw(g, reduced.matches);
    if (world.waypoint) {
        const guide = direction(world, p, world.waypoint),
            x = guide.x - p.x,
            y = guide.y - p.y,
            d = Math.hypot(world.waypoint.x - p.x, world.waypoint.y - p.y);
        if (d < 25) world.waypoint = undefined;
        else if (
            !(
                ruinHint &&
                d < 170 &&
                guide === world.waypoint &&
                isRuinGoal(game, world.waypoint)
            )
        ) {
            const a = Math.atan2(y, x);
            g.save();
            g.translate(
                195 + Math.min(d, 139) * Math.cos(a),
                345 + Math.min(d, 139) * Math.sin(a),
            );
            g.fillStyle = '#185764dc';
            g.beginPath();
            g.arc(0, 0, 14, 0, 7);
            g.fill();
            g.fillStyle = 'white';
            g.textAlign = 'center';
            g.font = 'bold 12px system-ui';
            g.fillText(Math.round(d / 10) + 'm', 0, 28);
            g.rotate(a);
            g.beginPath();
            g.moveTo(8, 0);
            g.lineTo(-6, -7);
            g.lineTo(-3, 0);
            g.lineTo(-6, 7);
            g.fill();
            g.restore();
        }
    }
    const area = regionAt(world, p);
    el('map').hidden =
        game.level < 5 &&
        area.danger === 1 &&
        Object.keys(world.explored).length <= 1;
    el('level').textContent = 'Lv.' + game.level;
    el('hp').style.width = (100 * game.hp) / game.maxHealth + '%';
    el('xp').style.width = (100 * game.xp) / game.goal + '%';
    el('location').textContent = area.name + ' · 第' + game.wave + '波';
    el('clock').textContent = !game.started
        ? ''
        : waves.phase === 'boss'
          ? '首领挑战'
          : (waves.phase === 'rest' ? '下一波 ' : '') +
            Math.ceil(waves.left / 1000) +
            ' 秒';
    if (game.syncLevel !== null)
        el('clock').textContent += ' · 同步 ' + game.syncLevel + ' 级';
    el('thumb').style.transform =
        'translate(' + input.x * 55 + '%,' + input.y * 55 + '%)';
    el('camp').hidden = !nearbyCamp(game) || !!game.warning;
    const hint =
        now < until
            ? flash
            : !canSave
              ? '存档不可用，请勿关闭'
              : !game.started
                ? '拖动摇杆移动'
                : ruinHint ||
                  pickupHint(game) ||
                  campHint(game) ||
                  (bagSize(game.inventory) >= GEAR.capacity - 3
                      ? '背包将满 · 可分解闲置装备'
                      : '');
    el('hint').textContent = hint;
    const pickup = tray.update(
        game,
        now,
        el('veil').hidden &&
            canSave &&
            now >= until &&
            !game.warning &&
            (!online ||
                !tray.recent.remaining ||
                !document.querySelector('.party-help:not([hidden])')),
    );
    el('hint').hidden = !hint || pickup;
    el('bag').hidden = !game.gear;
    strip();
    el('later').hidden=!game.points;
    el('later').textContent=(row.hidden?'升级 ×':'收起 ×')+game.points;
    const button = el('awaken') as HTMLButtonElement;
    button.hidden = game.level < R.awakenAt || game.novice;
    button.disabled = game.energy < R.chargeMax;
    button.textContent =
        game.awakened > 0
            ? Math.ceil(game.awakened / 1000) + 's'
            : button.disabled
              ? game.energy + '%'
              : '觉醒';
    el('toast').textContent = game.awakened > 0
        ? (S.branches[game.job as keyof typeof S.branches]?.[1] ?? '')
        : '';
}
function defeated() {
    show(
        '暂时倒下',
        (game.lost.deathMessage ?? '本次没有遗失物品') +
            '。等级、技能和穿戴装备保留。',
    );
    button(
        '复活 · 保护 8 秒',
        () => {
            if (online) {
                command({ type: 'revive' });
                return;
            }
            game.revive();
            closePanel();
        },
        'go',
    );
}
let last = 0;
function frame(now: number) {
    if (!hold) {
        const key = (a: string, b: string) =>
            Number(keys.has('Arrow' + a) || keys.has('Key' + b));
        input = {
            x: key('Right', 'D') - key('Left', 'A'),
            y: key('Down', 'S') - key('Up', 'W'),
        };
    }
    if (online) {
        if (online.active) {
            online.interpolate(now);
            updatePartyHud(
                game,
                online.peers,
                online.opts.room,
                online.opts.seat,
                online.status,
                (held) => {
                    if (online) online.rescue = held;
                },
            );
            draw();
        }
    } else if (el('veil').hidden) {
        const { level, wave, checkpoint } = game;
        const count = game.inventory.items.length;
        game.step(Math.min(50, now - last), input);
        observeBattle();
        if (
            game.level !== level ||
            game.wave !== wave ||
            count !== game.inventory.items.length ||
            checkpoint !== game.checkpoint ||
            !game.hp
        )
            save();
        if (game.hp <= 0) {
            defeated();
        } else if (game.level > level) {
            if(level<R.gearAt && game.level>=R.gearAt)notice('首件装备落地，靠近拾取');
        }
        draw();
    }
    if (!document.hidden)
        mix.scene(false, bagVisible, !el('veil').hidden || !game.hp || !!online?.status, !!online?.rescue);
    last = now;
    requestAnimationFrame(frame);
}
actorsReady
    .then(() => {
        loaded = true;
        if (directParty) {
            draw();
            lobby();
        } else resume();
        requestAnimationFrame(frame);
    })
    .catch(
        () => (el('hint').textContent = '素材加载失败，请检查 client/assets'),
    );
