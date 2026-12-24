// 将隔离烘焙产物转成两端共用的图集与挂点。只在集成副本中执行。
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const dir = resolve(process.argv[2] || '../dev16/JV01-E02-R7');
const input = name => read(resolve(dir, name));
const marks = JSON.parse(input('marks.json'));
const blade = JSON.parse(input('blade.json'));
const offsets = JSON.parse(input('balance.json')).offsets;
const image = input('jade_82.webp');
const result = JSON.parse(input('budget.json')).info;
assert.equal(result.path, 'jade_' + createHash('sha256').update(image).digest('hex').slice(0,16) + '.webp');
assert.equal(image.readUIntLE(24,3)+1, 2304);
assert.equal(image.readUIntLE(27,3)+1, 1368);
assert.equal(marks.length, 72);
assert.equal(blade.length, 72);
assert.equal(offsets.length, 12);
assert(offsets.every(Number.isFinite));
const encode = a => {
    assert(a.every(v => Number.isInteger(v) && v >= 0 && v <= 222));
    return String.fromCharCode(...a.map(v => 33+v));
};
const format = a => JSON.stringify(a);
const rows = marks.map(({coords})=>String.fromCharCode(...coords.map(v=>32+Math.round(v/5))));
const feet = marks.map(m=>m.feet.flatMap(([x,y,h])=>[Math.round(x/2),Math.round(y/2),Math.round(Math.max(0,h)*1000)]));
for(let k=24;k<72;k++)assert.deepEqual(feet[k],feet[24+k%12]);
const rect = blade.map(([x,y,w,h])=>{
    assert(w>0 && h>0 && w<=94 && h<=94 && x+w<=240 && y+h<=180);
    return encode([x,y,w,h]);
});
const source = [
    '// 由 tools/pack-jade-r7.mjs 生成。挂点每格 5，剑刃裁片按像素，鞋底坐标每格 2，高度每格 0.001。',
    'export const JADE = '+format(rows)+';',
    'export const EDGES = '+format(rect.join(''))+';',
    'export const SOLES = '+format(encode(feet.slice(0,36).flat()))+';',
    'export const BALANCE = '+format(offsets)+';',
    ''
].join('\n');
write('client/assets/jade.webp',image);
write('client/jadeAnchors.ts',source);
console.log(result.path, image.length, 'bytes, metadata', Buffer.byteLength(source));

