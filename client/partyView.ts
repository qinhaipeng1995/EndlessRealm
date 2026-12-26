import {style} from './skillQuality.ts';
import { openingLift, peerCrest, peerOpening } from './awakening.ts';
import { drawWear } from './outfit.ts';
import { swordImage, webSword } from './vanguardWeb.ts';
import { jadeImage, webJade } from './jadeWeb.ts';
import { casterImage, webCaster } from './casterWeb.ts';
import { casterTip } from './casters.ts';
import { alignStep, drawStride, stride, upperFrame } from './stride.ts';
import { drawRunner, legFrame, runPart } from './runner.ts';
import { runAtlas } from './runAtlas.ts';
import { beginPlates, plateShift, applyPeerImpact, lean, runFrame, type Gait } from './motion.ts';
import { isMage } from '../shared/equipment.ts';
import type { Appearance } from '../shared/appearance.ts';
import type { Battle, Point } from '../shared/battle.ts';
import { TEAM } from '../shared/party.ts';

type Invite = {
    account?: string;
    platform: 'wx' | 'tt';
    room: string;
    seat: number;
    job: '剑士' | '法师';
};
export type Peer = {
    rally?: Point & {invite?:number};
    look?: Appearance;
    seat: number;
    player: Point;
    hp: number;
    maxHealth: number;
    level: number;
    job: string;
    facing: number;
    downMs: number;
    rescueMs: number;
    ready?: boolean;
    heavyReady?: boolean;
    hurtMs?: number;
    awakened?: number;
    walk?: Gait;
    lightning?:Point[];
    swing?: { time: number; kind: string; angle: number; path?: Point[]; stage?: number; castFacing?:number; x?:number };
    moving: boolean;
};

const randomRoom = () => String(Math.floor(100000 + Math.random() * 900000));
const draft: Invite = {
    room: randomRoom(),
    seat: 1,
    job: '剑士',
    platform: 'wx',
};
const query = new URLSearchParams(location.search);
if (/^\d{6}$/.test(query.get('room') ?? '')) {
    draft.room = query.get('room')!;
    draft.platform = query.get('platform') === 'tt' ? 'tt' : 'wx';
    const seat = Number(query.get('seat'));
    if ([1, 2, 3, 4].includes(seat)) draft.seat = seat;
}
let savedAccount = '';
try {
    savedAccount = sessionStorage.getItem('realm.account') ?? '';
} catch {}
let useAccount = query.get('mode') !== 'legacy';
let account = /^\d{6}$/.test(savedAccount) ? savedAccount : randomRoom();
const seatColors = ['#21bab2', '#9174e9', '#f49942', '#53b75c'];
const rescueDuration = TEAM.channel;

