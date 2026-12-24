// Isolated art trial. Bundle the archive in memory, replacing four drawing helpers.
import {readFileSync as read,writeFileSync as write,mkdirSync,statSync,readdirSync} from 'node:fs'
import {resolve,basename} from 'node:path'
import {crc32} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {example} from '../../../../build/integration_16_0_17/tests/eq01-scenes.mjs'
import {RULES} from '../../../../build/integration_16_0_17/configs/battle.ts'
import {MOTION} from '../../../../build/integration_16_0_17/configs/motion.ts'
const out='build/dev16/JV01-E02-R7/',src='build/integration_16_0_17/',mini=src+'build/mini/'
const text=f=>read(f,'utf8').replaceAll('\r','')
const marks=JSON.parse(read(out+'marks.json')),patches=JSON.parse(read(out+'blade.json'))
const atlas=read(out+'jade_82.webp')
const asset='jade_'+createHash('sha256').update(atlas).digest('hex').slice(0,16)+'.webp'
const info={path:asset,bytes:atlas.length,crc:crc32(atlas),w:2304,h:1368,group:'heroes'}
const toData='data:image/webp;base64,'+atlas.toString('base64')
const verify={}
const move=RULES.speed*MOTION.stepMs/3000
const stride=marks.slice(24,36).map(m=>m.coords.slice(10,14))
const offsets=stride.map((p,i)=>{
    const j=i%6,k=i-j,x=i<6?0:2
    // During stance subtract the actual body travel and the baked ankle motion.
    // The airborne poses absorb the reset; phase continues on the original clock.
    const correction=n=>stride[k][x]-stride[k+n][x]-n*move*444/106
    const last=i<6?3:2
    return Math.round((j<=last?correction(j):correction(last)*(6-j)/(6-last))*100)/100
})
const atlasDraw=`
    const step=phase<0?0:phase*3/${MOTION.stepMs};
    const i=index%12,base=i%6;
    const fraction=step-Math.floor(step);
    const dx=phase<0?0:balance[i]+(base<=(i<6?3:2)?(.5-fraction)*${move*444/106}:0);
    g.translate(dx,0);
    const feet=ground[index];
    g.save();
    for(const [x,y,h] of feet){
        if(h>.13)continue;
        const a=0.42*Math.exp(-h*19);
        g.save();g.translate(x,y);g.scale(1,.31);
        const r=26+h*80,shade=g.createRadialGradient(0,0,1,0,0,r);
        shade.addColorStop(0,'rgba(53,32,19,'+a+')');
        shade.addColorStop(1,'rgba(57,42,23,0)');
        g.fillStyle=shade;g.fillRect(-r,-r,2*r,2*r);
        g.restore();
    }
    g.restore();
    const ratio=3.7/1.5;
    g.drawImage(image,i*192,Math.floor(index/12)*180,192,180,0,0,192*ratio,180*ratio);
    if(!armed){
        const [x,y,w,h]=fragments[index];
        g.drawImage(image,index%24*96+1,1081+Math.floor(index/24)*96,w,h,x*ratio,y*ratio,w*ratio,h*ratio);
    }
    globalThis.r7draw?.(index,armed,g,phase,ready,arc?.time);
`
const constants='const balance='+JSON.stringify(offsets)+', fragments='+JSON.stringify(patches)+',ground='+JSON.stringify(marks.map(m=>m.feet.map(a=>a.map((v,i)=>+v.toFixed(i===2?4:1)))))+';\n'
const jade=constants+text(src+'client/jade.ts')
    .replace('!image) return;', '!image || image.width!==2304 || image.height!==1368) return;')
    .replace(/    g.drawImage[\s\S]*?(?=    return poses)/,()=>atlasDraw)
