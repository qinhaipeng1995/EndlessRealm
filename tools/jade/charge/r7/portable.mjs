import {zipSync,unzipSync,strToU8} from 'fflate'
import {readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='build/dev16/JV01-E02-R7/',fine=dir.replace('R7/','FINE/'),art='docs/art/jv01_e/charge_r7/'
const files={}
const take=path=>files[path]=read(path)
for(const name of ['review.html','review_tt.html','three-license.txt','index.html','track.js','study.js','target.png','charge.webp','jade_high.js','jade_battle.js','jade_low.js'])take(dir+name)
for(const root of [dir,fine])for(const name of readdirSync(root+'mobile'))if(name.endsWith('.png'))take(root+'mobile/'+name)
for(const name of readdirSync(art))if(/\.(png|webp)$/.test(name))take(art+name)
for(const file of ['docs/art/jade_turnaround.png','docs/art/dev16/jv01/jade_eight_r1.png','docs/art/jv01_e/e02_r2.png'])take(file)
files[art+'index.html']=strToU8(read(art+'index.html','utf8').replace("['三维工程',dir+'charge.blend'],['详细记录','../../../jade_battle.md'],",''))
files['从这里打开.html']=strToU8('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>御剑使 R7</title><meta http-equiv="refresh" content="0;url='+art+'index.html"><a href="'+art+'index.html">御剑使 · 进入独立审稿与试玩</a></html>')
files['说明.txt']=strToU8('请先完整解压，打开「从这里打开.html」。\r\n手机可单独复制 build/dev16/JV01-E02-R7/review.html，用手机浏览器打开。默认换装剑，在对照册选择原剑可切到原剑样例。刷新重置。\r\n三维页需 WebGL 2。浏览器不支持时可打开 charge.webp。\r\n这是 R7 美术审稿包，未替换正式游戏。')
const zip=zipSync(files,{level:1})
write(dir+'jade_r7_review.zip',zip)
const verify=unzipSync(read(dir+'jade_r7_review.zip'))
for(const [key,bytes] of Object.entries(files))assert.deepEqual(Buffer.from(verify[key]),Buffer.from(bytes))
console.log('Verified',Object.keys(files).length,'entries,',zip.length,'bytes')
