import {build} from 'esbuild';
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {dir as out,r4,r5,revision} from './revision.mjs';
const src='tools/jade/charge/';
const original=readFileSync('tools/jade/sword/stage.mjs','utf8');
const parser=original.slice(original.indexOf('const waiting='),original.indexOf('function dispose('))
    .replace("script.src=key+'/jade_'","script.src='jade_'")
    .replace('ADVANCED?swordLight','false?swordLight');
await build({stdin:{contents:readFileSync(src+'stage.mjs','utf8').replace('/*MODEL*/',parser),resolveDir:process.cwd()+'/'+src},
    outfile:out+'study.js',bundle:true,minify:true,define:{FINISH:'true',R4:String(r4),R5:String(r5)}});
for(const [file,name] of [[src+'index.html','index.html'],['client/three-license.txt','three-license.txt'],['docs/art/jv01_e/e02_r2.png','target.png']])copyFileSync(file,out+name);
writeFileSync(out+'track.js','window.track='+readFileSync(out+'metrics.json','utf8'));
const page=readFileSync(src+'index.html','utf8').replace('JV01-E02　','JV01-E02 R3　').replace('实时模型','R3 实时模型');
writeFileSync(out+'index.html',page.replaceAll('R3','R'+revision));
