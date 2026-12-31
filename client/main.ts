import { primeLocalJade } from './wardrobeScene.ts';
import { primeFitting } from './partyFitting.ts';
import { appearance } from '../shared/appearance.ts';
import { leaderEdge,stickOverlap } from './leaderCues.ts';
import { warningFront } from './crowd.ts';
import { drawBossEscape } from './mini/bossEscape.ts';
const joystick = document.getElementById('stick');
import { campMail } from './campMail.ts';
import { GiftPanel } from './mini/gifts.ts';
import { syncAdTime } from '../shared/incentives.ts';
import {hazardArt} from './hazardArt.ts';
import { casterRow } from './casters.ts';
import {validateGround} from '../shared/hazards.ts';
import { poisonHud, poisonGround } from './poisonArt.ts';
import {initQuality,modes,style,peerLightning} from './skillQuality.ts';
import { peerOrigin } from './castOrigin.ts';
import { casterImage as staffImage } from './casterWeb.ts';
import { drawSpeedBook, speedRows } from './speedBook.ts';
import { BattleSpeed } from './battleSpeed.ts';
import {beginShow,show as mergeShow,showing} from './fusionShow.ts';
import {routeArrow} from './mini/adventureMap.ts';
import {webAdventure} from './adventureWeb.ts';
import {localAction} from './mini/visit.ts';
import {landing} from '../shared/contact.ts';
import {contactCues} from './contact.ts';
import { drawProtection, drawProtectionEdges } from './protection.ts';
import { drawHurtFlash } from './hurtFlash.ts';
import { crowdedOrWarned, feedbackAge, HurtCamera } from './hurtCamera.ts';
import { drawVolley, flyingShots } from './ranged.ts';
import { decodeSaveCode, encodeSaveCode, saveSnapshot } from '../shared/saveCode.ts';
import { attackFront, attackGround } from './attackFx.ts';
import { view as actionView, observe, beat, depart } from './actionPolish.ts';
import { drawRuins, isRuinGoal } from './ruinView.ts';
import { mix, sound, unlock, volumeControls, toggleSound } from './webAudio.ts';
import { KillChain } from './feedback.ts';
import { pickupTray } from './pickup.ts';
import { playerFront, reportFronts } from '../shared/fronts.ts';
import { openWorlds, openVault } from './worlds.ts';
import { PartyLink, type Room } from './partyLink.ts';
import { drawPeers, showLobby, updatePartyHud } from './partyView.ts';
import type { Command } from '../shared/partyActions.ts';
import { navigator as createNavigator } from '../shared/route.ts';
const direction = createNavigator();
import { SkillGoal, learnedMask } from './skillGoal.ts';
import { upgradeMessage } from './fusionInfo.ts';
import { choiceToggleY, serviceNearby } from './skillChoice.ts';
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
import { loadView } from '../shared/swap.ts';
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
import { actors, actorsReady, astralImage, shooters, spellLayer } from './actors.ts';
import { bagSize } from '../shared/equipment.ts';
import { GEAR } from '../configs/equipment.ts';
const el = (id: string) => document.getElementById(id)!;
const attackSheet = new Image();
attackSheet.src = 'client/assets/enemy_fx.webp';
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
const newGame = () => { const b = new Battle(mage ? '法师' : '剑士'); b.rulesMode = true; return b; };
let game = newGame();
const goals=new SkillGoal(key=>localStorage.getItem(key),(key,v)=>localStorage.setItem(key,v));
const chain = new KillChain();
const pulse = new CombatPulse();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const camera = new HurtCamera();
const speed = new BattleSpeed();
const speedButton = el('speed'), picker = el('speedPicker');
const options = picker.querySelectorAll<HTMLButtonElement>('[data-speed]');
const speedArt = new Image();
const bookCanvas = el('speedBook') as HTMLCanvasElement;
function renderBook() {
    const ctx = bookCanvas.getContext('2d')!;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,390,693);
    drawSpeedBook(ctx, speedArt.naturalWidth ? speedArt : undefined);
}
speedArt.onload = () => { if (speed.open) renderBook(); };
speedArt.src = 'client/assets/speed_book.webp';
el('cancelSpeed').onclick = () => closeSpeed();
let last: number | undefined;
function paintSpeed() {
    const value = online ? 'lock' : String(speed.rate);
    if (speedButton.dataset.rate !== value) {
        speedButton.dataset.rate = value;
        speedButton.textContent = online ? '🔒1×' : (speed.rate > 1 ? '»' : '') + speed.rate + '×';
        speedButton.setAttribute('aria-label', online ? '好友房统一使用 1 倍速' :
            speed.rate > 1 ? '当前 ' + speed.rate + ' 倍，点回常速' : '战斗倍速');
    }
    const tip = el('speedTip');
    const message = speed.open || !game.hp || !el('veil').hidden || online?.status ||
        speed.obscured(game) ? '' : speed.tip;
    if (tip.textContent !== message) tip.textContent = message;
    // 避开首领条的 y=99～135 和觉醒提示。
    tip.style.top = game.awakened > 0 ? (game.waves.phase === 'boss' ? '20%' : '14%') : '9.2%';
    speedButton.hidden = !game.hp || !!online?.status;
}
function closeSpeed() {
    speed.open = false;
    picker.hidden = true;
    speedButton.setAttribute('aria-expanded', 'false');
    last = undefined;
    paintSpeed();
}
speedButton.onclick = () => {
    if (!game.hp || connecting || hub.blocked() || !el('veil').hidden) return;
    if (online) {
        speed.notify('好友房统一使用 1×');
    } else if (speed.rate > 1) {
        speed.select(game, 1);
        last = undefined;
    } else {
        reset();
        speed.suspend();
        speed.open = true;
        renderBook();
        picker.hidden = false;
        speedButton.setAttribute('aria-expanded', 'true');
        options[0].focus({preventScroll:true});
    }
    paintSpeed();
};
picker.onclick = e => {
    if (e.target === picker) closeSpeed();
};
options.forEach((button, i) => {
    button.style.left = speedRows[i] / 390 * 100 + '%';
    button.style.width = (i ? 100 : 106) / 390 * 100 + '%';
    button.onclick = () => {
        if (!speed.open || online || !game.hp) return;
        speed.select(game, i === 0 ? 1 : i === 1 ? 2 : 3);
        closeSpeed();
    };
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        reset();
        speed.reset();
        closeSpeed();
        feedbackAge(game, true);
        if (!online && game.started && el('veil').hidden) pause();
    }
    last = undefined;
});
const tray = pickupTray(el('pickup'), el('bag'));
let previousTime = -1, previousLevel = 1, previousKills = 0;
let refreshBag: ReturnType<typeof showGear> | undefined;
function observeBattle(reset = false) {
    chain.observe(game, reset);
    const picked = tray.recent.observe(game, reset);
    pulse.observe(game, reset || !game.hp);
    const first = reset || previousTime < 0 || game.timer < previousTime;
    hub.desk.spoils.observe(game,first||!game.hp,first?0:(game.timer-previousTime)/speed.rate);
    if(hub.desk.spoils.pieceId===tray.recent.focus&&tray.recent.focus)tray.recent.remaining=0;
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
const mail=campMail('web',k=>localStorage.getItem(k),(k,v)=>localStorage.setItem(k,v));
const directParty = localServer && location.hash === '#party';
initQuality(()=>localStorage.getItem('endless-realm.effects.web'),level=>localStorage.setItem('endless-realm.effects.web',level));
const stamps=new Map<string,HTMLImageElement>();
for(const name of ['moon','fire','bolt','frost',...S.fusion.recipes.map(r=>r.icon)]){
    const img=new Image();
    img.src='client/assets/icons/'+name+'.webp';
    stamps.set(name,img);
}
function notice(text: string) {
    beginShow(game,text);
    flash = text;
    until = performance.now() + 2200;
}
function exitRoom() {
    online?.leave();
    history.replaceState(null, '', location.pathname);
    location.reload();
}
function lobby(message = '') {
    speed.reset();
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
    let fieldReady = false, prepared = false;
    const link = new PartyLink(
        options,
        () => (el('veil').hidden && !hub.blocked() && game.hp > 0 ? input : { x: 0, y: 0 }),
        (b, first) => {
            mail.observe(b);
            if (first) {
                online = link;
                connecting = false;
                groundX = NaN;
                lastFront = '';
                hub.desk.reset();
                game = b;
                goals.load(b,'web',options.account||options.room+'.'+options.seat);
                canSave = true;
                el('face').classList.toggle('mage', game.isMage);
                document.documentElement.dataset.room = options.room;
                closePanel();
                // 先画战场、收到有效心跳，再让试衣线程占用图形资源。
                requestAnimationFrame(() => requestAnimationFrame(() => { fieldReady = true; }));
            } else if (fieldReady && !prepared && b.hp && !document.hidden && !link.status) {
                prepared = true;
                if (!refreshBag) primeFitting(b.job, b.isMage, appearance(b.inventory, true));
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
    const before = cmd.type==='learn'?learnedMask(game):-1;
    const learned = cmd.type === 'learn' ? upgradeMessage(game, cmd.index) : '';
    const original = panel.firstChild;
    link.send(cmd, (error) => {
        if (!game.hp) return;
        if (error) {
            if (cmd.type === 'learn') stripUntil = 0;
            notice(error);
        } else {
            if(before>=0)goals.learned(game,before);
            if (learned) notice(learned.replace('｜',' · '));
            if (cmd.type === 'gear') mix.gear(cmd.verb, game.inventory.worn.includes(cmd.id), true);
            else if (cmd.type === 'swapBack') mix.gear('toggle',true,true);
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
                            ? '强化未成功，下次概率不变'
                            : '强化成功 +' + p.plus
                        : '装备已更新',
                );
            }
        }
        if (el('veil').hidden) return;
        if (original !== panel.firstChild) {
            // 旧面板的回调不能接管新面板，只刷新此时仍打开的背包。
            if (!error && (cmd.type === 'gear' || cmd.type === 'quick' ||
                cmd.type === 'swapBack' || cmd.type === 'batch')) refreshBag?.();
            return;
        }
        if (gearReply) gearReply(error || undefined);
        else if (!error && after) after();
        else closePanel();
    });
}
// 浏览器暂存页面后可以恢复到同一 JS 上下文。彻底关闭时仍立即离队。
window.addEventListener('pagehide', e => {
    if (e.persisted) online?.suspend();
    else online?.leave();
});
window.addEventListener('pageshow', e => {
    if (e.persisted) online?.resume();
});
window.addEventListener('online', () => online?.networkRestored());
if (mage) el('face').classList.add('mage');
const hazardAtlas=new Image();hazardAtlas.src='client/assets/hazards.png';
// 存档键不带版本号：换包或更新数值时不改键，旧键只做迁移读取。
const saveKey = 'endless-realm.save.web' + (mage ? '.mage' : '');
const LEGACY_SAVE_PREFIX = 'endless-realm.preview.';
function legacySaveKey(jobMage: boolean) {
    let best: string | null = null,
        bestVersion = -1;
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i) || '';
            if (!key.startsWith(LEGACY_SAVE_PREFIX)) continue;
            if (key.endsWith('.mage') !== jobMage) continue;
            const version = Number(key.slice(LEGACY_SAVE_PREFIX.length, jobMage ? -5 : undefined));
            if (!Number.isFinite(version) || version <= bestVersion) continue;
            bestVersion = version;
            best = key;
        }
    } catch {}
    return best;
}
function saveText(jobMage: boolean) {
    const key = 'endless-realm.save.web' + (jobMage ? '.mage' : '');
    const raw = localStorage.getItem(key);
    if (raw !== null) return { raw, legacy: false };
    const old = legacySaveKey(jobMage);
    const legacy = old ? localStorage.getItem(old) : null;
    return { raw: legacy, legacy: !!legacy };
}
let canSave = true;
let loaded = false;
let previous: string | null = null;
function save() { persist(false); }
function persist(checkWrite:boolean) {
    if (online || directParty || !canSave || !loaded) return false;
    try {
        if (previous !== localStorage.getItem(saveKey)) {
            canSave = false;
            return;
        }
        const raw = JSON.stringify({ ...game, effects: [] });
        try {
            localStorage.setItem(saveKey, raw);
        } catch (e) {
            if (!checkWrite) throw e;
        }
        if (checkWrite) {
            const stored = localStorage.getItem(saveKey);
            if (stored === previous) return false;
            if (stored !== raw) throw Error('存档已变更');
        }
        previous = raw;
        return true;
    } catch {
        canSave = false;
    }
}
function resume() {
    try {
        const stored = saveText(mage);
        const raw = stored.raw;
        previous = raw !== null && !stored.legacy ? raw : null;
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
            if (key!=='journal' && Object.hasOwn(state, key)) Reflect.set(fresh, key, state[key]);
        }
        fresh.restorePairs();validateGround(fresh);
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
        // 旧版本键读到进度后立即写入稳定键，后续换包只认新键。
        if (stored.legacy) {
            try {
                const text = JSON.stringify({ ...fresh, effects: [] });
                localStorage.setItem(saveKey, text);
                previous = text;
            } catch {}
        }
        goals.load(game,'web');
        observeBattle(true);
        feedbackAge(game, true);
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
    if (speed.open) {
        e.preventDefault();
        if (e.code === 'Escape' && !e.repeat) closeSpeed();
        if (e.code === 'Tab') {
            const i = Array.from(options).findIndex(b=>b === document.activeElement);
            options[(i + (e.shiftKey ? 2 : 1)) % 3].focus();
        }
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat)
            options.forEach(b => { if (b === document.activeElement) b.click(); });
        return;
    }
    if(hub.desk.bonus?.view)return;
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
    if(hub.desk.bonus?.view){hub.desk.bonus.suspend();return}
    if (!online && game.started && el('veil').hidden) pause();
};
const panel = document.querySelector('section')!;
function show(title: string, desc: string) {
    closeSpeed();
    speed.suspend();
    refreshBag = undefined;
    mix.endPreview();
    reset();
    el('pickup').hidden = true;
    el('veil').hidden = false;
    feedbackAge(game, true);
    if (camera.active) draw();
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
    last = undefined;
    refreshBag = undefined;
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
    appendSkills(panel, game,(cmd,done)=>{
        if(online)return command(cmd,undefined,done);
        const error=game.switchPair(cmd.recipe,cmd.version,cmd.spent);
        if(!error)save();
        done(error||(!canSave?'搭配仅本次有效':undefined));
    },goals,()=>{closePanel();stripUntil=game.timer+6000;stamp='';draw()});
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
function copySaveCode() {
    if (online) return notice('联机中请先离队再导出');
    const code = encodeSaveCode(saveSnapshot(game, 'web'));
    const fallback = () => {
        window.prompt('复制下面的存档码，粘贴到另一端导入', code);
    };
    try {
        if (navigator.clipboard?.writeText)
            navigator.clipboard.writeText(code).then(
                () => notice('存档码已复制 · 在另一端导入'),
                fallback,
            );
        else fallback();
    } catch {
        fallback();
    }
}
function importSaveCode() {
    if (online) return notice('联机中请先离队再导入');
    const accept = (text: string | null) => {
        if (!text) return;
        const result = decodeSaveCode(text);
        if (!result.ok) return notice(result.error);
        const battle = result.snapshot.battle as Record<string, unknown>;
        if (typeof battle.isMage === 'boolean' && battle.isMage !== mage)
            return notice(
                '职业不匹配 · 请先切换到' +
                    (battle.isMage ? '法师' : '剑士') +
                    '再导入',
            );
        if (
            !window.confirm(
                '导入将覆盖当前进度（' +
                    game.job +
                    ' Lv.' +
                    game.level +
                    '），确定继续？',
            )
        )
            return;
        try {
            localStorage.setItem(saveKey, JSON.stringify({ ...battle, effects: [] }));
        } catch {
            return notice('导入写入失败 · 原存档保留');
        }
        location.reload();
    };
    try {
        if (navigator.clipboard?.readText)
            navigator.clipboard.readText().then(accept, () => accept(window.prompt('粘贴存档码')));
        else accept(window.prompt('粘贴存档码'));
    } catch {
        accept(window.prompt('粘贴存档码'));
    }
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
    button('冒险手册',()=>{closePanel();hub.desk.openChapter('guide')});
    button('战斗统计',()=>{closePanel();hub.desk.openChapter('stats')});
    button('特效 · '+modes[style.level],()=>{style.change((style.level+1)%3);pause()});
    button('音效　' + (sound ? '开启' : '关闭'), () => {
        if (!toggleSound()) notice('音效设置仅本次有效');
        pause();
    });
    button('音量调节', () => {
        show('音量调节', sound ? '拖动滑杆，松开试听' : '音效已关闭，设置将在开启后生效');
        volumeControls(panel, notice);
        button('返回', pause, 'go');
    });
    button('导出存档码', copySaveCode);
    button('导入存档码', importSaveCode);
    if (online) {
        if (game.level >= S.unlock) button('查看技能', build, goals.unread?'goal-dot':'');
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
    if (game.level >= S.unlock) button('查看技能', build, goals.unread?'goal-dot':'');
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
            speed.reset();
            hub.desk.reset();
            const {day,counts,serial,issued,boxes}=game.benefits;
            game = newGame();
            Object.assign(game.benefits,{day,counts,serial,issued,boxes});
            goals.load(game,'web');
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
row.id='slowRow';
branch.id='slowBranch';
branch.innerHTML='<span><img alt="" src="client/assets/jade_wings.webp" draggable="false"><b>转职</b></span>';
const wings=branch.querySelector('img')!;
wings.onerror=()=>{wings.hidden=true};
const introduced=new Set<string>();
let canceled=false;
branch.onpointerdown=()=>{canceled=false};
branch.onpointercancel=()=>{canceled=true};
branch.onpointermove=branch.onpointerup=e=>{
    if (!e.buttons && e.type!=='pointerup') return;
    const r=branch.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)
        canceled=true;
};
branch.onclick=e=>{
    if ((e.detail && canceled) || branch.hidden || !el('veil').hidden || speed.open) return;
    upgrade();
};
el('veil').before(row,branch);
let stripUntil=0,stamp='',lock=0;
function strip(){
    const key=[game.job,game.level,game.points,game.benefits.rolls,goals.target,game.activeGroup].join('/');
    branch.hidden=hub.blocked()||!game.novice||game.level<R.promotionAt||!el('veil').hidden||!game.hp;
    if (!branch.hidden && !introduced.has(game.job)) {
        introduced.add(game.job);
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
            wings.animate([{filter:'brightness(1)'},{filter:'brightness(1.4)'},{filter:'brightness(1)'}],550);
    }
    if(key!==stamp){
        el('face').classList.toggle('rage',game.job==='血怒战士');
        el('face').classList.toggle('vanguard',game.job==='剑士');
        stamp=key;stripUntil=game.timer+6000;row.replaceChildren();
        const portrait=el('face').style, caster=casterRow(game.job);
        if(caster>=0) portrait.background='#cdbafa url(client/assets/casters.webp) 76.27% '+((caster+.032)*100/2.44)+'% / 1785.71%';
        else if(portrait.backgroundImage.includes('casters.webp'))portrait.removeProperty('background');
        if(game.points)appendChoices(row,game,i=>{
            if(row.hidden || key!==stamp || performance.now()<lock || !game.hp || !el('veil').hidden)return;
            lock=performance.now()+320;
            if(online)command({type:'learn',index:i,spent:game.level-game.points});
            else {
                const msg = upgradeMessage(game, i), before = game.points;
                const mask=learnedMask(game);
                game.learn(i);
                if(game.points<before)goals.learned(game,mask);
                if (msg && game.points < before) notice(msg.replace('｜',' · '));
                save();
                draw();
            }
        },goals.target);
    }
    row.hidden=hub.blocked()||game.enemies.some(e=>e.warning && e.warning.y-game.player.y+e.warning.radius>=220)||!game.points||game.timer>=stripUntil||!el('veil').hidden||!game.hp;
}
function bag(fromCard = false,focus?:number) {
    show('', '');
    const recent = tray.recent.open(game);
    const overview = !fromCard && (tray.recent.action==='upgrade' ||
        (recent && loadView(game.inventory,game.level,game.job,recent.focus,game.extras[3])));
    refreshBag = showGear(
        panel,
        game.inventory,
        game.level,
        (checkWrite = false) => {
            const hp = game.hp;
            const marks=game.milestones;game.noticeSet();
            game.hp = Math.min(game.maxHealth, hp);
            if (!persist(checkWrite)) { game.milestones=marks;game.hp = hp; return false; }
            mix.ui('accept');
            return true;
        },
        closePanel,
        game.job,
        online ? (cmd, done) => command(cmd, undefined, (error) => done(game.inventory, error)) : undefined,
        focus?{focus,ids:tray.recent.ids,read:id=>tray.recent.ids.delete(id)}:overview||focus===0 ? undefined : recent,
        undefined, () => game,
        (verb,id)=>{closePanel();hub.desk.b=game;hub.desk.access(verb,id)},
    );
}
el('pickup').onclick = () => {
    if (!el('veil').hidden || !game.hp || !tray.recent.focus) return;
    bag(true);
};
el('face').onclick = characters;
el('settings').onclick = pause;
// 网页的原生按钮和画布背包共用右上热区，升级点独占下方一行。
el('bag').style.cssText = 'left:auto;right:2%;top:10%;width:16%;height:9%;opacity:0';
const later = el('later');
el('later').onclick=()=>{stripUntil=row.hidden?game.timer+6000:0;draw()};
el('bag').onclick = () => {
    if (game.level >= 3 && !game.points) return bag();
    hub.desk.b = game;
    hub.desk.open('bag');
};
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
                [game.front || playerFront(game.player)]: game,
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
    actionView.reduced = reduced.matches;
    const contactMs = feedbackAge(game, !el('veil').hidden || document.hidden || !!online?.status, online?.hurtMs, speed.rate);
    const ms = reduced.matches ? Infinity : contactMs;
    camera.sample(game, ms);
    const dx = 195 - p.x + camera.x,
        dy = 345 - p.y + camera.y;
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
            staffOffset = scene(game, input, now, !!astralImage(game));
        } catch (error) {
            console.warn(error);
            mode(false);
        }
    }
    g.clearRect(0, 0, 390, 693);
    g.save();
    const calm = reduced.matches || game.enemies.length > 24 || game.enemies.some(e => !!e.warning);
    observe(game, calm);
    const shake = beat.camera(game.timer, calm, camera.active);
    // WebGL 层按实际显示尺寸移动，和地表、预警及角色使用同一组战场坐标。
    stage.style.translate = camera.x || shake
        ? `${camera.x * 100 / 390}% ${(camera.y + shake) * 100 / 693}%` : '';
    g.translate(dx, dy + shake);
    const ground = stage.hidden ? g : scenery!;
    if (ground !== g) {
        ground.clearRect(0, 0, 390, 693);
        ground.save();
        ground.translate(dx, dy + shake);
    }
    glints(ground, world, p, now);
    drawCamps(ground, game);
    hazardArt(ground,game,hazardAtlas);
    drawLandmarks(ground, world, p);
    const ruinHint = drawRuins(ground, game, now, reduced.matches);
    const fx = attackSheet.naturalWidth ? attackSheet : undefined;
    const liteFx = reduced.matches || game.effects.length > 36 || crowdedOrWarned(game);
    if(online)peerLightning(ground,game,online.peers,liteFx,p=>staffImage(p.job)?peerOrigin(p,liteFx||style.lite,true):undefined);
    poisonGround(ground,game,liteFx,shooters);
    attackGround(ground, game, fx, liteFx, reduced.matches);
    const detail = spellLayer(ground, game, now, reduced.matches, staffOffset, !stage.hidden, online?.peers);
    if (!detail.quiet) for (const f of game.effects)
        if (f.kind === 'burst') depart(ground, f);
    drawLoot(ground, game);
    const protectedNow = game.shield > 0 && !online?.status;
    if (protectedNow) drawProtectionEdges(ground, game, style.lite || reduced.matches, online?.peers);
    const escape = drawHeading(ground, game, detail.quiet);
    if (!detail.quiet) pulse.draw(ground, game);
    if (ground !== g) ground.restore();
    if (online) drawPeers(g, game, online.peers, now, detail.quiet);
    actors(g, game, input, now, !stage.hidden, detail);
    attackFront(g, game, fx, liteFx, contactMs);
    if (protectedNow) drawProtection(g, game, online?.peers);
    contactCues(g,game,online?.peers);
    drawVolley(g, game, fx, liteFx, shooters, true);
    if (warningFront(g, game, now, detail.quiet)) for (const e of game.enemies) {
        if (e.warning && (e.boss || e.affix)) leaderEdge(g,e,p,!!online?.peers.length||game.enemies.length>24);
    }
    if(joystick){
        const covered=stickOverlap(game,68-dx,551-dy,46);
        const opacity=covered?'.38':'';
        if(joystick.style.opacity!==opacity){
            joystick.style.opacity=opacity;
            joystick.style.backdropFilter=covered?'none':'';
        }
    }
    drawBossEscape(g, game, escape);
    flyingShots(g, game, fx, liteFx, shooters);
    drawLost(g, game.lost, p);
    g.restore();
    if (ms < Infinity) drawHurtFlash(g, game, 390, 693, ms);
    drawBossHud(g, game.enemies);
    poisonHud(g,game,85);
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
            routeArrow(g,game,Math.atan2(y,x),d);
        }
    }
    const area = regionAt(world, p);
    el('map').hidden = true;
    el('location').hidden = true;
    el('level').textContent = 'Lv.' + game.level;
    el('hp').style.width = (100 * game.hp) / game.maxHealth + '%';
    el('xp').style.width = (100 * game.xp) / game.goal + '%';
    el('location').textContent = area.name + ' · 第' + game.wave + '波';
    paintSpeed();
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
    el('camp').hidden = true;
    const merge=showing(game,reduced.matches||!el('veil').hidden||!!online?.status||ms<180||now>=until);
    if(merge)mergeShow(g,game,(key,d)=>{
        const img=stamps.get(key);
        if(img?.naturalWidth)g.drawImage(img,-d/2,-d/2,d,d);
    },key=>mix.ui(key));
    el('settings').toggleAttribute('data-goal',!!goals.unread);
    const fresh=goals.notice(game,merge||now<until||!el('veil').hidden||!row.hidden||!!online?.status);
    const hint = fresh?fresh.title+' · '+fresh.detail:merge?'': 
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
            now >= until && !fresh &&
            !game.warning && !hub.desk.spoils.receipt && !hub.blocked() &&
            (!game.points || row.hidden || !(tray.recent.action || tray.recent.stones)) &&
            (!online || !document.querySelector('.party-help:not([hidden])')),
    );
    hub.desk.quiet=pickup||!!document.querySelector('.party-help:not([hidden])');
    el('hint').hidden = !hint || pickup || !!hub.desk.spoils.receipt || hub.blocked();
    el('bag').hidden = !game.gear;
    strip();
    later.hidden = !game.points || !game.hp || hub.blocked() || !el('veil').hidden;
    if (!later.hidden) {
        later.classList.toggle('upper', choiceToggleY(game) === 232);
        later.classList.toggle('folded', row.hidden);
        const prompt = row.hidden ? '升级 ' : '收起 ';
        if (later.textContent !== prompt + '×' + game.points)
            later.innerHTML = prompt + '<b>×' + game.points + '</b>';
        row.classList.toggle('service', serviceNearby(game));
    }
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
function defeated(){reset();el('veil').hidden=true;}
const hub=webAdventure(()=>game,()=>online,canvas,()=>loaded&&el('veil').hidden&&!speed.open,reset,(kind,id)=>{
    if(kind==='camp'){
        show('','');
        openCamp(panel,game,save,closePanel,bag,online?(cmd)=>command(cmd):undefined);
    }else if(kind==='pause')pause();
    else if(kind==='promote')upgrade();
    else {
        bag(false,id);
        if(kind==='auto')panel.querySelector<HTMLButtonElement>('[data-cmd="settings"]')?.click();
    }
},(cmd,done)=>{
    if(online){
        if(!online.active||online.status||online.busy)return done('正在同步，请稍后重试');
        online.send(cmd,error=>{hub.desk.b=game;done(error)});return;
    }
    const error=localAction(game,cmd,next=>{
        if(!canSave||!loaded||directParty||previous!==localStorage.getItem(saveKey))return false;
        const raw=JSON.stringify({...next,effects:[]});
        localStorage.setItem(saveKey,raw);
        if(localStorage.getItem(saveKey)!==raw)return false;
        previous=raw;return true;
    });
    if(!error)observeBattle(true);
    done(error);
});
hub.desk.goals=goals;
hub.desk.bonus=new GiftPanel({
    get:()=>game,solo:()=>!connecting&&!online&&!directParty,
    peer:()=>JSON.parse(saveText(!mage).raw||'{}').benefits,
    wake:()=>{reset();last=undefined},
    write:next=>{
        if(!canSave||!loaded||directParty||previous!==localStorage.getItem(saveKey))return false;
        const raw=JSON.stringify({...next,effects:[]});
        try{localStorage.setItem(saveKey,raw)}catch{}
        if(localStorage.getItem(saveKey)!==raw)return false;
        previous=raw;
        return true;
    }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)hub.desk.bonus?.suspend()});
