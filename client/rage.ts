import { legFrame } from './legCycle.ts';
import type { Appearance } from '../shared/appearance.ts';

// 每帧 8 槽 × (三套 + 卸下)，最后一格为永远可见的职业底层。
// 同一帧所有矩形都以双脚中心为原点，不依赖其他职业的武器或衣装锚点。
type Moves=(number[]|null)[][];
const sheets=new WeakMap<HTMLImageElement,Moves>();
export function bindRage(image:HTMLImageElement,frames:Moves) {
    if(frames.length!==38 || frames.some(row=>row.length!==33||!row[32]))throw Error();
    sheets.set(image,frames);
}
const order=[8,4,3,2,1,5,7,6,0];
export function drawRage(g:CanvasRenderingContext2D,image:HTMLImageElement|undefined,job:string,
    look?:Appearance,phase=-1,arc?:{time:number;stage?:number},ready=false,front=false) {
    if(job!=='血怒战士'||!image)return false;
    const moves=sheets.get(image);
    if(!moves)return false;
    const step=phase<0?-1:legFrame(phase), t=arc?.time??999;
    const attack=ready?0:t<43?1:t<122?2:t<202?3:-1;
    const stage=arc?.stage??1;
    const frame=front?0:attack<0?step+2:step>=0&&stage===1&&(attack===0||attack===2)
        ?26+attack*3+(step>>1):14+(stage===3?8:stage===2?4:0)+attack;
    const row=moves[frame];
    const zoom=front?3.33:3.48;
    for(const i of order){
        const k=look?.sets[i]??-1,cell=row[i===8?32:i*4+(k<0?3:k)];
        if(!cell)continue;
        const [x,y,w,h,u,v]=cell;
        if(!i&&look&&look.glow>=10){
            g.save();
            g.shadowBlur=6;
            g.shadowColor='#ffbb55';
        }
        g.drawImage(image,x,y,w,h,222+u*zoom,397+v*zoom,w*zoom,h*zoom);
        if(!i&&look&&look.glow>=10)g.restore();
    }
    return true;
}