const drawOrbit=`
        for (let i=0;i<CAREERS.blades;i++){
            const a=b.timer/420+TAU*i/CAREERS.blades;
            const pose=flight(a,b.heading);
            if(pose.alpha<=0)continue;
            g.save();
            g.globalAlpha*=pose.alpha;
            g.translate(b.player.x+pose.x,b.player.y+pose.y);
            g.rotate(pose.angle);g.scale(pose.size,pose.size);
            const poly=(color,points)=>{
                g.beginPath();
                points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
                g.closePath();g.fillStyle=color;g.fill();
            };
            const steel=g.createLinearGradient(0,-24,0,-3);
            steel.addColorStop(0,'#f3ffff');steel.addColorStop(.6,'#7ce4e1');steel.addColorStop(1,'#1c8499');
            poly('#285669',[[0,-26],[3.7,-8],[1.8,-3],[1.3,6],[0,8],[-1.3,6],[-1.8,-3],[-3.7,-8]]);
            poly(steel,[[0,-26],[3,-8],[0,-3],[-3,-8]]);
            poly('#fffce9',[[0,-26],[0,-4],[-2.5,-8]]);
            poly('#479ca7',[[0,-19],[1.7,-8],[.35,-6]]);
            poly('#77451c',[[-6,-5],[0,-2],[6,-5],[4,-1],[0,1],[-4,-1]]);
            poly('#ffd36c',[[-6,-6],[0,-3],[6,-6],[4,-2],[0,.4],[-4,-2]]);
            poly('#fff0b0',[[0,-8],[3,-3],[0,1],[-3,-3]]);
            poly('#009891',[[0,-5.3],[1.8,-3],[0,-.9],[-1.8,-3]]);
            poly('#ffca64',[[0,3.5],[2,5.7],[0,8],[-2,5.7]]);
            g.restore();
        }
`
function flight(a,heading){
    const side=Math.cos(a),depth=Math.sin(a)
    const x=63*side,y=56*depth+8,angle=side*(.43+.47*Math.max(0,depth)),size=.78+.10*depth
    const dx=Math.sin(angle),dy=-Math.cos(angle)
    function distance(px,py){
        const u=Math.min(26*size,Math.max(-8*size,(px-x)*dx+(py-y)*dy))
        return Math.hypot(px-x-u*dx,py-y-u*dy)
    }
    const gap=Math.min(distance(49*Math.cos(heading),49*Math.sin(heading))-14,
        distance(0,-22)-36,distance(0,19)-26,distance(-18,18)-21,distance(18,18)-21,
        distance(-18,-3)-17,distance(18,-3)-17)
    const v=Math.min(1,Math.max(0,gap/8))
    return {x,y,angle,size,alpha:v*v*(3-2*v)*(.88+.12*depth)}
}
const career=flight.toString()+'\n'+text(src+'client/careerArt.ts')
    .replace(/        for \(let i = 0; i < CAREERS.blades;[\s\S]*?(?=    } else if \(b.pets)/,()=>drawOrbit)
assert(career.includes('flight(a,b.heading)'))
const field=text(src+'client/mini/field.ts')
    .replace('    const size = idx >= IDLE',`    if (images.jade && b.job==='御剑使' && b.hp>0 && moving) {
        // The source is already animated vertically. Do not apply a second lift on contact.
        pose.lift=0;pose.angle=0;pose.y=0;pose.x=0;
    }
    globalThis.r7world?.(b.player.x,b.player.y,b.heading,b.facing,b.timer,walk.phase,arc?.angle);
    const size = idx >= IDLE`)
assert(field.includes('r7world'))
const override={'jade.ts':jade,'jadeAnchors.ts':text(out+'jadeAnchors.ts'),'careerArt.ts':career,'field.ts':field}
const plugin={name:'isolated-jade-review',setup(b){
    b.onLoad({filter:/[\\/](jade|careerArt|jadeAnchors|field)\.ts$/},({path})=>{
        if(!path.startsWith(resolve(src+'client')))return
        if(basename(path)==='field.ts'&&path!==resolve(src+'client/mini/field.ts'))return
        return {contents:override[basename(path)],loader:'ts'}
    })
}}
write(out+'draw-preview.ts',jade)
write(out+'orbit.mjs','export '+flight.toString())
write(out+'balance.json',JSON.stringify({move,offsets,stride}))
for(const platform of ['wx','tt']){
    const game=text(mini+platform+'/game.js')
    const pack=JSON.parse(game.match(/\{base:"",files:\{.*?\},music:\[.*?\]\}/)[0].replace(/([{,])(\w+):/g,'$1"$2":'))
    const prev=pack.files.jade
    pack.files.jade=info
    const bundle=await build({entryPoints:[src+'client/mini/start.ts'],bundle:true,minify:true,write:false,
        platform:'browser',format:'iife',target:'es2018',charset:'utf8',inject:[src+'client/mini/compat.ts'],plugins:[plugin],
        define:{HD_PACK:JSON.stringify(pack),AUDIO_PREVIEW:'false',PARTY_URL:JSON.stringify('http://127.0.0.1:4399/party'),PLATFORM:JSON.stringify(platform)}})
    const code=bundle.outputFiles[0].text
    assert(code.includes('r7draw')&&code.includes('r7world'))
    write(out+platform+'.js',code)
    let html=text(mini+'mini-'+platform+'.html')
    const pos=html.indexOf(game)
    assert(pos>0)
    const demo=example()
    demo.shield=0
    const armed=JSON.stringify(JSON.stringify({version:1,platform,battle:demo}))
    demo.inventory.worn.fill(0)
    const bare=JSON.stringify(JSON.stringify({version:1,platform,battle:demo}))
    html=html.slice(0,pos)+code+html.slice(pos+game.length)
    const path='packs/heroes/assets/'+prev.path
    const old='"'+path+'":"data:image/webp;base64,'+read(mini+platform+'/'+path).toString('base64')+'"'
    assert(html.includes(old))
    const init=`
        const unarmed=location.hash==='#original';
        const memory={'endless-realm.mini.${platform}.v1':unarmed?${bare}:${armed}};
        window.r7draw=(n,w)=>{window.lastFrame=n;window.armed=w;window.reviewFrames=(window.reviewFrames||0)+1};
        function readLocal(key){return memory[key]??null}
    `
    html=html.replace(old,()=>'"packs/heroes/assets/'+asset+'":"'+toData+'"')
        .replace(/    function readLocal\(key\)\{[\s\S]*?\n    \}/,()=>init)
        .replace('setStorageSync:(k,v)=>localStorage.setItem(prefix+k,v)','setStorageSync:(k,v)=>memory[k]=v,onMemoryWarning:fn=>window.fallback=fn')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1')","if(false)")
        .replace(/<title>.*?<\/title>/,'<title>御剑使 · R7 独立试玩 · 刷新重置</title>')
    assert(html.includes('memory[k]=v')&&!html.includes('localStorage.setItem')&&!html.includes(prev.path))
    const file=platform==='wx'?'review.html':'review_tt.html'
    write(out+file,html)
    if(platform==='wx')write(out+'original.html',html.replace("const unarmed=location.hash==='#original';","const unarmed=true;"))
    const root=mini+platform+'/packs/heroes/'
    const bytes=readdirSync(root,{recursive:true}).reduce((acc,f)=>acc+(statSync(root+f).isFile()?statSync(root+f).size:0),0)
    verify[platform]={file,oldHeroes:bytes,estimatedHeroes:bytes-prev.bytes+atlas.length,htmlBytes:statSync(out+file).size}
}
write(out+'budget.json',JSON.stringify({info,verify,decoded:2304*1368*4},null,2))
console.log(info,verify)
