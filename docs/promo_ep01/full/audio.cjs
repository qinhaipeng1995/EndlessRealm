const fs=require('fs'),durs=[4,6,9,6,7,8,6,6,6,7,5,9,6,8,8,6,8,6,4,5,6,6,6],lines=[["我带着几个 AI，做了款割草游戏。","玩了十秒，我发现一个问题。","我好像是那棵草。"],["游戏叫《无尽荒境》。我当制作人，美术、程序、测试，都交给 AI。","第一次开会，全票通过我的方案。","因为只有我能投票。"],["我跟美术说，跑着也得能砍。上半身挥剑，下半身跑步。光跑一个循环，就做了十二帧。","上半身开无双，下半身逃荒。"],["到了晨曦谷，豆荚团子隔老远就朝我吐种子。","破案了。我是草，它是负责种我的。"],["我赶紧跟程序说，往前跑，先打前面的。技能可以往后放，人别回头。","逃跑这事儿，最忌讳的就是回头确认。"],["我又让测试从队友那边看，跑起来，披风飘不飘？","打不打得过另说，撤退的时候，我得有风度。","来，看看效果。"],[],["刚才看清了吗？披风确实飘起来了。","做游戏之前，我以为当制作人，就是坐那儿说，这儿再改一下。","现在我才知道，每改一下，我就得亲自进去，再挨一顿打。","下一期，给我做把好剑，还是把那颗豆子，做成豆浆？"]],write=fs.writeFileSync;
let t=[0,10,25,40,52,65,79,125],gaps=[[0,.18,.48],[0,.25,.48],[0,.38],[0,.6],[0,.32],[0,.4,.4],[],[0,.34,.38,.55]],k=0,cues=[],stamp=s=>new Date(Math.round(s*1000)).toISOString().slice(11,23).replace('.',',');
lines.forEach((a,i)=>{let s=t[i];a.forEach((l,j)=>{s+=gaps[i][j];let b=fs.readFileSync('../r2_parts/line_'+k+++'.wav').subarray(46),e=b.length;while(e>0&&Math.abs(b.readInt16LE(e-2))<20)e-=2;let dur=Math.min(e+4410,b.length)/44100;
let parts=l.match(/[^，。？]+[，。？]?/gu),chunks=[];for(let p of parts){if(chunks.length&&chunks.at(-1).length+p.length<16)chunks[chunks.length-1]+=p;else chunks.push(p)}
let u=s;for(let p of chunks){let v=u+dur*p.length/l.length;cues.push((cues.length+1)+'\n'+stamp(u)+' --> '+stamp(v)+'\n'+p.replace(/[，。]$/u,''));u=v}s+=dur})});
write('captions.srt',cues.join('\n\n')+'\n');
write('edit.ffconcat','ffconcat version 1.0\n'+durs.map((d,i)=>'file shots/'+String(i+1).padStart(2,'0')+'.png\nduration '+d+'\n').join('')+'file shots/23.png\n');
const rate=22050,n=rate*148,sound=new Float32Array(n),tau=Math.PI*2;
function tone(s,sec,hz,amp,kind='note',glide=0){let o=Math.round(s*rate),p=0;for(let i=0;i<sec*rate&&o+i<n;i++){let u=i/rate/sec;p+=tau*hz*Math.pow(2,glide*u)/rate;let v=Math.sin(p);if(kind==='note')v+=.27*Math.sin(p*2)+.11*Math.sin(p*3);if(kind==='h')v=Math.random()*2-1;sound[o+i]+=v*amp*Math.min(1,i/100)*Math.exp(-u*5)*(1-u)}}
let chords=[[62,66,69,73],[59,62,66,69],[55,59,62,69],[57,61,64,69]],freq=m=>440*2**((m-69)/12);
for(let q=0;q<592;q++){let s=q*.25,game=s>=79&&s<125,c=chords[Math.floor(q/8)%4],a=(game?.15:.054)*Math.min(1,(148-s)/3);if((s>=6.5&&s<9)||(s>=21&&s<24)||(s>=125&&s<128))continue;
if(q%4===0){tone(s,.68,freq(c[q%8?2:0]-12),a*1.4);tone(s,.23,116,a,'k',-2)}
if(q%4===2)tone(s,.12,120,a*.38,'h');if(game&&q%2)tone(s,.075,100,a*.14,'h');
if(game||q%2===0)tone(s,.46,freq(c[[0,2,1,3,2,1,3,1][q%8]]+(q%16>11?12:0)),a*.78)}
for(let s of [6.7,22.1,40.2,41.5,46,48.5,125.3,136.3,142.5,146])tone(s,.41,265,.22,'b',1.6);
for(let s of [32,35,52,58,79,93,96,99,101,103,105,107,110,112,121]){tone(s,.32,420,.11,'h');tone(s+.09,.33,780,.15,'b',-2.3)}
for(let s of [65,70,115,116,117,118,119,120,146])for(let j=0;j<3;j++)tone(s+j*.1,.4,[740,880,1108][j],.11);
let voice=fs.readFileSync('../timed_r2.wav'),mix=Buffer.from(voice),bed=Buffer.from(voice);
for(let i=0;i<n;i++){let o=46+2*i;bed.writeInt16LE(Math.round(28500*Math.tanh(sound[i])),o);mix.writeInt16LE(Math.round(30900*Math.tanh(sound[i]+1.28*voice.readInt16LE(o)/32768)),o)}
write('music_fx.wav',bed);write('mix.wav',mix);console.log(cues.length)
