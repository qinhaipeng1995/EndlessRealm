// 单机回环联机实验。只使用 Node 24 内置 API，实验档与游戏账号隔离。
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RULES } from '../configs/battle.ts';

const STEP = 50;
const SEATS = [1, 2, 3, 4];
const TIMEOUT = 4500;
const lootValue = 10;
const enemy = (wave) => {
    const hp = RULES.attack * (8 + Math.min(wave, 12));
    return {
        x: [195, 270, 110][(wave - 1) % 3],
        y: wave % 2 ? 245 : 340,
        hp,
        max: hp,
    };
};
function initialWorld() {
    return {
        version: 1,
        wave: 1,
        boss: enemy(1),
        contributors: [],
        revision: 0,
        people: SEATS.map((id) => ({
            id,
            x: 45 + 60 * id,
            y: 490,
            gold: 0,
            drop: 0,
            dropWave: 0,
            cooldown: 0,
        })),
    };
}
// 同一步中先收集所有有效命中，再结算一次。不会因为成员排序漏掉最后一击的参与者。
function advance(state, online) {
    const hits = [];
    const b = state.boss;
    let changed = false;
    for (const p of state.people) {
        const connection = online.get(p.id);
        if (!connection) continue;
        const goal = connection.goal;
        if (goal) {
            const dx = goal.x - p.x,
                dy = goal.y - p.y;
            const fraction = Math.min(
                1,
                (RULES.speed * STEP) / 1000 / (Math.hypot(dx, dy) || 1),
            );
            p.x += dx * fraction;
            p.y += dy * fraction;
            changed = true;
            if (fraction === 1) connection.goal = null;
        }
        if (p.cooldown > 0) {
            p.cooldown = Math.max(0, p.cooldown - STEP);
            changed = true;
        }
        if (!p.cooldown && Math.hypot(p.x - b.x, p.y - b.y) <= RULES.range) {
            hits.push(p);
            p.cooldown = RULES.attackDelay;
            if (!state.contributors.includes(p.id))
                state.contributors.push(p.id);
        }
    }
    if (!hits.length) return changed;
    b.hp -= hits.length * RULES.attack;
    if (b.hp <= 0) {
        for (const id of state.contributors) {
            state.people[id - 1].drop += lootValue;
            state.people[id - 1].dropWave = state.wave;
        }
        state.contributors = [];
        state.boss = enemy(++state.wave);
    }
    return true;
}

export async function startSync({
    port = 0,
    file = ':memory:',
    now = Date.now,
} = {}) {
    const online = new Map();
    const db = new DatabaseSync(file);
    db.exec(
        'CREATE TABLE IF NOT EXISTS room(id INTEGER PRIMARY KEY,data TEXT NOT NULL)',
    );
    const saved = db.prepare('SELECT data FROM room WHERE id=1').get();
    const state = saved ? JSON.parse(saved.data) : initialWorld();
    if (state.version !== 1) throw new Error('不兼容的试验存档');
    const persist = db.prepare('INSERT OR REPLACE INTO room VALUES (1,?)');
    function commit() {
        // 世界、参与者和所有个人奖励在同一 SQLite 原子写入中提交。
        state.revision++;
        persist.run(JSON.stringify(state));
    }
    function expire() {
        for (const [seat, c] of online)
            if (now() - c.last > TIMEOUT) online.delete(seat);
    }
    function snapshot(id) {
        const { drop, gold, dropWave } = state.people[id - 1];
        return {
            wave: state.wave,
            boss: state.boss,
            revision: state.revision,
            drop,
            gold,
            dropWave,
            players: state.people
                .filter((p) => online.has(p.id))
                .map(({ id, x, y, cooldown }) => ({ id, x, y, cooldown })),
        };
    }
    function dispatch(msg) {
        expire();
        const id = msg?.id;
        if (!SEATS.includes(id)) return [400];
        if (msg.op === 'join') {
            const ticket = randomUUID();
            online.set(id, { ticket, seq: 0, last: now(), goal: null });
            return [200, { ticket, ...snapshot(id) }];
        }
        const c = online.get(id);
        if (!c || msg.ticket !== c.ticket) return [409];
        c.last = now();
        switch (msg.op) {
            case 'leave':
                online.delete(id);
                break;
            case 'poll':
                break;
            case 'move':
                if (
                    !Number.isSafeInteger(msg.seq) ||
                    ![msg.x, msg.y].every(Number.isFinite)
                )
                    return [400];
                if (msg.seq > c.seq) {
                    c.seq = msg.seq;
                    c.goal = {
                        x: Math.min(355, Math.max(35, msg.x)),
                        y: Math.min(565, Math.max(110, msg.y)),
                    };
                }
                break;
            case 'claim': {
                const p = state.people[id - 1];
                if (p.drop && msg.dropWave === p.dropWave) {
                    p.gold += p.drop;
                    p.drop = 0;
                    commit();
                }
                break;
            }
            default:
                return [400];
        }
        return [200, snapshot(id)];
    }
    const staticFiles = new Map([
        ['/', './sync.html'],
        ...['hero', 'jelly', 'meadow'].map((k) => [
            '/' + k + '.png',
            '../client/assets/' + k + '.png',
        ]),
    ]);
    const server = createServer(async (req, res) => {
        const send = (status, value = {}) =>
            res
                .writeHead(status, {
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-store',
                })
                .end(JSON.stringify(value));
        const expected = '127.0.0.1:' + server.address()?.port;
        if (
            req.headers.host !== expected ||
            (req.headers.origin && req.headers.origin !== 'http://' + expected)
        )
            return send(403);
        if (req.method === 'GET' && staticFiles.has(req.url)) {
            res.writeHead(200, {
                'Content-Type':
                    req.url === '/' ? 'text/html; charset=utf-8' : 'image/png',
            });
            return res.end(
                readFileSync(
                    new URL(staticFiles.get(req.url), import.meta.url),
                ),
            );
        }
        if (
            req.url !== '/room' ||
            req.method !== 'POST' ||
            req.headers['content-type'] !== 'application/json'
        )
            return send(404);
        let msg;
        try {
            let raw = '';
            for await (const chunk of req) {
                raw += chunk;
                if (raw.length > 1024) return send(413);
            }
            msg = JSON.parse(raw);
        } catch {
            return send(400);
        }
        send(...dispatch(msg));
    });
    await new Promise((resolve, reject) =>
        server.once('error', reject).listen(port, '127.0.0.1', resolve),
    );
    const timer = setInterval(() => {
        expire();
        if (online.size && advance(state, online)) commit();
    }, STEP);
    return {
        url: 'http://127.0.0.1:' + server.address().port,
        close: async () => {
            clearInterval(timer);
            await new Promise((resolve) => server.close(resolve));
            db.close();
        },
    };
}
if (import.meta.main) {
    const session = await startSync({
        port: 4397,
        file: new URL('./trial.sqlite', import.meta.url),
    });
    console.log('本机好友世界同步实验 ' + session.url);
    process.once('SIGINT', () => session.close());
}
