import { performance, monitorEventLoopDelay } from 'node:perf_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { PartyLink } from '../client/partyLink.ts';
import { miniTransport } from '../client/mini/transport.ts';
import { gearPreview, wearContext } from '../shared/equipment.ts';
import { openRoom, players } from './pw02-room.mjs';

const sec = Number(process.argv[2] || 600);
const platform = process.argv[3] || 'wx';
const room = await openRoom(true);
const started = performance.now();
const now = () => performance.now() - started;
const loop = monitorEventLoopDelay({resolution: 20});
loop.enable();
const uids = new Map(), errors = [], ack = [], gaps = [], normal = [];
let lost = 0, duplicates = 0, joins = 0, attempts = 0, revives = 0, changes = 0, peak = 0;
const steps = [15, 25, 50, 90, 22, 32, 120, 45];
const faults = new Map();
const record = key => faults.set(key,(faults.get(key) || 0) + 1);
async function post(msg) {
    const r = await fetch(room.url + '/party', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(msg),
    });
    return { statusCode: r.status, data: await r.json() };
}
function inspect(p,b) {
    const g = b.inventory;
    const items = [...g.items,...b.lost.chests.flatMap(c => c.items)];
    const map = new Map();
    for (const { id, uid } of items) {
        const key = p.opts.seat + '/' + id;
        assert(uid && !map.has(id), '实例缺失或物品号重复 ' + key);
        assert.equal(uids.get(uid) ?? key, key, '实例重复分配');
        uids.set(uid,key);
        map.set(id,uid);
    }
    for (const [id,uid] of p.known) assert.equal(map.get(id),uid,'重连或战斗中实例消失');
    for (const [i,id] of g.worn.entries()) if (id)
        assert(g.items.some(x => x.id === id && x.slot === i), '穿戴槽引用无效');
    assert.equal(g.worn[0],p.expected, '穿戴结果发生回退');
    p.known = map;
    peak = Math.max(peak,b.wave);
}
function player(opts) {
    const p = { opts, known: new Map(), expected: 0, seq: opts.seat, pending: new Map(),
        orders: new Map(), last: 0, due: 0, offline: 0, next: 0, suspended: 0, joining: false,
        lastSend: 0, lastServer: 0, recent: [] };
    async function transit(o) {
        const msg = o.data;
        const elapsed = now();
        if (elapsed < p.offline && msg.op !== 'leave') return o.fail(Error('换网'));
        const act = msg.op === 'act';
        const fresh = act && !p.pending.has(msg.requestId);
        if (act) {
            attempts++;
            const body = JSON.stringify(msg.action);
            assert.equal(p.pending.get(msg.requestId) ?? body,body);
            p.pending.set(msg.requestId,body);
        }
        const n = p.pending.size;
        const k = p.seq++ % steps.length;
        await sleep(steps[k]);
        if (fresh && n % 17 === 6) { lost++; return o.fail(Error('丢上行')); }
        const issued = now();
        const reply = await post(msg);
        p.recent.push([msg.op,reply.statusCode,Math.round(issued-p.lastSend),Math.round(now()-issued)]);
        p.lastSend=issued;
        if(p.recent.length>6)p.recent.shift();
        if(reply.statusCode===200)p.lastServer=now();
        if (act && reply.statusCode === 200) {
            const prior = p.orders.get(msg.requestId);
            if (prior === undefined) {
                p.orders.set(msg.requestId,reply.data.error);
                if (reply.data.error) record(reply.data.error);
                else if (msg.action.type === 'revive') revives++;
                else {
                    changes++;
                    p.expected = p.expected === msg.action.id ? 0 : msg.action.id;
                }
            } else assert.equal(prior,reply.data.error);
            assert.equal(reply.data.battle.inventory.worn[0],p.expected);
            if (fresh && n % 11 === 3) {
                duplicates++;
                const again = await post(msg);
                assert.equal(again.statusCode,200);
                assert.equal(again.data.error,reply.data.error);
                assert.equal(again.data.battle.inventory.worn[0],p.expected);
            }
            if (fresh && n % 13 === 4) {lost++; return o.fail(Error('丢回执')); }
            if (fresh && n % 23 === 9) {lost++; return o.success({ statusCode: 200, data: '{"battle":' }); }
            if (fresh && n % 29 === 13) {lost++; await sleep(3700);}
        }
        await sleep(steps[(k+2)%steps.length]);
        o.success(reply);
    }
    p.join = async () => {
        p.joining = true;
        const transport = miniTransport({
            request(o) {
                transit(o).catch(e=>{ errors.push(e); o.fail(e); });
                return {};
            },
        },room.url+'/party');
        const link = p.link = new PartyLink(opts, () => {
            const a=now()/2300+opts.seat;
            return {x:Math.cos(a)*0.38,y:Math.sin(a)*0.38};
        }, (b,first) => {
            const t=now();
            if (!first && p.last) gaps.push(t-p.last);
            p.last=t;
            p.b=b;
            try{inspect(p,b);}catch(e){errors.push(e);}
        }, msg => {
            record('掉线 '+msg);
            console.log('断线',opts.seat,Math.round(now()),msg,Math.round(now()-p.lastServer),p.recent);
        },transport);
        await link.join();
        p.joining=false;
        joins++;
    };
    return p;
}
const team = players(platform).map(player);
const pct = (list,q) => Math.round([...list].sort((a,b)=>a-b)[Math.floor((list.length-1)*q)]||0);
function report() {
    console.log(JSON.stringify({s:Math.round(now()/1000),platform,changes,attempts,duplicates,lost,revives,joins,
        wave:peak, tick:team.map(p=>p.link.tick), kills:team.map(p=>p.b?.kills), pieces:uids.size,
        delays:[pct(normal,.95),pct(ack,.95),pct(ack,1)], gap95:pct(gaps,.95),
        nodeLag95:Math.round(loop.percentile(95)/1e6),errors:Object.fromEntries(faults)}));
}
try {
    await Promise.all(team.map(p=>p.join()));
    let log=30000;
    while(now()<sec*1000) {
        if(errors.length) throw errors[0];
        const t=now();
        for(const p of team) {
            const b=p.b, link=p.link;
            if (p.joining)continue;
            if(p.offline && t>=p.offline) {
                p.offline=0;
                link.networkRestored();
                link.networkRestored();
            }
            if(p.suspended) {
                if(t<p.suspended)continue;
                p.suspended=0;
                link.resume();
            }
            if(!link.active) {await p.join();continue;}
            if(!b || link.busy || link.status || t<p.due || t<p.offline)continue;
            const canWear=b.inventory.items.filter(i=>i.slot===0 && i.level<=b.level && i.id<=2);
            if((!b.hp && b.downMs>0) || (b.hp && !canWear.length))continue;
            const id=canWear.find(i=>i.id!==p.expected)?.id ?? canWear[0]?.id;
            const action=b.hp?{type:'gear',id,verb:'toggle',preview:gearPreview(b.inventory,id),
                context:wearContext(b.job,b.level,b.extras[3])}:{type:'revive'};
            // 按注入条件划分正常请求，避免按响应时长筛掉慢样本。
            const single=p.next+1;
            const hidden=single%25===11 && !!link.suspend;
            const switching=single%19===5;
            const msgCount=p.pending.size+1;
            link.send(action,()=>{
                const duration=now()-t;
                ack.push(duration);
                if (!hidden && !switching && msgCount%17!==6 && msgCount%13!==4 &&
                    msgCount%23!==9 && msgCount%29!==13)normal.push(duration);
            });
            p.due=t+920+60*p.opts.seat;
            p.next=single;
            if(switching) {p.offline=t+1150;record('换网');}
            if(hidden) {
                await sleep(120);
                link.suspend();
                p.suspended=now()+[450,1250,2600,3200][p.opts.seat-1];
                record('后台');
            }
        }
        if(t>=log){report();log+=30000;}
        await sleep(55);
    }
    for(const p of team)if(p.suspended)p.link.resume();
    const end = now()+12000;
    while(team.some(p=>p.link.busy || p.link.status || p.link.peers.length!==3 ||
        p.link.peers.some(other=>other.look.sets[0]!==team[other.seat-1].expected-1)) && now()<end) await sleep(125);
    report();
    assert.deepEqual(errors,[]);
    for(const p of team) {
        assert(p.link.active && !p.link.busy && p.link.peers.length===3);
        for(const other of p.link.peers)assert.equal(other.look.sets[0],team[other.seat-1].expected-1);
        const db=room.orders(p.opts);
        assert.deepEqual(new Map(db.map(r=>[r.request,r.result])),p.orders);
        const saved=room.inventory(p.opts);
        assert.equal(saved.worn[0],p.expected);
        inspect(p,p.b);
        for(const x of saved.items)if(p.known.has(x.id))assert.equal(p.known.get(x.id),x.uid);
    }
    assert.equal(joins,4,'出现额外重连');
    console.log('PASS',platform,'唯一实例',uids.size,'含遗失箱，装备槽及三名队友一致，回执',team.map(p=>p.orders.size));
} finally {
    for(const p of team)p.link?.leave();
    await sleep(450);
    loop.disable();
    await room.close();
}
