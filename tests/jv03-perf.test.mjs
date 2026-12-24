import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../shared/battle.ts';
import { drawCaster } from '../client/casters.ts';
import { peerOrigin, chainOrigin } from '../client/castOrigin.ts';
import { gait, lean } from '../client/motion.ts';
import { cachedUpper, setupCasterWear } from '../client/mini/casterWear.ts';

const atlas={width:1080,height:324};
const empty=new Proxy({},{get:()=>()=>{}});
const jobs=['法师','元素术士','星界召唤师'];
const near=(a,b)=>assert(Math.abs(a-b)<.01,a+' != '+b);

test('JV03 雷链随队友出手、反向施法、收杖和受击，双端图集与网页同源',()=>{
    for(const job of jobs)for(const web of [true,false])for(const facing of [-1,1])
    for(const time of [0,50,100,150,234,245,undefined]){
        const player={x:132,y:333};
        const swing=time===undefined?undefined:{time,x:145,castFacing:-facing,path:[{x:220,y:235}]};
        const p={player,job,hp:30,facing,moving:true,hurtMs:75,swing};
        const a=drawCaster(empty,atlas,job,true,20,swing,false,75,facing,player.x);
        const origin=peerOrigin(p,true,web);
        const casting=time<105,size=web?82:84;
        const u=(a[2]-222)*size/444,v=a[3]*size/444-(web?55.6:56);
        const angle=casting?0:lean(false,time)-.075;
        near(origin.x,player.x+(casting?-facing:facing)*(u*Math.cos(angle)-v*Math.sin(angle)-(casting?0:2)));
        near(origin.y,player.y+v*Math.cos(angle)+u*Math.sin(angle));
    }
});
test('JV03 本人星弹与雷链同时释放时共享当前握杖列，保留连锁命中点',()=>{
    for(const job of jobs)for(const facing of [1,-1]){
        const b=new Battle();
        b.job=job;b.facing=facing;b.player={x:150,y:172};b.timer=880;
        const bolt={kind:'bolt',time:50,x:127,y:150,stage:1,path:[{x:127,y:150},{x:340,y:240}]};
        const shot={kind:'star',time:50,angle:0,castFacing:-facing,x:135,y:171,path:[{x:205,y:170}]};
        b.effects=[bolt,shot];gait(b);
        const old=JSON.stringify(b.effects);
        const a=drawCaster(empty,atlas,job,true,0,shot,false,undefined,facing,b.player.x);
        for(const web of [true,false]){
            const p=chainOrigin(b,bolt,web);
            near(p.x+bolt.x,b.player.x-facing*(a[2]-222)*106/444);
            near(p.y+bolt.y,b.player.y+28+a[3]*106/444-96.46);
        }
        assert.equal(JSON.stringify(b.effects),old);
    }
});
