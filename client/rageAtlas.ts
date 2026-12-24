import { bindRage } from './rage.ts';
import moves from './assets/rage-moves.json' with {type:'json'};

let atlas:HTMLImageElement|undefined;
export function rageAtlas(){
    if(!atlas){
        atlas=new Image();
        bindRage(atlas,moves);
        atlas.src='client/assets/rage.webp';
    }
    return atlas;
}
