import { views } from '../../shared/waves.ts';
import { SkillDemo } from './demo.ts';
import { Tones, type AudioHost } from './tones.ts';
import { GameAudio } from './gameAudio.ts';
import { AudioPanel } from './audioPanel.ts';
declare const AUDIO_PREVIEW: boolean;
import { Rewards } from './rewards.ts';
import { Bestiary } from './bestiary.ts';
import { PartyLink, type Room } from '../partyLink.ts';
import { miniTransport, type RequestHost } from './transport.ts';
import { Lobby } from './lobby.ts';
import { drawTeam, canRescue } from './peers.ts';
import { label, pill } from './hud.ts';
import type { Command } from '../../shared/partyActions.ts';
declare const PARTY_URL: string;
import { MINI as C } from '../../configs/mini.ts';
import { choosing, pendingUpgrade } from './hud.ts';
import { viewport, loadImages, type Host } from './host.ts';
import { loadCharacters } from './save.ts';
import { Roster } from './roster.ts';
import { SkillBook } from './skills.ts';
import { comboTip, info } from '../skillInfo.ts';
import { RULES } from '../../configs/battle.ts';
import { SKILLS, type BaseJob } from '../../configs/skills.ts';
import { Fitting } from './fitting.ts';
import { drawField } from './field.ts';
import { view as actionView } from '../actionPolish.ts';
import { drawHurtFlash } from '../hurtFlash.ts';
import { drawHud, hitHud, type HudState } from './hud.ts';
import { protectionHint } from '../../shared/survival.ts';
import { Bag } from './bag.ts';
import { applyGear } from './gearCommand.ts';
import { WorldMap, type MapAction } from './map.ts';
import { CampPanel, type CampAction } from './camp.ts';
import { checkArrival, exploreCommand, exploreAction } from './exploration.ts';

import { Hd, type Pack } from './hd.ts';
import { drawQuality, tapQuality } from './hdPanel.ts';
declare const HD_PACK: Pack | undefined;
declare const PLATFORM: 'wx' | 'tt';
declare const wx: Host, tt: Host;

