import ragePortrait from './assets/rage-portrait.json' with {type:'json'};
import rageParts from './assets/rage-fit.json' with {type:'json'};
import portrait from './assets/jade-portrait.json' with {type:'json'};
import parts from './assets/jade-fit.json' with {type:'json'};
import type { JadeData } from './jadeFitting.ts';

let ready:Promise<JadeData>|undefined;
let warrior:Promise<JadeData>|undefined;
export function webJadeFit(rage=false){
    if(rage)return warrior??=load(ragePortrait[0],rageParts).catch(e=>{warrior=undefined;throw e});
    return ready??=load(portrait,parts).catch(e=>{ready=undefined;throw e});
}
async function load(portrait:string,parts:unknown):Promise<JadeData>{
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
