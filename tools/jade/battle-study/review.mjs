import {looks} from './looks.mjs';
import {suits,labels} from '../outfits/slots.mjs';
import {drawJade} from '../../../build/integration_16_0_3/client/jade.ts';
import {drawWearPose} from '../../../build/integration_16_0_3/client/mini/wear.ts';
import {careerOrbit} from '../../../build/integration_16_0_3/client/careerArt.ts';
import {drawHeading} from '../../../build/integration_16_0_3/client/heading.ts';
import {MOTION} from '../../../build/integration_16_0_3/configs/motion.ts';
import {CAREERS} from '../../../build/integration_16_0_3/configs/careers.ts';

const $=id=>document.getElementById(id);
const images=await Promise.all(window.pictures.slice(0,7).map(async url=>{
    const img=new Image();
    img.src=url;
    await img.decode();
    return img;
}));
const [field,publicJade,cloth,...sheets]=images;
const modes=[
    {title:'飞剑绕身',detail:'看远侧飞剑从脸后经过，近侧飞剑经过方向箭头时也会让开。',look:0,frame:0,clock:255},
    {title:'持剑走攻',detail:'同样大小看眉眼、剑刃和鞋底。按住暂停，再拉动进度看重心。',look:0,frame:3,clock:450},
    {title:'八槽混搭',detail:'看发冠、肩口、腰带和两只靴子。切换混搭，检查手指是否握住剑柄。',look:1,frame:0,clock:310}
];
const buildGear=sets=>({
    worn:sets.map((v,i)=>v<0?0:i+1),
    items:sets.map((set,slot)=>({id:slot+1,set,slot,plus:0,quality:3}))
});
const gear=looks.map(({sets})=>buildGear(sets));
const custom=looks.length;
let live,loading,selected=[],revision=0,variants=sheets,request=0;
let current=0,look=0,face=1,elapsed=0,playing=false,last=0;
const tau=2*Math.PI;
const cycle=MOTION.stepMs*4;
const span=420*tau;
function orbit(g,t,rear){
    for(let i=0;i<CAREERS.blades;i++){
        const a=t/420+tau*i/CAREERS.blades;
        const z=Math.sin(a),x=Math.cos(a);
        if((z<0)!==rear)continue;
        g.save();
        g.translate(48*x,29*z);
        g.rotate(.48*x);
        g.scale(.83+z*.18,.83+z*.18);
        const arrowGap=Math.hypot(48*x-face*49,29*z-6);
        const arrowFade=.18+.82*Math.min(1,Math.max(0,(arrowGap-8)/14));
        g.globalAlpha=(rear?.96+.70*z:.96)*arrowFade;
        function piece(color,...p){
            g.beginPath();
            g.moveTo(p[0],p[1]);
            for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
            g.closePath();
            g.fillStyle=color;
            g.fill();
        }
        piece('#184c64',0,-26,4,-6,2,0,2,7,0,8,-2,7,-2,0,-4,-6);
        piece('#eaffff',0,-25,0,-2,-3.45,-6);
        piece('#55e7dc',0,-25,3.45,-6,0,-2);
        piece('#1f97aa',0,-19,1.35,-6,0,-3);
        piece('#af632c',-7,-4,0,-2,7,-4,5,0,0,2,-5,0);
        piece('#ffdb74',-7,-4,0,-3,7,-4,5,-1,0,1,-5,-1);
        piece('#fff5be',0,-6,3,-2,0,2,-3,-2);
        piece('#1ba098',0,-4,1.7,-2,0,0,-1.7,-2);
        piece('#ffc15a',0,4,2,6,0,8,-2,6);
        g.restore();
    }
}
function motion(ms){
    const offset=modes[current].clock+ms;
    const t=ms+cycle*modes[current].frame/12;
    const step=Math.floor(t*12/cycle+1e-5)%12;
    let index,arc,ready=false;
    const running=current===1;
    if(running){
        const u=t%(cycle*3);
        ready=u>=cycle&&u<cycle+118;
        const age=u-cycle-118;
        if(age>=0&&age<260)arc={time:age};
        index=step+(ready?36:!arc?24:arc.time<95?48:60);
    }else{
        const time=ms%span;
        if(current===2&&time>1080&&time<2100){
            const section=(time-1080)%340;
            ready=section<80;
            if(!ready)arc={time:section-80,stage:1+Math.floor((time-1080)/340)};
        }
        index=ready?7:arc?8+5*(arc.stage-1)+Math.floor(arc.time/52):Math.floor(ms/180)%4;
    }
    return {index,arc,ready,phase:running?(step+.25)*cycle/12:-1,offset,size:running||arc||ready?106:98};
}
function draw(g,updated,ms,focus,hideOrbit=false){
    const {index,arc,ready,phase,offset,size}=motion(ms);
    const height=phase<0&&!arc&&!ready?.935:.91;
    const cx=195,cy=421;
    const scale=focus?g.canvas.width/136:2;
    g.setTransform(scale,0,0,scale,focus?scale*68:cx*scale,focus?scale*75:cy*scale);
    g.drawImage(field,-cx,-cy,390,844);
    const player={x:0,y:0};
    const heading={player,hp:1,started:true,heading:face<0?Math.PI:0,cone:130, pending:ready};
    drawHeading(g,heading,false);
    if(updated&&!hideOrbit)orbit(g,offset,true);
    g.save();
    g.scale(face,1);
    g.translate(-size*.5,28-size*height);
    if(updated&&look===custom){
        const frame=live(selected,index);
        g.drawImage(frame.canvas,0,0,size,size);
        $('new').dataset.parts=JSON.stringify(frame.parts);
    }else if(updated){
        const sheet=variants[look],w=sheet.width/9;
        g.drawImage(sheet,index%9*w,Math.floor(index/9)*w,w,w,0,0,size,size);
    }else{
        g.scale(size/444,size/444);
        const anchors=drawJade(g,publicJade,'御剑使',!!gear[look].worn[0],phase,arc,ready,Infinity,ms);
        if(look)drawWearPose(g,{isMage:false,inventory:gear[look]},0,undefined,anchors,cloth,offset,phase>=0?phase:undefined);
    }
    g.restore();
    if(updated){
        if(!hideOrbit)orbit(g,offset,false);
        drawHeading(g,heading,true);
    }
    else if(!hideOrbit)careerOrbit(g,{job:'御剑使',hp:1,player:{x:0,y:0},timer:offset},false);
}
function render(){
    for(const id of ['old','new','oldZoom','newZoom'])
        draw($(id).getContext('2d'),id.startsWith('new'),elapsed,id.endsWith('Zoom'));
    $('slide').value=elapsed;
    const {index,arc,ready,phase}=motion(elapsed);
    $('state').textContent=(ready?'蓄力':arc?(phase>=0?'走攻':['横斩','上挑','突刺'][arc.stage-1]):phase>=0?'跑步':'待机')+'  ·  '+String(index+1).padStart(2,'0')+' / 72';
}
function setPlay(value){
    playing=value;
    $('play').textContent=playing?'暂停':'播放';
    last=0;
}
function select(mode){
    current=mode;
    elapsed=0;
    if(look!==custom)look=modes[mode].look;
    $('info').textContent=modes[mode].detail;
    $('kicker').textContent='JV01-E0'+(mode+1)+'  /  R1';
    $('slide').max=mode===1?cycle*9:Math.floor(span);
    [...$('modes').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===mode));
    if(look!==custom)choose(look);
    else render();
}
function choose(idx){
    revision++;
    look=idx;
    selected=looks[idx].sets.slice();
    $('looks').value=idx;
    $('density').disabled=false;
    $('gear').querySelectorAll('select').forEach((s,i)=>s.value=selected[i]);
    $('hint').textContent='点选任一部位，自选混搭将载入本机 D4 模型。';
    render();
}
async function changePart(){
    setPlay(false);
    const ticket=++revision;
    const sets=Array.from($('gear').querySelectorAll('select'),s=>+s.value);
    $('hint').textContent='正在装配本机模型，载入后可播放动作…';
    try{
        loading??=window.initJade();
        live=await loading;
        if(ticket!==revision)return;
        selected=sets;
        gear[custom]=buildGear(sets);
        look=custom;
        $('looks').value=custom;
        $('density').disabled=true;
        render();
        $('hint').textContent='自选混搭 · 右侧为实时模型，左侧沿用旧挂件。';
    }catch(err){
        if(ticket!==revision)return;
        loading=null;
        choose(0);
        $('hint').textContent='无法载入 D4 模型或 WebGL 2，请用上方四组预设查看。';
    }
}
function tick(now){
    if(playing){
        elapsed=(elapsed+(last?Math.min(80,now-last):0)*Number($('speed').value))%Number($('slide').max);
        last=now;
        render();
    }
    requestAnimationFrame(tick);
}
for(const [i,mode] of modes.entries()){
    const b=document.createElement('button');
    b.textContent=mode.title;
    b.onclick=()=>select(i);
    $('modes').append(b);
}
for(const [i,item] of looks.entries())$('looks').add(new Option(item.name,i));
const customItem=new Option('自选混搭',custom);
customItem.disabled=true;
$('looks').add(customItem);
for(const label of labels){
    const row=document.createElement('label');
    row.textContent=label;
    const control=document.createElement('select');
    ['原套',...suits].forEach((name,i)=>control.add(new Option(name,i-1)));
    control.onchange=changePart;
    row.append(control);
    $('gear').append(row);
}
$('looks').onchange=e=>choose(+e.target.value);
$('density').onchange=async e=>{
    const ticket=++request;
    const w=Number(e.target.value);
    const start=w===192?7:11;
    const result=w===208?sheets:await Promise.all(window.pictures.slice(start,start+4).map(async url=>{
        const image=new Image();
        image.src=url;
        await image.decode();
        return image;
    }));
    if(ticket!==request)return;
    variants=result;
    $('new').dataset.density=w;
    render();
};
$('slide').oninput=e=>{setPlay(false);elapsed=+e.target.value;render()};
$('play').onclick=()=>setPlay(!playing);
$('flip').onclick=()=>{face=-face;render()};
$('next').onclick=()=>{setPlay(false);elapsed=(elapsed+(current===1?cycle/12:52))%Number($('slide').max);render()};
window.snap=(id,t=0,suit=modes[id].look)=>{
    setPlay(false);
    look=0;
    select(id);
    elapsed=t;
    choose(suit);
};
select(0);
setPlay(!matchMedia('(prefers-reduced-motion: reduce)').matches);
document.body.dataset.ready='yes';
requestAnimationFrame(tick);
