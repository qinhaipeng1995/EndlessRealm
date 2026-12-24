export function jadeStill(g:CanvasRenderingContext2D, image:HTMLImageElement, armed:boolean){
    const n=image.height;
    g.drawImage(image,0,0,n,n,0,0,444,444);
    if(!armed)g.drawImage(image,n,0,n,n,0,0,444,444);
}
