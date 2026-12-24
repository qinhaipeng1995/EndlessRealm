import portrait from './assets/jade-portrait.json' with {type:'json'};
import parts from './assets/jade-fit.json' with {type:'json'};
import type { JadeData } from './jadeFitting.ts';

let ready:Promise<JadeData>|undefined;
export function webJadeFit(){
    return ready??=load().catch(e=>{ready=undefined;throw e});
}
async function load():Promise<JadeData>{
    let skin:HTMLImageElement|ImageBitmap;
    if(typeof document==='undefined'){
        const response=await fetch(portrait);
        if(!response.ok)throw Error();
        skin=await createImageBitmap(await response.blob());
    }else{
        skin=await new Promise<HTMLImageElement>((resolve,reject)=>{
            const image=new Image();
            image.onload=()=>resolve(image);
            image.onerror=reject;
            image.src=portrait;
        });
    }
    return {parts:parts as JadeData['parts'],skin};
}
