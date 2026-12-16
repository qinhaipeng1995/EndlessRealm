import {cpSync,readFileSync,writeFileSync} from 'node:fs';
const dir='build/natural_spawns/',slow=dir+'slow/';
for(const d of ['shared','configs','tests'])cpSync('build/slow_growth/'+d,slow+d,{recursive:true});
for(const f of ['shared/waves.ts','shared/fronts.ts','shared/party.ts','configs/waves.ts'])cpSync(dir+f,slow+f);
const file=slow+'shared/battle.ts';
writeFileSync(file,"import {heading} from './waves.ts';\n"+readFileSync(file,'utf8').replace('moveActor(this.world, p, input.x','heading.set(p,input);moveActor(this.world, p, input.x'));
for(const path of ['slow_growth','natural_spawns/slow']){
    const {simulate}=await import('../build/'+path+'/tests/pace.mjs');
    for(const job of ['剑士','法师'])for(const travel of [false,true])for(const seed of [782,91]){
        const {minutes,stats}=simulate(true,seed,job,travel);
        console.log(path,job,travel,seed,minutes.at(-1).slice(2,5),stats.lv10);
    }
}
