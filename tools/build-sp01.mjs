// 独立离线试玩，浏览器存储替换只发生在输出副本。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Battle } from '../shared/battle.ts';
import { RULES } from '../configs/battle.ts';
const out = 'build/sp01/';
mkdirSync(out,{recursive:true});
const hero = Object.assign(new Battle('剑士',2026),{started:true,level:30});
hero.promote('血怒战士');
hero.hp = hero.maxHealth;
hero.energy = 100;
hero.shield = 8000;
hero.wave = hero.waves.wave = 4;
hero.waves.phase = 'fight';
hero.waves.left = 15000;
const memory = (key,data) => `
const trialStorage = new Map(location.hash === '#boss' ? [[${JSON.stringify(key)},${JSON.stringify(JSON.stringify(data))}]] : []);
trialStorage.getItem = k => trialStorage.get(k) ?? null;
trialStorage.setItem = (k,v) => trialStorage.set(k,String(v));
trialStorage.removeItem = k => trialStorage.delete(k);
`;
const read = path => readFileSync(path,'utf8');
for (const platform of ['wx','tt']) {
    const key = 'browser-only.endless-realm.mini.'+platform+'.v1';
    const page = read('build/mini/mini-'+platform+'.html')
        .replace('晨曦谷 · 小游戏本地触控预览','战斗倍速 · '+(platform==='wx'?'微信':'抖音')+'离线试玩')
        .replaceAll('localStorage','trialStorage')
        .replace("if(location.protocol==='http:' && location.hostname==='127.0.0.1'){",'if(false){')
        .replace('<script>',()=>'<script>'+memory(key,{platform,version:1,battle:hero}));
    if (page.includes('localStorage') || !page.includes('if(false){') || !page.includes('const trialStorage')) throw Error('试玩隔离失败');
    writeFileSync(out + platform + '.html',page);
}
const code = read('client/play.js').replaceAll('localStorage','trialStorage');
const web = read('index.html')
    .replace('<title>','<title>倍速离线试玩 · ')
    .replace('<script src="client/play.js"></script>',()=>'<script>'+
        memory('endless-realm.preview.'+RULES.version,hero)+code.replaceAll('</script','<\\/script')+'</script>');
if (web.includes('localStorage') || !web.includes('const trialStorage')) throw Error('网页隔离失败');
writeFileSync('sp01-web.html',web);
console.log('SP01 offline wx / tt / web, #boss for wave 4');
