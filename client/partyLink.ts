import type { FrontReport } from '../shared/fronts.ts';
import { ELITES } from '../configs/elites.ts';
import { hurtAge } from './hurtFlash.ts';
import type { Vault, VaultCommand } from '../shared/vault.ts';
export type Travel = { type: 'switch'; room: string; seat: number };
export type Place = { room: string; seat: number; lost: number };
type Action = Command | VaultCommand | Travel;
import { Battle, type Point } from '../shared/battle.ts';
import { Gait, advanceGait, linkedStride } from './motion.ts';
import type { Peer } from './partyView.ts';
import type { Command } from '../shared/partyActions.ts';
export type Room = {
    account?: string;
    platform: 'wx' | 'tt';
    room: string;
    seat: number;
    job: '剑士' | '法师';
};
type Snapshot = {
    eliteVersion?: number;
    ticket: string;
    tick: number;
    battle: Battle;
    vault?: Vault;
    report?: FrontReport;
    places?: Place[];
    room?: string;
    seat?: number;
    peers: Peer[];
    error: string;
};
type ActionRequest = { op: 'act'; action: Action; requestId: string };
class Rejected extends Error {}
export interface PartyTransport {
    now(): number;
    requestId(): string;
    request(
        data: object,
        leaving?: boolean,
    ): Promise<{ statusCode: number; data: unknown }>;
}
const browserTransport: PartyTransport = {
    now: () => performance.now(),
    requestId: () => crypto.randomUUID(),
    async request(data, leaving = false) {
        const r = await fetch('/party', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            keepalive: leaving,
            signal: AbortSignal.timeout(2500),
        });
        return { statusCode: r.status, data: await r.text() };
    },
};
function blend(a: Point, b: Point, p: number) {
    if (Math.hypot(a.x - b.x, a.y - b.y) > 64) return { ...b };
    return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
}
export class PartyLink {
    ticket = '';
    seq = 0;
    active = true;
    rescue = false;
    status = '';
    tick = 0;
    vault?: Vault;
    report: FrontReport = {};
    places: Place[] = [];
    peers: Peer[] = [];
    #from: Point = { x: 0, y: 0 };
    #to: Point = { x: 0, y: 0 };
    #other = new Map<number, { from: Point; to: Point; hurtMs?: number; awakened?: number }>();
    #last = 0;
    #hurtAt = -Infinity;
    #next?: ActionRequest;
    #done?: (message: string) => void;
    #battle = new Battle();
    readonly opts: Room;
    readonly input: () => Point;
    readonly notify: (b: Battle, first: boolean) => void;
    readonly failed: (message: string) => void;
    private readonly transport: PartyTransport;
    private joining = false;
    private timer?: ReturnType<typeof setTimeout>;
    private probe?: ReturnType<typeof setTimeout>;
    private badReply = false;
    private suspended = false;
    private generation = 0;
    private recoveredAt = -Infinity;
    constructor(
        opts: Room,
        input: () => Point,
        notify: (b: Battle, first: boolean) => void,
        failed: (message: string) => void,
        transport: PartyTransport = browserTransport,
    ) {
        this.opts = opts;
        this.input = input;
        this.notify = notify;
        this.failed = failed;
        this.transport = transport;
    }
    private invalidReply(message: string, status: number): never {
        // 已连接时允许一次不完整的成功响应。沿用原动作编号，不能把半包当作穿戴成功。
        if (this.ticket && status < 300 && !this.badReply) {
            this.badReply = true;
            throw Error(message);
        }
        throw new Rejected(message);
    }
    private async post(data: object, generation?: number): Promise<Snapshot> {
        const r = await this.transport.request(data);
        // 前后台切换期间旧宿主回调可能晚于新回执。先隔离，再解析或变更重试状态。
        if (generation !== undefined && generation !== this.generation) throw Error();
        if (
            !Number.isInteger(r.statusCode) ||
            r.statusCode < 200 ||
            r.statusCode >= 500
        )
            throw Error('服务暂不可用');
        let body: Snapshot;
        try {
            body =
                typeof r.data === 'string'
                    ? JSON.parse(r.data)
                    : (r.data as Snapshot);
        } catch {
            this.invalidReply('联机响应格式异常', r.statusCode);
        }
        if (r.statusCode >= 300)
            throw new Rejected(
                (typeof body?.error === 'string' && body.error) || '连接失败',
            );
        if (
            !body?.ticket ||
            !body.battle?.player ||
            !body.battle.world ||
            !Array.isArray(body.battle.inventory?.items) ||
            !Array.isArray(body.battle.inventory?.worn) ||
            ('action' in data && typeof body.error !== 'string') ||
            !Array.isArray(body.peers)
        )
            this.invalidReply('联机数据不完整', r.statusCode);
        return body;
    }
    async join() {
        if (!this.active || this.joining || this.ticket) return;
        this.joining = true;
        try {
            const snap = await this.post({ ...this.opts, op: 'join', groundVersion:3, pools: 1, eliteVersion: ELITES.version });
            this.ticket = snap.ticket;
            if (!this.active) {
                this.leave();
                return;
            }
            if (snap.eliteVersion !== ELITES.version)
                throw new Rejected('战场版本不同，请更新游戏和四人包后重试');
            this.process(snap, true);
            void this.poll();
        } catch (e) {
            this.disconnect(
                e instanceof Rejected
                    ? e.message
                    : '连接失败，请确认本机联机服务已启动',
            );
        }
    }
    private process(s: Snapshot, first = false) {
        clearTimeout(this.probe);
        this.probe = undefined;
        this.badReply = false;
        this.tick = s.tick;
        if (s.vault) this.vault = s.vault;
        if (s.report) this.report = s.report;
        if (s.places) this.places = s.places;
        if (s.room && s.seat && s.room !== this.opts.room) {
            this.opts.room = s.room;
            this.opts.seat = s.seat;
            this.#battle = new Battle(this.opts.job);
            this.peers = [];
            first = true;
        }
        const b = this.#battle;
        this.#to = { ...s.battle.player };
        this.#from = first ? this.#to : b.player;
        this.#last = this.transport.now();
        // JSON 会省略施法间隙的可选字段，必须先丢弃上一个快照的读条。
        b.clearCast();
        const prior = b.world.waypoint,
            next = s.battle.world.waypoint;
        if (prior && next && prior.x === next.x && prior.y === next.y &&
            prior.dropId === next.dropId && prior.pieceId === next.pieceId)
            s.battle.world.waypoint = prior;
        const previousTime = b.timer;
        b.toxin=null;
        Object.assign(b, s.battle);
        // 只接受上次快照以后发生的命中。相同事件只可向前校时，丢包时也会自行淡出。
        const age = hurtAge(b);
        if (first || this.status || age === Infinity || !b.hp || b.shield > 0)
            this.#hurtAt = -Infinity;
        else if (b.timer - age > previousTime + 1e-6)
            this.#hurtAt = this.#last - age;
        else this.#hurtAt = Math.min(this.#hurtAt, this.#last - age);
        this.status = '';
        this.#other.clear();
        for (const peer of s.peers) {
            const prev = this.peers.find((p) => p.seat === peer.seat);
            // 倒地、复活与远距离位移直接落点，禁止把传送插值成跑步。
            const carry = !first && prev && (prev.hp > 0) === (peer.hp > 0) &&
                Math.hypot(peer.player.x - prev.player.x, peer.player.y - prev.player.y) <= 64;
            peer.walk = carry && prev.walk ? prev.walk : advanceGait(new Gait(), peer, this.#last);
            this.#other.set(peer.seat, {
                from: carry ? prev.player : peer.player,
                hurtMs: peer.hurtMs,
                awakened: peer.awakened,
                to: peer.player,
            });
        }
        // 成员退出重入后，席位顺序不随请求到达顺序变化。
        this.peers = s.peers.sort((a,b)=>a.seat-b.seat);
        this.notify(b, first);
    }
    interpolate(now = this.transport.now()) {
        const p = Math.max(0, Math.min(1, (now - this.#last) / 50));
        this.#battle.player = blend(this.#from, this.#to, p);
        linkedStride(this.#battle, now);
        for (const peer of this.peers) {
            const c = this.#other.get(peer.seat)!;
            peer.player = blend(c.from, c.to, p);
            if (peer.walk) advanceGait(peer.walk, peer, now);
            const elapsed = Math.max(0, now - this.#last);
            if (c.hurtMs !== undefined) peer.hurtMs = c.hurtMs + elapsed;
            if (c.awakened !== undefined) peer.awakened = Math.max(0, c.awakened - elapsed);
        }
    }
    get battle() {
        return this.#battle;
    }
    get hurtMs() {
        return this.active && !this.status && this.#hurtAt !== -Infinity
            ? this.transport.now() - this.#hurtAt
            : Infinity;
    }
    get busy() {
        return !!this.#next;
    }
    send(action: Action, done: (message: string) => void) {
        if (!this.active || this.suspended || this.busy) return;
        this.#next = {
            op: 'act',
            action,
            requestId: this.transport.requestId(),
        };
        this.#done = done;
    }
    suspend() {
        if (!this.active || this.suspended) return;
        this.suspended = true;
        this.generation++;
        clearTimeout(this.timer);
        clearTimeout(this.probe);
        this.rescue = false;
    }
    resume() {
        if (!this.active || !this.suspended) return;
        this.suspended = false;
        // 只用原票据和原操作编号。席位过期或已被接替时交给原有手动重连流程。
        if (this.ticket) void this.poll();
    }
    networkRestored() {
        if (!this.active || this.suspended || !this.ticket) return;
        const now = this.transport.now();
        // 切网可能让旧连接不再回调。合并重复通知，健康轮询无需重发。
        if (now - this.recoveredAt < 600 || (!this.status && now - this.#last < 600)) return;
        this.recoveredAt = now;
        this.suspend();
        this.resume();
    }
    private async poll() {
        if (!this.active || this.suspended) return;
        const generation = this.generation;
        const act = this.#next;
        const data = act ?? {
            op: 'move',
            ...this.input(),
            rescue: this.rescue,
            seq: ++this.seq,
            compact: this.seq % 20 !== 0,
        };
        const start = this.transport.now();
        let snap: Snapshot;
        try {
            snap = await this.post({
                ...this.opts,
                ticket: this.ticket,
                ...data,
            }, generation);
        } catch (e) {
            if (!this.active || generation !== this.generation) return;
            if (e instanceof Rejected) {
                this.disconnect(e.message);
                return;
            }
            // 两次宿主无回调会让第三次请求迟至 6200 ms。每次中断仅补一次只读
            // 心跳，给 4500 ms 席位留出上行时间。丢弃心跳快照，避免覆盖后续换装。
            if (!this.status) {
                const elapsed = this.transport.now() - this.#last;
                this.probe = setTimeout(() => {
                    if (this.active && this.status && generation === this.generation)
                        void this.transport.request({ ...this.opts, ticket: this.ticket, op: 'poll' })
                            .catch(() => {});
                }, Math.max(0, 3750 - elapsed));
            }
            this.status = '网络中断 · 正在重试';
            this.rescue = false;
            this.timer = setTimeout(() => void this.poll(), 600);
            return;
        }
        if (!this.active || generation !== this.generation) return;
        this.process(snap);
        if (act) {
            const done = this.#done;
            this.#done = undefined;
            this.#next = undefined;
            done?.(snap.error);
        }
        if (!this.active || generation !== this.generation) return;
        this.timer = setTimeout(
            () => void this.poll(),
            this.#next
                ? 0
                : Math.max(5, 50 - Math.max(0, this.transport.now() - start)),
        );
    }
    private disconnect(message: string) {
        if (!this.active) return;
        this.leave();
        this.failed(message);
    }
    leave() {
        this.active = false;
        clearTimeout(this.timer);
        clearTimeout(this.probe);
        this.rescue = false;
        this.#next = undefined;
        this.#done = undefined;
        if (this.ticket) {
            const body = {
                ...this.opts,
                ticket: this.ticket,
                op: 'leave',
            };
            void this.transport.request(body, true).catch(() => {});
            this.ticket = '';
        }
    }
}
