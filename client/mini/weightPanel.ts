import { GEAR } from '../../configs/equipment.ts';
import type { GearState } from '../../shared/equipment.ts';
import { drag, limit, load, speedText, weight } from '../../shared/weight.ts';
import { frame, atlasItem } from './swapPanel.ts';
import { label, pill } from './hud.ts';

export function weightPanel(g: CanvasRenderingContext2D, s: GearState, job: string, steps: number,
    level: number, mage: boolean, atlas: HTMLImageElement) {
    const cap = limit(job), n = load(s), loss = drag(n,job);
    const ink = '#603917', green = '#125c4e', orange = '#98451b';
    const tone = loss ? orange : green;
    frame(g,'穿戴负重',140,644,false);
    pill(g,30,181,330,70,15,tone);
    label(g,'负重 '+n+' / '+cap,115,203,18,'#fff1ba');
    label(g,'移速 '+speedText(n,job,steps),276,203,18,'#fff1ba');
    label(g,loss?'超出 '+(n-cap)+' 点':'还可增加 '+(cap-n)+' 点',115,231,14,'#fff');
    label(g,'轻步 +'+steps*5+'%　负重 '+(-loss)+'%',276,231,13,'#fff',155);
    let best = 0, suggestion = '';
    s.worn.forEach((id,i)=>{
        const p = s.items.find(q=>q.id===id);
        const x=34+i%2*166, y=285+Math.floor(i/2)*47;
        pill(g,x,y-21,156,42,10,'#f5e7cc');
        if(p) atlasItem(g,atlas,p,mage,x+23,y,36);
        label(g,GEAR.slots[i]+(p?.armor?'·'+GEAR.armor[p.armor].name:''),x+84,y,14,ink,83);
        label(g,String(weight(p)),x+139,y,16,green);
        if(loss && p && !p.locked) for(const q of s.items) {
            const saved = weight(p)-weight(q);
            if(q.slot===i && q.level<=level && saved>best) {
                best=saved;
                suggestion='换用'+GEAR.sets[q.set]+GEAR.armor[q.armor??'light'].name+GEAR.pieces[i]+'可减 '+best+' 点';
            }
        }
    });
    label(g,'只算身上装备，背包和仓库不计重',195,466,15,ink);
    label(g,'超过 '+cap+' 后每点减 1% 基础移速，最多减 8%',195,492,14,ink);
    pill(g,30,514,330,48,12,'#dff3de');
    label(g,suggestion || (loss?'减掉 '+(n-cap)+' 点可恢复原速':'强化、附魔和提升品质不加重量'),195,538,15,green,313);
    pill(g,30,578,330,46,14,green);
    label(g,'返回背包',195,601,18,'#fff');
}