export function showLobby(
    panel: HTMLElement,
    join: (opts: Invite) => void,
    back: () => void,
    message = '',
) {
    panel.innerHTML = `<form id="party-lobby" novalidate>
        <header>
            <button type="button" id="party-back">‹ 返回</button>
            <span>1—4 人 · 本机调试</span>
            <strong>好友冒险</strong>
        </header>
        <div class="party-fields">
            <div class="party-row">
                <button type="button" data-platform="wx">微信</button>
                <button type="button" data-platform="tt">抖音</button>
            </div>
            <div class="party-row account-row">
            <button type="button" id="party-mode"></button>
            <input id="party-account" type="text" aria-label="模拟账号" inputmode="numeric" maxlength="6" autocomplete="off">
            </div>
            <label for="party-room">六位房号</label>
            <div class="party-row">
                <input id="party-room" type="text" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="输入房号" required>
                <button type="button" id="party-shuffle">换房号</button>
            </div>
            <label>选择席位</label>
            <div class="party-row">${[1, 2, 3, 4].map((i) => '<button type="button" data-seat="' + i + '">' + i + ' 号</button>').join('')}</div>
            <label>选择职业</label>
            <div class="party-row">
                <button type="button" data-job="剑士"><span class="portrait"></span>剑士</button>
                <button type="button" data-job="法师"><span class="portrait mage"></span>法师</button>
            </div>
            <small id="party-guide"></small>
            <div id="party-error" role="alert"></div>
            <button id="party-join" type="submit" class="go">进入房间</button>
        </div>
    </form>`;
    const form = panel.querySelector('form')!;
    const input = form.querySelector<HTMLInputElement>('#party-room')!;
    const field = form.querySelector<HTMLInputElement>('#party-account')!;
    const toggle = form.querySelector<HTMLButtonElement>('#party-mode')!;
    field.value = account;
    field.oninput = () => {
        account = field.value = field.value
            .normalize('NFKC')
            .replace(/\D/g, '')
            .slice(0, 6);
    };
    field.onfocus = () => field.select();
    function updateMode() {
        toggle.textContent = useAccount ? '模拟账号 ⇄' : '旧席位存档 ⇄';
        field.hidden = !useAccount;
        form.querySelector('#party-guide')!.textContent = useAccount
            ? '记住账号以跨世界使用角色。组队请用不同账号与席位。点模拟账号可切回旧档。'
            : '仅恢复旧版房间进度。点旧席位存档切换到账号模式。';
    }
    toggle.onclick = () => {
        useAccount = !useAccount;
        updateMode();
    };
    updateMode();
    const error = form.querySelector<HTMLElement>('#party-error')!;
    const submit = form.querySelector<HTMLButtonElement>('#party-join')!;
    form.onkeydown = (e) => {
        if (e.code !== 'Escape') e.stopPropagation();
    };
    form.querySelector<HTMLButtonElement>('#party-back')!.onclick = back;
    error.textContent = message;
    function sync() {
        input.value = draft.room;
        for (const key of ['seat', 'platform', 'job'] as const) {
            form.querySelectorAll<HTMLButtonElement>(
                '[data-' + key + ']',
            ).forEach((button) => {
                const value = button.dataset[key]!;
                button.setAttribute(
                    'aria-pressed',
                    String(value === String(draft[key])),
                );
                button.onclick = () => {
                    if (key === 'seat') draft.seat = Number(value);
                    else if (key === 'job')
                        draft.job = value === '法师' ? '法师' : '剑士';
                    else draft.platform = value === 'tt' ? 'tt' : 'wx';
                    error.textContent = '';
                    sync();
                };
            });
        }
    }
    sync();
    input.onfocus = () => input.select();
    input.oninput = () => {
        draft.room = input.value = input.value
            .normalize('NFKC')
            .replace(/\D/g, '')
            .slice(0, 6);
        error.textContent = '';
    };
    form.querySelector<HTMLButtonElement>('#party-shuffle')!.onclick = () => {
        draft.room = randomRoom();
        sync();
        error.textContent = '';
    };
    form.onsubmit = (e) => {
        e.preventDefault();
        if (submit.disabled) return;
        if (!/^\d{6}$/.test(input.value)) {
            error.textContent = '请输入六位数字房号';
            input.focus();
            return;
        }
        if (useAccount && !/^\d{6}$/.test(account)) {
            error.textContent = '请输入六位模拟账号';
            field.focus();
            return;
        }
        if (useAccount) {
            draft.account = account;
            try {
                sessionStorage.setItem('realm.account', account);
            } catch {}
        } else delete draft.account;
        draft.room = input.value;
        submit.disabled = true;
        submit.textContent = '正在加入…';
        join({ ...draft });
    };
}

type Pen = CanvasRenderingContext2D;
let sprites: HTMLImageElement[] | undefined;
function peerArt(job: string) {
    sprites ??= ['hero_moves', 'mage'].map((name) => {
        const img = new Image();
        img.src = 'client/assets/' + name + '.webp';
        return img;
    });
    return sprites[isMage(job) ? 1 : 0];
}
function progress(ms: number) {
    return Math.min(1, Math.max(0, ms / rescueDuration));
}
function health(peer: Peer) {
    return Math.min(1, Math.max(0, peer.hp / Math.max(1, peer.maxHealth)));
}
function seconds(ms: number) {
    return Math.ceil(ms / 1000) + '秒';
}