if(localServer)void fetch('/party',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"adTime"}'})
    .then(r=>r.json()).then(data=>syncAdTime(data.time)).catch(()=>{});
function advance(ms: number, lootMs: number) {
    const { level, wave, checkpoint } = game;
    const count = game.inventory.items.length;
    game.step(ms, input, lootMs, row.hidden?speed.rate:0, () => {
        hub.desk.send({type:'advanceMap'}, err=>{
            if(!err)reset();
            notice(err||'已到达同级营地');
        });
    });
    const extra = ms - ms / speed.rate;
    if (stripUntil > 0) stripUntil += extra;
    goals.extendNotice(extra);
    observeBattle();
    if (
        game.level !== level ||
        game.wave !== wave ||
        count !== game.inventory.items.length ||
        game.effects.some(f => f.automatic === 'salvage' && f.time === 0) ||
        checkpoint !== game.checkpoint ||
        !game.hp
    ) save();
    if (level < R.gearAt && game.level >= R.gearAt) notice('首件装备落地，靠近拾取');
}
function localRest() {
    return loaded && !online && !directParty && !connecting && !document.hidden &&
        !refreshBag && game.hp > 0 && game.job === '御剑使' &&
        (!el('veil').hidden || (game.waves.phase === 'rest' && !input.x && !input.y));
}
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
            if (!refreshBag || el('veil').hidden) draw();
        }
    } else if (el('veil').hidden && !hub.blocked() && !speed.open && !document.hidden) {
        const elapsed = Math.max(0, now - (last ?? now));
        if (speed.rate === 1) {
            if (elapsed) advance(Math.min(50, elapsed), elapsed);
        } else speed.run(game, elapsed, advance);
        if (game.hp <= 0) defeated();
        draw();
    }
    if (!document.hidden)
        mix.scene(false, !!refreshBag, speed.open || !el('veil').hidden || !game.hp || !!online?.status, !!online?.rescue);
    if (!online && hub.blocked()) speed.suspend();
    if (!speed.open) hub.draw();
    if (localRest()) primeLocalJade(game.inventory, localRest);
    last = now;
    requestAnimationFrame(frame);
}
actorsReady
    .then(() => {
        loaded = true;
        if (directParty) {
            draw();
            lobby();
        } else {goals.load(game,'web');resume();mail.deliver(game)}
        requestAnimationFrame(frame);
    })
    .catch(
        () => (el('hint').textContent = '素材加载失败，请检查 client/assets'),
    );
