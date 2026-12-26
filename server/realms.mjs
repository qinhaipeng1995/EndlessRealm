import { mergeBossRecords } from '../shared/bossRecords.ts';
import {
    linkFronts,
    playerFront,
    capture,
    attach,
    freshFront,
} from '../shared/fronts.ts';
import { randomInt, randomUUID } from 'node:crypto';
import { createParty, addMember, tickParty } from '../shared/party.ts';
import { applyPartyAction } from '../shared/partyActions.ts';
import { emptyVault, applyVault, restoreVault } from '../shared/vault.ts';
import { splitTraveler, enterTraveler } from './traveler.mjs';

const isCode = (v) => typeof v === 'string' && /^\d{6}$/.test(v);
const error = (status, error) => [status, { error }];
const encode = JSON.stringify;
function markItems(b) {
    const seen = new Set();
    function mark(item) {
        item.uid ??= randomUUID();
        if (seen.has(item.uid)) throw Error('重复的装备实例');
        seen.add(item.uid);
    }
    for (const p of b.inventory.items) mark(p);
    for (const chest of b.lost.chests) for (const p of chest.items) mark(p);
    for (const bucket of Object.values(b.drops.cells))
        for (const drop of Object.values(bucket))
            if (drop.piece) mark(drop.piece);
}

