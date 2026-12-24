import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { PartyLink } from '../client/partyLink.ts';
import { ELITES } from '../configs/elites.ts';
import { Battle } from '../shared/battle.ts';
import { createGear, gearPreview } from '../shared/equipment.ts';

function ok(tick, worn = false) {
    const battle = new Battle();
    battle.inventory = createGear(true, worn);
    return { statusCode: 200, data: { eliteVersion: ELITES.version,
        battle, ticket: 'first', tick, peers: [], error: '' } };
}
async function connect(t, request) {
    t.mock.timers.enable({ apis: ['setTimeout','Date'] });
    const calls=[], failures=[], replies=[];
    const link = new PartyLink(
        { platform:'wx',room:'123456',seat:1,job:'剑士' },
        () => ({x:0,y:0}), () => {}, e=>failures.push(e), {
            now: Date.now,
            requestId: ()=>'swap',
            async request(msg) {
                calls.push(msg);
                if (msg.op==='join'||msg.op==='leave') return ok(0);
                return request(msg);
            },
        },
    );
    const step=async ms=>{ t.mock.timers.tick(ms); await flush(); };
    await link.join();
    await flush();
    const wear=()=>link.send({type:'gear', id:1, verb:'toggle',
        preview:gearPreview(link.battle.inventory,1)}, e=>replies.push(e));
    t.after(()=>link.leave());
    return {link,step,wear,calls,failures,replies};
}

test('后台冻结中不轮询，前台只用原编号重发一次，迟到的响应不能覆盖换装',async t=>{
    const first=Promise.withResolvers();
    let n=0;
    const {link,step,wear,calls,failures,replies}=await connect(t,msg=>{
        if (msg.op==='act') return ++n===1?first.promise:ok(4,true);
        return ok(1);
    });
    wear();
    await step(50);
    link.rescue=true;
    link.suspend();
    link.suspend();
    assert.equal(link.rescue,false);
    await step(2800);
    assert.deepEqual(calls.map(c=>c.op),['join','move','act']);
    link.resume();
    link.resume();
    await flush();
    assert.deepEqual(calls[2],calls[3]);
    first.resolve(ok(2));
    await flush();
    assert.equal(link.tick,4);
    assert.equal(link.battle.inventory.worn[0],1);
    assert.deepEqual(replies,['']);
    assert.deepEqual(failures,[]);
    assert.equal(calls.length,4);
});

test('长后台或接替后不自动抢回、不把旧角色的过期操作写入新连接',async t=>{
    const {link,step,calls,failures}=await connect(t,()=>Date.now()>4500
        ? {statusCode:409,data:{error:'连接已关闭'}} : ok(1));
    link.suspend();
    await step(6000);
    link.resume();
    await flush();
    await step(6000);
    assert.deepEqual(failures,['连接已关闭']);
    assert.equal(link.active,false);
    assert.deepEqual(calls.map(c=>c.op),['join','move','move','leave']);
    link.resume();
    await step(5000);
    assert.equal(calls.length,4);
});

test('短断中的重试和心跳在隐藏后失效，恢复与退出不能建立重复轮询',async t=>{
    let n=0;
    const {link,calls,step,wear,replies}=await connect(t,msg=>{
        if(msg.op==='act'&&++n===1)throw Error('换网');
        return ok(n+1,n>1);
    });
    wear();
    await step(50);
    link.suspend();
    await step(3900);
    assert.equal(calls.length,3);
    link.resume();
    await flush();
    for(let i=0;i<50;i++){
        link.suspend();
        await step(10);
        link.resume();
        link.resume();
        await flush();
    }
    link.suspend();
    link.leave();
    link.resume();
    await step(8000);
    assert.equal(calls.filter(c=>c.op==='move').length,51);
    assert.equal(calls.filter(c=>c.op==='poll').length,0);
    assert.equal(calls.filter(c=>c.op==='leave').length,1);
    assert.deepEqual(replies,['']);
});

test('两次上行无回调且心跳也丢失，4 秒换网恢复后仍能在原席位确认',async t=>{
    const {link,step,wear,calls,replies,failures}=await connect(t,msg=>{
        if(msg.op==='move')return ok(1);
        if(Date.now()<4000)return new Promise((_,reject)=>setTimeout(()=>reject(Error('换网')),2500));
        if(Date.now()>=4500)return {statusCode:409,data:{error:'席位过期'}};
        return ok(3,true);
    });
    wear();
    await step(50);
    await step(2500);
    await step(600);
    await step(600);
    await step(250);
    for(let i=0;i<4;i++)link.networkRestored?.();
    await flush();
    if(!replies.length){await step(1650);await step(600);}
    assert.deepEqual(failures,[]);
    assert.deepEqual(replies,['']);
    assert.equal(link.battle.inventory.worn[0],1);
    assert.deepEqual(calls.map(c=>c.op),['join','move','act','act','poll','act']);
    assert.deepEqual(calls[2],calls[5]);
});
