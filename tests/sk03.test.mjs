import test from 'node:test';
import assert from 'node:assert/strict';
import { switching } from './sk03-scenes.mjs';
import { SkillGoal, goalHint, learnedMask } from '../client/skillGoal.ts';
import { SKILLS } from '../configs/skills.ts';
import { SkillTrial, practiceTip } from '../shared/skillTrial.ts';
import { full } from './sk02-scenes.mjs';

function state(){
    const map=new Map();
    return { map, goal:new SkillGoal(key=>map.get(key),(k,v)=>map.set(k,v)) };
}
function resolve(b,goal){
    const mask=learnedMask(b);
    b.learn(3);
    goal.learned(b,mask);
}
test('追踪和取消不改变存档与出牌，换平台、战斗角色与账号分开，进同账号其他世界保留',()=>{
    const b=switching(),raw=JSON.stringify(b);
    const {goal}=state();
    goal.load(b,'wx');
    goal.track(0);
    assert.equal(goalHint(b.skills,0,3,b.activeGroup),'解锁 · 可换组');
    assert.equal(goalHint(b.skills,3,3,b.activeGroup),'还差雷链 1 级');
    assert.equal(goalHint(b.skills,0,2,b.activeGroup),undefined);
    assert.equal(goalHint(full().skills,2,3,0),undefined);
    assert.equal(JSON.stringify(b),raw);
    goal.load(b,'tt');assert.equal(goal.target,-1);
    goal.load(switching('法师'),'wx');assert.equal(goal.target,-1);
    goal.load(b,'wx','123456');goal.track(2);
    goal.load(b,'wx','112233');assert.equal(goal.target,-1);
    goal.load(b,'wx','123456');assert.equal(goal.target,2);
    goal.load(b,'wx');assert.equal(goal.target,0);
    goal.track(0);assert.equal(goal.target,-1);
});
test('新搭配合并提示，优先追踪，重载只留未读，读过后不重复',()=>{
    const b=switching();
    const {goal}=state();
    goal.load(b,'wx');goal.track(2);resolve(b,goal);
    assert.equal(b.activeGroup,2);
    assert.equal(b.points,0);
    assert.equal(goal.focus(),2);
    const msg=goal.notice(b,false);
    assert.equal(msg.title,'寒霜剑域等 2 组可换');
    assert.equal(msg.detail,'仍在用冰火双生');
    goal.load(b,'wx');assert.equal(goal.focus(),2);
    assert.equal(goal.notice(b,false),undefined);
    goal.seen(1);assert.ok(goal.has(0));
    goal.seen(0);goal.load(b,'wx');assert.equal(goal.unread,0);
    resolve(b,goal);assert.equal(goal.unread,0);
});
test('提醒被预警、保护、倒地、菜单或过期打断后不回弹，保留未读',()=>{
    for(const reason of ['risk','shield','dead','block','elapsed']){
        const b=switching('法师',reason==='risk');
        const {goal}=state();goal.load(b,'tt');resolve(b,goal);
        if(reason==='shield')b.shield=1;
        if(reason==='dead')b.hp=0;
        if(reason==='elapsed')b.timer+=2401;
        assert.equal(goal.notice(b,reason==='block'),undefined,reason);
        assert.equal(goal.notice(switching(),false),undefined);
        assert.ok(goal.has(0));
    }
});
test('偏好损坏和禁用存储保持战斗有效，未解锁技能无法提前换组',()=>{
    for(const raw of ['{','[66,63]','[-12,-4]','[null,null]']){
        const b=switching();
        const goal=new SkillGoal(()=>raw,()=>{throw Error('quota')});
        goal.load(b,'tt');assert.equal(goal.target,-1);assert.equal(goal.unread,0);
        assert.match(goal.track(0),/仅本次/);
        assert.ok(b.switchPair(0,b.pairVersion,b.level-b.points));
        assert.equal(b.activeGroup,2);resolve(b,goal);assert.ok(goal.unread);
    }
});
test('六组、三阶、两种靶位按审稿数值实算，试招与正式角色隔离',async()=>{
    const {readFileSync}=await import('node:fs');
    const scores=JSON.parse(readFileSync(new URL('./sk03-scores.json',import.meta.url),'utf8'));
    const b=full(),raw=JSON.stringify(b);
    for(const [id,r] of SKILLS.fusion.recipes.entries())for(const tier of [0,1,2])for(const boss of [0,1]){
        const t=new SkillTrial('剑士',r.carrier,tier,undefined,false,r,undefined,boss?'boss':'cluster');
        assert.equal(t.battle.enemies.length,boss?1:6);
        assert.equal(t.battle.enemies[0].boss,!!boss);
        let ticks=0;
        do{assert.ok(ticks++<140)}while(!t.tick());
        const result={damage:t.damage,hits:t.hits,extra:t.extraHits};
        assert.deepEqual(result,scores[['trial',id,boss,tier].join('_')]);
        if(id===3)assert.equal(t.extraHits,boss?0:[1,2,3][tier]);
        if(boss&&id===2)assert.match(practiceTip(r,true,0),/免疫减速/);
    }
    assert.equal(JSON.stringify(b),raw);
});
import { VENOM } from '../configs/ranged.ts';
test('毒瓶蓄力、飞行落点与已中毒时收起合招提醒，不吃掉图鉴未读',()=>{
    for (const phase of ['wind','flight','inside','stacks','clear']){
        const b=switching();
        const {goal}=state();
        goal.load(b,'wx');resolve(b,goal);
        const target={id:1,x:b.player.x,y:b.player.y+8,from:{...b.enemies[0]}};
        if(phase==='wind')b.enemies[0].bottle={...target,left:VENOM.wind};
        if(phase==='flight')b.waves.pools=[{...target,left:VENOM.duration+VENOM.flight}];
        if(phase==='inside'||phase==='stacks')b.toxin={[phase]:1};
        if(phase==='clear')b.waves.pools=[{...target,x:target.x+300,left:VENOM.duration-50}];
        assert.equal(!!goal.notice(b,false),phase==='clear',phase);
        assert.equal(goal.unread,5);
        assert.equal(b.activeGroup,2);
        if(phase!=='clear')assert.equal(goal.notice(switching(),false),undefined);
    }
});
