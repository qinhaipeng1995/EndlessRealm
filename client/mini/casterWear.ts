import type { Appearance } from '../../shared/appearance.ts';
import type { Host } from './host.ts';

type Pen = CanvasRenderingContext2D;
type Entry = { key:string; tick:number };
const TILE=192;
const entries:Entry[]=[];
let host:Host|undefined, pen:Pen|undefined, atlas:HTMLImageElement|undefined;
let tick=0, failed=false;

export function releaseCasterWear(){
    entries.length=0;
    atlas=pen=undefined;
}
export function setupCasterWear(device:Host, enabled:boolean){
    releaseCasterWear();
    host=enabled?device:undefined;
}

// 一张 768×768 RGBA，只存披风和双腿以上、不随步相摆动的装具。
// 从实际装备签名取格子。相同快照序号下换人、换装或换图集也不能复用旧杖头。
export function cachedUpper(g:Pen, sheet:HTMLImageElement, job:string,
    pose:number[], look:Appearance, paint:(p:Pen)=>void) {
    if(failed || !host?.createOffscreenCanvas || g.globalAlpha!==1)return false;
    if(atlas!==sheet){entries.length=0;atlas=sheet}
    try{
        if(!pen){
            const canvas=host.createOffscreenCanvas({type:'2d',width:TILE*4,height:TILE*4});
            if(!canvas || canvas===g.canvas || canvas.width!==4*TILE || canvas.height!==4*TILE)throw Error();
            pen=canvas.getContext('2d')??undefined;
            if(!pen?.canvas)throw Error();
        }
        // 只读图集中当前职业和上身动作唯一的握点、杖头。步态锚点 10～13 在格外绘制。
        const key=job+'/'+pose[0]+','+pose[1]+','+pose[2]+','+pose[3]+'/'+look.sets.join()+
            '/'+look.qualities?.join()+'/'+look.armor?.join()+'/'+look.glow;
        let i=0, oldest=0;
        for(;i<entries.length;i++){
            if(entries[i].key===key)break;
            if(entries[i].tick<entries[oldest].tick)oldest=i;
        }
        const fresh=i===entries.length;
        if(i===16)i=oldest;
        const x=(i%4)*TILE,y=(i>>2)*TILE;
        if(fresh){
            pen.clearRect(x,y,TILE,TILE);
            pen.save();
            pen.beginPath();pen.rect(x,y,TILE,TILE);pen.clip();
            pen.translate(x,y);pen.scale(TILE/512,TILE/512);pen.translate(34,34);
            paint(pen);
            pen.restore();
            entries[i]={key,tick:0};
        }
        entries[i].tick=++tick;
        g.drawImage(pen.canvas,x,y,TILE,TILE,-34,-34,512,512);
        return true;
    }catch{
        failed=true;
        releaseCasterWear();
        return false;
    }
}

