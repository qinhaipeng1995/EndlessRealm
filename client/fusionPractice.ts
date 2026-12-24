import { SKILLS } from '../configs/skills.ts';
import { SkillTrial, practiceTip } from '../shared/skillTrial.ts';
import { actors, spellLayer } from './actors.ts';
import { drawTerrain } from './terrain.ts';

export function fusionPractice(list: HTMLElement, mage: boolean, id: number, close: () => void) {
    list.replaceChildren();
    const canvas=document.createElement('canvas');
    canvas.width=684;
    canvas.height=556;
    canvas.style.cssText='display:block;width:100%;border-radius:4cqw';
    const g=canvas.getContext('2d')!;
    const result=document.createElement('small');
    let boss=false, tier=2, playing=true, slow=true, debt=0, last=0;
    let sample:SkillTrial;
    function replay(){
        const r=SKILLS.fusion.recipes[id];
        sample=new SkillTrial(mage?'法师':'剑士',r.carrier,tier,undefined,false,r,undefined,boss?'boss':'cluster');
        last=debt=0;
        playing=true;
        play.textContent='暂停';
    }
    function bar(labels:string[], choose:(n:number)=>void, selected=-1){
        const row=document.createElement('div');
        row.className='fusion-tabs';
        const buttons=labels.map((text,i)=>{
            const btn=document.createElement('button');
            btn.type='button';
            btn.textContent=text;
            btn.setAttribute('aria-pressed',String(i===selected));
            btn.onclick=()=>{
                if(selected>=0)buttons.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
                choose(i);
            };
            row.append(btn);
            return btn;
        });
        list.append(row);
        return buttons;
    }
    const recipes=SKILLS.fusion.recipes;
    const rows=[0,3].map(offset=>bar(recipes.slice(offset,offset+3).map(r=>r.name),i=>{
        id=i+offset;
        rows.flat().forEach((el,j)=>el.setAttribute('aria-pressed',String(j===id)));
        replay();
    },id-offset));
    bar(['密集小怪','单个首领'],i=>{boss=!!i;replay()},+boss);
    list.append(canvas,result);
    bar(['一阶','二阶','三阶'],i=>{tier=i;replay()},tier);
    const [,speed,play]=bar(['重播','0.5 倍速','暂停'],i=>{
        if(!i)replay();
        if(i===1){slow=!slow;speed.textContent=slow?'0.5 倍速':'1 倍速'}
        if(i===2){playing=!playing;play.textContent=playing?'暂停':'继续';last=0}
    });
    bar(['返回合并升级'],close);
    replay();
    const input={x:0,y:0};
    function tick(now:number){
        if(!canvas.isConnected||list.hidden||canvas.closest('[hidden]'))return;
        if(playing){
            debt+=Math.min(100,now-(last||now))*(slow?.5:1);
            last=now;
            while(debt>=20){
                debt-=20;
                if(sample.tick()){replay();break}
            }
            const b=sample.battle;
            g.save();
            g.scale(1.88,1.88);
            g.translate(155/.94-b.player.x,149/.94-b.player.y);
            drawTerrain(g,b.world,b.player);
            const detail=spellLayer(g,b,b.timer,false);
            actors(g,b,input,b.timer,false,detail);
            g.restore();
            result.textContent=recipes[id].name+' · 本轮命中 '+sample.hits+' 次 · 总伤害 '+sample.damage+'　'+practiceTip(recipes[id],boss,sample.extraHits);
        }
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    list.scrollIntoView({block:'start'});
}
