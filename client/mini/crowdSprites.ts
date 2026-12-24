import type { Host } from './host.ts';

type Pen = CanvasRenderingContext2D;

// 六种普通怪、果冻背面和两张侧面，左右各一帧。单页 648 × 300，约 0.74 MiB。
// 仅复用低端联机远处静止姿势及其阴影。每个实体的位置仍按本帧的服务器快照绘制。
export class CrowdSprites {
    private tile?: HTMLCanvasElement;
    private pen?: Pen;
    private loaded: HTMLImageElement[] = [];
    private disabled = false;
    private host: Host;
    constructor(host:Host) { this.host=host }
    drop(){
        this.tile=this.pen=undefined;
        this.loaded.length=0;
    }
    draw(g:Pen,img:HTMLImageElement,id:number,x:number,y:number,paint:(ctx:Pen)=>void){
        if(this.disabled || !this.host.createOffscreenCanvas || !img?.width || id<0 || id>=18)return false;
        try{
            if(!this.tile){
                const c=this.host.createOffscreenCanvas({type:'2d',width:648,height:300});
                if(!c || c===g.canvas || c.width!==648 || c.height!==300)throw Error();
                const pen=c.getContext('2d');
                if(!pen)throw Error();
                this.tile=c;
                this.pen=pen;
            }
            const u=id%6*108,v=Math.floor(id/6)*100;
            if(this.loaded[id]!==img){
                const p=this.pen!;
                p.clearRect(u,v,108,100);
                p.save();
                p.translate(u+54,v+56);
                p.scale(1.5,1.5);
                paint(p);
                p.restore();
                this.loaded[id]=img;
            }
            g.drawImage(this.tile,u,v,108,100,x-36,y-56/1.5,72,100/1.5);
            return true;
        }catch{
            this.drop();
            this.disabled=true;
            return false;
        }
    }
}
