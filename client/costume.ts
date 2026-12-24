import { cachedUpper } from './mini/casterWear.ts';
import type { Appearance } from '../shared/appearance.ts';
import { basis, place, restoreBasis } from './mini/bladeBatch.ts';
import { capeSwing } from './cape.ts';
import { wearRole } from './wearRole.ts';
import { ARMOR_TONES } from './armorTrim.ts';

export function fitted(sheet?: HTMLImageElement): sheet is HTMLImageElement {
    return !!sheet && (sheet.width===324 || sheet.width===864) && sheet.height===sheet.width;
}

const quality = ['#ece6df','#a7fa7a','#8eefff','#ed9fff','#ffb35b','#fff098'];
const coats = [127,165,166,168,159,132];
const hems = [63,78,81,105,107,69];

// Four coordinated layers in the actor's local 444-space. Never modify a shared pose.
export function costume(g: CanvasRenderingContext2D, sheet: HTMLImageElement, job: string | undefined,
    mage:boolean, a:number[], look:Appearance, time=0, step?:number, view=-1, cache=false, upperOnly=false) {
    // 只合并坐标变换。每件装备仍用原图、原挂点和实时飘带、步相。
    const m = view === -1 && (job === '剑士' || job === '血怒战士') ? basis(g) : undefined;
    if (m) g.save();
    // 连续旋转的零件直接写入各自变换。仅在绘制无旋转贴片或进入武器局部坐标时复位。
    let turned = false;
    function resetPart() {
        if (m && turned) restoreBasis(g,m);
        turned = false;
    }
    const back=view===6, front=view===4;
    const role=wearRole(job,mage), tile=sheet.width/9;
    const [x,y,tx,ty,hx,hy,sx,sy,wx,wy,lx,ly,rx,ry,nx,ny,handX,handY,bx,by]=a;
    const [weapon,head,coat,pants,boots,neck,ring,cuff]=look.sets;
    function part(col:number,row:number,cx:number,cy:number,w:number,h:number,angle=0) {
        if (angle) {
            if (m) { place(g,m,cx,cy,angle); turned = true; }
            else { g.save(); g.translate(cx,cy); g.rotate(angle) }
            cx=cy=0;
        } else if (turned) resetPart();
        g.drawImage(sheet,col*tile,row*tile,tile,tile,cx-w/2,cy-h/2,w,h);
        if (angle && !m) g.restore();
    }
    function valid(set:number) { return Number.isInteger(set) && set>=0 && set<3 }
    function stone(slot:number,u:number,v:number,size:number) {
        const armor=look.armor?.[slot];
        const q=look.qualities?.[slot] ?? 0;
        if (!armor && !q) return;
        // 武器宝石继承握柄局部坐标，其他部位直接从人物坐标计算。
        if (m && slot !== 0) place(g,m,u,v,.785);
        else { g.save(); g.translate(u,v); g.rotate(.785) }
        g.fillStyle='#ffcc62';
        g.fillRect(-size,-size,2*size,2*size);
        g.fillStyle=armor?'#'+ARMOR_TONES[armor].main.toString(16).padStart(6,'0'):quality[q]||quality[0];
        g.fillRect(-size*.73,-size*.73,1.46*size,1.46*size);
        if (m && slot !== 0) turned = true;
        else g.restore();
    }
    const sign=back?-1:1;
    const still=mage && (step===undefined || step<0);
    const lift=front ? (role===4?45:role===5?24:17) : still && role===3 ? 15 : still && role===5 ? 16 : 0;
    const left=lx+(front?(role===5?21:role===4?-9:0):still && role===5?-15:0);
    const right=rx+(front?(role===5?13:role===4?14:-18):still && role===5?-14:0);
    if(!upperOnly){
        // R7 already contains two animated tails. Never mirror a second scarf over its face.
        if(valid(coat) && role!==2) {
            const w=role===5?92:role===0?51:73;
            g.save();
            g.translate(wx-sign*25,ny+11);
            g.scale(sign,1);
            g.rotate(capeSwing(time,step));
            part(1,coat+6,-w*.5,42,w,role===5?98:109);
            g.restore();
        }
        if(valid(pants)) {
            for(let side=-1;side<=1;side+=2) {
                const dx=(side<0?lx:rx)-wx,dy=(side<0?ly:ry)-wy;
                const length=Math.min(87,Math.hypot(dx,dy)*.65);
                part(3,pants+6,wx+.43*dx+side*8,wy+dy*.49,role===1?54:45,length,-Math.atan2(dx,dy)*.87);
            }
            stone(3,wx,wy,7);
        }
        if(valid(boots)) {
            const width=role===1?56:role===4?34:45;
            part(4,boots+6,left,ly+lift-7,width,37,.11);
            part(4,boots+6,right,ry+lift-7,width,37,-.1);
            stone(4,left,ly+lift-9,4);
        }
        if(cache && mage && job && view<0 && cachedUpper(g,sheet,job,a,look,ctx=>
            costume(ctx,sheet,job,mage,a,look,time,step,view,false,true)))return;
    }
    if(valid(coat)) {
        const h=Math.max(27,wy-ny)+hems[role], dark=role===1;
        if (back) part(1,coat+6,wx,wy,141,150);
        else part(role,coat,(nx+wx*2)/3,ny-11+h*.5,coats[role],h,Math.max(-.44,Math.min(.44,(nx-wx)*.009)));
        if (dark) {
            part(6,3+coat,sx,sy+9,90,74);
            if (sy<wy-38) part(6,3+coat,wx+sign*42,sy+19,61,54);
        } else if (role===4) {
            part(7,3+coat,(sx+bx)*.5,(sy+by)*.5+14,83,86);
        } else {
            part(2,6+coat,(sx+bx)*.5,(sy+by)*.5,41,Math.min(74,Math.hypot(sx-bx,sy-by)+21),Math.atan2(sx-bx,by-sy));
            part(8,3+coat,sx,sy-7,role===0?46:33,30);
        }
        stone(2,sx,sy,7);
    }
    if (valid(head)) {
        if (role===2) part(8,3+head,hx-22,hy+6,56,47,.09);
        else if (role===3) part(6,head,hx+13,hy+16,169,72,-.09);
        else if (role===5) part(7,head,hx-13,hy+18,165,122,-.1);
        else part(8,head,hx+ (role===0?19:role===4?-12:6),hy-(role===4?18:6),role===4?129:122,role===4?67:54);
        if(role!==2) stone(1,hx+(role===0?19:role===4?-12:role===3?13:role===5?-13:6),hy+(role===4?-18:role===3?13:role===5?-10:-5),4);
    }
    if(valid(neck) && !back) part(6,neck+6,nx,ny+11,43,31);
    if(valid(cuff)) part(5,cuff+6,bx,by,24,31,Math.atan2(by-handY,bx-handX));
    if(valid(weapon)) {
        const length=Math.hypot(tx-x,ty-y), angle=Math.atan2(ty-y,tx-x);
        if (turned) resetPart();
        g.save();g.translate(x,y);g.rotate(angle);
        if(mage) {
            g.fillStyle='#8b4c28';g.fillRect(0,-6,length,12);
            g.fillStyle='#ffcf67';g.fillRect(0,-4,length,3);
            part(role,weapon+3,length-4,0,90,90);
        } else {
            const w=length/.84;
            part(role,weapon+3,w*.36,0,w,role===1?87:role===2?51:62);
        }
        const cx=mage?length:0;
        if(look.glow>=10){
            g.strokeStyle='#ffe658';g.lineWidth=4;g.beginPath();g.arc(cx,0,mage?29:16,0,7);g.stroke();
        }
        stone(0,cx,0,mage?7:4);
        g.restore();
    }
    // On the fighter sheets pose[16:18] is the free fist. Use the grip side of the guard.
    if(valid(ring)){
        const tilt=Math.atan2(ty-y,tx-x);
        part(7,ring+6,x-12*Math.cos(tilt),y-12*Math.sin(tilt),18,18,tilt);
    }
    if (m) g.restore();
}
