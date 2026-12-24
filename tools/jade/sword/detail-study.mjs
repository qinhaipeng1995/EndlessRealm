import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const dir='build/dev16/JV01-D5/';
const src='tools/jade/sword/';
mkdirSync(dir,{recursive:true});
const read=p=>readFileSync(p,'utf8');
const html=read('build/dev16/JV01-D4/index.html').replaceAll('R4','R5')
    .replace('御剑使 · 神态与剑术','御剑使 · 眨眼与绣纹试样');
writeFileSync(dir+'index.html',html);
const stage=read(src+'stage.mjs')
    .replace("script.src=key+", "script.src='../JV01-D4/'+key+")
    .replace('function draw(){','const faceTime={value:0};function draw(){faceTime.value=frame;')
    .replace('surface(asset.scene)','surface(asset.scene,faceTime)')
    .replace("let model,frame=0,angle=45","let model,frame=81,angle=0");
const lids=`
    // 眨眼限定在收势与待机，躲开命中关键帧。
    float blink=max(1.-smoothstep(.4,2.3,abs(jadeTime-85.)),1.-smoothstep(.18,1.9,abs(jadeTime-47.)));
    float eyeX=(ax-.106)/.057;
    float eyeY=p.y-.321;
    float contour=sqrt(max(0.,1.-eyeX*eyeX));
    float lashHeight=mix(.057*contour,-.016+.014*eyeX*eyeX,blink);
    float eyeTop=.079+.003*eyeX-.013*eyeX*eyeX;
    float eyeMask=smoothstep(.235,.313,p.z)*(1.-smoothstep(1.15,1.52,abs(eyeX)))*(1.-smoothstep(eyeTop,eyeTop+.007,eyeY))*smoothstep(-.097,-.051,eyeY);
    eyeMask*=1.-smoothstep(1.05,1.35,length(vec2(eyeX*.84,eyeY*12.3)));
    eyeMask*=1.-smoothstep(.164,.178,ax)*(1.-smoothstep(.04,.095,diffuseColor.r));
    eyeMask=max(eyeMask,smoothstep(.29,.33,p.z)*smoothstep(.127,.147,ax)*(1.-smoothstep(.166,.173,ax))*(1.-smoothstep(.032,.048,abs(eyeY-.014))));
    float coverage=smoothstep(lashHeight-.004,lashHeight+.004,eyeY);
    coverage=max(coverage,smoothstep(.75,1.,blink));
    vec3 lid=vec3(1.02,.56,.34)*(.83+.08*max(0.,n.z));
    lid+=vec3(.06,.022,.006)*contour;
    lid*=1.-.26*smoothstep(.012,.083,eyeY);
    lid+=vec3(.036,-.019,-.011)*exp(-pow(abs(eyeY+.022)*55.,2.));
    float line=(1.-smoothstep(.0015,.0055,abs(eyeY-lashHeight)))*(1.-smoothstep(.71,1.06,abs(eyeX)));
    outgoingLight=mix(outgoingLight,lid,coverage*eyeMask*smoothstep(.0,.24,blink));
    outgoingLight=mix(outgoingLight,vec3(.058,.017,.008),line*eyeMask*smoothstep(.06,.42,blink));
    float glance=.005*sin(jadeTime*.080)*smoothstep(74.,81.,jadeTime)*(1.-smoothstep(92.,98.,jadeTime));
    vec2 gleam=vec2(u-sign(u)*.092+.012-glance,eyeY-.016);
    outgoingLight+=vec3(.72,.57,.40)*spotMask(gleam,vec2(.005,.006))*irisArea*(1.-blink);
    float split=detailWave(field*211.+.65*sin(44.*field));
    outgoingLight*=1.-mask*.11*smoothstep(.55,1.,split)*(1.-fres);
`;
const thread=`
    float h=p.y+.362;
    float repeatX=mod((p.x-.101)+.072,.144)-.072;
    vec2 motif=vec2(repeatX,h);
    float curl=abs(length(motif)-.022);
    float wing=abs(length(vec2(abs(repeatX)-.035,h+.009))-.013);
    float line=min(curl,wing);
    float gold=(1.-smoothstep(.001,.0035+fwidth(line),line))*pearl*smoothstep(.22,.29,p.z+abs(p.x-.101)*.30);
    outgoingLight=mix(outgoingLight,vec3(.85,.40,.068)*(.92+.36*silk)+vec3(.22,.18,.072)*shine,gold*.87);
`;
const surface=read(src+'surface.mjs')
    .replace('surface(scene)','surface(scene,faceTime)')
    .replace('const common=`','const common=`\\nuniform float jadeTime;')
    .replace('if(face||tag', 'shader.uniforms.jadeTime=faceTime; if(face||tag')
    .replace('amber,irisArea);','amber,irisArea);'+lids)
    .replace('brocade,gilt,edgeGold);','brocade,gilt,edgeGold);'+thread);
await build({stdin:{contents:stage,resolveDir:resolve(src)},bundle:true,minify:true,outfile:dir+'stage.js',
    define:{FINISH:'true',ADVANCED:'true'},plugins:[{name:'study',setup(b){
        b.onLoad({filter:/surface\.mjs$/},()=>({contents:surface,resolveDir:resolve(src)}));
    }}]});
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
try {
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
    await page.goto(pathToFileURL(resolve(dir+'index.html')).href,{waitUntil:'commit',timeout:120000});
    await page.waitForSelector('canvas[data-suit=original]',{timeout:180000});
    for(const [focus,frame,angle] of [['portrait',81,0],['portrait',85,0],['portrait',47,1],['fabric',87,1],['full',33,1]]){
        const png=await page.evaluate(([focus,frame,angle])=>{
            document.getElementById(focus).click();
            document.getElementById('angles').children[angle].click();
            const t=document.getElementById('time');
            t.value=frame;
            t.dispatchEvent(new Event('input'));
            const c=document.createElement('canvas');
            c.width=c.height=540;
            const g=c.getContext('2d');
            g.fillStyle='#e6dbd5';
            g.fillRect(0,0,540,540);
            g.drawImage(document.querySelector('canvas'),0,0,540,540);
            return c.toDataURL().split(',')[1];
        },[focus,frame,angle]);
        if(errors.length) throw Error(errors.join('\\n').slice(-1400));
        writeFileSync(dir+focus+frame+'.png',Buffer.from(png,'base64'));
        await page.screenshot({path:dir+'phone_'+frame+'.png',fullPage:true,timeout:60000});
    }
} finally {await browser.close();}
