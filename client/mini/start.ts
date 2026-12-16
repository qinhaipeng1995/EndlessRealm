import { SkillDemo } from './demo.ts';
import { Tones, type AudioHost } from './tones.ts';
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
import { drawField } from './field.ts';
import { drawHud, hitHud, type HudState } from './hud.ts';
import { Bag } from './bag.ts';
import { applyGear } from './gearCommand.ts';
import { WorldMap, type MapAction } from './map.ts';
import { CampPanel, type CampAction } from './camp.ts';
import { checkArrival, exploreCommand, exploreAction } from './exploration.ts';

declare const PLATFORM: 'wx' | 'tt';
declare const wx: Host, tt: Host;

function start(host: Host & Partial<RequestHost> & AudioHost) {
    const canvas = host.createCanvas();
    let view = viewport(host);
    const g = canvas.getContext('2d')!;
    const { slots, initial } = loadCharacters(host, PLATFORM);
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
    const tones = new Tones(host);
    const rewards = new Rewards(tones, PLATFORM, host);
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
            opts = JSON.parse(String(host.getStorageSync(prefKey))) || {};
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
        const prev = link;
        release();
        link = undefined;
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
                        host.setStorageSync(prefKey, JSON.stringify(opts));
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
                    state.paused = false;
                    bag = camp = map = book = demo = bestiary = undefined;
                    mapFinger = undefined;
                }
                if (blocked()) release();
                rewards.observe(b, first, !blocked() || b.points > 0);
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
        link.send(command, (error) => {
            if (!error && command.type === 'gear' && command.verb === 'toggle')
                rewards.equipped();
            if (!error && command.type === 'travel') rewards.observe(b, true);
            if (panel && panel === bag) panel.result(b, error || '装备已更新');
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
        active = job;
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
    function render() {
        const { dpr, scale, x, y, w, h } = view;
        g.save();
        g.scale(dpr, dpr);
        g.fillStyle = '#183e40';
        g.fillRect(0, 0, w, h);
        g.translate(x, y);
        g.scale(scale, scale);
        if (images) {
            rewards.show(
                !blocked() &&
                    !b.warning &&
                    (!link || !canRescue(b, link.peers)),
            );
            if (!roster && !demo) {
                g.save();
                drawField(
                    g,
                    b,
                    images,
                    b.timer,
                    link?.peers,
                    rewards.spoils.showsFull,
                );
                g.restore();
            }
            if (lobby) lobby.draw(g, message, !!link);
            else if (roster) roster.draw(g, images);
            else if (bestiary) bestiary.draw(g, images);
            else if (demo) demo.draw(g, images, !!link);
            else if (book) book.draw(g, b, images);
            else if (camp) camp.draw(g, b, images);
            else if (map) map.draw(g, b);
            else if (bag) bag.draw(g, b, images);
            else
                drawHud(
                    g,
                    b,
                    state,
                    images.gear,
                    b.isMage ? images.mage : images.hero,
                );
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
        mapFinger = undefined;
        view = viewport(host);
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
    }
    function load() {
        failed = false;
        render();
        loadImages(host).then(
            (result) => {
                images = result;
                if (!hidden) schedule();
            },
            (error) => {
                console.error(error);
                failed = true;
                render();
            },
        );
    }
    host.onTouchStart(({ changedTouches }) => {
        if (hidden) return;
        if (failed) return load();
        if (!images) return;
        const t = changedTouches[0];
        if (!t) return;
        const x = (t.clientX - view.x) / view.scale,
            y = (t.clientY - view.y) / view.scale;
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
            if (bestiary.touch(x, y) === 'close') bestiary = undefined;
            schedule();
            return;
        }
        if (book) {
            if (demo) {
                if (demo.touch(x, y) === 'close') demo = undefined;
            } else {
                const result = book.touch(x, y);
                if (result === 'close') book = undefined;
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
            const result = bag.touch(x, y, b, link?.busy);
            if (result === 'close') bag = undefined;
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
                const message = applyGear(b, result, () => store.save(b));
                if (message === '已穿戴' || message === '已卸下')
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
        if (action === 'pick') state.picking = true;
        else if (action === 'later') state.picking = false;
        else if (action === 'lobby') openLobby();
        else if (action === 'leave') return exitParty();
        else if (typeof action === 'number') {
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
            if (!rewards.toggle(host)) notify('音效设置仅本次有效');
        } else if (action === 'bestiary') bestiary = new Bestiary();
        else if (action === 'roster') {
            slots[active].battle = b;
            roster = new Roster(slots.剑士.battle, slots.法师.battle, active);
        } else if (action === 'skills') book = new SkillBook(b);
        else if (action === 'pause') state.paused = true;
        else if (action === 'resume') state.paused = false;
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
        } else if (action === 'bag') {
            const focus = rewards.recent.open(b)?.focus;
            bag = new Bag(b, focus, rewards.recent);
        } else if (action === 'branch0' || action === 'branch1')
            b.promote(b.branches[action === 'branch0' ? 0 : 1]);
        if (blocked()) release();
        save();
        schedule();
    });
    host.onTouchMove(({ changedTouches }) => {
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
    host.onTouchCancel(() => {
        mapFinger = undefined;
        release();
    });
    host.onHide(() => {
        hidden = true;
        demo = undefined;
        tones.stop();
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
        resize();
        schedule();
    });
    host.onWindowResize?.(resize);
    resize();
    load();
}
start(PLATFORM === 'wx' ? wx : tt);
