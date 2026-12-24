import test from 'node:test';
import assert from 'node:assert/strict';
import {crownLift,leaderNameFits,motion} from '../client/leaderMotion.ts';
import {leaderFrame} from '../client/leaderArt.ts';
import {stickOverlap,leaderEdge} from '../client/leaderCues.ts';
import {drawHeading} from '../client/heading.ts';
import {attackFront,attackGround} from '../client/attackFx.ts';
import {ELITES} from '../configs/elites.ts';

test('JV06 R2 手记血条附近收起重复首领名，移到两侧和下方时恢复',()=>{
    assert.equal(leaderNameFits(42,-210),false);
    assert.equal(leaderNameFits(-126,-188),false);
    assert.equal(leaderNameFits(155,-195),false);
    assert.equal(leaderNameFits(0,-187),true);
    assert.equal(leaderNameFits(-127,-220),true);
    assert.equal(leaderNameFits(156,-217),true);
});

function pen(){
    const calls=[],stack=[];
    const g=new Proxy({globalAlpha:1,calls,save(){stack.push(this.globalAlpha)},restore(){assert(stack.length);this.globalAlpha=stack.pop()},
        check(){assert.equal(stack.length,0);assert.equal(this.globalAlpha,1)}},
        {get:(o,k)=>k in o?o[k]:(...args)=>{
            assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)),k);
            calls.push([k,...args]);return {addColorStop(){}};
        }});
    return g;
}
const player={x:195,y:345};
const enemy=(kind,affix)=>({kind,affix,age:3900,x:218,y:213,hp:300,boss:!affix,elite:true,
    warning:{type:'slam',radius:72,x:195,y:345,left:560,total:1250}});
const bodies={width:960,height:640}, poses={width:960,height:960};
test('JV06 R2 起跳、落地、回弹在判定拍点闭合，暂停可重放',()=>{
    const e=enemy('king');
    for(const [ms,y] of [[260,0],[130,19],[0,0]]){
        e.warning.left=ms;
        assert.equal(motion(e,0,0,false,0).height,y);
        assert.equal(crownLift(e),y);
    }
    delete e.warning;e.strike={left:240};assert(motion(e,0,0,false,0).squash>.2);
    e.strike.left=170;assert(motion(e,0,0,false,0).squash<0);
    e.strike.left=0;assert.equal(Math.abs(motion(e,0,0,false,0).squash),0);
});
for(const [kind,affix] of [['king'],['elder'],['queen'],['guard','sweep'],['shell','quake'],['sprinter','rush']]){
    test('JV06 R2 '+kind+' 关节镜像、主包单层回退、无状态写入',()=>{
        const e=enemy(kind,affix), before=structuredClone(e);
        for(const flip of [1,-1])for(const reduced of [true,false]){
            const run=(clock,sparse=false)=>{
                const g=pen();
                assert(leaderFrame(g,e,bodies,poses,flip,affix?75:111,0,0,reduced,clock,sparse));g.check();
                return g.calls;
            };
            const a=run(200);assert.deepEqual(a,run(200));
            const count=(rows)=>rows.filter(v=>v[0]==='drawImage').length;
            assert.equal(count(run(700,true)),1);
            if(reduced){assert.equal(count(a),1);assert.deepEqual(a,run(650))}
            else if(!affix||affix==='sweep')assert(count(a)>1);
            assert.deepEqual(e,before);
        }
    });
}
for(const affix of ELITES.guide)test('JV06 R2 '+affix+' 角色上层避脸，判定边界不动，撤离后朝向恢复',()=>{
    const e=enemy('shell',affix),m=ELITES.moves[affix];
    Object.assign(e.warning,{radius:m.radius,type:m.type,heading:1.2});
    const b={hp:5,started:true,player,heading:0,cone:56,enemies:[e]},before=structuredClone(e),g=pen();
    drawHeading(g,b,false);assert.equal(g.calls.length,0);
    leaderEdge(g,e,player);g.check();
    assert(g.calls.some(x=>x[0]==='clip'));
    assert(g.calls.some(x=>x[0]==='arc'&&x[1]===195&&x[2]===345&&x[3]===m.radius));
    if(affix==='ring')assert(g.calls.some(x=>x[0]==='arc'&&x[3]===70&&x[6]===true));
    assert.deepEqual(e,before);
    delete e.warning;const after=pen();drawHeading(after,b,false);after.check();assert(after.calls.some(x=>x[0]==='rotate'));
});
test('JV06 R2 摇杆只在覆盖环带时减淡，包括拖动与边界',()=>{
    const e=enemy('shell','ring');Object.assign(e.warning,{type:'ring',radius:140});
    for(const [d,expect] of [[0,false],[17,false],[18,true],[192,true],[193,false]])
        assert.equal(stickOverlap({enemies:[e]},195+d,345,52),expect);
    e.hp=0;assert(!stickOverlap({enemies:[e]},290,345,52));
});
test('JV06 R2 女王星核在地层，玩家前方不再叠加二次星爆',()=>{
    const e=enemy('queen');delete e.warning;e.strike={x:195,y:345,type:'star',left:160,radius:37,extras:[{x:80,y:345},{x:310,y:345}]};
    const g=pen(),b={enemies:[e],player,effects:[]};
    attackFront(g,b,{width:504},false,Infinity);g.check();assert.equal(g.calls.length,0);
    attackGround(g,b,{width:504},false);g.check();assert.equal(g.calls.filter(v=>v[0]==='drawImage').length,3);
});