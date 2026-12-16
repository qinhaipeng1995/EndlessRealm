import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
if (process.cwd().replaceAll('\\', '/').endsWith('/build/slow_growth'))
    throw Error('请从项目根目录构建');
// 公共版已接入选卡，独立对照重建固定读取接入前的方向走攻版本。
const dir = 'build/slow_rebuild';
mkdirSync(dir, { recursive: true });
for (const name of [
    'client',
    'configs',
    'server',
    'shared',
    'tests',
    'tools',
    'package.json',
    'tsconfig.json',
    'index.html',
])
    cpSync('build/integration_15_3/' + name, dir + '/' + name, {
        recursive: true,
        filter: (p) => !/(sqlite|play\.js$|\.env$)/.test(p),
    });
process.chdir(dir);
const read = (p) => readFileSync(p, 'utf8').replaceAll('\r', '');
const write = (p, s) => writeFileSync(p, s);
function patch(p, ...pairs) {
    let s = read(p);
    for (const [a, b] of pairs) {
        const n = s.replace(a, b);
        if (n === s) throw Error(p + ' ' + a);
        s = n;
    }
    write(p, s);
}
write(
    'configs/growth.ts',
    `
export const CAP=100;
export function cost(l:number){
 if(l<10)return [0,10,22,38,85,140,200,280,350,390][l];
 if(l<15)return 390+(l-10)*45;
 if(l<30)return 550+(l-15)*90;
 return 2200+(l-30)*420;
}
`,
);
patch(
    'shared/battle.ts',
    [/^/, "import {CAP,cost} from '../configs/growth.ts';\n"],
    ['4 + 2 * this.level', 'cost(this.level)'],
    [
        'while (this.xp >= this.goal)',
        'while (this.level < CAP && this.xp >= this.goal)',
    ],
    ['started = false;', 'started = false; activeMs=8000;'],
    [
        'if (input.x || input.y) this.started = true;',
        'if (input.x || input.y){ this.started = true; this.activeMs=8000; }else this.activeMs=Math.max(0,this.activeMs-ms);',
    ],
    ['if (!xp) return;', 'if (!xp || !this.activeMs) return;'],
    [
        'this.xp += xp;',
        `
        const old=this.xp;
        this.xp += xp;
        if(Math.floor(old/16)<Math.floor(this.xp/16))
            this.hp=Math.min(this.maxHealth,this.hp+(this.level<10?36:this.level<30?48:24));`,
    ],
);
patch(
    'tests/pace.mjs',
    [
        'b.started = true;',
        'b.started = true; const start=Number(process.env.SAMPLE||1);while(b.level<start){b.level++;b.points++;b.learn(b.offers[b.level%5===0?2:b.level%2]);if(b.level===15)b.promote(b.branches[1]);}',
    ],
    ['seconds = 600', 'seconds = Number(process.argv[2]||600)'],
    [
        'if (b.level >= 2)',
        `if([5,10,15,30,100].includes(b.level))stats['lv'+b.level]??=t;
            if(!stats.combo && [0,1,3,8].some(i=>b.evolved(i)))stats.combo=t;
            if (b.level >= 2)`,
    ],
);

