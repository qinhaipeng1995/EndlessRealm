import { reportFronts } from '../shared/fronts.ts';
import { realms } from './realms.mjs';
import { ELITES } from '../configs/elites.ts';
import { appearance } from '../shared/appearance.ts';
import { visibleDrops } from '../shared/drops.ts';
// 仅限本机开发的好友世界。固定席位模拟身份，不能直接用于公网。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, randomInt } from 'node:crypto';
import {
    createParty,
    restoreParty,
    addMember,
    tickParty,
} from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';

const STEP = 50,
    TIMEOUT = 4500,
    STOP = 350;
const IDLE = { x: 0, y: 0, rescue: false };
const CONTENT = {
    html: 'text/html; charset=utf-8',
    js: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    webp: 'image/webp',
};
const FILES = new Set([
    '/index.html',
    '/build/mini/mini-wx.html',
    '/build/mini/mini-tt.html',
    '/client/play.js',
    '/client/gear.css',
    '/client/pickup.css',
    '/client/party.css',
    '/client/vault.css',
    '/client/worlds.css',
    '/client/map.css',
    '/client/camp.css',
    '/docs/art/fb01/camp_r1.png',
    '/docs/art/fb01_b/friends.png',
    '/docs/art/fb01_b/courtyard.png',
    '/docs/art/fb01_b/wardrobe_items_hd.webp',
    ...['hero','mage','hero_states','wardrobe_garden','wardrobe_items','gear','camp',
        'creatures','bosses','meadow','map_frame','map_sprites'].map(name => '/client/mini/assets/' + name + '.webp'),
]);
const ART =
    /^\/client\/assets\/(?:[a-z0-9_]+\.(?:png|webp)|ruin_(?:clue|gate|open|cache)\.svg|icons\/(?:[a-z0-9_]+\.svg|(?:wind|star|fire|bolt|frost|moon|ember|lotus|glacier|volta|blaze|twin)\.webp))$/;