// 对屏外同伴沿正确方位绘制席号指示，避免上下控件遮住倒地提示。
function drawDirection(
    g: Pen,
    origin: Point,
    peer: Peer,
    dx: number,
    dy: number,
    color: string,
) {
    const k = 1 / Math.max(Math.abs(dx) / 165, Math.abs(dy) / 224);
    g.save();
    g.translate(origin.x + dx * k, origin.y + dy * k);
    g.fillStyle = '#133644d9';
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 11, 0, 7);
    g.fill();
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = 'bold 12px system-ui';
    g.fillText(String(peer.seat), 0, 4);
    if (peer.downMs > 0) {
        g.fillStyle = '#932440';
        g.beginPath();
        g.roundRect(-19, 14, 38, 16, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.fillText(seconds(peer.downMs), 0, 26);
    }
    g.rotate(Math.atan2(dy, dx));
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(20, 0);
    g.lineTo(13, -5);
    g.lineTo(13, 5);
    g.fill();
    g.restore();
}
export function drawPeers(g: Pen, b: Battle, peers: Peer[], time: number, quiet = false) {
    beginPlates();
    for(const peer of peers){
        const f=peer.swing;
        if(peer.hp<=0 || f?.kind!=='star' || !f.path?.[0] ||
            Math.abs(peer.player.x-b.player.x)>177 || Math.abs(peer.player.y-b.player.y)>261)continue;
        const tip=casterImage(peer.job) && casterTip(peer.job,f,peer.facing,peer.player.x,82,404*82/444-55.6);
        const tx=f.path[0].x-peer.player.x,ty=f.path[0].y-peer.player.y;
        g.save();
        g.translate(peer.player.x,peer.player.y);
        g.globalAlpha=style.peer(quiet)*(1-f.time/250);
        g.strokeStyle='#e9ffff';
        g.lineWidth=3;
        if(!quiet){g.shadowColor=seatColors[peer.seat-1];g.shadowBlur=6}
        g.beginPath();
        if(f.time<105){
            g.moveTo(tip?.x??0,tip?.y??0);
            if(tip && tip.x*tx<0)g.quadraticCurveTo((tip.x+tx)/2,(tip.y+ty)/2-96,tx,ty);
            else g.lineTo(tx,ty);
        }else g.arc(tx,ty,6+(f.time-105)*.1,0,2*Math.PI);
        g.stroke();
        g.restore();
    }
    for (const peer of peers) {
        const dx = peer.player.x - b.player.x,
            dy = peer.player.y - b.player.y;
        const down = peer.downMs > 0;
        const color = down ? '#ff697b' : seatColors[peer.seat - 1];
        if (Math.abs(dx) > 177 || Math.abs(dy) > 261) {
            drawDirection(g, b.player, peer, dx, dy, color);
            continue;
        }
        g.save();
        g.translate(peer.player.x, peer.player.y);
        if (Math.hypot(dx, dy) < 40) g.globalAlpha = 0.68;
        const img = peerArt(peer.job);
        g.fillStyle = '#14364e44';
        g.strokeStyle = color;
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(0, 19, 23, 7, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        if (img.naturalWidth && img.complete) {
            const sw = img.naturalWidth / 4,
                sh = img.naturalHeight / 2;
            const running = (peer.walk ? peer.walk.weight > 0.01 : peer.moving) && peer.hp > 0;
            const phase = peer.walk?.phase ?? time;
            const start = peerOpening(peer,quiet);
            const frame = running ? runFrame(phase) : start ? start : peer.swing
                ? peer.swing.time < 100
                    ? 6
                    : 7
                : peer.ready
                  ? 4
                  : 0;
            g.save();
            const sword = peer.hp > 0 && swordImage(peer.job);
            const casting=casterImage(peer.job) && peer.swing && peer.swing.time<105;
            g.scale(casting ? peer.swing!.castFacing ?? peer.facing : peer.facing < 0 ? -1 : 1, 1);
            if(start)g.translate(0,-openingLift(peer)*(running?.35:1));
            if (!casting) applyPeerImpact(g, peer, running);
            if (!casting && running && !sword) g.rotate(lean(!!peer.ready, peer.swing?.time, peer.swing?.stage));
            if (peer.hp <= 0) {
                g.rotate(-1.2);
                g.globalAlpha = 0.68;
            }
            const jade = peer.hp > 0 && jadeImage(peer.job);
            const caster=peer.hp>0 && casterImage(peer.job);
            if(caster){
                g.translate(-41,-55.6);
                g.scale(82/444,82/444);
                webCaster(g,caster,peer.job,peer.look,running?phase:-1,peer.swing,!!peer.ready,peer.hurtMs,peer.facing,peer.player.x);
            } else if (sword || jade) {
                g.translate(-41,-49);
                g.scale(82/444,82/444);
                if (sword) webSword(g, sword, peer.job, peer.look, running ? phase : -1, peer.swing, !!peer.ready, !!peer.heavyReady, peer.facing, true);
                else if (jade) webJade(g, jade, peer.look, running ? phase : -1, peer.swing, !!peer.ready, peer.hurtMs, time);
            } else {
            const upper = running ? start || upperFrame(!!peer.ready, peer.swing?.time, peer.swing?.stage) : 0;
            const part = running && runAtlas.naturalWidth
                ? runPart(isMage(peer.job), frame, upper, legFrame(phase)) : undefined;
            if (running && !part) alignStep(g, isMage(peer.job), frame, !!upper, 82);
            if (part) {
                g.save();
                g.translate(-41, -49);
                g.scale(82 / 444, 82 / 444);
                drawRunner(g, img, runAtlas, part, phase, peer.walk?.lag ?? 0);
                g.restore();
            } else if (upper) drawStride(g, img, stride(isMage(peer.job), frame, upper), -41, -49, 82);
            else g.drawImage(
                img,
                (frame % 4) * sw,
                Math.floor(frame / 4) * sh,
                sw,
                sh,
                -41,
                peer.hp <= 0 ? -38 : -49,
                82,
                82,
            );
            drawWear(
                g,
                isMage(peer.job),
                frame,
                peer.look,
                -41,
                peer.hp <= 0 ? -38 : -49,
                82,
                upper,
                part, peer.job,
            );
            }
            g.restore();
        }
        if (peer.swing?.kind==='arc' && peer.hp > 0) {
            const f = peer.swing;
            g.save();
            g.globalAlpha = style.peer(quiet) * (1 - f.time / 250);
            g.strokeStyle = '#e9ffff';
            g.lineWidth = 3;
            g.shadowColor = color;
            g.shadowBlur = 6;
            g.beginPath();
            g.arc(0, 0, 47 + f.time / 6, f.angle - 1, f.angle + 1);
            g.stroke();
            g.restore();
        }
        g.globalAlpha = 1;
        g.font = 'bold 11px system-ui';
        g.textAlign = 'center';
        g.translate(0, plateShift(dx, dy, -51, true, b, peers));
        const label = down
            ? peer.seat + '号 · 倒地 ' + seconds(peer.downMs)
            : peer.seat + '号 ' + (peer.hp > 0 ? peer.job : '等待复活');
        const w = Math.ceil(g.measureText(label).width) + 16;
        g.fillStyle = down ? '#922b43ec' : '#123c4aca';
        g.beginPath();
        g.roundRect(-w / 2, -62, w, 22, 8);
        g.fill();
        g.fillStyle = 'white';
        g.fillText(label, 0, -49);
        peerCrest(g,peer,w/2+11,-51,quiet);
        g.fillStyle = '#052a32';
        g.fillRect(-w / 2 + 6, -46, w - 12, 3);
        g.fillStyle = down ? '#ffdd70' : color;
        g.fillRect(
            -w / 2 + 6,
            -46,
            (w - 12) * (down ? progress(peer.rescueMs) : health(peer)),
            3,
        );
        g.restore();
    }
}

function createHud() {
    const container = document.createElement('div');
    container.id = 'party-hud';
    container.innerHTML = `
        <div class="party-team">
            <div class="party-code"></div>
            ${[0, 1, 2].map(() => '<div hidden class="party-member"><span></span><div><em></em></div></div>').join('')}
        </div>
        <div hidden class="party-help"><button type="button" id="party-rescue"><span></span></button></div>
        <div class="party-wait" hidden><span></span><div><em></em></div></div>
        <div class="party-connection" role="status" hidden></div>`;
    const veil = document.querySelector<HTMLElement>('main #veil')!;
    veil.before(container);
    const code = container.querySelector<HTMLElement>('.party-code')!;
    const members = Array.from(
        container.querySelectorAll<HTMLElement>('.party-member'),
    ).map((node) => ({
        node,
        label: node.querySelector('span')!,
        bar: node.querySelector('em')!,
    }));
    const connection =
        container.querySelector<HTMLElement>('.party-connection')!;
    const wait = container.querySelector<HTMLElement>('.party-wait')!;
    const waitLabel = wait.querySelector('span')!,
        waitBar = wait.querySelector('em')!;
    const help = container.querySelector<HTMLElement>('.party-help')!;
    const control =
        container.querySelector<HTMLButtonElement>('#party-rescue')!;
    const controlLabel = control.querySelector('span')!;
    let activeId: number | undefined;
    let heldCallback: ((held: boolean) => void) | undefined;
    let callback: (held: boolean) => void;
    let target: number | undefined;
    function release() {
        if (!heldCallback) return;
        const send = heldCallback;
        heldCallback = undefined;
        activeId = undefined;
        control.classList.remove('held');
        send(false);
    }
    control.onpointerdown = (e) => {
        if (e.button !== 0 || heldCallback || help.hidden) return;
        e.preventDefault();
        control.setPointerCapture(e.pointerId);
        activeId = e.pointerId;
        heldCallback = callback;
        control.classList.add('held');
        callback(true);
    };
    control.onpointerup =
        control.onlostpointercapture =
        control.onpointercancel =
            (e) => {
                if (e.pointerId === activeId) release();
            };
    control.oncontextmenu = (e) => e.preventDefault();
    control.onkeydown = (e) => {
        if (
            (e.key === ' ' || e.key === 'Enter') &&
            !heldCallback &&
            !help.hidden
        ) {
            e.preventDefault();
            heldCallback = callback;
            control.classList.add('held');
            callback(true);
        }
    };
    control.onkeyup = (e) => {
        if ((e.key === ' ' || e.key === 'Enter') && activeId === undefined)
            release();
    };
    control.onblur = release;
    window.addEventListener('blur', release);
    window.addEventListener('pagehide', release);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) release();
    });
    const set = (node: HTMLElement, value: string) => {
        if (node.textContent !== value) node.textContent = value;
    };
    return (
        b: Battle,
        peers: Peer[],
        room: string,
        seat: number,
        status: string,
        rescue: (held: boolean) => void,
    ) => {
        callback = rescue;
        set(code, room + ' · ' + seat + '号');
        if (connection.hidden === !!status) connection.hidden = !status;
        set(connection, status);
        const down = b.downMs;
        const hideWait = down <= 0 || !!status;
        if (wait.hidden !== hideWait) wait.hidden = hideWait;
        if (!wait.hidden) {
            const pct = progress(b.rescueMs);
            set(
                waitLabel,
                (pct ? '队友正在救援' : '倒地 · 等待救援') +
                    '　' +
                    seconds(down),
            );
            waitBar.style.transform = 'scaleX(' + pct + ')';
        }
        let best: Peer | undefined;
        for (let i = 0; i < members.length; i++) {
            const { node, label, bar } = members[i],
                p = peers[i];
            if (node.hidden === !!p) node.hidden = !p;
            if (!p) continue;
            const fallen = p.downMs > 0;
            const color = fallen ? '#ff8797' : seatColors[p.seat - 1];
            const dist = Math.hypot(
                p.player.x - b.player.x,
                p.player.y - b.player.y,
            );
            // 服务端按席号顺序为每名倒地队友分配救援者。
            if (
                fallen &&
                dist <= TEAM.radius &&
                (!best || p.seat < best.seat)
            ) {
                best = p;
            }
            node.style.borderLeftColor = color;
            bar.style.background = fallen ? '#ffdd70' : color;
            bar.style.transform =
                'scaleX(' + (fallen ? progress(p.rescueMs) : health(p)) + ')';
            set(
                label,
                p.seat +
                    '号 ' +
                    (fallen
                        ? '倒地 ' + seconds(p.downMs)
                        : p.hp > 0
                          ? p.job + ' ' + p.level
                          : '等待复活'),
            );
        }
        const hideHelp =
            !!status || !best || b.hp <= 0 || down > 0 || !veil.hidden;
        if (help.hidden !== hideHelp) help.hidden = hideHelp;
        if (help.hidden || target !== best?.seat) release();
        target = best?.seat;
        if (best && !help.hidden) {
            const pct = progress(best.rescueMs);
            control.style.setProperty('--progress', pct * 100 + '%');
            set(
                controlLabel,
                (pct ? '救援中 ' : '按住救援 ') +
                    best.seat +
                    '号 · ' +
                    ((rescueDuration * (1 - pct)) / 1000).toFixed(1) +
                    '秒',
            );
        }
    };
}
let hud: ReturnType<typeof createHud> | undefined;
export function updatePartyHud(
    b: Battle,
    peers: Peer[],
    room: string,
    seat: number,
    status: string,
    rescue: (held: boolean) => void,
) {
    hud ??= createHud();
    hud(b, peers, room, seat, status, rescue);
}
