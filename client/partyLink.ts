import type { FrontReport } from '../shared/fronts.ts';
import { hurtAge } from './hurtFlash.ts';
import type { Vault, VaultCommand } from '../shared/vault.ts';
export type Travel = { type: 'switch'; room: string; seat: number };
export type Place = { room: string; seat: number; lost: number };
type Action = Command | VaultCommand | Travel;
import { Battle, type Point } from '../shared/battle.ts';
import { Gait, advanceGait } from './motion.ts';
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
    private async post(data: object): Promise<Snapshot> {
        const r = await this.transport.request(data);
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
            throw new Rejected('联机响应格式异常');
        }
        if (r.statusCode >= 300)
            throw new Rejected(
                (typeof body?.error === 'string' && body.error) || '连接失败',
            );
        if (
            !body?.ticket ||
            !body.battle?.player ||
            !body.battle.world ||
            !Array.isArray(body.peers)
        )
            throw new Rejected('联机数据不完整');
        return body;
    }
    async join() {
        if (!this.active || this.joining || this.ticket) return;
        this.joining = true;
        try {
            const snap = await this.post({ ...this.opts, op: 'join' });
            this.ticket = snap.ticket;
            if (!this.active) {
                this.leave();
                return;
            }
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
        if (prior && next && prior.x === next.x && prior.y === next.y)
            s.battle.world.waypoint = prior;
        const previousTime = b.timer;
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
        if (!this.active || this.busy) return;
        this.#next = {
            op: 'act',
            action,
            requestId: this.transport.requestId(),
        };
        this.#done = done;
    }
    private async poll() {
        if (!this.active) return;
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
            });
        } catch (e) {
            if (!this.active) return;
            if (e instanceof Rejected) {
                this.disconnect(e.message);
                return;
            }
            this.status = '网络中断 · 正在重试';
            this.rescue = false;
            this.timer = setTimeout(() => void this.poll(), 600);
            return;
        }
        if (!this.active) return;
        this.process(snap);
        if (act) {
            const done = this.#done;
            this.#done = undefined;
            this.#next = undefined;
            done?.(snap.error);
        }
        if (!this.active) return;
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
