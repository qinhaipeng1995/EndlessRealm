import { CASTERS } from './casterAnchors.ts';
import { LEGS, legFrame } from './legCycle.ts';

type Pen = CanvasRenderingContext2D;
type Shot = {time:number; x?:number; path?:{x:number}[]; castFacing?:number};
type Atlas = HTMLImageElement | undefined;

export function casterRow(job: string) {
    return job === '法师' ? 0 : job === '元素术士' ? 1 : job === '星界召唤师' ? 2 : -1;
}
export function casterReady(image: Atlas, job: string): image is HTMLImageElement {
    return casterRow(job) >= 0 && !!image && (image.width === 2400 || image.width === 1080)
        && image.height * 10 === image.width * 3;
}

const points = CASTERS.map(a => Array.from(a, c => (c.charCodeAt(0) - 35) * 5));
const poses: number[][] = [];
const sole = [.74,.62,.66];
type Joint = [number,number,number,number,number];
const joints:Joint[]=[];

// 与上身列、步相和左右腿共键。仅缓存图集坐标，缩放、镜像、装备照常逐帧画。
function solve(r:number,step:number,i:number,pose:number[]):Joint {
    const l=LEGS[step<0?0:step][i];
    const hx=pose[8]+(i?18:-18), hy=pose[9]+22;
    const angle=step<0?(i?-.12:.23):l.roll;
    const s=Math.sin(angle),c=Math.cos(angle);
    const x=step<0?hx+(i?37:-38):hx+1.65*(l.ankleX-l.hipX);
    const y=step<0?372-i*4:377+(l.ankleY-111)*.81-25*Math.max(0,s);
    const length=[99,136,125][r]*sole[r];
    const kx=x+s*length,ky=y-c*length;
    pose[10+i*2]=x+s*13;
    pose[11+i*2]=y-c*13;
    return [kx,ky,Math.atan2(hx-kx,ky-hy),Math.hypot(hx-kx,hy-ky),angle];
}
function legs(g: Pen,image:HTMLImageElement,r:number,step:number,pose:number[],k:number) {
    const w=image.width/10,unit=w/444,d=sole[r],width=r===1?47:54;
    for(let i=1;i>=0;--i){
        const joint=joints[k*2+i]??=solve(r,step,i,pose);
        g.save();
        g.translate(joint[0],joint[1]);
        g.save();g.rotate(joint[2]);
        g.drawImage(image,9*w+250*unit,r*w+5*unit,140*unit,270*unit,
            -width*.58,-joint[3]-width*.5,width*1.16,joint[3]+width*.91);
        g.restore();
        g.rotate(joint[4]);
        g.drawImage(image,9*w,r*w,222*unit,250*unit,-100*d,-63*d,222*d,250*d);
        g.restore();
    }
}

function release(shot: Shot, face: number, x: number) {
    return ((shot.path?.[0]?.x ?? x)-(shot.x ?? x)) * (shot.castFacing ?? face) < 0 ? 1 : 0;
}

function column(shot:Shot|undefined, face:number, x:number, hurt:number|undefined, ready:boolean, moving:boolean) {
    return shot && shot.time<235 ? shot.time<105 ? release(shot,face,x) : 2
        : (hurt??Infinity)<150 ? 3 : ready ? 1 : moving ? 2 : 7;
}

// 与 drawCaster 共用动作列。雷链持续期间可能已经转身、受击或收杖。
export function heldTip(job:string, shot:Shot|undefined, face:number, x:number, hurt:number|undefined,
    ready:boolean, moving:boolean, size:number, base:number, angle:number, scale:number) {
    const row=casterRow(job);
    if(row<0)return;
    const a=points[row*8+column(shot,face,x,hurt,ready,moving)];
    const u=(a[2]-222)*size/444, v=a[3]*size/444-base;
    const c=Math.cos(angle),s=Math.sin(angle);
    return {x:(u*c-v*s)*scale, y:u*s+v*c};
}

// 对手和本人复用相同杖端，方向取出手时的镜像，目标仍为已结算坐标。
export function casterTip(job:string, shot:Shot, face:number, x:number, size=106, foot=28) {
    const row=casterRow(job);
    if(row<0)return;
    const a=points[row*8+release(shot,face,x)];
    return {x:(a[2]-222)*size/444*(shot.castFacing??face),y:(a[3]-404)*size/444+foot};
}

export function drawCaster(g:Pen,image:Atlas,job:string,armed:boolean,phase:number,
    shot:Shot|undefined,ready:boolean,hurt:number|undefined,face:number,x:number,view=-1) {
    if(!casterReady(image,job))return;
    const r=casterRow(job);
    const col=view>=0?view:column(shot,face,x,hurt,ready,phase>=0);
    const index=r*8+col, a=points[index], w=image.width/10;
    const step=phase<0?-1:legFrame(phase);
    const k=index*13+step+1;
    const pose=poses[k]??=a.slice();
    if(col<3){
        legs(g,image,r,step,pose,k);
    }
    g.drawImage(image,col*w,r*w,w,w,0,0,444,444);
    if(!armed)g.drawImage(image,(8+col%3/3)*w,(r+Math.floor(col/3)/3)*w,w/3,w/3,a[2]-74,a[3]-74,148,148);
    return pose;
}

export function casterView(angle:number) {
    const c=Math.cos(angle);
    return c<-.64?6:c<.64?5:c<.93?7:4;
}

export function casterIcon(g:Pen, image:Atlas, job:string, x:number,y:number,d:number,head=false) {
    if(!casterReady(image,job))return false;
    const row=casterRow(job), w=image.width/10;
    if(head)g.drawImage(image,7.2*w,(row+.032)*w,.56*w,.56*w,x,y,d,d);
    else {
        g.save();g.translate(x,y); g.scale(d/444,d/444);
        drawCaster(g,image,job,false,-1,undefined,false,0,1,0,7);
        g.restore();
    }
    return true;
}
