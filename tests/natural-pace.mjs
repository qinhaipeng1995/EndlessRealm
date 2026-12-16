import {writeFileSync} from 'node:fs';
const result=[];
for(const version of ['old','new']){
    const base=version==='old'?'../build/integration_15_5/':'../build/natural_spawns/';
    const {simulate}=await import(base+'tests/pace.mjs');
    const {Battle}=await import(base+'shared/battle.ts');
    const step=Battle.prototype.step;
    for(const job of ['剑士','法师'])for(const travel of [false,true])for(const seed of [782,91]){
        let reviveView=0,priorDead=false,pop=0,jump=0,lost=0,empty=0,cpu=0,native=0,total=0;
        const seen=new WeakSet();
        Battle.prototype.step=function(ms,input){
            const old=this.enemies.map(e=>[e,e.x,e.y,e.warning?.type]);
            const front=this.front, before=this.hp;
            const start=performance.now();
            step.call(this,ms,input);
            cpu+=performance.now()-start;
            const visible=e=>Math.abs(e.x-this.player.x)<=261 && e.y-this.player.y>=-411 && e.y-this.player.y<=414;
            if(!this.enemies.some(visible))empty++;
            for(const [e,x,y,type] of old){
                seen.add(e);
                if(type!=='dash' && Math.hypot(e.x-x,e.y-y)>35 && (visible({x,y})||visible(e)))jump++;
                if(front && front!==this.front && before && e.hp>0 && visible(e) && !this.enemies.includes(e))lost++;
            }
            for(const e of this.enemies)if(!seen.has(e)){
                seen.add(e);
                if(!e.elite && !e.boss){
                    total++;
                    if(e.native)native++;
                    if(visible(e)){if(priorDead)reviveView++;else pop++;}
                }
            }
            priorDead=!this.hp;
        };
        const {stats,minutes}=simulate(true,seed,job,travel);
        const row={version,job,travel,seed,pop,reviveView,jump,lost,empty:empty/20,kills:minutes.at(-1)[3],xp:stats.xp,level:minutes.at(-1)[2],deaths:stats.deaths,ms:+(cpu/12000).toFixed(4),native,total,peak:stats.peak};
        result.push(row);
        console.log(row);
        writeFileSync('build/natural_spawns/metrics.json',JSON.stringify(result,null,4));
    }
    Battle.prototype.step=step;
}
