export const MAP_ICON = {camp:0,chest:1,lost:2,spring:3,patrol:4,ruin:5,origin:6,bridge:7};
type Pen = CanvasRenderingContext2D;
export function sprite(g:Pen,img:HTMLImageElement,id:number,x:number,y:number,size:number){
    g.drawImage(img,(id%4)*128,Math.floor(id/4)*128,128,128,x-size/2,y-size/2,size,size);
}
export function marker(g:Pen,img:HTMLImageElement,id:number,x:number,y:number,size:number){
    g.save();
    g.shadowColor='#15342988';g.shadowOffsetY=3;g.shadowBlur=4;
    sprite(g,img,id,x,y,size);
    g.restore();
}
export function scenery(g:Pen,img:HTMLImageElement,index:number,color:string,seed:number){
    const sky=index<0;
    g.fillStyle=sky?'#d0e3e5':index===0?'#acd55c':index===1?'#78bb71':color;
    g.fillRect(-.5,-.5,101,101);
    const glow=g.createLinearGradient(0,0,65,100);
    glow.addColorStop(0,'#fffac844');glow.addColorStop(1,'#36665319');
    g.fillStyle=glow;g.fillRect(0,0,100,100);
    if(sky){
        sprite(g,img,12,31,35,80);sprite(g,img,12,68,67,90);return;
    }
    g.save();
    g.strokeStyle='#fff9ac88'; g.lineWidth=.85;
    g.setLineDash([3,3]);g.strokeRect(0,0,100,100);
    g.restore();
    for(let i=0;i<9;i++){
        const n=(Math.imul(seed+i,2654435761)>>>0);
        const tree=i<2;
        const x=tree?18+63*i:8+n%84,y=tree?18+((n>>>16)%63):8+((n>>>12)%84);
        const id=tree?(index>1?11:index===1?13:n%4?8:9):n%5?10:11;
        sprite(g,img,id,x,y,tree?35:8+n%9);
    }
}
