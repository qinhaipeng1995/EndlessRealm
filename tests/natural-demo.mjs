import * as old from '../build/integration_15_5/shared/party.ts';
import * as next from '../build/natural_spawns/shared/party.ts';
import {drawField as oldField} from '../build/integration_15_5/client/mini/field.ts';
import {drawField} from '../build/natural_spawns/client/mini/field.ts';
import {MINI} from '../configs/mini.ts';
import {riverX} from '../shared/navigation.ts';

const images={}, buttons=document.querySelectorAll('button');
let scenario=0, elapsed=0, scenes=[], paused=false;
function setup(api,draw,i){
    const party=api.createParty(91);
    const b=api.addMember(party,1,'剑士');
    const peer=scenario===4?api.addMember(party,2,'法师'):null;
    const x=[195,riverX(91,0,90)-102,1110,195,1080][scenario];
    const y=scenario===1?160:345;
    if(peer)Object.assign(peer.player,{x:x-60,y});
    for(const e of b.enemies){
        e.x+=x-195;e.y+=y-345;
        if(scenario===3)e.hp=1;
    }
    Object.assign(b.player,{x,y});
    if(scenario===3){b.waves.left=1000;b.attack=1800;b.waves.batch=5;}
    if(scenario===1)Object.assign(b.enemies[0],{x:x+215,y:175,stalled:1800});
    if(scenario===2){
        Object.assign(b.enemies[0],{x:1220,y,warning:{type:'slam',x:1170,y,left:2200,total:2200,radius:66}});
        b.attack=3000;
    }
    const g=document.querySelectorAll('canvas')[i].getContext('2d');
    return ()=>{
        const axis=[{x:.28*Math.sin(elapsed/450),y:-1},
            {x:0,y:elapsed<2000?-.32:0},
            {x:Math.cos(elapsed/900),y:0},{x:0,y:0},{x:1,y:0}][scenario];
        b.shield=5000;
        if(peer)peer.shield=5000;
        api.tickParty(party,50,{1:axis,2:{x:-1,y:0}});
        draw(g,b,images,b.timer,peer?[{...peer,seat:2,maxHealth:peer.maxHealth}]:undefined);
        document.querySelectorAll('output')[i].textContent=
            '战区 '+b.front+'　'+b.enemies.length+' 只　击杀 '+b.kills+'　'+(b.waves.phase==='rest'?'收尾':'第 '+b.wave+' 波');
    };
}
function restart(n){
    scenario=n;elapsed=0;paused=false;
    buttons.forEach((b,i)=>b.classList.toggle('active',i===n));
    scenes=[setup(old,oldField,0),setup(next,drawField,1)];
    buttons[5].textContent='暂停';
}
Promise.all(MINI.assets.map(async name=>{
    const img=images[name]=new Image();
    img.src='build/mini/wx/assets/'+name+'.webp';
    await img.decode();
})).then(()=>{
    restart(0);
    buttons.forEach((b,i)=>b.onclick=()=>{
        if(i<5)restart(i);
        else {paused=!paused;b.textContent=paused?'继续':'暂停'}
    });
    setInterval(()=>{
        if(paused)return;
        if(elapsed>=18000)restart(scenario);
        elapsed+=50;
        for(const frame of scenes)frame();
        document.querySelector('time').textContent=(elapsed/1000).toFixed(1)+' 秒';
    },50);
});
