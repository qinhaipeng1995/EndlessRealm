import { GEAR as C } from '../../configs/equipment.ts';
import { weight } from '../../shared/weight.ts';
import { armorName, pieceStats, type Piece } from '../../shared/equipment.ts';
import { swapName, type SwapView } from '../../shared/swap.ts';
import { wardrobeCell } from '../wardrobeItems.ts';
import { icon } from './icon.ts';
import { label, pill } from './hud.ts';

type Pen = CanvasRenderingContext2D;
const ink = '#59391d', jade = '#076453', paper = '#fffcef', red = '#ad411f';
const tint = ['#a4b5bc','#47c58a','#38a8ed','#c37bf3','#f2893a','#ffd44c'];

function shade(g: Pen, y: number, h:number, a:string, b:string) {
    const grad = g.createLinearGradient(0, y, 0, y+h);
    grad.addColorStop(0,a);
    grad.addColorStop(1,b);
    return grad;
}

export function emblem(g: Pen, x: number, y: number, d: number, back = false) {
    g.save();
    g.translate(x,y);
    g.scale(d/64,d/64);
    g.lineJoin = g.lineCap = 'round';
    const path = (n: number) => {
        g.beginPath();
        if (back) g.arc(0,0,28-n,0,Math.PI*2);
        else {
            g.moveTo(0,-28+n);
            g.lineTo(25-n,-20+n);
            g.quadraticCurveTo(26-n,16-n,0,28-n);
            g.quadraticCurveTo(n-26,16-n,n-25,n-20);
            g.closePath();
        }
    };
    path(0);
    g.fillStyle = shade(g,-26,53,'#fff98a','#fa9720');
    g.fill();
    g.strokeStyle='#945823'; g.lineWidth=2; g.stroke();
    path(6);
    g.fillStyle = shade(g,-23,46,'#46fff0','#006765'); g.fill(); g.stroke();
    g.strokeStyle = paper; g.lineWidth=6;
    g.beginPath();
    if (back) {
        g.moveTo(-5,-14);g.lineTo(-13,-6);g.lineTo(-5,2);
        g.moveTo(-12,-6);g.bezierCurveTo(17,-11,17,14,-4,13);
    } else {g.moveTo(-9,-1);g.lineTo(-3,5);g.lineTo(10,-9);}
    g.stroke();
    label(g,'✦',17,-21,20);
    g.restore();
}

export function badge(g:Pen,x:number,y:number,small=false) {
    const w=small?40:59;
    pill(g,x-w/2,y-9,w,18,6,'#fff6ae');
    pill(g,x-w/2+1,y-8,w-2,16,5,shade(g,y-8,16,'#139b87','#006559'));
    emblem(g,x-w/2+8,y-2,21);
    label(g,small?'旧':'刚换下',x+8,y,11,paper,w-20);
}

export function swapToast(g:Pen,view?:SwapView) {
    const y=view?281:300;
    pill(g,106,y,178,333-y,17,'#baf2cf');
    pill(g,107,y+1,176,331-y,16,'#07534ef5');
    emblem(g,121,y+(333-y)/2,38,!!view);
    label(g,view?.message??'刚换下的装备已保护',207,y+16,14,paper,138);
    if(view)label(g,view.returned,207,y+36,12,'#c7fddd',138);
}

export function frame(g:Pen,name:string,y:number,end:number,close=true) {
    g.fillStyle='#112b2b80';
    g.fillRect(-1500,-1500,3390,3693);
    pill(g,12,y+5,366,end-y,27,'#925621');
    pill(g,12,y,366,end-y,26,'#eca83d');
    pill(g,14,y+2,362,end-y-4,24,paper);
    pill(g,17,y+5,356,end-y-10,21,shade(g,y,end-y,'#fffcef','#ffefcc'));
    pill(g,97,y-22,196,46,16,'#de902d');
    pill(g,99,y-20,192,42,15,shade(g,y-20,42,'#fffde5','#ffe1a2'));
    label(g,name,195,y+2,21,ink,156);
    for (const x of [115,275])label(g,'◆',x,y+2,9,'#ca8316');
    if(close) {
        pill(g,327,y+7,39,40,13,'#c59056');
        pill(g,327,y+6,39,39,13,shade(g,y+6,39,'#fffdf3','#f5deb6'));
        label(g,'×',346,y+25,21,ink);
    }
}

