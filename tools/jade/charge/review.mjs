// Art-review harness only. Inject into the isolated Edge canvas, never the published game.
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=resolve('build/dev16/JV01-E02-FINE')+'/';
const base='build/integration_16_0_15_eq06/';
const patches=JSON.parse(readFileSync(dir+'blade.json'));
assert.equal(patches.length,72);
const choices=[82,75,70,65,58].map(q=>({q,size:statSync(dir+'jade_'+q+'.webp').size}));
const selected=choices.find(c=>c.size+1383224<2000000)??choices.at(-1);
console.log(choices,selected);
writeFileSync(dir+'choice.json',JSON.stringify(selected));
const data='data:image/webp;base64,'+readFileSync(dir+'jade_'+selected.q+'.webp').toString('base64');
const original=readFileSync(base+'motion.mjs','utf8');
const file=p=>pathToFileURL(resolve(base+p)).href;
const harness=original.replace("const fine=process.argv.includes('--fine');","const fine=true;")
    .replace(/const out=.*/, 'const out='+JSON.stringify(dir+'mobile/')+';')
    .replace("'./tests/eq01-scenes.mjs'",JSON.stringify(file('tests/eq01-scenes.mjs')))
    .replace("'./client/mini/host.ts'",JSON.stringify(file('client/mini/host.ts')))
    .replace(/const folder=.*/, "const folder="+JSON.stringify(resolve(base+'build/mini')+'/')+"+platform+'/';")
    .replace(/const alt=fine.*;/,'const alt='+JSON.stringify(data)+';')
    .replace("const poses=window.poses=[];",'const poses=window.poses=[];const fineDraw=('+review.toString()+')(ctx,draft,'+JSON.stringify(patches)+');')
    .replace("if(alt)img=draft;","if(alt)return fineDraw(a);");
writeFileSync(dir+'study.mjs',harness);
const preview=readFileSync(base+'build/jade/御剑使试玩.html','utf8');
const init=`<script>
(()=>{
    const tex=new Image();
    tex.src=${JSON.stringify(data)};
    const create=HTMLCanvasElement.prototype.getContext;
    const install=${review.toString()};
    const contexts=new WeakSet();
    HTMLCanvasElement.prototype.getContext=function(...args){
        const c=create.apply(this,args);
        if(c&&args[0]==='2d'&&!contexts.has(c)){
            contexts.add(c);
            const paint=c.drawImage.bind(c);
            const draw=install(c,tex,${JSON.stringify(patches)});
            c.drawImage=(img,...a)=>{
                if(tex.naturalWidth&&img.width===1920&&img.height===1440&&a.length===8){
                    window.reviewFrames=(window.reviewFrames||0)+1;
                    return draw(a);
                }
                return paint(img,...a);
            };
        }
        return c;
    };
})();
</script>`;
assert(preview.includes('</title>'));
writeFileSync(dir+'review.html',preview.replace(/<title>.*?<\/title>/,()=>'<title>御剑使 · R6 独立审稿 · 刷新重置</title>'+init));
await import(pathToFileURL(dir+'study.mjs').href);
function review(ctx,sheet,patches){
    const paint=ctx.drawImage.bind(ctx),rect=ctx.fillRect.bind(ctx);
    let head;
    ctx.fillRect=(x,y,w,h)=>{
        if(x!==-1.8||y!==-2||w!==3.6||h!==10||ctx.fillStyle!=='#125884'||!head)return rect(x,y,w,h);
        const m=ctx.getTransform();
        const scale=Math.hypot(m.a,m.b);
        const dx=(m.e-head.x)/scale,dy=(m.f-head.y)/scale;
        const front=Math.min(1,Math.max(0,(dy-12)/22));
        const side=Math.atan2(m.b,m.a)/.48;
        const pass=Math.min(1,Math.max(0,(Math.abs(dx)-20)/21));
        ctx.save();
        if(front===0&&pass===0){
            ctx.globalAlpha=0;
        }else{
            ctx.globalAlpha*=(.72+.27*front)*(front+(1-front)*pass);
            ctx.setTransform(scale,0,0,scale,m.e,m.f);
            const footClearance=10*front*Math.max(0,1-side*side);
            ctx.translate(side*10,-5+front*15+footClearance);
            ctx.rotate(side*(.21+front*.62));
            ctx.scale(.91,.89);
            const poly=(fill,points)=>{
                ctx.beginPath();
                for(const [i,p] of points.entries())i?ctx.lineTo(...p):ctx.moveTo(...p);
                ctx.closePath();ctx.fillStyle=fill;ctx.fill();
            };
            const gold=ctx.createLinearGradient(-5,-3,5,2);
            gold.addColorStop(0,'#9c5425');gold.addColorStop(.33,'#ffe799');
            gold.addColorStop(.62,'#fcb84b');gold.addColorStop(1,'#ad6023');
            const steel=ctx.createLinearGradient(0,-24,0,-3);
            steel.addColorStop(0,'#ffffff');steel.addColorStop(.48,'#89e7e4');steel.addColorStop(1,'#1c8499');
            poly('#305d63',[[0,-26],[3.34,-8],[1.6,-3],[1.25,6],[0,8],[-1.25,6],[-1.6,-3],[-3.34,-8]]);
            poly(steel,[[0,-26],[2.7,-8],[0,-3],[-2.7,-8]]);
            poly('#fff7dc',[[0,-26],[0,-4],[-2.32,-8]]);
            poly('#479ca7',[[0,-19],[1.5,-8],[.35,-6]]);
            poly('#563e30',[[-6,-5],[0,-2],[6,-5],[4,-1],[0,1],[-4,-1]]);
            poly(gold,[[-6,-6],[0,-3],[6,-6],[4,-2],[0,.4],[-4,-2]]);
            poly('#ffe692',[[0,-7],[3,-3],[0,1],[-3,-3]]);
            poly('#009891',[[0,-5.3],[1.8,-3],[0,-.9],[-1.8,-3]]);
            poly(gold,[[0,3.5],[2,5.7],[0,8],[-2,5.7]]);
        }
        ctx.restore();
        // The original blade renderer restores its own saved state after the guard and both facets.
        ctx.globalAlpha=0;
    };
    return a=>{
        const i=a[0]/160+a[1]%720/10;
        head=new DOMPoint(230,164).matrixTransform(ctx.getTransform());
        const s=3.7/1.5;
        paint(sheet,i%12*192,Math.floor(i/12)*180,192,180,0,0,192*s,180*s);
        if(a[1]>=720)return;
        const [x,y,w,h]=patches[i];
        paint(sheet,i%24*96+1,1081+Math.floor(i/24)*96,w,h,x*s,y*s,w*s,h*s);
    };
}