function issue(status, error) {
    return [status, { error }];
}
function seatValid(m) {
    return (
        (m?.platform === 'wx' || m?.platform === 'tt') &&
        typeof m.room === 'string' &&
        /^\d{6}$/.test(m.room) &&
        Number.isInteger(m.seat) &&
        m.seat >= 1 &&
        m.seat <= 4
    );
}
function storage(file) {
    const sql = new DatabaseSync(file);
    sql.exec(`
        PRAGMA journal_mode=WAL;
        PRAGMA synchronous=FULL;
        CREATE TABLE IF NOT EXISTS rooms(scope TEXT PRIMARY KEY, snapshot TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS receipts(
            scope TEXT NOT NULL, seat INTEGER NOT NULL, requestId TEXT NOT NULL,
            payload TEXT NOT NULL, result TEXT NOT NULL,
            PRIMARY KEY(scope,seat,requestId)
        ) WITHOUT ROWID;
    `);
    const get = sql.prepare('SELECT snapshot FROM rooms WHERE scope=?');
    const put = sql.prepare(
        'INSERT INTO rooms VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET snapshot=excluded.snapshot',
    );
    const record = sql.prepare('INSERT INTO receipts VALUES(?,?,?,?,?)');
    const lookup = sql.prepare(
        'SELECT payload,result FROM receipts WHERE scope=? AND seat=? AND requestId=?',
    );
    return {
        sql,
        load(key) {
            const row = get.get(key);
            return row
                ? restoreParty(JSON.parse(row.snapshot))
                : createParty(randomInt(2 ** 32));
        },
        receipt: (key, seat, id) => lookup.get(key, seat, id),
        save(room, receipt) {
            const snapshot = JSON.stringify(room.party);
            if (!receipt) {
                put.run(room.key, snapshot);
                return;
            }
            // 操作结果与回执原子落地。任何异常由上层丢弃内存副本，重连重新装载。
            sql.exec('BEGIN IMMEDIATE');
            try {
                put.run(room.key, snapshot);
                record.run(room.key, ...receipt);
                sql.exec('COMMIT');
            } catch (err) {
                sql.exec('ROLLBACK');
                throw err;
            }
        },
        close: () => sql.close(),
    };
}
const timeoutMessage = '连接已超时，请手动重连';
const replacedMessage = '席位已在其他窗口接替，请手动重连';
const endedMessage = '连接已关闭，请手动重连';
function snapshot(room, seat, time, error = '', compact = false) {
    const peers = [];
    const self = room.party.members[seat];
    for (const [id, session] of room.sessions) {
        if (id === seat) continue;
        const b = room.party.members[id];
        peers.push({
            rally: b.hp>0 && b.rally?.until>time ? {x:b.rally.x,y:b.rally.y,...(b.rally.camp?{invite:b.rally.until}:{})} : undefined,
            seat: id,
            player: { x: b.player.x, y: b.player.y },
            hp: b.hp,
            maxHealth: b.maxHealth,
            level: b.level,
            job: b.job,
            look: appearance(b.inventory),
            facing: b.facing,
            downMs: b.downMs ?? 0,
            rescueMs: b.rescueMs ?? 0,
            // 同区仅同步最近一条雷链的几何信息，不包含技能等级和伤害。
            lightning: b.hp>0 && b.front===self.front ?
                b.effects.find(f=>f.kind==='bolt' && f.stage===1 && f.time<300)?.path : undefined,
            swing: b.effects.find(
                (f) => (f.kind === 'arc' || f.kind === 'star') && f.time < 250,
            ),
            // 只发送已结算的受击年龄，换装改变生命上限不触发受击。
            awakened: b.hp > 0 && b.awakened > 0 ? b.awakened : undefined,
            hurtMs: b.effects.find((f) => f.kind === 'hurt' && f.time < 150)?.time,
            ready: !!b.pending,
            // 旧客户端忽略这个可选提示。技能也能推高连击层数，不能从上次挥击猜第三斩。
            heavyReady: b.pending && b.job === '血怒战士' && b.swordChain === 2 || undefined,
            moving:
                b.hp > 0 &&
                time - session.moved < STOP &&
                Boolean(session.input.x || session.input.y),
        });
    }
    return [
        200,
        {
            eliteVersion: ELITES.version,
            ticket: room.sessions.get(seat).ticket,
            tick: room.party.tick,
            battle: {
                ...self,
                // 未结算战区的伤害只在服务端恢复，避免每帧随战区数增加同步量。
                journal: self.journal.paused ? { ...self.journal, paused: undefined } : self.journal,
                drops: visibleDrops(self.drops, self.player, self.world),
            },
            peers,
            report: compact ? undefined : reportFronts(room.party.fronts),
            error,
        },
    ];
}
export async function startPartyServer({
    port = 0,
    db = ':memory:',
    now = Date.now,
} = {}) {
    const store = storage(db);
    const worlds = realms(store.sql, snapshot, now);
    const rooms = new Map();
    const reasons = new Map();
    function detach(room, seat, reason) {
        const c = room.sessions.get(seat);
        if (!c) return;
        reasons.set(c.ticket, reason);
        if (reasons.size > 512) reasons.delete(reasons.keys().next().value);
        room.sessions.delete(seat);
    }
    function discard(room, err) {
        for (const id of room.sessions.keys())
            detach(room, id, '房间保存中断，请手动重连');
        rooms.delete(room.key);
        console.error('好友世界状态未能提交', err.message);
    }
    function expire(room, time) {
        for (const [id, c] of room.sessions)
            if (time - c.last >= TIMEOUT) detach(room, id, timeoutMessage);
    }
    function dispatch(m) {
        if (!seatValid(m))
            return issue(400, '请选择平台、六位房号和 1～4 号座位');
        if (m.op === 'join' && m.eliteVersion !== ELITES.version)
            return issue(409, '战场版本不同，请更新游戏和四人包后重试');
        if (m.account !== undefined) return worlds.dispatch(m);
        const key = m.platform + ':' + m.room;
        const time = now(),
            seat = m.seat;
        let room = rooms.get(key);
        if (room) expire(room, time);
        if (m.op === 'join') {
            if (m.job !== undefined && m.job !== '法师' && m.job !== '剑士')
                return issue(400, '职业无效');
            if (!room) {
                room = { key, party: store.load(key), sessions: new Map() };
                rooms.set(key, room);
            }
            if (!room.party.members[seat]) {
                addMember(room.party, seat, m.job ?? '剑士');
                store.save(room);
            }
            detach(room, seat, replacedMessage);
            room.party.members[seat].groundReady=m.groundVersion===3;
            for(const t of room.party.members[seat].waves.ground??[])t.warned&=~(1<<seat);
            room.sessions.set(seat, {
                pools:m.pools===1,
                ticket: randomUUID(),
                last: time,
                moved: -Infinity,
                input: IDLE,
                seq: -1,
            });
            return snapshot(room, seat, time);
        }
        const c = room?.sessions.get(seat);
        if (!c || c.ticket !== m.ticket)
            return issue(409, reasons.get(m.ticket) ?? endedMessage);
        c.last = time;
        switch (m.op) {
            case 'leave':
                room.party.members[seat]?.clearEmber();
                detach(room, seat, endedMessage);
                if (!room.sessions.size) rooms.delete(key);
                return [200, { ok: true }];
            case 'poll':
                break;
            case 'move': {
                if (
                    !Number.isSafeInteger(m.seq) ||
                    m.seq < 0 ||
                    ![m.x, m.y].every(Number.isFinite) ||
                    (m.rescue !== undefined && typeof m.rescue !== 'boolean')
                )
                    return issue(400, '移动指令无效');
                if (m.seq > c.seq) {
                    c.seq = m.seq;
                    c.moved = time;
                    const l = Math.max(1, Math.hypot(m.x, m.y));
                    c.input = {
                        x: m.x / l,
                        y: m.y / l,
                        rescue: m.rescue === true,
                    };
                }
                break;
            }
            case 'act': {
                if (
                    typeof m.requestId !== 'string' ||
                    !m.requestId.trim() ||
                    m.requestId.length > 128 ||
                    m.action === undefined
                )
                    return issue(400, '操作缺少编号或内容');
                const payload = JSON.stringify(m.action);
                const prior = store.receipt(key, seat, m.requestId);
                if (prior) {
                    if (prior.payload !== payload)
                        return issue(400, '同一操作编号不能重复用于不同内容');
                    return snapshot(room, seat, time, prior.result);
                }
                const result = applyPartyAction(
                    room.party.members[seat],
                    m.action, time,room.sessions.has(1)?room.party.members[1]:undefined,
                );
                if (typeof result !== 'string')
                    throw Error('操作未返回有效结果');
                store.save(room, [seat, m.requestId, payload, result]);
                return snapshot(room, seat, time, result);
            }
            default:
                return issue(400, '未知操作');
        }
        return snapshot(
            room,
            seat,
            time,
            '',
            m.op === 'move' && m.compact === true,
        );
    }
    const server = createServer(async (req, res) => {
        const send = (status, value) =>
            res
                .writeHead(status, {
                    'Content-Type': 'application/json; charset=utf-8',
                })
                .end(JSON.stringify(value));
        res.setHeader('Cache-Control', 'no-store');
        const host = '127.0.0.1:' + server.address()?.port;
        if (
            req.headers.host !== host ||
            (req.headers.origin && req.headers.origin !== 'http://' + host)
        )
            return send(...issue(403, '仅允许本机游戏访问'));
        if (req.method === 'GET') {
            const path = req.url.split('?')[0];
            if (path === '/favicon.ico') return res.writeHead(204).end();
            const file = path === '/' ? '/index.html' : path;
            if (!FILES.has(file) && !ART.test(file))
                return send(...issue(404, '页面不存在'));
            try {
                const body = await readFile(
                    new URL('..' + file, import.meta.url),
                );
                return res
                    .writeHead(200, {
                        'Content-Type': CONTENT[file.split('.').pop()],
                    })
                    .end(body);
            } catch {
                return send(...issue(404, '资源尚未生成'));
            }
        }
        if (req.method !== 'POST' || req.url !== '/party')
            return send(...issue(404, '地址不存在'));
        if (req.headers['content-type']?.split(';')[0] !== 'application/json')
            return send(...issue(400, '请发送 JSON'));
        let message;
        try {
            const chunks = [];
            let size = 0;
            for await (const chunk of req) {
                size += chunk.length;
                if (size > 16384) return send(...issue(413, '操作内容太长'));
                chunks.push(chunk);
            }
            message = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
            return send(...issue(400, '请求内容错误'));
        }
        try {
            if(message?.op==='adTime')return send(200,{time:Date.now()});
            return send(...dispatch(message));
        } catch (err) {
            const room = rooms.get(message.platform + ':' + message.room);
            if (room) discard(room, err);
            return send(...issue(500, '房间状态读写失败，请稍后重连'));
        }
    });
    try {
        await new Promise((resolve, reject) =>
            server.once('error', reject).listen(port, '127.0.0.1', resolve),
        );
    } catch (err) {
        store.close();
        throw err;
    }
    const clock = setInterval(() => {
        worlds.tick();
        const time = now();
        for (const room of rooms.values()) {
            expire(room, time);
            if (!room.sessions.size) {
                rooms.delete(room.key);
                continue;
            }
            const input = {};
            for (const [seat, c] of room.sessions)
                input[seat] = time - c.moved < STOP ? c.input : IDLE;
            try {
                tickParty(room.party, STEP, input,[...room.sessions.values()].every(s=>s.pools));
                store.save(room);
            } catch (err) {
                discard(room, err);
            }
        }
    }, STEP);
    return {
        url: 'http://127.0.0.1:' + server.address().port,
        async close() {
            clearInterval(clock);
            await new Promise((resolve) => server.close(resolve));
            store.close();
        },
    };
}
if (import.meta.main) {
    const handle = await startPartyServer({
        port: Number(process.env.PARTY_PORT ?? 4398),
        db: new URL('./.party.sqlite', import.meta.url),
    });
    console.log('好友世界 · ' + handle.url + '/');
    process.once('SIGINT', () => handle.close());
}
