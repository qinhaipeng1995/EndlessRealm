import fs from 'node:fs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
const base='build/integration_15_9_1/',src='build/cape_flow/',out='build/integration_15_9_2/';
assert(!fs.existsSync(out));
for(const name of ['client','shared','configs','server','tests','tools','docs','tsconfig.json','package.json','start-mini.cmd','index.html','build/hd/cdn','build/subpackages/base','build/wardrobe','build/action_polish'])
    fs.cpSync(base+name,out+name,{recursive:true});
for(const name of ['client/cloth.ts','client/cape.ts','client/runner.ts','client/mini/heroPose.ts','client/mini/wear.ts','client/mini/clothFit.ts','client/mini/assets/cloth_fit.webp','client/mini/host.ts','configs/mini.ts','tests/cape-flow.test.mjs','tests/cloth-fit.test.mjs','tests/party-wear.test.mjs'])
    fs.cpSync(src+name,out+name);
const read=p=>fs.readFileSync(p,'utf8');
const field='client/mini/field.ts',peer='client/mini/peers.ts';
const slice=/    const body = b.isMage[\s\S]+?if \(b.shield > 0/;
assert(slice.test(read(base+field)));
fs.writeFileSync(out+field,"import {hasCape} from '../cape.ts';\n"+read(base+field).replace(slice,read(src+field).match(slice)[0]).replace('drawPeers(g, b, peers, images);','drawPeers(g, b, peers, images,quiet||view.reduced||view.clean);'));
let s=read(base+peer).replace("import { cloth } from '../cloth.ts';","import {hasCape} from '../cape.ts';\nimport {drawPeerWear} from './wear.ts';").replace(/const SETS = .*\n/,'').replace(/function trim\([\s\S]*?export function drawPeers/,'export function drawPeers').replace('images: Record<string, HTMLImageElement>,','images: Record<string, HTMLImageElement>,quiet=false,').replace('const body = mage', 'const cape=hasCape(images.cloth_fit,p.look?.sets?.[2]);\n        const clock=quiet||down?undefined:b.timer;\n        const body = mage').replace('part, b.timer);','part, b.timer,0,0,cape);').replace('trim(g, p, part.anchors, mage);','drawPeerWear(g,p.look,part.anchors,mage,images.cloth_fit,clock,b.timer);').replace('drawActor(g, images, mage, frame);','drawActor(g, images, mage, frame,cape);').replace('trim(g, p, part?.pose ?? anchors(mage, frame), mage);','drawPeerWear(g,p.look,part?.pose??anchors(mage,frame),mage,images.cloth_fit,clock);');
assert.equal(s.match(/drawPeerWear\(/g).length,2);
fs.writeFileSync(out+peer,s);
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','-p',out],{stdio:'inherit'});
await build({entryPoints:[out+'client/main.ts'],bundle:true,minify:true,outfile:out+'client/play.js'});
execFileSync(process.execPath,['tools/build-mini.mjs','--public-split','--reuse'],{cwd:out,stdio:'inherit',env:{...process.env,MINI_QINIU_URL:'',MINI_PARTY_URL:''}});