function cta(g:Pen,x:number,y:number,w:number,t:string,style=0,arrow=false) {
    const colors=[
        ['#fffcf3','#f2dfbc','#bd854b'],['#23baa4','#006e67','#07554f'],
        ['#ffefb5','#ffc464','#bd7331'],['#c5bba7','#b4a68b','#82735b'],
    ][style];
    pill(g,x,y+3,w,46,14,colors[2]);
    pill(g,x,y,w,46,14,paper);
    pill(g,x+1,y+1,w-2,44,13,shade(g,y,46,colors[0],colors[1]));
    if(arrow)emblem(g,x+48,y+23,26,true);
    label(g,t,x+w/2+(arrow?14:0),y+23,17,style%2?paper:ink,w-24);
}

export function atlasItem(g:Pen,atlas:HTMLImageElement,p:Piece,mage:boolean,x:number,y:number,d:number) {
    const s=atlas.width/5, n=wardrobeCell(p,mage);
    g.drawImage(atlas,n%5*s,Math.floor(n/5)*s,s,s,x-d/2,y-d/2,d,d);
}

function tile(g:Pen,atlas:HTMLImageElement,p:Piece,mage:boolean,x:number,y:number,d:number) {
    const top=y-d/2;
    pill(g,x-d/2,top+3,d,d,16,'#81532259');
    pill(g,x-d/2,top,d,d,16,'white');
    pill(g,x-d/2+2,top+2,d-4,d-4,14,shade(g,top,d,tint[p.quality],paper));
    atlasItem(g,atlas,p,mage,x,y,d*.9);
}

function note(g:Pen,y:number,title:string,desc:string,bad=false) {
    pill(g,30,y,330,61,14,bad?'#f5c587':'#b5dec6');
    pill(g,31,y+1,328,59,13,bad?'#ffedce':'#e0f4e7');
    label(g,title,195,y+20,15,bad?red:jade,311);
    label(g,desc,195,y+43,13,bad?'#874d25':'#427053',310);
}

export function drawProtected(g:Pen,atlas:HTMLImageElement,p:Piece,mage:boolean,job:string,light=false) {
    frame(g,light?'提速保护':'旧装保护',196,613);
    g.save();
    g.translate(195,294);
    const glow=g.createRadialGradient(0,0,35,0,0,98);
    glow.addColorStop(0,'#ffdf60a0'); glow.addColorStop(1,'#ffed7800');
    g.fillStyle=glow;
    for(let i=0;i<18;i++){
        g.rotate(Math.PI/9);g.beginPath();g.moveTo(0,0);
        g.lineTo(-10,100);g.lineTo(10,100);g.fill();
    }
    g.restore();
    pill(g,144,243,102,104,22,'#e9b148');
    tile(g,atlas,p,mage,195,294,96);
    emblem(g,239,328,54);
    label(g,'✦',99,264,24,'#f8b52c');
    label(g,'✦',282,316,20,'#f8b52c');
    label(g,C.qualities[p.quality]+' · '+swapName(p,job),195,374,19,ink,314);
    const stat=C.main[p.slot];
    label(g,'Lv.'+p.level+'　·　'+C.labels[stat]+' +'+pieceStats(p)[stat]+'　·　'+C.slots[p.slot],195,402,14,'#855834');
    note(g,426,light?'换上这件装备可以提高移速':'这是刚自动换下的'+C.slots[p.slot],'此次默认保留，仍可在背包中查看。');
    label(g,'加入本次分解可得晶石 +'+(p.quality+1)+'，需返回清单确认。',195,513,13,ink,317);
    cta(g,30,546,160,'继续保护',1);
    cta(g,200,546,160,'仅本次选中',2);
}