patch('client/mini/exploration.ts', ['b.points || ', '']);
patch('shared/survival.ts', ['b.points ||', '']);
patch('client/lootView.ts', [
    'game.shield > 0 ||\n        game.points',
    'game.shield > 0',
]);
patch('server/party.mjs', ['?? 4398', '?? 4498']);
patch('server/start-party.mjs', ['4398', '4498']);
patch(
    'client/mini/hud.ts',
    ['comboTip, tip', 'comboTip, tip, info as cardInfo'],
    ['picking?: boolean;', 'picking?: boolean; strip?:boolean; fade?:number;'],
    [
        'pendingUpgrade(b) && (!s.online || !!s.picking)',
        'b.novice && b.level>=R.promotionAt && !!s.picking',
    ],
    ["    if (b.points > 0) return 'skill';", ''],
    [
        'function mode(b: Battle, s: HudState)',
        "function mode(b: Battle, s: HudState): 'field'|'branch'|'skill'|'pause'|'death'",
    ],
    ['if (s.online && Math.abs(x - 195)', 'if (Math.abs(x - 195)'],
    ['if (online) {', '{'],
    ['稍后选择 · 战斗继续', '稍后选择'],
    ['s.online &&\n        pendingUpgrade(b)', 'b.points>0'],
    [
        "return 'pick';",
        `return 'pick';
    if(b.novice && b.level>=R.promotionAt && Math.abs(x-335)<47 && Math.abs(y-283)<23)return 'promote';
    if(s.strip && b.points && y>=604 && y<=685)
        for(const j of [0,1,2] as const)if(Math.abs(x-69-126*j)<=60)return j;`,
    ],
    ["| 'later'", "| 'later' | 'promote'"],
    [/s.online && pendingUpgrade\(b\)/g, 'pendingUpgrade(b)'],
    [
        'if (pendingUpgrade(b)) {',
        `if(b.novice && b.level>=R.promotionAt){
        pill(g,288,261,94,44,18,'#126963');label(g,'转职',335,283,16);
    }
    if (b.points) {`,
    ],
    [
        "b.points ? '升级 ×' + b.points : '可转职'",
        "s.strip?'收起 ×'+b.points:'升级 ×'+b.points",
    ],
    [/579/g, '542'],
    ['318, 571', '318, 534'],
    ['592,', '555,'],
    [
        'const notice =',
        `if(view==='field' && s.strip && b.points){
        const ranks=b.skills;
        g.save();
        g.translate(0,6*(1-(s.fade??1)));
        for(const [j,i] of b.offers.entries()){
            const x=69+j*126,n=ranks[i]+1,c=comboTip(b,i);
            const [name,evo,,asset]=cardInfo(b,i);
            const ready=c?.changed || (i===2 && n===R.evolution);
            pill(g,x-60,608,120,80,17,'#164d54aa');
            pill(g,x-60,604,120,80,17,ready?'#ffe59a':'#fff9e9');
            orb(g,x-39,624,16,ORBS[i]);
            icon(g,atlas,asset,x-39,624,32);
            label(g,name+' '+n,x+15,624,15,INK,76);
            label(g,tip(b,i,n).split(' · ')[0],x,649,14,INK,111);
            label(g,ready?'可进化 · '+(i===2?evo:'组合'):c?.desc.replaceAll(' Lv.','').replace(' ＋ ','+').replace(/1$/,'')??(n>=5?'已进化':'5级进化'),x,669,12,'#14756b',110);
        }
        g.restore();g.restore();return;
    }
    const notice =`,
    ],
);
patch(
    'client/mini/start.ts',
    ['const storage = mix ? {', 'const storage = {'],
    ['} : host;', '};'],
    [/audio-test\./g, 'slow.'],
    [
        'function render() {',
        `let lastLevel=0,lastSpent=-1,stripUntil=0,opened=0;
    function render() {
        const spent=b.level-b.points;
        if(b.points && (lastLevel!==b.level || lastSpent!==spent)){
            opened=Date.now();stripUntil=Date.now()+6000;
        }
        lastLevel=b.level;lastSpent=spent;
        state.strip=!!b.points && Date.now()<stripUntil && !b.enemies.some(e=>e.warning && e.warning.y-b.player.y+e.warning.radius>=254);
        if(state.strip && !b.started && !blocked())schedule();state.fade=Math.min(1,(Date.now()-opened)/130);
        if(!b.novice)state.picking=false;`,
    ],
    ['active = job;', 'active = job;lastLevel=0;state.picking=false;'],
    [
        "if (action === 'pick') state.picking = true;",
        `if(action==='pick') {stripUntil=state.strip?0:Date.now()+6000;opened=Date.now();}
        else if(action==='promote') state.picking=true;`,
    ],
    [
        'host.onTouchStart(({ changedTouches }) => {',
        `type Touch={identifier:number; clientX:number;clientY:number};
    let tap:{t:Touch;slot:number;spent:number;hero:typeof b}|undefined, lock=0;
    host.onTouchStart(({changedTouches})=>{for(const t of changedTouches)press(t,false)});
    function press(t:Touch,up:boolean){`,
    ],
    ['const t = changedTouches[0];', ''],
    [
        'const index = b.offers[action];',
        `if(!up){
                if(Date.now()>=lock && !tap)tap={t,slot:action,spent:b.level-b.points,hero:b};
                return;
            }
            lock=Date.now()+320;
            const index = b.offers[action];`,
    ],
    [
        '});\n    host.onTouchMove(({ changedTouches }) => {',
        `}
    function moved(t:Touch){return tap && Math.hypot(t.clientX-tap.t.clientX,t.clientY-tap.t.clientY)>10*view.scale}
    host.onTouchMove(({ changedTouches }) => {
        for(const t of changedTouches)if(t.identifier===tap?.t.identifier && moved(t))tap=undefined;`,
    ],
    [
        'host.onTouchEnd(({ changedTouches }) => {',
        `host.onTouchEnd(({ changedTouches }) => {
        for(const t of changedTouches)if(tap && tap.t.identifier===t.identifier){
            const valid=!moved(t)&&!blocked()&&tap.hero===b && tap.spent===b.level-b.points &&
             hitHud((t.clientX-view.x)/view.scale,(t.clientY-view.y)/view.scale,b,state)===tap.slot;
            tap=undefined;
            if(valid)press(t,true);
        }`,
    ],
    ['host.onTouchCancel(() => {', 'host.onTouchCancel(() => {tap=undefined;'],
    ['host.onHide(() => {', 'host.onHide(() => {tap=undefined;'],
);

