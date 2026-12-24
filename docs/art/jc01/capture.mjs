// 只取现有小游戏的模拟宿主和本地演示存档，输出到独立审图目录。
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const out=path.dirname(fileURLToPath(import.meta.url));
const source=path.resolve('build/integration_16_0_18');
const script=path.join(source,'tests/mini-ui.mjs');
const code=fs.readFileSync(script,'utf8');
const end=code.indexOf('const screenshot = (name)');
assert(end>0);
const host=code.slice(0,end)
  .replace(/from '([.][^']+)'/g,(_,p)=>"from '"+new URL(p,pathToFileURL(script)).href+"'")
  .replace("['wx', 'tt']","['tt']").replace('p.setDefaultTimeout(5000)','p.setDefaultTimeout(40000)');
process.chdir(source);
const shot=JSON.stringify(out.replaceAll('\\','/')+'/');
const sample=host+[
'const b=new Battle(); Object.assign(b,{level:30,points:1,energy:100,started:true});',
'await boot(JSON.stringify({version:1,platform,battle:b}));',
'await tap(195,412);await step(1);',
'const snap=name=>p.screenshot({path:'+shot+'+name+".png"});',
'await snap("field");await tap(335,283);await step(2);',
'assert(await p.evaluate(()=>window.labels.some(x=>x==="选择转职方向")));',
'await snap("branches");await tap(195,560);await step(2);',
'assert(await p.evaluate(()=>window.labels.some(x=>x==="转职")));',
'await snap("later");await tap(335,283);await step(2);await tap(195,407);await step(2);',
'await snap("promoted");await boot(JSON.stringify({version:1,platform,battle:b}));',
'await tap(195,412);await step(1);await tap(335,283);await step(2);await tap(195,300);await step(2);',
'await snap("warrior");await p.close();console.log("JC01 existing field and branch states captured");',
'} } finally {await browser.close()}'
].join('\n');
await import('data:text/javascript;base64,'+Buffer.from(sample.replace("'playwright-core'","'"+pathToFileURL(path.resolve('../../node_modules/playwright-core/index.mjs')).href+"'")).toString('base64'));