function start(host: Host & Partial<RequestHost> & AudioHost) {
    const canvas = host.createCanvas();
    const fitting = new Fitting(host, canvas);
    const hd = typeof HD_PACK !== 'undefined' && HD_PACK ? new Hd(host, HD_PACK, PLATFORM, schedule, resize) : undefined;
    let view = viewport(host);
    const g = canvas.getContext('2d')!;
    const mix = new GameAudio(host, hd);
    const storage = typeof AUDIO_PREVIEW !== 'undefined' && AUDIO_PREVIEW ? {
        getStorageSync: (key: string) => host.getStorageSync('audio-test.' + key),
        setStorageSync: (key: string, value: string) => host.setStorageSync('audio-test.' + key, value),
    } : host;
    const { slots, initial } = loadCharacters(storage, PLATFORM);
    let active: BaseJob = initial ?? '剑士';
    let { store, battle: b } = slots[active];
    let roster = initial
        ? undefined
        : new Roster(slots.剑士.battle, slots.法师.battle, undefined);
    let bestiary: Bestiary | undefined;
    let demo: SkillDemo | undefined;
    let book: SkillBook | undefined;
    let map: WorldMap | undefined, camp: CampPanel | undefined;
    let mapFinger: number | undefined,
        noticeUntil = 0;
    let bag: Bag | undefined;
    let sparkleTimer: ReturnType<typeof setTimeout> | undefined;
    const tones = new Tones(host);
    const rewards = new Rewards(tones, PLATFORM, storage, mix);
    const audioPanel = mix ? new AudioPanel(mix, storage, PLATFORM) : undefined;
    rewards.observe(b, true);
    const state: HudState = {
        rewards,
        paused: !!initial,
        stick: null,
        notice: '',
    };
    const input = { x: 0, y: 0 };
    let finger: number | undefined;
    let images: Record<string, HTMLImageElement> | undefined;
    let hidden = false,
        failed = false,
        last: number | undefined,
        debt = 0,
        scheduled = false;
    let savedAt = b.timer,
        savedCheck = b.checkpoint;
    let link: PartyLink | undefined,
        lobby: Lobby | undefined,
        rescueFinger: number | undefined;
    let message = '';
    const prefKey = 'endless-realm.mini.' + PLATFORM + '.party.v1';
    const code = () => String(Math.floor(100000 + Math.random() * 900000));
    function openLobby() {
        slots[active].battle = b;
        let opts: Partial<Room> = {};
        try {
            opts = JSON.parse(String(storage.getStorageSync(prefKey))) || {};
        } catch {}
        lobby = new Lobby({
            platform: PLATFORM,
            account:
                typeof opts.account === 'string' && /^\d{6}$/.test(opts.account)
                    ? opts.account
                    : code(),
            room:
                typeof opts.room === 'string' && /^\d{6}$/.test(opts.room)
                    ? opts.room
                    : code(),
            seat: opts.seat ?? 1,
            job: active,
        });
        message = host.request
            ? '单机进度独立 · 同平台好友输入相同房号'
            : '请用 start-mini.cmd 启动本机联机';
    }
    function exitParty(reason?: string) {
        audioPanel?.close();
        const prev = link;
        release();
        link = undefined;
        if (prev) mix?.ui('leave');
        prev?.leave();
        b = slots[active].battle;
        bag = camp = map = book = demo = bestiary = undefined;
        mapFinger = undefined;
        state.paused = true;
        state.online = undefined;
        rewards.observe(b, true);
        state.picking = false;
        state.notice = '';
        last = undefined;
        debt = 0;
        lobby = reason && prev ? new Lobby(prev.opts) : undefined;
        message = reason || '';
        schedule();
    }
    function connect(opts: Room) {
        if (!host.request || link) return;
        const session = new PartyLink(
            opts,
            () => input,
            (battle, first) => {
                if (link !== session) return;
                b = battle;
                if (first) {
                    lobby = undefined;
                    state.online = opts.room + ' · ' + opts.seat + '号';
                    state.paused = false;

                    release();
                    try {
                        storage.setStorageSync(prefKey, JSON.stringify(opts));
                        notify('已进入好友世界 · ' + opts.room);
                    } catch {
                        notify(
                            '账号未记住，请记录 ' + opts.account + ' 和房号',
                        );
                    }
                }
                if (b.timer >= noticeUntil) state.notice = '';
                if (!b.hp || !pendingUpgrade(b)) state.picking = false;
                if (!b.hp) {
                    audioPanel?.close();
                    state.paused = false;
                    bag = camp = map = book = demo = bestiary = undefined;
                    mapFinger = undefined;
                }
                if (blocked()) release();
                rewards.observe(b, first, !blocked() || b.points > 0);
                mix?.peers(b, session.peers, session.tick, first,
                    !blocked() && !canRescue(b, session.peers));
                if (first) mix?.ui('join');
                schedule();
            },
            (reason) => {
                if (link === session) exitParty(reason);
            },
            miniTransport(host as Host & RequestHost, PARTY_URL),
        );
        link = session;
        void session.join();
    }
    function send(command: Command, success = '', panel?: Bag) {
        if (!link || link.busy || link.status) {
            panel?.result(b, '正在同步，请稍后重试');
            return;
        }
        const previousPlus = mix && command.type === 'gear' && command.verb === 'enhance'
            ? b.inventory.items.find(p => p.id === command.id)?.plus : undefined;
        link.send(command, (error) => {
            if (command.type === 'quick') {
                mix?.gear(command.mode === 'recycle' ? 'batch' : 'toggle', true, !error);
                if (!error) rewards.observe(b, false, false);
            } else if (mix && command.type === 'gear') {
                const improved = command.verb !== 'enhance' || (previousPlus !== undefined &&
                    b.inventory.items.some(p => p.id === command.id && p.plus > previousPlus));
                mix.gear(command.verb, b.inventory.worn.includes(command.id), !error && improved);
            } else if (mix && command.type === 'batch') mix.gear('batch', false, !error);
            else if (!error && command.type === 'gear' && command.verb === 'toggle')
                rewards.equipped();
            if (!error && command.type === 'travel') mix?.ui('travel');
            if (!error && command.type === 'travel') rewards.observe(b, true);
            if (panel && panel === bag) panel.result(b, error || success || '装备已更新');
            else if (error || success) notify(error || success);
        });
    }
    function notify(text: string) {
        state.notice = text;
        noticeUntil = b.timer + 2400;
    }
    function handleExplore(action: MapAction | CampAction | undefined) {
        if (!action) {
            schedule();
            return;
        }
        mapFinger = undefined;
        if (action === 'camp') {
            camp = new CampPanel(b);
        } else if (action === 'close') {
            if (camp) camp = undefined;
            else map = undefined;
        } else {
            if (link) {
                if (link.busy || link.status) return;
                const { command, notice } = exploreCommand(b, action);
                send(command, notice);
                map = camp = undefined;
                return;
            }
            const result = exploreAction(b, action, (next) => store.save(next));
            mix?.ui(result.battle === b ? 'error' : typeof action === 'object' && 'travel' in action ? 'travel' : 'pin');
            b = result.battle;
            notify(result.notice);
            if (typeof action === 'object' && 'travel' in action)
                rewards.observe(b, true);
            map = camp = undefined;
        }
        schedule();
    }
    function release() {
        if (link) link.rescue = false;
        rescueFinger = undefined;
        input.x = input.y = 0;
        state.stick = null;
        finger = undefined;
    }
    function choose(job: BaseJob) {
        slots[active].battle = b;
        active = job;lastLevel=0;state.picking=false;
        store = slots[job].store;
        b = slots[job].battle;
        savedAt = b.timer;
        savedCheck = b.checkpoint;
        release();
        debt = 0;
        last = undefined;
        roster = undefined;
        state.paused = false;
        rewards.observe(b, true);
        state.notice = '';
        noticeUntil = 0;
    }
    function save() {
        if (link || lobby || !b.started || roster || book || bestiary) return;
        store.save(b);
        savedAt = b.timer;
        savedCheck = b.checkpoint;
    }
    function blocked() {
        return (
            !!lobby ||
            !!link?.status ||
            !!roster ||
            !!bestiary ||
            !!book ||
            !!bag ||
            !!map ||
            !!camp ||
            state.paused ||
            !b.hp ||
            choosing(b, state)
        );
    }
    let lastLevel=0,lastSpent=-1,stripUntil=0,opened=0;
    function render() {
        const spent=b.level-b.points;
        if(b.points && (lastLevel!==b.level || lastSpent!==spent)){
            opened=Date.now();stripUntil=Date.now()+6000;
        }
        lastLevel=b.level;lastSpent=spent;
        state.strip=!!b.points && Date.now()<stripUntil && !b.enemies.some(e=>e.warning && e.warning.y-b.player.y+e.warning.radius>=254);
        if(state.strip && !b.started && !blocked())schedule();state.fade=Math.min(1,(Date.now()-opened)/130);
        if(!b.novice)state.picking=false;
        const { dpr, scale, x, y, w, h } = view;
        g.save();
        g.scale(dpr, dpr);
        g.fillStyle = '#183e40';
        g.fillRect(0, 0, w, h);
        g.translate(x, y);
        g.scale(scale, scale);
        if (images) {
            hd?.update(
                bag ? 'bag' : bestiary ? 'guide' : roster ? 'roster' : 'field',
                bestiary?.regionTrial?.battle.isMage ?? b.isMage,
                bestiary?.regionTrial ? 'region' : bestiary?.drill?.battle.enemies[0]?.kind,
                link?.peers,
                b.enemies,
            );
            mix?.scene(!!(camp || roster || map || book || bestiary), !!bag,
                state.paused || !b.hp || !!lobby || !!link?.status, !!link && canRescue(b, link.peers));
            rewards.show(
                !blocked() &&
                    !b.warning &&
                    (!link || !canRescue(b, link.peers)),
            );
            if (!roster && !demo && !bag) {
                g.save();
                if(link){g.beginPath();g.rect(0,0,390,693);g.clip()}
                drawField(
                    g,
                    b,
                    images,
                    b.timer,
                    link?.peers,
                    rewards.spoils.showsFull,
                    !!link?.status,
                    link ? 360 : Math.max(345 + y / scale, (h - y) / scale - 345) + 12,
                );
                if (!blocked()) rewards.pulse.draw(g, b);
                g.restore();
                // 回到真实屏幕边缘，避开长屏安全区和联机战场的裁剪框。
                if (!actionView.reduced && !blocked())
                    drawHurtFlash(g, b, w / scale, h / scale, link?.hurtMs, -x / scale, -y / scale);
            }
            if (lobby) lobby.draw(g, message, !!link);
            else if (roster) roster.draw(g, images);
            else if (bestiary) bestiary.draw(g, images);
            else if (demo) demo.draw(g, images, !!link);
            else if (book) book.draw(g, b, images);
            else if (camp) camp.draw(g, b, images);
            else if (map) map.draw(g, b, images.map_sprites, images.map_frame);
            else if (bag) bag.draw(g, b, images, fitting, view);
            else
                drawHud(
                    g,
                    b,
                    state,
                    images.gear,
                    b.isMage ? images.mage : images.hero,
                    images.map_button,
                );
            if (audioPanel && state.paused && !lobby && !roster && !bestiary && !book && !camp && !map && !bag)
                audioPanel.draw(g, rewards.enabled);
            if (hd && !audioPanel?.open && state.paused && !lobby && !roster && !bestiary && !book && !camp && !map && !bag)
                drawQuality(g, hd);
            if (link && !lobby) {
                if (!state.paused && (!blocked() || !b.hp))
                    drawTeam(
                        g,
                        b,
                        link.peers,
                        link.opts.seat,
                        link.opts.room,
                        link.rescue,
                    );
                if (link.status) {
                    g.save();
                    g.textAlign = 'center';
                    g.textBaseline = 'middle';
                    pill(g, 65, 56, 260, 32, 16, '#8e3939');
                    label(g, link.status, 195, 72, 15);
                    g.restore();
                }
            }
            if (!link && !lobby && !store.writable && !roster) {
                g.textAlign = 'center';
                g.fillStyle = '#842426';
                g.font = 'bold 13px sans-serif';
                g.fillText('存档异常 · 已保护原记录，本次不保存', 195, 615);
            }
        } else {
            g.textAlign = 'center';
            g.fillStyle = '#fff6c4';
            g.font = 'bold 28px sans-serif';
            g.fillText('晨 曦 谷', 195, 310);
            g.font = '16px sans-serif';
            g.fillText(
                failed ? '素材加载失败 · 轻触重试' : '正在前往晨曦谷…',
                195,
                365,
            );
        }
        g.restore();
    }
    function resize() {
        bestiary?.drill?.suspend();
        bag?.cancelTurn();
        mapFinger = undefined;
        view = viewport(host);
        if (hd) view.dpr = hd.dpr((host.getWindowInfo?.() ?? host.getSystemInfoSync()).pixelRatio || 1);
        canvas.width = Math.round(view.w * view.dpr);
        canvas.height = Math.round(view.h * view.dpr);
        release();
        render();
    }
    function schedule() {
        if (hidden || scheduled || !images) return;
        scheduled = true;
        requestAnimationFrame(frame);
    }
    function frame(now: number) {
        scheduled = false;
        if (hidden) return;
        if (bestiary?.drill) {
            bestiary.drill.update(Number.isFinite(now) ? now : Date.now());
            if (bestiary.drill.playing) schedule();
            render();
            return;
        }
        if (demo) {
            link?.interpolate();
            demo.update(Number.isFinite(now) ? now : Date.now());
            if (demo.playing || link) schedule();
            render();
            return;
        }
        if (link || lobby) {
            if (link && !lobby) {
                link.interpolate();
                if (link.status || (link.rescue && !canRescue(b, link.peers)))
                    release();
                schedule();
            }
            render();
            return;
        }
        if (!Number.isFinite(now)) now = Date.now();
        debt = Math.min(
            C.frameMs * C.catchup,
            debt + Math.max(0, now - (last ?? now)),
        );
        last = now;
        const wasStarted = b.started;
        while (debt >= C.frameMs && !blocked()) {
            views.set(b.player,{left:195+view.x/view.scale,right:(view.w-view.x)/view.scale-195,
                top:345+view.y/view.scale,bottom:(view.h-view.y)/view.scale-345});
            b.step(C.frameMs, input);
            if (b.timer >= noticeUntil) state.notice = '';
            if (checkArrival(b) && !state.notice) notify('已到达目的地');
            rewards.observe(b);
            debt -= C.frameMs;
        }
        if (blocked()) {
            release();
            debt = 0;
            last = undefined;
            if (!bag && !camp && !map) save();
            if (bag?.animating) schedule();
        } else {
            if (
                (!wasStarted && b.started) ||
                b.timer - savedAt >= C.autosaveMs ||
                (savedCheck !== b.checkpoint && b.timer - savedAt >= 1000)
            )
                save();
            if (b.started || state.stick) schedule();
        }
        render();
        // 离线背包暂停战斗，仅在展示模型或高品质物品时低频刷新。
        if (bag?.idleEffects && !scheduled && sparkleTimer === undefined) {
            sparkleTimer = setTimeout(() => {
                sparkleTimer = undefined;
                if (bag?.idleEffects) schedule();
            }, 125);
        }
    }
    function load() {
        failed = false;
        render();
        loadImages(host).then(
            (result) => {
                images = result;
                hd?.attach(result);
                if (!hidden) schedule();
            },
            (error) => {
                console.error(error);
                failed = true;
                render();
            },
        );
    }
    type Touch={identifier:number; clientX:number;clientY:number};
    let tap:{t:Touch;slot:number;spent:number;hero:typeof b}|undefined, lock=0;
    host.onTouchStart(({changedTouches})=>{for(const t of changedTouches)press(t,false)});
    function press(t:Touch,up:boolean){
        if (hidden) return;
        if (failed) return load();
        if (!images) return;

        if (!t) return;
        mix?.unlock();
        const x = (t.clientX - view.x) / view.scale,
            y = (t.clientY - view.y) / view.scale;
        if (state.paused && !lobby && !roster && !bestiary && !book && !camp && !map && !bag &&
            ((hd && !audioPanel?.open && tapQuality(hd, x, y)) || audioPanel?.start(t.identifier, x, y))) {
            schedule();
            return;
        }
        if (lobby) {
            const picked = lobby.touch(x, y);
            if (picked === 'close') exitParty();
            else if (picked) connect(picked);
            schedule();
            return;
        }
        if (roster) {
            const choice = roster.touch(x, y);
            if (choice === 'close') roster = undefined;
            else if (choice) choose(choice);
            schedule();
            return;
        }
        if (bestiary) {
            if (bestiary.touch(x, y, b.isMage, t.identifier) === 'close') bestiary = undefined;
            schedule();
            return;
        }
        if (book) {
            if (demo) {
                if (demo.touch(x, y) === 'close') demo = undefined;
            } else {
                const result = book.touch(x, y);
                if (result === 'close') book = undefined;
                else if (result === 'career' && b.job !== '法师' && b.job !== '剑士')
                    demo = new SkillDemo(b.isMage ? '法师' : '剑士', 2, b.job);
                else if (typeof result === 'number')
                    demo = new SkillDemo(b.isMage ? '法师' : '剑士', result);
            }
            schedule();
            return;
        }
        if (camp) return handleExplore(camp.touch(x, y, b));
        if (map) {
            if (mapFinger !== undefined) return;
            mapFinger = t.identifier;
            return handleExplore(map.start(x, y, b));
        }
        if (bag) {
            if (bag.startTurn(t.identifier, x, y)) return;
            const trying = bag.isTrying;
            const result = bag.touch(x, y, b, link?.busy);
            if (trying !== bag.isTrying && !result) mix?.ui('fitting');
            if (result === 'close') bag = undefined;
            else if (result && 'type' in result) {
                if (link) send(result, bag.quickMessage, bag);
                else {
                    const before = b.inventory;
                    const message = applyGear(b, result, () => store.save(b));
                    mix?.gear(result.mode === 'recycle' ? 'batch' : 'toggle', true, before !== b.inventory);
                    rewards.observe(b, false, false);
                    bag.result(b, message);
                }
            }
            else if (result && link) {
                const { action, id, card, preview = '' } = result;
                send(
                    action === 'batch'
                        ? { type: 'batch', preview }
                        : { type: 'gear', verb: action, id, card, preview },
                    '',
                    bag,
                );
            } else if (result) {
                const before = b.inventory;
                const message = applyGear(b, result, () => store.save(b));
                if (mix) mix.gear(result.action, b.inventory.worn.includes(result.id),
                    before !== b.inventory && (result.action !== 'enhance' || message === '强化成功'));
                else if (message === '已穿戴' || message === '已卸下')
                    rewards.equipped();
                rewards.observe(b, false, false);
                bag.result(b, message);
            }
            schedule();
            return;
        }
        if (
            link &&
            !blocked() &&
            canRescue(b, link.peers) &&
            Math.abs(x - 315) <= 56 &&
            Math.abs(y - 470) <= 28
        ) {
            release();
            rescueFinger = t.identifier;
            link.rescue = true;
            return;
        }
        const action = hitHud(x, y, b, state);
        if (action === null) {
            if (!link?.rescue && !blocked() && finger === undefined) {
                finger = t.identifier;
                state.stick = { x, y, dx: 0, dy: 0 };
                if (!b.started) last = undefined;
                schedule();
            }
            return;
        }
        if(action==='pick') {stripUntil=state.strip?0:Date.now()+6000;opened=Date.now();}
        else if(action==='promote') state.picking=true;
        else if (action === 'later') state.picking = false;
        else if (action === 'lobby') openLobby();
        else if (action === 'leave') return exitParty();
        else if (typeof action === 'number') {
            if(!up){
                if(Date.now()>=lock && !tap)tap={t,slot:action,spent:b.level-b.points,hero:b};
                return;
            }
            lock=Date.now()+320;
            const index = b.offers[action];
            const pair = SKILLS.combos.find(
                (c) => c.active === index || c.passive === index,
            );
            const msg =
                pair && comboTip(b, index)?.changed
                    ? '组合进化 · ' + info(b, pair.active)[1]
                    : index === 2 && b.ranks[2] + 1 === RULES.evolution
                      ? '普攻进化 · ' + info(b, index)[1]
                      : '';
            const spent = b.level - b.points;
            if (link) send({ type: 'learn', index, spent }, msg);
            else {
                b.learn(index);
                if (msg && b.level - b.points > spent) notify(msg);
            }
        } else if (link && (action === 'revive' || action === 'awaken'))
            send({ type: action });
        else if (link && (action === 'branch0' || action === 'branch1'))
            send({
                type: 'promote',
                job: b.branches[action === 'branch0' ? 0 : 1],
            });
        else if (action === 'sound') {
            if (!rewards.toggle(storage)) notify('音效设置仅本次有效');
        } else if (action === 'bestiary') bestiary = new Bestiary();
        else if (action === 'roster') {
            slots[active].battle = b;
            roster = new Roster(slots.剑士.battle, slots.法师.battle, active);
        } else if (action === 'skills') book = new SkillBook(b);
        else if (action === 'pause' || action === 'resume') {
            state.paused = action === 'pause';
            mix?.ui(state.paused ? 'menu' : 'back');
        }
        else if (action === 'revive') b.revive();
        else if (action === 'awaken') b.awaken();
        else if (action === 'map') map = new WorldMap(b, link?.report);
        else if (action === 'camp') camp = new CampPanel(b);
        else if (action === 'spoils') {
            const reward = rewards.spoils.open();
            const id = reward.pieceId;
            if (id && b.inventory.items.some((p) => p.id === id)) {
                bag = new Bag(b, id, rewards.recent);
            } else if (reward.action === 'clear') {
                bag = new Bag(b, undefined, rewards.recent);
                notify('腾出空位后，走近皇冠拾取');
            } else if (reward.action === 'map' && id) {
                const target = new WorldMap(b, link?.report);
                if (target.focusBoss(b, id)) map = target;
                else notify('请走近皇冠拾取');
            }
        } else if (action === 'protect') {
            const pick = protectionHint(b);
            if (pick) bag = new Bag(b, pick.piece.id, rewards.recent);
        } else if (action === 'bag') {
            const focus = rewards.recent.open(b)?.focus;
            bag = new Bag(b, focus, rewards.recent);
        } else if (action === 'branch0' || action === 'branch1')
            b.promote(b.branches[action === 'branch0' ? 0 : 1]);
        if (blocked()) release();
        save();
        schedule();
    }
    function moved(t:Touch){return tap && Math.hypot(t.clientX-tap.t.clientX,t.clientY-tap.t.clientY)>10*view.scale}
    host.onTouchMove(({ changedTouches }) => {
        if(bestiary?.drill){
            for(const t of changedTouches)bestiary.drill.move(t.identifier,(t.clientX-view.x)/view.scale,(t.clientY-view.y)/view.scale);
            return;
        }
        for(const t of changedTouches)if(t.identifier===tap?.t.identifier && moved(t))tap=undefined;
        if (audioPanel?.open) {
            for (const t of changedTouches) audioPanel.move(t.identifier, (t.clientX - view.x) / view.scale);
            schedule();
            return;
        }
        if (bag?.rotating) {
            for (const t of changedTouches)
                bag.turn(
                    t.identifier,
                    (t.clientX - view.x) / view.scale,
                    (t.clientY - view.y) / view.scale,
                    false,
                );
            schedule();
            return;
        }
        if (map && mapFinger !== undefined) {
            for (const t of changedTouches)
                if (t.identifier === mapFinger) {
                    map.move(
                        (t.clientX - view.x) / view.scale,
                        (t.clientY - view.y) / view.scale,
                    );
                    schedule();
                }
            return;
        }
        for (const t of changedTouches)
            if (
                t.identifier === rescueFinger &&
                (Math.abs((t.clientX - view.x) / view.scale - 315) > 56 ||
                    Math.abs((t.clientY - view.y) / view.scale - 470) > 28)
            )
                release();
        const s = state.stick;
        if (!s) return;
        for (const t of changedTouches) {
            if (t.identifier !== finger) continue;
            const x = (t.clientX - view.x) / view.scale - s.x,
                y = (t.clientY - view.y) / view.scale - s.y;
            const d = Math.max(C.stickRadius, Math.hypot(x, y));
            input.x = s.dx = x / d;
            input.y = s.dy = y / d;
        }
    });
    host.onTouchEnd(({ changedTouches }) => {
        if(bestiary?.drill){
            for(const t of changedTouches)bestiary.drill.release(t.identifier);
            return;
        }
        for(const t of changedTouches)if(tap && tap.t.identifier===t.identifier){
            const valid=!moved(t)&&!blocked()&&tap.hero===b && tap.spent===b.level-b.points &&
             hitHud((t.clientX-view.x)/view.scale,(t.clientY-view.y)/view.scale,b,state)===tap.slot;
            tap=undefined;
            if(valid)press(t,true);
        }
        if (audioPanel?.open) {
            for (const t of changedTouches) audioPanel.end(t.identifier);
            schedule();
            return;
        }
        if (bag?.rotating) {
            const trying = bag.isTrying;
            for (const t of changedTouches)
                bag.turn(
                    t.identifier,
                    (t.clientX - view.x) / view.scale,
                    (t.clientY - view.y) / view.scale,
                    true,
                );
            if (trying !== bag.isTrying) mix?.ui('fitting');
            schedule();
            return;
        }
        if (map && mapFinger !== undefined) {
            const t = changedTouches.find((t) => t.identifier === mapFinger);
            if (!t) return;
            mapFinger = undefined;
            return handleExplore(
                map.end(
                    (t.clientX - view.x) / view.scale,
                    (t.clientY - view.y) / view.scale,
                    b,
                ),
            );
        }
        if (
            changedTouches.some(
                (t) => t.identifier === finger || t.identifier === rescueFinger,
            )
        ) {
            release();
            if (!b.started) schedule();
        }
    });
    host.onTouchCancel(() => {tap=undefined;
        if(bestiary?.drill){bestiary.drill.suspend();schedule();return;}
        audioPanel?.end();
        bag?.cancelTurn();
        mapFinger = undefined;
        release();
    });
    host.onHide(() => {tap=undefined;
        audioPanel?.close();
        hidden = true;
        hd?.suspend(true);
        bestiary?.drill?.suspend();
        demo = undefined;
        tones.stop();
        mix?.stop();
        if (link) exitParty('已离线 · 点进入重新连接');
        bag = undefined;
        map = camp = undefined;
        mapFinger = undefined;
        release();
        state.paused = true;
        last = undefined;
        debt = 0;
        if (images) save();
    });
    host.onShow(() => {
        if (!hidden) return;
        hidden = false;
        hd?.suspend(false);
        resize();
        schedule();
    });
    host.onWindowResize?.(resize);
    resize();
    load();
}
start(PLATFORM === 'wx' ? wx : tt);