export function drawSwap(g:Pen,v:SwapView,mage:boolean,atlas:HTMLImageElement,
    icons:HTMLImageElement | HTMLCanvasElement,issue:string,busy:boolean,error:string,full:boolean) {
    frame(g,issue?'上次对比':v.manual?C.slots[v.old.slot]+'对比':'换回对比',169,679,!busy);
    const text=(s:string,x:number,y:number,size=14,col=ink,w=310)=>label(g,s,x,y,size,col,w);
    text(C.slots[v.old.slot]+(issue?' · 仅展示上次记录':v.manual?' · 手动穿戴':' · 本次自动换装'),195,218,13,jade);
    g.save();
    if(issue)g.globalAlpha=.63;
    [v.now,v.old].forEach((p,i)=>{
        const x=110+i*170;
        pill(g,x-79,239,158,162,17,i?'#deb770':'#82c9e5');
        pill(g,x-78,240,156,160,16,shade(g,240,160,i?'#ffedc4':'#d1f1ff',paper));
        text(i?(issue?'当时旧装':v.manual?'准备穿上':'换回旧装'):(issue?'当时穿戴':'当前穿戴'),x,259,14,i?'#8c591c':'#066c94');
        tile(g,atlas,p,mage,x,310,65);
        if(i&&!v.manual)emblem(g,x+30,335,33);
        text(swapName(p,v.job),x,363,16,ink,136);
        text(C.qualities[p.quality]+' · Lv.'+p.level+' · 重 '+weight(p),x,384,13,ink,149);
    });
    pill(g,174,296,42,42,21,'#edb143');
    pill(g,176,298,38,38,19,paper);
    text('➜',195,318,24,'#bd751b');
    text(issue?'上次对比结果':v.manual?'穿上后的全身属性':'换回后的全身属性',92,421,13,ink,124);
    const deltas:string[]=[];
    pill(g,30,434,330,58,13,'#f5e6c9');
    C.affixes.forEach((k,i)=>{
        const a=v.before[k], b=v.after[k], x=85+i*110;
        const delta=b-a;
        if(delta)deltas.push(C.labels[k]+' '+(delta>0?'+':'')+delta);
        icon(g,icons,['sword','shield','heart'][i],x-19,450,19);
        text(C.labels[k],x+11,450,13);
        text(a+(delta?' → '+b:' 不变'),x,476,15,delta<0?red:jade,104);
        if(i)pill(g,x-55,443,1,40,0,'#d9c098');
    });
    const delta=deltas.join(' · ');
    g.textAlign='right'; text(delta,356,421,13,delta.includes('-')?red:jade,192); g.textAlign='center';
    text(v.bonus+'　·　'+v.trained,195,513,13,jade,326);
    g.restore();
    const warn=issue||error;
    note(g,533,busy?'正在同步换装结果…':issue||(error?v.manual?'穿戴未完成，原装备已保留':'换回未完成，原装备已保留':
        v.loss||v.manual?v.weight:
        full?'背包已满，仍可直接换回':swapName(v.now,v.job)+'将放回背包'),
        busy?'请等待服务器确认':issue?'请返回背包查看当前装备':error||(v.held?'自动穿戴为空槽预留 '+v.held+' 点，仍可手动穿戴':
            v.manual?'原装备放回背包，不额外占格':v.loss?'两件互换，不额外占用背包格。':v.weight),!!warn||v.loss>0);
    if(busy)cta(g,30,610,330,'正在换回…',3);
    else {
        cta(g,30,610,140,warn?'返回背包':'保留当前');
        cta(g,180,610,180,issue?'无法换回':error?'重试':v.manual?'穿上'+(armorName(v.old.armor)||C.slots[v.old.slot]):'一键换回',issue?3:1,!warn);
    }
}