patch('server/start-mini.mjs', [/4399/g, '4499']);
patch('tools/build-mini.mjs', [/4399/g, '4499']);
patch('tests/mini-party-ui.mjs', [
    '^browser-only\\.endless',
    '^browser-only\\.slow\\.endless',
]);
patch(
    'client/main.ts',
    ["'endless-realm.preview.", "'slow.endless-realm.preview."],
    ['else if (game.points) upgrade();', ''],
    [
        /            upgrade\(\);\n            if \(level < R.gearAt[\s\S]*?晨风剑落地，靠近拾取';/,
        "            if(level<R.gearAt && game.level>=R.gearAt)notice('首件装备落地，靠近拾取');",
    ],
    [
        /    show\('等级提升'[\s\S]*?\n}/,
        `    closePanel();
    stripUntil=game.timer+6000;
    draw();
}
const row=document.createElement('div'), branch=document.createElement('button');
row.id='slowRow';branch.id='slowBranch';branch.textContent='转职';branch.onclick=upgrade;
el('veil').before(row,branch);
let stripUntil=0,stamp='',lock=0;
function strip(){
    const key=[game.job,game.level,game.points].join('/');
    branch.hidden=!game.novice||game.level<R.promotionAt||!el('veil').hidden||!game.hp;
    if(key!==stamp){
        stamp=key;stripUntil=game.timer+6000;row.replaceChildren();
        if(game.points)appendChoices(row,game,i=>{
            if(key!==stamp || performance.now()<lock || !game.hp || !el('veil').hidden)return;
            lock=performance.now()+320;
            if(online)command({type:'learn',index:i,spent:game.level-game.points});
            else {game.learn(i);save();draw()}
        });
    }
    row.hidden=game.enemies.some(e=>e.warning && e.warning.y-game.player.y+e.warning.radius>=220)||!game.points||game.timer>=stripUntil||!el('veil').hidden||!game.hp;
}`,
    ],
    [
        "el('later').onclick = upgrade;",
        "el('later').onclick=()=>{stripUntil=row.hidden?game.timer+6000:0;draw()};",
    ],
    [
        /    const promotion = game.level[^\n]+\n[^\n]+\n[^\n]+/,
        `    strip();
    el('later').hidden=!game.points;
    el('later').textContent=(row.hidden?'升级 ×':'收起 ×')+game.points;`,
    ],
    [
        'canvas.onpointerdown = (e) => {',
        'canvas.onpointerdown = (e) => {if(pointer!==-1)return;',
    ],
);
patch(
    'client/skillPanel.ts',
    [/tip\(b, i, n\) \+\s+\(jobHint[^\n]+/, "tip(b,i,n).split(' · ')[0] +"],
    ['c && b.level >= S.unlock', 'c'],
    ["c.desc + '</small>'", "c.desc.replaceAll(' Lv.','') + '</small>'"],
    [
        'button.onclick = () => select(i);',
        `let down:PointerEvent|undefined;
        button.onpointerdown=e=>{down=e;button.setPointerCapture(e.pointerId)};
        button.onpointercancel=()=>down=undefined;
        button.onpointermove=e=>{if(down && Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>10)down=undefined};
        button.onpointerup=e=>{if(down?.pointerId===e.pointerId&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<=10)select(i);down=undefined};
        button.onclick=e=>{if(!e.detail)select(i)};`,
    ],
);
patch('index.html', [
    '<main>',
    `<style>
#slowRow{position:absolute;bottom:max(1%,env(safe-area-inset-bottom));left:2%;width:96%;display:grid;grid-template-columns:repeat(3,1fr);gap:1cqw}
#slowRow button{touch-action:none;display:block;background:#fff9e9;color:#18444b;font:bold 3.3cqw/1.2 sans-serif;border-radius:4cqw;padding:1cqw;min-width:0;box-shadow:0 1cqw #17415266;animation:rise .14s}
@keyframes rise{from{transform:translateY(5px)}}
#slowRow img{width:7cqw;height:7cqw} #slowRow small,#slowRow em{display:block;font:normal 2.75cqw/1.14 sans-serif;color:#14695f}
#slowRow .combo{background:#ffe39a}#slowBranch{position:absolute;right:3%;top:24%;background:#126963;border-radius:5cqw;padding:2cqw}
main:has(#veil:not([hidden])) :is(#slowBranch,#slowRow){display:none}
#awaken{bottom:22%}
</style><main>`,
]);
execFileSync(process.execPath, ['../../node_modules/typescript/bin/tsc'], {
    stdio: 'inherit',
});
await build({
    absWorkingDir: process.cwd(),
    entryPoints: ['client/main.ts'],
    bundle: true,
    minify: true,
    outfile: 'client/play.js',
});
execFileSync(process.execPath, ['tools/build-mini.mjs'], {
    stdio: 'inherit',
    env: { ...process.env, MINI_PARTY_URL: 'http://127.0.0.1:4499/party' },
});
const normal = read('build/mini/mini-wx.html');
const { Battle } = await import('../build/slow_rebuild/shared/battle.ts');
const hero = new Battle('剑士');
hero.level = 15;
hero.points = 14;
write(
    'fast.html',
    normal
        .replace(
            'const value=localStorage.getItem(prefix+key);',
            () =>
                `const value=memory.get(key)??(key.endsWith('wx.v1')?${JSON.stringify(JSON.stringify({ version: 1, platform: 'wx', battle: hero }))}:null);`,
        )
        .replace(
            'function readLocal',
            'const memory=new Map();function readLocal',
        )
        .replace('localStorage.setItem(prefix+k,v)', 'memory.set(k,v)'),
);

const baseline = read('../integration_15_3/build/mini/mini-wx.html');
if (!baseline.includes('browser-only.')) throw Error('基线存档前缀已变化');
write(
    'before.html',
    baseline
        .replaceAll('browser-only.', 'slow-control.')
        .replace(
            "if(location.protocol==='http:' && location.hostname==='127.0.0.1')",
            'if(false)',
        ),
);
