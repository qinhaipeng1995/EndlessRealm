// 只在取景页调用归档的场景及 HUD 画笔。人物与环绕剑另画。
import {Battle} from '../../../build/integration_16_0_3/shared/battle.ts';
import {view} from '../../../build/integration_16_0_3/client/actionPolish.ts';
import {drawField} from '../../../build/integration_16_0_3/client/mini/field.ts';
import {drawHud} from '../../../build/integration_16_0_3/client/mini/hud.ts';
import {Rewards} from '../../../build/integration_16_0_3/client/mini/rewards.ts';
import {MINI} from '../../../build/integration_16_0_3/configs/mini.ts';

window.field=async function(files){
    const images={};
    await Promise.all(MINI.assets.map(async name=>{
        const img=new Image();
        img.src=new URL(files[name]||'assets/'+name+'.webp',location.href).href;
        await img.decode();
        images[name]=img;
    }));
    const blank=document.createElement('canvas');
    blank.width=1920;
    blank.height=1440;
    images.jade=blank;
    const b=new Battle('剑士',782);
    Object.assign(b,{started:true,level:23,job:'御剑使',shield:0,timer:160});
    b.inventory.worn.fill(0);
    const rewards=new Rewards({},'wx',{getStorageSync:()=>''});
    rewards.observe(b,true);
    const c=document.createElement('canvas');
    c.width=780;
    c.height=1688;
    const g=c.getContext('2d');
    g.setTransform(2,0,0,2,0,152);
    view.clean=true;
    b.started=false;
    drawField(g,b,images,b.timer);
    b.started=true;
    drawHud(g,b,{rewards,paused:false,stick:null,notice:''},images.gear,images.hero,images.map_button);
    return c.toDataURL('image/webp',.93).split(',')[1];
};
