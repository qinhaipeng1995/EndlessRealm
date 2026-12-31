import { setupCasterWear, releaseCasterWear } from './casterWear.ts';
import { samplePartyStride } from '../motion.ts';
import { CrowdSprites } from './crowdSprites.ts';
import { CrowdFloor } from './crowdFloor.ts';
import { DENSE, CrowdPace } from '../crowd.ts';
import { swordJob, vanguardReady } from '../vanguard.ts';
import { campMail } from '../campMail.ts';
import { GiftPanel } from './gifts.ts';
import { configuredVideo,type AdHost } from '../rewardVideo.ts';
import { syncAdTime } from '../../shared/incentives.ts';
declare const AD_UNIT:string;
import {journal} from '../../shared/journal.ts';
import {initQuality} from '../skillQuality.ts';
import { BattleSpeed } from '../battleSpeed.ts';
import { drawSpeed, speedChoice, speedHit } from './speed.ts';
import {icon} from './icon.ts';
import {beginShow,show,showing} from '../fusionShow.ts';
import {Adventure} from './adventure.ts';
import {localAction,visitClock} from './visit.ts';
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
import { decodeBattle } from './save.ts';
import { decodeSaveCode, encodeSaveCode, saveSnapshot } from '../../shared/saveCode.ts';
import { Roster } from './roster.ts';
import { SkillBook } from './skills.ts';
import { SkillGoal, learnedMask } from '../skillGoal.ts';
import { upgradeMessage } from '../fusionInfo.ts';
import { type BaseJob } from '../../configs/skills.ts';
import { Fitting } from './fitting.ts';
import { drawField } from './field.ts';
import { view as actionView } from '../actionPolish.ts';
import { drawHurtFlash } from '../hurtFlash.ts';
import { feedbackAge, HurtCamera } from '../hurtCamera.ts';
import { canPromote, drawHud, hitHud, type HudState } from './hud.ts';
import { protectionHint } from '../../shared/survival.ts';
import { loadView } from '../../shared/swap.ts';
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
    const crowd = new CrowdSprites(host), floor = new CrowdFloor(host), pace = new CrowdPace();
    const hd = typeof HD_PACK !== 'undefined' && HD_PACK ? new Hd(host, HD_PACK, PLATFORM, schedule, resize) : undefined;
    const fitting = new Fitting(host, canvas, hd, schedule);
    let view = viewport(host);
    const g = canvas.getContext('2d')!;
    const mix = new GameAudio(host, hd);
    const storage = typeof AUDIO_PREVIEW !== 'undefined' && AUDIO_PREVIEW ? {
        getStorageSync: (key: string) => host.getStorageSync('audio-test.' + key),
        setStorageSync: (key: string, value: string) => host.setStorageSync('audio-test.' + key, value),
    } : host;
    const qualityKey='endless-realm.effects.'+PLATFORM;
    initQuality(()=>storage.getStorageSync(qualityKey),level=>storage.setStorageSync(qualityKey,level));
    const { slots, initial } = loadCharacters(storage, PLATFORM);
    const mail=campMail(PLATFORM,k=>storage.getStorageSync(k),(k,v)=>storage.setStorageSync(k,v));
    for(const slot of Object.values(slots))mail.deliver(slot.battle);
    let active: BaseJob = initial ?? '剑士';
    let { store, battle: b } = slots[active];
    const goal = new SkillGoal(key => storage.getStorageSync(key), (key, value) => storage.setStorageSync(key,value));
    goal.load(b, PLATFORM);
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
    const camera = new HurtCamera();
    const speed = new BattleSpeed();
    const audioPanel = mix ? new AudioPanel(mix, storage, PLATFORM) : undefined;
    rewards.observe(b, true);
    const state: HudState = {
        rewards,
        paused: !!initial,
        stick: null,
        notice: '',goal,
    };
    const input = { x: 0, y: 0 };
    let finger: number | undefined;
    let images: Record<string, HTMLImageElement> | undefined;
    let hidden = false,
        failed = false,
        last: number | undefined,
        scheduled = false;
    let savedAt = b.timer,
        savedCheck = b.checkpoint;
    let link: PartyLink | undefined,
        lobby: Lobby | undefined,
        rescueFinger: number | undefined;
    let message = '';
    const desk=new Adventure((layer,id)=>{
        if(layer==='locate'){
            save();
            const target=new WorldMap(b,link?.report);
            if(id&&target.focusBoss(b,id))map=target;
            else notify('装备已变化，请刷新地图');
        }else if(layer==='promote')state.picking=true;
        else if(layer==='map'){
            map=new WorldMap(b,link?.report);
            save();
        }
        else if(layer==='camp')camp=new CampPanel(b);
        else if(layer==='pause')state.paused=true;
        else{bag=new Bag(b,id||undefined,rewards.recent);if(layer==='auto')bag.openAuto();save()}
    },(cmd,done)=>{
        if(link){
            if(link.busy||link.status||!link.active){done('正在同步，请稍后重试');return}
            link.send(cmd,err=>{desk.b=b;done(err);schedule()});return
        }
        const error=localAction(b,cmd,next=>store.save(next));
        if(!error)rewards.observe(b,true);
        done(error);
    });
    const adsHost=host as Host & AdHost;
    const gifts=desk.bonus=new GiftPanel({
        get:()=>b,peer:()=>slots[active==='法师'?'剑士':'法师'].store.daily(),
        write:next=>store.save(next,true),solo:()=>!link&&!lobby&&!roster,
        wake:()=>{tap=undefined;release();last=undefined;schedule()},
        play:configuredVideo(adsHost,typeof AD_UNIT==='undefined'?'':AD_UNIT),
        load:loadGiftArt,redraw:schedule
    });
    let giftLoading=false;
    function loadGiftArt(){
        if(giftLoading||!images||images.gifts)return;
        giftLoading=true;
        const im=host.createImage();
        im.onload=()=>{giftLoading=false;if(images)images.gifts=im;schedule()};
        im.onerror=()=>{giftLoading=false};
        const use=()=>{im.src=(hd?'packs/guide/':'')+'assets/gifts.webp'};
        if(hd)hd.giftArt().then(use,()=>{giftLoading=false});
        else use();
    }
    if(host.request)void miniTransport(host as Host&RequestHost,PARTY_URL).request({op:'adTime'}).then(r=>{
        if(r.statusCode===200)syncAdTime((r.data as {time:number}).time)
    }).catch(()=>{});
    let clock=0;
    const prefKey = 'endless-realm.mini.' + PLATFORM + '.party.v1';
    const code = () => String(Math.floor(100000 + Math.random() * 900000));
    desk.goals=goal;desk.spoils=rewards.spoils;
    function openLobby() {
        speed.reset();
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
    // 仅在流畅档联机遇到近战职业时解码一次。内存告警或离房即释放，
    // 已失败的资源不在战斗循环中重试。异步回调不得写进下一局。
    let bladeRoom: PartyLink | undefined;
    let bladeEpoch = 0;
    function releaseBlade() {
        bladeEpoch++;
        bladeRoom = undefined;
        if (images) delete images.blade_lite;
    }
    function loadBlade() {
        if (!link || !hd || hd.memoryLimited || hd.quality !== 1) {
            if (bladeRoom) releaseBlade();
            return;
        }
        if (link === bladeRoom || !(swordJob(b.job) || link.peers.some(p=>swordJob(p.job)))) return;
        bladeRoom = link;
        const epoch = ++bladeEpoch;
        try {
            const im = host.createImage();
            im.onload = () => {
                if (epoch !== bladeEpoch || !link || link !== bladeRoom || !images || !hd || hd.memoryLimited || hd.quality !== 1 ||
                    im.width !== 640 || im.height !== 888) return;
                images.blade_lite = im;
                schedule();
            };
            im.onerror = () => {};
            im.src = 'assets/blade_lite.webp';
        } catch { /* 保留常驻分层动作 */ }
    }
    function exitParty(reason?: string) {
        samplePartyStride(b);
        releaseCasterWear();
        releaseBlade();
        audioPanel?.close();
        desk.reset();const prev = link;
        release();
        link = undefined;
        floor.drop();
        crowd.drop();
        if (prev) {
            for(const slot of Object.values(slots))mail.deliver(slot.battle);
            mix?.ui('leave');
        }
        prev?.leave();
        b = slots[active].battle;
        goal.load(b, PLATFORM);
        bag = camp = map = book = demo = bestiary = undefined;
        mapFinger = undefined;
        state.paused = true;
        state.online = undefined;
        rewards.observe(b, true);
        state.picking = false;
        state.notice = '';
        last = undefined;
        speed.reset();
        lobby = reason && prev ? new Lobby(prev.opts) : undefined;
        message = reason || '';
        schedule();
    }
    function connect(opts: Room) {
        if (!host.request || link) return;
        b.clearEmber();
        const session = new PartyLink(
            opts,
            () => input,
            (battle, first) => {
                if (link !== session) return;
                b = battle;
                mail.observe(b);
                if (first) {
                    desk.reset();
                    goal.load(b, PLATFORM, opts.account || opts.room + '.' + opts.seat);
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
        const before = command.type === 'learn' ? learnedMask(b) : -1;
        link.send(command, (error) => {
            if (!error && before >= 0) goal.learned(b, before);
            if (command.type === 'swapBack') {
                mix?.gear('toggle',true,!error);
                if (!error) rewards.observe(b,false,false);
            } else if (command.type === 'quick') {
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
            if (error && command.type === 'learn') stripUntil = 0;
            if (panel && panel === bag) panel.result(b, error || success || '装备已更新');
            else if (error || success) notify(error || success);
        });
    }
    function notify(text: string) {
        beginShow(b,text);
        state.notice = text;
        noticeUntil = b.timer + 2400;
    }
    let transfer: { battle: typeof b; source: string; savedAt: number } | undefined;
    const SOURCE_NAME: Record<string, string> = { web: '网页版', wx: '微信小游戏', tt: '抖音小游戏' };
    function exportSave() {
        if (link) return notify('联机中请先离队再导出');
        const code = encodeSaveCode(saveSnapshot(b, PLATFORM));
        const done = () => notify('存档码已复制 · 在另一端点导入');
        try {
            if (host.setClipboardData)
                host.setClipboardData({ data: code, success: done, fail: () => notify('复制失败 · 请重试') });
            else notify('当前宿主不支持剪贴板');
        } catch {
            notify('复制失败 · 请重试');
        }
    }
    function beginImport() {
        if (link) return notify('联机中请先离队再导入');
        const accept = (text: string) => {
            const result = decodeSaveCode(text);
            if (!result.ok) return notify(result.error);
            let next: typeof b;
            try {
                next = decodeBattle(result.snapshot.battle);
            } catch {
                return notify('存档内容异常 · 未导入');
            }
            if (next.isMage !== (active === '法师'))
                return notify('职业不匹配 · 请先切到' + (next.isMage ? '法师' : '剑士'));
            next.rulesMode = true;
            transfer = {
                battle: next,
                source: SOURCE_NAME[result.snapshot.source] || result.snapshot.source,
                savedAt: result.snapshot.savedAt,
            };
            state.paused = true;
            schedule();
        };
        try {
            if (host.getClipboardData)
                host.getClipboardData({
                    success: (r) => accept(r?.data ?? ''),
                    fail: () => notify('读取剪贴板失败'),
                });
            else notify('当前宿主不支持剪贴板');
        } catch {
            notify('读取剪贴板失败');
        }
    }
    function transferTap(x: number, y: number) {
        if (!transfer) return;
        if (y < 356 || y > 416) return;
        if (x >= 56 && x <= 184) {
            transfer = undefined;
            schedule();
            return;
        }
        if (x < 206 || x > 334) return;
        const next = transfer.battle;
        if (slots[active].store.importBattle(next)) {
            slots[active].battle = next;
            b = next;
            roster = undefined;
            transfer = undefined;
            last = undefined;
            state.paused = false;
            rewards.observe(b, true);
            notify('存档已导入 · ' + b.job + ' Lv.' + b.level);
        } else notify('导入失败 · 原存档保留');
    }
    function drawTransfer(g: CanvasRenderingContext2D) {
        if (!transfer) return;
        g.save();
        g.fillStyle = 'rgba(8,34,40,.74)';
        g.fillRect(0, 0, 390, 693);
        const y = 214;
        pill(g, 44, y, 302, 244, 24, '#f2fffb');
        label(g, '导入存档', 195, y + 44, 22, '#0f5a5f');
        label(g, '将覆盖当前进度', 195, y + 78, 15, '#a74837');
        label(
            g,
            '现有 ' + b.job + ' Lv.' + b.level + '　→　导入 ' + transfer.battle.job + ' Lv.' + transfer.battle.level,
            195,
            y + 112,
            14,
            '#2d5f68',
            272,
        );
        const when = new Date(transfer.savedAt);
        const stamp = Number.isFinite(when.getTime())
            ? when.getMonth() + 1 + '月' + when.getDate() + '日 ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0')
            : '时间未知';
        label(g, transfer.source + ' · ' + stamp, 195, y + 140, 13, '#4b7a80');
        pill(g, 56, 360, 128, 46, 18, '#eadcc4');
        label(g, '取消', 120, 383, 16, '#5a4a33');
        pill(g, 206, 360, 128, 46, 18, '#0b8f86');
        label(g, '覆盖导入', 270, 383, 16, '#f3fffb');
        g.restore();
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
        if (active !== job) {b.clearEmber(); slots[job].battle.journal=journal()}
        desk.reset();
        slots[active].battle = b;
        active = job;lastLevel=0;state.picking=false;
        store = slots[job].store;
        b = slots[job].battle;
        goal.load(b, PLATFORM);
        savedAt = b.timer;
        savedCheck = b.checkpoint;
        release();
        speed.reset();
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
            desk.active ||
            speed.open ||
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
    let wasPaused = state.paused;
    const introduced = new Set<string>();
    let glowUntil = 0;
    function render() {
        const spent=b.level-b.points;
        if(b.points && (lastLevel!==b.level || lastSpent!==spent || (wasPaused && !state.paused))){
            opened=Date.now();stripUntil=Date.now()+6000;
        }
        wasPaused = state.paused;
        lastLevel=b.level;lastSpent=spent;
        state.strip=!!b.points && Date.now()<stripUntil && !b.enemies.some(e=>e.warning && e.warning.y-b.player.y+e.warning.radius>=254);
        if (tap && !validTap(tap)) tap = undefined;
        state.pressed = tap?.slot;
        if(state.strip && !b.started && !blocked())schedule();state.fade=Math.min(1,(Date.now()-opened)/130);
        if(!b.novice)state.picking=false;
        const { dpr, scale, x, y, w, h } = view;
        desk.gardenScale=Math.max(1+2*x/scale/390,1+2*y/scale/693,2*(w-x)/scale/390-1,2*(h-y)/scale/693-1);
        g.save();
        g.scale(dpr, dpr);
        g.fillStyle = '#183e40';
        g.fillRect(0, 0, w, h);
        g.translate(x, y);
        g.scale(scale, scale);
        if (images) {
            // 按基础职业提示一次，联机快照、收起选卡和“稍后”不重播。
            if (canPromote(b) && !blocked() && !introduced.has(b.job)) {
                introduced.add(b.job);
                glowUntil = Date.now() + 550;
            }
            const remaining = glowUntil - Date.now();
            state.promotionGlow = remaining > 0 && !actionView.reduced
                ? .24 * Math.sin(Math.PI * remaining / 550) : 0;
            if (remaining > 0 && !blocked()) schedule();
            hd?.update(
                desk.active||b.world.spirit&&!b.world.spirit.away?'service':bag ? 'bag' : bestiary ? 'guide' : roster ? 'roster' : 'field',
                bestiary?.regionTrial?.battle.isMage ?? b.isMage,
                desk.active?desk.page:bestiary?.regionTrial ? 'region' : bestiary?.regionPage ? 'regionPage' : bestiary?.drill?.battle.enemies[0]?.kind,
                link?.peers,
                b.enemies,
                demo?.previewJob ?? b.job,
                b.inventory.worn.some(Boolean),
            );
            if (!bag && !lobby && !roster && !demo && !hidden && !state.stick && b.hp &&
                b.job === '御剑使' && hd?.fittingLocal && (!b.started || b.waves.phase === 'rest' || (!link && state.paused)))
                fitting.prime(b);
            loadBlade();
            const blade = images.vanguard ?? images.blade_lite;
            mix?.scene(!!(camp || roster || map || book || bestiary), !!bag,
                speed.open || state.paused || !b.hp || !!lobby || !!link?.status, !!link && canRescue(b, link.peers));
            rewards.show(
                !blocked() &&
                    !b.warning && (rewards.spoils.receipt||!(state.strip && (rewards.recent.action || rewards.recent.stones))) &&
                    (!link || !canRescue(b, link.peers)),
            );
            desk.quiet=rewards.occupied||!!(link&&canRescue(b,link.peers));
            const contactMs = feedbackAge(b, blocked() || !!demo || !!link?.status, link?.hurtMs, speed.rate);
            const ms = actionView.reduced ? Infinity : contactMs;
            if (!roster && !demo && !bag) {
                g.save();
                if(link){g.beginPath();g.rect(0,0,390,693);g.clip()}
                const dense = link?.peers.length === 3 && (b.enemies.length >= DENSE ||
                    (hd?.quality === 1 && (swordJob(b.job) || b.isMage) && b.enemies.length >= 36));
                if (link && (link.peers.length < 3 || b.enemies.length < 36)) { floor.drop(); crowd.drop(); }
                camera.sample(b, ms);
                if (camera.active) g.translate(camera.x, camera.y);
                drawField(
                    g,
                    b,
                    images,
                    b.timer,
                    link?.peers,
                    rewards.spoils.showsFull,
                    !!link?.status,
                    link ? 360 : Math.max(345 + y / scale, (h - y) / scale - 345) + 12,
                    camera.active,
                    contactMs,
                    undefined,
                    dense && hd && !hd.memoryLimited ? floor.atScale(dpr * scale) : undefined,
                    dense && b.isMage && hd?.quality === 1,
                    dense && hd?.quality===1 && !hd.memoryLimited ? crowd : undefined,
                );
                if (!blocked()) rewards.pulse.draw(g, b);
                g.restore();
                // 回到真实屏幕边缘，避开长屏安全区和联机战场的裁剪框。
                if (ms < Infinity)
                    drawHurtFlash(g, b, w / scale, h / scale, ms, -x / scale, -y / scale);
            }
            const merge=showing(b,blocked()||actionView.reduced||!!demo||ms<180||!state.notice);
            if (lobby) lobby.draw(g, message, !!link);
            else if (roster) roster.draw(g, images);
            else if (bestiary) bestiary.draw(g, images);
            else if (demo) demo.draw(g, images, !!link);
            else if (book) book.draw(g, b, images);
            else if (camp) camp.draw(g, b, images);
            else if (map) {
                map.draw(g,b,images.map_sprites,images.map_frame,link?.peers,images.wardrobe_items);
                if(!link)gifts.map(g,images,b,map.lostAt(b));
            }
            else if (bag) bag.draw(g, b, images, fitting, view);
            else if(!desk.active||['fairy','features','port','expired'].includes(desk.page))
                drawHud(
                    g,
                    b,
                    merge?{...state,notice:""}:state,
                    images.gear,
                    b.isMage ? images.mage : vanguardReady(blade, b.job) ? blade : images.hero,
                    images.map_button,
                    images.wardrobe_items,
                    images.skill_badges,
                    images.jade_wings,
                );
            if(merge)show(g,b,(name,size)=>icon(g,images!.gear,name,0,0,size),cue=>mix.ui(cue));
            if(!lobby&&!roster&&!demo&&!book&&!bestiary&&!camp&&!map&&!bag&&!state.paused&&!choosing(b,state))desk.draw(g,b,images,link?.peers,!!state.strip);
            if (speed.open || (!blocked() && !demo)) drawSpeed(g, speed, !!link, b, images.speed_book);
            if (audioPanel && state.paused && !lobby && !roster && !bestiary && !book && !camp && !map && !bag)
                audioPanel.draw(g, rewards.enabled);
            if (hd && !audioPanel?.open && state.paused && !lobby && !roster && !bestiary && !book && !camp && !map && !bag)
                drawQuality(g, hd);
            if (transfer) drawTransfer(g);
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
                if (bag) {
                    g.save();
                    g.textBaseline = 'middle';
                    pill(g, 62, 53, 266, 30, 15, '#8b3c2b');
                    label(g, '存档异常 · 已保护原记录，本次不保存', 195, 68, 13);
                    g.restore();
                } else {
                    g.fillStyle = '#842426';
                    g.font = 'bold 13px sans-serif';
                    g.fillText('存档异常 · 已保护原记录，本次不保存', 195, 615);
                }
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
        setupCasterWear(host,hd?.quality===1 && !hd.memoryLimited);
        floor.drop();
        crowd.drop();
        if(hd?.quality===1)fitting.dropJade();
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
    function frameHandler() {
        // 每次恢复只创建一个回调，上一轮尚未交付的旧帧不能再启动第二个渲染循环。
        const run = (now: number) => {
            if (currentFrame === run) frame(now);
        };
        return run;
    }
    let currentFrame = frameHandler();
    function schedule() {
        if (hidden || scheduled || !images) return;
        scheduled = true;
        requestAnimationFrame(currentFrame);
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
                if (b.isMage) samplePartyStride(b, link.peers.length===3 && !link.status ? now : undefined);
                if (link.status || (link.rescue && !canRescue(b, link.peers)))
                    release();
                // 联机背包已有快照、触摸和回执驱动刷新，待机与离线共用低频计时。
                if (!bag || bag.animating) schedule();
                if (!pace.ready(now, hd?.quality === 1 && link.peers.length === 3 &&
                    (b.enemies.length >= DENSE || (!link.status && (swordJob(b.job) || (b.isMage && b.enemies.length>24)))) &&
                    !link.rescue && !canRescue(b, link.peers) && !blocked())) return;
            }
            render();
            idleBag();
            return;
        }
        if (!Number.isFinite(now)) now = Date.now();
        const elapsed = now - (last ?? now);
        last = now;
        if(!gifts.view&&clock&&blocked()&&!speed.open&&b.world.spirit&&!b.world.spirit.away){
            visitClock(b,Date.now()-clock);
            if(b.world.spirit)schedule();
        }
        clock=Date.now();
        const wasStarted = b.started;
        if (!blocked()) speed.run(b, elapsed, advance);
        if (blocked()) {
            release();
            speed.suspend();
            last = undefined;
            if (!gifts.view && !speed.open && !bag && !camp && !map && (desk.journey.playing?savedCheck!==b.checkpoint:(!b.world.spirit||savedCheck!==b.checkpoint))) save();
            if (desk.journey.playing||bag?.animating||b.world.spirit&&!b.world.spirit.away) schedule();
        } else {
            if (
                (!wasStarted && b.started) ||
                b.timer - savedAt >= C.autosaveMs ||
                (savedCheck !== b.checkpoint && b.timer - savedAt >= 1000)
            )
                save();
            if (b.started || state.stick || speed.tip) schedule();
        }
        render();
        idleBag();
    }
    function idleBag() {
        if (bag?.idleEffects && !scheduled && sparkleTimer === undefined) {
            sparkleTimer = setTimeout(() => {
                sparkleTimer = undefined;
                if (bag?.idleEffects) schedule();
            }, 125);
        }
    }
    function advance(ms: number, lootMs: number) {
        views.set(b.player,{left:195+view.x/view.scale,right:(view.w-view.x)/view.scale-195,
            top:345+view.y/view.scale,bottom:(view.h-view.y)/view.scale-345});
        b.step(ms, input, lootMs, state.strip?0:speed.rate, () => {
            desk.send({type:'advanceMap'}, err=>{
                if(!err)release();
                notify(err||'已到达同级营地');
            });
        });
        const extra = ms - ms / speed.rate;
        if (state.notice) noticeUntil += extra;
        goal.extendNotice(extra);
        if (b.timer >= noticeUntil) state.notice = '';
        if (checkArrival(b) && !state.notice) notify('已到达目的地');
        rewards.observe(b, false, true, speed.rate);
        if (b.effects.some(f => f.automatic && f.time === 0)) save();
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
    type PendingTap = {t: Touch; hero: typeof b} & (
        {slot: 'promote'} | {slot: number; index: number; spent: number}
    );
    let tap: PendingTap | undefined, lock=0;
    function validTap(p: PendingTap) {
        if (blocked() || p.hero !== b && (!link || p.hero.job !== b.job)) return false;
        if (p.slot === 'promote') return canPromote(b);
        return state.strip && p.hero === b && p.spent === b.level - b.points &&
            p.index === b.offers[p.slot] && Date.now() < stripUntil;
    }
    host.onTouchStart(({changedTouches})=>{
        for(const t of changedTouches) if (press(t,false) === true) break;
    });
    function press(t:Touch,up:boolean){
        if (hidden) return;
        if (failed) return load();
        if (!images) return;

        if (!t) return;
        mix?.unlock();
        const x = (t.clientX - view.x) / view.scale,
            y = (t.clientY - view.y) / view.scale;
        if (transfer) {
            // 确认框按触摸起点响应，避免 TouchEnd 未注册 tap 时丢事件。
            transferTap(x, y);
            return;
        }
        if(!up && (gifts.touch(x,y)||map&&!link&&gifts.mapTap(x,y))){
            mapFinger=undefined;
            if(map&&gifts.view){map=undefined;desk.b=b}
            schedule();return true;
        }
        if (speed.open || (!blocked() && !demo && speedHit(x,y))) {
            if (link) speed.notify('好友房统一使用 1×');
            else {
                tap = undefined;
                if (speed.open) {
                    const choice = speedChoice(x, y);
                    if (choice) speed.select(b, choice);
                    else speed.open = false;
                } else if (speed.rate > 1) speed.select(b, 1);
                else {
                    release();
                    speed.open = true;
                    speed.suspend();
                }
                last = undefined;
            }
            schedule();
            return true;
        }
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
                if(typeof result==='object'){
                    const current=book;
                    if(link){
                        if(link.busy||link.status||!link.active)current.result('正在同步，请稍后重试');
                        else link.send(result,(error)=>{ if(!error)goal.reconcile(b);current.result(error);schedule(); });
                    }else{
                        const error=b.switchPair(result.recipe,result.version,result.spent);
                        if(!error)goal.reconcile(b);
                        current.result(error||(!store.save(b)?'存档不可用，搭配仅本次有效':''));
                    }
                }
                else if (result === 'cards') {
                    book=undefined;state.paused=false;stripUntil=Date.now()+6000;opened=Date.now();release();
                }
                else if (result === 'close') book = undefined;
                else if (result === 'career' && b.job !== '法师' && b.job !== '剑士')
                    demo = new SkillDemo(b.isMage ? '法师' : '剑士', 2, b.job);
                else if (typeof result === 'number')
                    demo = new SkillDemo(b.isMage ? '法师' : '剑士', result, undefined, book.fusion);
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
            if(result&&typeof result==='object'&&'compare' in result){
                bag=undefined;desk.b=b;desk.access('compare',result.compare);schedule();return;
            }
            if(result&&typeof result==='object'){
                const act='action' in result?result.action:'mode' in result&&result.mode==='recycle'?'batch':null;
                if(act==='salvage'||act==='enhance'||act==='batch'){
                    bag=undefined;desk.b=b;desk.access(act,'id' in result?result.id:0);schedule();return;
                }
            }
            if (trying !== bag.isTrying && !result) mix?.ui('fitting');
            if (result === 'close') bag = undefined;
            else if (result && 'type' in result && result.type === 'autoGear') {
                if (link) send(result, '设置已同步', bag);
                else {
                    const message = applyGear(b, result, () => store.save(b));
                    bag.result(b, message);
                    mix.ui(message === '设置已同步' ? 'accept' : 'error');
                }
            }
            else if (result && 'type' in result) {
                if (link) send(result, result.type === 'swapBack' ? '已换回' : bag.quickMessage, bag);
                else {
                    const before = b.inventory;
                    const message = applyGear(b, result, () => store.save(b,result.type === 'swapBack'));
                    mix?.gear(result.type === 'quick' && result.mode === 'recycle' ? 'batch' : 'toggle', true, before !== b.inventory);
                    rewards.observe(b, false, false);
                    bag.result(b, message);
                }
            }
            else if (result && link) {
                const { action, id, card, context, preview = '' } = result;
                send(
                    action === 'batch'
                        ? { type: 'batch', preview }
                        : { type: 'gear', verb: action, id, card, preview, context },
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
        if(!state.paused&&!choosing(b,state)&&!up&&desk.touch(x,y)){
            release();schedule();return;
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
        else if (action === 'promote') {
            if (!up) {
                if (!tap) tap = {t, slot: action, hero: b};
                schedule();
                return true;
            }
            glowUntil = 0;
            state.picking = true;
        }
        else if (action === 'later') state.picking = false;
        else if (action === 'lobby') openLobby();
        else if (action === 'leave') return exitParty();
        else if (typeof action === 'number') {
            if(!up){
                if (Date.now() >= lock && !tap) {
                    tap = { t, slot: action, index: b.offers[action], spent: b.level - b.points, hero: b };
                    schedule();
                }
                return;
            }
            lock=Date.now()+320;
            const index = b.offers[action];
            const msg = upgradeMessage(b, index);
            const spent = b.level - b.points;
            if (link) send({ type: 'learn', index, spent }, msg);
            else {
                const before = learnedMask(b);
                b.learn(index);
                if (b.level - b.points > spent) goal.learned(b,before);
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
        } else if (action === 'exportSave') {
            if (!up) exportSave();
        } else if (action === 'importSave') {
            if (!up) beginImport();
        } else if (action === 'bestiary') bestiary = new Bestiary();
        else if (action === 'roster') {
            slots[active].battle = b;
            roster = new Roster(slots.剑士.battle, slots.法师.battle, active);
        } else if (action === 'skills') book = new SkillBook(b,goal);
        else if (action === 'pause' || action === 'resume') {
            state.paused = action === 'pause';
            mix?.ui(state.paused ? 'menu' : 'back');
        }
        else if (action === 'revive') b.revive();
        else if (action === 'awaken') b.awaken();
        else if (action === 'map') map = new WorldMap(b, link?.report);
        else if (action === 'camp') desk.open('gate');
        else if(action==='guide'||action==='stats'){state.paused=false;desk.openChapter(action)}
        else if (action === 'protect') {
            const pick = protectionHint(b);
            if (pick) bag = new Bag(b, pick.piece.id, rewards.recent);
        } else if (action === 'bag') {
            const focus = rewards.recent.open(b)?.focus;
            const overview = y<500 && (rewards.recent.action==='upgrade' ||
                (focus && loadView(b.inventory,b.level,b.job,focus,b.extras[3])));
            bag = new Bag(b, overview ? undefined : focus, rewards.recent);
        } else if (action === 'branch0' || action === 'branch1')
            b.promote(b.branches[action === 'branch0' ? 0 : 1]);
        if (blocked()) release();
        save();
        schedule();
    }
    function moved(t: Touch) {
        return tap && (tap.slot !== 'promote' && Math.hypot(t.clientX - tap.t.clientX, t.clientY - tap.t.clientY) > 10 * view.scale ||
            hitHud((t.clientX - view.x) / view.scale, (t.clientY - view.y) / view.scale, b, state) !== tap.slot);
    }
    host.onTouchMove(({ changedTouches }) => {
        if(bestiary?.drill){
            for(const t of changedTouches)bestiary.drill.move(t.identifier,(t.clientX-view.x)/view.scale,(t.clientY-view.y)/view.scale);
            return;
        }
        for (const t of changedTouches) if (t.identifier === tap?.t.identifier && moved(t)) {
            tap = undefined;
            schedule();
        }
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
            const valid = !moved(t) && validTap(tap);
            tap = undefined;
            if (valid) press(t, true);
            schedule();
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
    host.onTouchCancel(() => {tap=undefined; schedule();
        if(bestiary?.drill){bestiary.drill.suspend();schedule();return;}
        audioPanel?.end();
        bag?.cancelTurn();
        mapFinger = undefined;
        release();
    });
    host.onHide(() => {tap=undefined;
        releaseCasterWear();
        floor.drop();
        crowd.drop();
        if (hidden) return;
        gifts.suspend();
        audioPanel?.close();
        hidden = true;
        // 宿主可能直接丢弃已预约的帧，恢复时不能等待该帧来解除 scheduled。
        currentFrame = frameHandler();
        scheduled = false;
        feedbackAge(b, true);
        hd?.suspend(true);
        bestiary?.drill?.suspend();
        demo = undefined;
        tones.stop();
        mix?.stop();
        release();
        if (link) {
            link.suspend();
            bag?.cancelTurn();
            mapFinger = undefined;
            last = undefined;
            return;
        }
        bag = undefined;
        map = camp = undefined;
        mapFinger = undefined;
        if(!gifts.view)state.paused = true;
        last = undefined;
        speed.reset();
        if (images) save();
    });
    host.onShow(() => {
        if (!hidden) return;
        hidden = false;
        link?.resume();
        hd?.suspend(false);
        resize();
        schedule();
    });
    host.onNetworkStatusChange?.(state => {
        if (state.isConnected ?? (state.networkType !== 'none')) link?.networkRestored();
    });
    host.onWindowResize?.(resize);
    resize();
    load();
}
start(PLATFORM === 'wx' ? wx : tt);