// 与 V0.5 的固定席位档并存。仅角色表保存背包和穿戴，访问记录不包含角色资产。
export function realms(sql, snapshot, now) {
    sql.exec(`
 CREATE TABLE IF NOT EXISTS arenas(k TEXT PRIMARY KEY,state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS travelers(k TEXT PRIMARY KEY,place TEXT NOT NULL,state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS visits(person TEXT,place TEXT,state TEXT NOT NULL,lost INTEGER NOT NULL,PRIMARY KEY(person,place));
 CREATE TABLE IF NOT EXISTS seats(place TEXT,seat INTEGER,owner TEXT NOT NULL,PRIMARY KEY(place,seat),UNIQUE(place,owner));
 CREATE TABLE IF NOT EXISTS vaults(owner TEXT PRIMARY KEY,state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS orders(person TEXT,request TEXT,operation TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(person,request));`);
    const stmt = new Map();
    function query(text) {
        if (!stmt.has(text)) stmt.set(text, sql.prepare(text));
        return stmt.get(text);
    }
    function atomic(fn) {
        sql.exec('BEGIN IMMEDIATE');
        try {
            const result = fn();
            sql.exec('COMMIT');
            return result;
        } catch (e) {
            sql.exec('ROLLBACK');
            throw e;
        }
    }
    const live = new Map(),
        byPerson = new Map();
    function loadTable(name, key) {
        const row = query('SELECT state FROM ' + name + ' WHERE k=?').get(key);
        return row && JSON.parse(row.state);
    }
    function vault(owner) {
        const row = query('SELECT state FROM vaults WHERE owner=?').get(owner);
        return row ? restoreVault(JSON.parse(row.state)) : emptyVault();
    }
    function loadRoom(key) {
        const arena = loadTable('arenas', key);
        const party = createParty(arena?.seed ?? randomInt(2 ** 32));
        party.tick = arena?.tick ?? 0;
        if (arena?.front)
            party.fronts = { ...arena.resting, [arena.front]: capture(arena) };
        return { key, party, sessions: new Map(), arena };
    }
    function saveActor(b, person, key) {
        markItems(b);
        const { hero, visit } = splitTraveler(b);
        query('INSERT OR REPLACE INTO travelers VALUES(?,?,?)').run(
            person,
            key,
            encode(hero),
        );
        query('INSERT OR REPLACE INTO visits VALUES(?,?,?,?)').run(
            person,
            key,
            encode(visit),
            b.lost.chests.length,
        );
    }
    function saveMap(room, b, fronts = room.party.fronts) {
        const resting = { ...fronts };
        delete resting[b.front];
        const state = {
            seed: room.party.seed,
            tick: room.party.tick,
            front: b.front,
            resting,
            wave: b.wave,
            waves: b.waves,
            enemies: b.enemies,
            explored: b.world.explored,
            ground:b.world.ground,
        };
        query('INSERT OR REPLACE INTO arenas VALUES(?,?)').run(
            room.key,
            encode(state),
        );
    }
    // 掉线后短暂保留同平台、同角色、同世界的个人战报。主动离房立即结束该段。
    const disconnected=new Map();
    function timeout(c){
        const j=c.room.party.members[c.seat].journal;
        disconnected.set(c.person,{room:c.room.key,j,until:now()+60000});
        detach(c);
    }
    function detach(c) {
        if (!c || byPerson.get(c.person) !== c) return;
        byPerson.delete(c.person);
        c.room.sessions.delete(c.seat);
        delete c.room.party.members[c.seat];
        if (!c.room.sessions.size) live.delete(c.room.key);
    }
    function result(c, err = '', compact = false) {
        const resp = snapshot(c.room, c.seat, now(), err, compact);
        const data = resp[1];

        data.room = c.room.key.slice(3);
        data.seat = c.seat;
        if (compact) return resp;
        data.vault = vault(c.owner);
        // 每个职业只取一份，在线时优先读当前进度。账号汇总不写回角色。
        const otherKey = c.owner + (c.job === '剑士' ? ':法师' : ':剑士');
        const other = byPerson.get(otherKey);
        const sibling = other
            ? other.room.party.members[other.seat]
            : loadTable('travelers', otherKey);
        data.accountBossRecords = mergeBossRecords(
            c.room.party.members[c.seat].bossRecords,
            sibling?.bossRecords,
        );
        data.places = query(
            'SELECT substr(v.place,4) AS room,v.lost,s.seat FROM visits v JOIN seats s ON s.place=v.place WHERE v.person=? AND s.owner=? ORDER BY v.rowid DESC',
        ).all(c.person, c.owner);
        return resp;
    }
    function enter(person, owner, job, key, seat, old, order, pools=old?.pools, groundVersion=old?.groundVersion) {
        const room = live.get(key) ?? loadRoom(key);
        const held = query(
            'SELECT owner FROM seats WHERE place=? AND seat=?',
        ).get(key, seat);
        if (held && held.owner !== owner)
            return error(409, '该席位已有固定成员，请换一个席位');
        const other = query(
            'SELECT seat FROM seats WHERE place=? AND owner=?',
        ).get(key, owner);
        if (other && other.seat !== seat)
            return error(409, '你在此世界的固定席位是 ' + other.seat + ' 号');
        const current = room.sessions.get(seat);
        if (current && current.person !== person)
            return error(409, '同账号另一角色正在使用此席位');
        const row = query('SELECT place,state FROM travelers WHERE k=?').get(
            person,
        );
        const hero = row && JSON.parse(row.state);
        if (row && row.place !== key && hero.hp <= 0)
            return error(409, '请先返回 ' + row.place.slice(3) + ' 完成复活');
        const source = query(
            'SELECT state FROM visits WHERE person=? AND place=?',
        ).get(person, key);
        // 只在独立副本中构造候选角色。事务失败时两个世界和原连接均维持原状。
        const party = room.party;
        const staged = { ...party, members: { ...party.members } };
        const active = Object.values(party.members)[0];
        const base = addMember(createParty(party.seed), 1, '剑士');
        if (active) {
            base.wave = active.wave;
            base.waves = active.waves;
            base.enemies = active.enemies;
            base.world.explored = active.world.explored;
            base.world.ground=active.world.ground;
        } else if (room.arena) {
            const a = room.arena;
            base.wave = a.wave;
            base.waves = a.waves;
            base.enemies = a.enemies;
            base.world.explored = a.explored;
            base.world.ground=a.ground??{version:1,skip:{...a.explored}};
        }
        staged.members[0] = base;
        delete staged.members[seat];
        const b = enterTraveler(
            staged,
            seat,
            job,
            hero,
            source && JSON.parse(source.state),
        );
        const recent=disconnected.get(person);
        if(old?.room===room&&old.person===person)b.journal=room.party.members[old.seat].journal;
        else if(recent?.room===key&&recent.until>now())b.journal=recent.j;
        if (!source && active && old?.room !== room) {
            const spawn = addMember(
                { ...party, members: { ...party.members } },
                seat,
                job,
            );
            b.player = { ...spawn.player };
        }
        const fronts = { ...party.fronts };
        const keyHere = playerFront(b.player);
        fronts[keyHere] ??= Object.keys(fronts).length
            ? freshFront(b)
            : capture(b);
        attach(b, keyHere, fronts[keyHere]);
        b.groundReady=groundVersion===3;
        const c = {
            groundVersion,
            owner,
            person,
            job,
            seat,
            room,
            ticket: randomUUID(),pools,
            last: now(),
            moved: -Infinity,
            input: { x: 0, y: 0 },
            seq: -1,
        };
        atomic(() => {
            if (!held)
                query('INSERT INTO seats VALUES(?,?,?)').run(key, seat, owner);
            saveMap(room, b, fronts);
            saveActor(b, person, key);
            if (order) record(person, order, '');
        });
        disconnected.delete(person);
        detach(old);
        Object.assign(party.fronts, fronts);
        linkFronts(b, party.fronts);
        for(const t of b.waves.ground??[])t.warned&=~(1<<seat);
        party.members[seat] = b;
        room.sessions.set(seat, c);
        byPerson.set(person, c);
        live.set(key, room);
        return result(c);
    }
    function record(person, m, message) {
        query('INSERT INTO orders VALUES(?,?,?,?)').run(
            person,
            m.requestId,
            encode([m.room, m.action]),
            message,
        );
    }
    function dispatch(m) {
        if (!isCode(m.account) || !['剑士', '法师'].includes(m.job))
            return error(400, '请输入六位模拟账号并选择职业');
        const owner = m.platform + ':' + m.account,
            person = owner + ':' + m.job,
            key = m.platform + ':' + m.room;
        let c = byPerson.get(person);
        if (c && now() - c.last >= 4500) {
            timeout(c);
            c = undefined;
        }
        if (m.op === 'join') {
            if (c && c.room.key !== key)
                return error(
                    409,
                    '角色已在 ' +
                        c.room.key.slice(3) +
                        ' 在线，请先回该世界切换',
                );
            return enter(person, owner, m.job, key, m.seat, c,undefined,m.pools===1,m.groundVersion);
        }
        if (!c || c.ticket !== m.ticket)
            return error(409, '连接已关闭或被接替，请重新进入');
        c.last = now();
        const room = c.room,
            b = room.party.members[c.seat];
        if (m.op === 'act') {
            if (
                typeof m.requestId !== 'string' ||
                !m.requestId.trim() ||
                m.requestId.length > 128 ||
                !m.action
            )
                return error(400, '操作参数不完整');
            const prior = query(
                'SELECT operation,result FROM orders WHERE person=? AND request=?',
            ).get(person, m.requestId);
            if (prior) {
                if (prior.operation !== encode([m.room, m.action]))
                    return error(400, '操作编号已用于其他内容');
                return result(c, prior.result);
            }
        }
        if (room.key !== key || c.seat !== m.seat)
            return error(409, '房间已变更，请重新进入');
        switch (m.op) {
            case 'leave':
                detach(c);
                return [200, { ok: true }];
            case 'poll':
                return result(c);
            case 'move': {
                if (
                    !Number.isSafeInteger(m.seq) ||
                    m.seq < 0 ||
                    ![m.x, m.y].every(Number.isFinite) ||
                    (m.rescue !== undefined && typeof m.rescue !== 'boolean')
                )
                    return error(400, '输入无效');
                if (m.seq > c.seq) {
                    const d = Math.max(1, Math.hypot(m.x, m.y));
                    c.seq = m.seq;
                    c.input = { x: m.x / d, y: m.y / d, rescue: !!m.rescue };
                    c.moved = now();
                }
                return result(c, '', m.compact === true);
            }
            case 'act': {
                const a = m.action;
                if (a.type === 'switch') {
                    // 业务拒绝同样写回执。数据库中断则不写，允许安全重试。
                    const reject = (message) => {
                        record(person, m, message);
                        return result(c, message);
                    };
                    if (
                        !isCode(a.room) ||
                        !Number.isInteger(a.seat) ||
                        a.seat < 1 ||
                        a.seat > 4 ||
                        a.room === m.room ||
                        !b.hp
                    )
                        return reject('请在存活时选择另一个世界与有效席位');
                    const dest = m.platform + ':' + a.room;
                    try {
                        const reply = enter(
                            person,
                            owner,
                            m.job,
                            dest,
                            a.seat,
                            c,
                            m,
                        );
                        // 切换沿用同一连接，旧房间输入无法命中目标世界。丢包时同一请求可取回回执。
                        if (reply[0] !== 200) return reject(reply[1].error);
                        const next = byPerson.get(person);
                        next.ticket = c.ticket;
                        next.seq = c.seq;
                        reply[1].ticket = c.ticket;
                        return reply;
                    } catch (e) {
                        if (byPerson.get(person) !== c) throw e;
                        return result(c, '切换未提交，仍在原世界');
                    }
                }
                const isVault = a.type === 'deposit' || a.type === 'withdraw';
                const v = isVault ? vault(owner) : null;
                const message = isVault
                    ? applyVault(b, v, a)
                    : applyPartyAction(b, a, now(),room.sessions.has(1)?room.party.members[1]:undefined);
                atomic(() => {
                    if (a.type === 'travel' || a.type === 'revive' || a.type==='march')
                        saveMap(room, b);
                    saveActor(b, person, key);
                    if (isVault && !message)
                        query('INSERT OR REPLACE INTO vaults VALUES(?,?)').run(
                            owner,
                            encode(v),
                        );
                    record(person, m, message);
                });
                return result(c, message);
            }
            default:
                return error(400, '未知操作');
        }
    }
    return {
        dispatch(m) {
            try {
                return dispatch(m);
            } catch (e) {
                console.error('角色事务失败', e.message);
                detach(
                    byPerson.get(m.platform + ':' + m.account + ':' + m.job),
                );
                return error(500, '角色状态读写失败，请重新进入');
            }
        },
        tick() {
            const time = now();
            for(const [k,v]of disconnected)if(time>=v.until)disconnected.delete(k);
            for (const room of live.values()) {
                const inputs = {};
                for (const c of room.sessions.values()) {
                    if (time - c.last >= 4500) {
                        timeout(c);
                        continue;
                    }
                    inputs[c.seat] =
                        time - c.moved < 350 ? c.input : { x: 0, y: 0 };
                }
                if (!room.sessions.size) continue;
                try {
                    tickParty(room.party, 50, inputs,[...room.sessions.values()].every(s=>s.pools));
                    atomic(() => {
                        saveMap(room, Object.values(room.party.members)[0]);
                        for (const c of room.sessions.values())
                            saveActor(
                                room.party.members[c.seat],
                                c.person,
                                room.key,
                            );
                    });
                } catch (e) {
                    console.error('世界未能保存', e.message);
                    for (const c of room.sessions.values()) detach(c);
                }
            }
        },
    };
}
