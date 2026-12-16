import {Battle} from '../build/natural_spawns/shared/battle.ts';
import {heading,stepWaves} from '../build/natural_spawns/shared/waves.ts';
for(const moving of [true,false]){
    const counts=[0,0,0,0];
    let n=0;
    for(let seed=0;seed<40;seed++){
        const b=new Battle('剑士',seed);
        for(let i=0;i<32;i++){
            const t=i*Math.PI/16;
            b.player.x=195+390*((i%3)-1);
            b.player.y=345+390*(seed%7-3);
            const h={x:Math.cos(t),y:Math.sin(t)};
            if(moving)heading.set(b.player,h);
            b.waves.left=26000;b.waves.batch=1;b.enemies=[];
            stepWaves(b,0);
            for(const e of b.enemies){
                const angle=Math.atan2(e.y-b.player.y,e.x-b.player.x)-(moving?t:0);
                counts[(Math.round(angle/(Math.PI/2))+8)%4]++;
                n++;
            }
        }
    }
    console.log(moving,n,counts,counts.map(x=>(100*x/n).toFixed(1)));
}
