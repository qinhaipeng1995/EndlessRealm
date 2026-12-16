import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const dir='build/natural_spawns';
const integrated=readFileSync('shared/waves.ts','utf8').includes('export const heading');
mkdirSync(dir,{recursive:true});
for(const name of ['client','configs','server','shared','tests','tools','package.json','tsconfig.json','index.html'])
    cpSync(name,dir+'/'+name,{recursive:true,filter:p=>!/(sqlite|play\.js$|\.env$)/.test(p)});
process.chdir(dir);
const read=p=>readFileSync(p,'utf8').replaceAll('\r','');
const write=(p,s)=>writeFileSync(p,s);
function patch(p,...pairs){
    let s=read(p);
    for(const [a,b] of pairs){const n=s.replace(a,()=>b);if(n===s)throw Error(p+' '+a);s=n}
    write(p,s)
}
if(!integrated){
patch('shared/battle.ts', [/^/,"import { heading } from './waves.ts';\n"],['moveActor(this.world, p, input.x', 'heading.set(p, input);\n        moveActor(this.world, p, input.x']);
patch('shared/waves.ts',
['e.warning = undefined;', 'delete e.warning;'],
['id: number;',`id: number;
    home?: Point;
    native?: boolean;
    arrival?: number;
    retire?: number;
    age?: number;`],
['pressure?: number;', 'zone?: number; pressure?: number;'],
['function spawn(',`export const heading = new WeakMap<Point, Point>();
export const views = new WeakMap<Point, {left:number;right:number;top:number;bottom:number}>();
const standard = {left:195,right:195,top:345,bottom:348};
export function visible(p:Point,q:Point,r=66){
    const v=views.get(p)??standard;
    return q.x>=p.x-v.left-r && q.x<=p.x+v.right+r &&
        q.y>=p.y-v.top-r && q.y<=p.y+v.bottom+r;
}
const observers=new WeakMap<Waves,Point[]>();
const NATIVE_PERCENT=30;
function edge(a:Arena,id:number,r:number,speed:number,native:boolean){
    const p=a.player, v=views.get(p)??standard, h=heading.get(p);
    const moving=h && Math.hypot(h.x,h.y)>0.05;
    const seed=native?Math.floor(id/10)*10:id;
    const u=(seed*0.618033989+(a.world?.seed??0)%997*.382)%1;
    // 同岸与地形筛选会把前后候选挤到侧面，按实测比例补偿。
    const angle=moving?Math.atan2(h.y,h.x)+Math.PI*(
        u<.53?(u/.53-.5)*.5:u<.81?(.25+(u-.53)/.28*.5)*(id%2?1:-1):.75+(u-.81)/.38
    ):u*Math.PI*2;
    const pad=r+Math.max(40,Math.min(90,speed*1.25));
    for(let i=0;i<48;i++){
        const t=angle+i*2.39996+(native?id%10*.11:0);
        const x=Math.cos(t), y=Math.sin(t);
        const d=Math.min(((x<0?v.left:v.right)+pad)/Math.abs(x),
            ((y<0?v.top:v.bottom)+pad)/Math.abs(y));
        const q={x:p.x+d*x,y:p.y+d*y};
        if((observers.get(a.waves)??[p]).some(o=>visible(o,q,r+39)))continue;
        if(a.world && (!isWalkable(a.world,q)||bridgeTarget(a.world,q,p)!==p))continue;
        if(a.enemies.some(e=>Math.hypot(q.x-e.x,q.y-e.y)<23))continue;
        return q;
    }
}
function spawn(`],

[/const point = ring.*\n        a.enemies.push\(\{\n            ...point,\n            id,/, `const intro = first && w===1 && !s.zone && !pressure && id<=C.initial;
        const native=!elite && (intro || id%10<NATIVE_PERCENT/10);
        const point=intro?ring(p,offset+Math.PI*2*i/count,a.world):
            edge(a,id,boss?120:elite?88:68,C.monsters[kind].speed,native);
        if(!point && !elite)continue;
        const location=point??ring(p,offset+i,a.world);
        a.enemies.push({
            ...location,
            id:(s.zone??0)+id,
            home:location,native,age:intro?5000:0,
            arrival:elite?(boss?1800:1100):intro?0:(id%5)*95,`],

['a.enemies.length = 0;', 'for(const e of a.enemies) if(!e.boss)e.retire??=0;'],
['a.wave++;\n            begin(a, allies);',`a.wave++;
            s.wave=a.wave;
            s.batch=0;
            delete s.splitSize;
            delete s.nextAffixAt;
            delete s.extrasSent;
            s.phase=a.wave%C.bossEvery===0?'boss':'fight';
            s.left=s.phase==='fight'?C.fightMs:0;
            spawn(a,true,allies);`],
['a.enemies.length < C.maxCount;', '(a.enemies.length < C.maxCount || (first && i===0 && s.phase==="boss"));'],
['const due = s.batch * interval;', 'const due = s.batch * interval - Math.min(2600,interval*.45);'],
['players: Point[], sources?: Enemy[])','players: Point[], sources?: Enemy[], watchers=players)'],
['schedule(a, ms, Math.max(0, allies));',`observers.set(a.waves,watchers);
    schedule(a, ms, Math.max(0, allies));`],
[/if \(d > C.leash[\s\S]*?\n        if \(trait\?\.kind === 'shell'/,`if((e.stalled??0)>650){delete e.via;e.stalled=0}
        e.age=(e.age??5000)+ms;
        if(!e.warning && e.arrival && (!e.elite || players.some(o=>visible(o,e,10)))){
            e.arrival=Math.max(0,e.arrival-ms);
            continue;
        }
        if(!e.warning && e.arrival && e.elite){chase(e,p,d,Math.min(145,spec.speed*2.8),30,ms-frozen,a.world);continue}
        if(!e.warning && !e.boss){
            if(!e.elite && d>640 && e.age>2500)e.retire??=0;
            if(e.retire!==undefined){
                e.retire+=ms;
                
                if(e.retire>1100){
                    const home=e.home??p;
                    const dest=Math.hypot(home.x-p.x,home.y-p.y)>450 && Math.hypot(home.x-e.x,home.y-e.y)>20?home:
                        {x:p.x+(e.x-p.x)*2+Math.cos(e.id)*30,y:p.y+(e.y-p.y)*2+Math.sin(e.id)*30};
                    chase(e,dest,Math.hypot(dest.x-e.x,dest.y-e.y),Math.min(108,(e.retire-1100)*.12),1,ms-frozen,a.world);
                    continue;
                }
            }else if(e.native && e.age<1150 && d>185 && e.hp===e.max){
                const t=e.age*.003+e.id;
                if(a.world)moveActor(a.world,e,ms*.013*Math.cos(t),ms*.013*Math.sin(t));
                continue;
            }
        }
        if (trait?.kind === 'shell'`],
['            speed,\n            stop,',`            e.retire!==undefined?speed*(1-e.retire/1100):
                d>155?Math.min(155,speed*2.9):speed,
            stop,`],
['spreadSwarm(a.enemies, ms, a.world);',`for(let i=a.enemies.length-1;i>=0;i--){
        const e=a.enemies[i];
        if(!e.boss && !e.warning && !e.strike && (e.retire??0)>1700 &&
            (!e.elite || e.retire!>4000) &&
            watchers.every(p=>!visible(p,e,100)&&Math.hypot(p.x-e.x,p.y-e.y)>410))
            a.enemies.splice(i,1);
    }
    spreadSwarm(a.enemies, ms, a.world);`]);
patch('shared/fronts.ts',
['import { createWaves,','import { visible, createWaves,'],
['        b.clearCast();\n        b.effects = [];',`        if(b.pending && !state.enemies.some(e=>e.id===b.pending?.id))b.clearCast();`],
['    group: Battle[] = [b],','    group: Battle[] = [b], watchers=group,'],
['    state.waves.pressure =',`    const u=x<0?-2*x-1:2*x,v=y<0?-2*y-1:2*y;
    state.waves.zone=((u+v)*(u+v+1)/2+v)*1000000;
    state.waves.pressure =`],
['group.map((member) => member.player),','group.map((member) => member.player),undefined,watchers.map(m=>m.player),'],
['export function soloFront',`// 交接先摘除后插入，同一实体只属于一个时钟。
function follow(from:Front,to:Front,group:Battle[],stay:Battle[]=[]){
    for(let i=from.enemies.length-1;i>=0;i--){
        const e=from.enemies[i];
        const close=(b:Battle)=>visible(b.player,e,94) ||
            !!e.warning && visible(b.player,e.warning,150);
        if(e.boss || !group.some(close) || stay.some(close))continue;
        from.enemies.splice(i,1);
        to.enemies.push(e);
    }
}
function neighbors(b:Battle){
    const keys=new Set<string>();
    for(const x of [-FRONT_SIZE,0,FRONT_SIZE])for(const y of [-FRONT_SIZE,0,FRONT_SIZE])
        keys.add(frontKey({x:b.player.x+x,y:b.player.y+y}));
    return keys;
}
function prepare(b:Battle,states:Fronts,live:Battle[]){
    const p=b.player;
    for(const [x,y] of [[220,0],[-220,0],[0,220],[0,-220]]){
        const key=frontKey({x:p.x+x,y:p.y+y});
        if(key!==b.front && key!==frontKey(p) && !states[key])
            states[key]=freshFront(b,key,[b],live);
    }
}
export function handoff(states:Fronts,groups:Map<string,Battle[]>,live:Battle[]){
    for(const [key,g] of groups){
        const next=states[key]??=freshFront(g[0],key,g,live);
        for(const b of g){
            prepare(b,states,live);
            for(const k of neighbors(b))if(k!==key && !groups.has(k) && states[k])follow(states[k],next,g);
            if(b.front!==key && states[b.front])follow(states[b.front],next,g,groups.get(b.front));
        }
    }
}
export function soloFront`],
['    if (b.front === key) return;',`    if(b.front===key || b.enemies.some(e=>e.boss && (visible(b.player,e,150)||!!e.warning && visible(b.player,e.warning,150)))){prepare(b,b.resting,[b]);
        for(const k of neighbors(b))if(b.resting[k])follow(b.resting[k],b,[b]);
        return}
`],
['    delete b.resting[key];','    follow(b,state,[b]);\n    delete b.resting[key];'],
[') > WAVES.party.radius',') > WAVES.party.radius && (Math.abs(a.player.x-b.player.x)>540 || Math.abs(a.player.y-b.player.y)>845)'],
['const key = frontKey(home.player);',`const key = home.front && home.enemies.some(e=>e.boss && cluster.some(b=>visible(b.player,e,150)||!!e.warning && visible(b.player,e.warning,150)))?home.front:frontKey(home.player);`]);
patch('shared/party.ts',['    frontGroups,','    frontGroups, handoff,'],
['const groups = frontGroups(live);','const groups = frontGroups(live);\n    handoff(p.fronts,groups,live);'],
['            sources,','            sources, online.map(o=>o.b.player),']);
patch('client/mini/start.ts', [/^/,"import { views } from '../../shared/waves.ts';\n"],
['b.step(C.frameMs, input);',`views.set(b.player,{left:195+view.x/view.scale,right:(view.w-view.x)/view.scale-195,
                top:345+view.y/view.scale,bottom:(view.h-view.y)/view.scale-345});
            b.step(C.frameMs, input);`],
['                drawField(',`                if(link){g.beginPath();g.rect(0,0,390,693);g.clip()}
                drawField(`]);
patch('client/mini/field.ts',
['const { lift, squash, tilt, offset } = monsterMotion(e, time, face, quiet);',`let { lift, squash, tilt, offset } = monsterMotion(e, time, face, quiet);
    if(!quiet && e.native && (e.age??5000)>=1150 && (e.age??5000)<1600 && !e.retire)
        label(g,e.x,e.y-w,'!','#ffee88');
    if(e.elite && e.arrival)label(g,e.x,e.y-w-12,e.boss?'首领降临':'精英现身','#ffdf80');
    if(!quiet && jelly && !e.warning){
        if(e.retire!==undefined){squash+=.09;tilt-=face*.14;}
        else if((e.age??5000)<2400){
            lift+=Math.abs(Math.sin((e.age??0)/170))*7;
            squash+=.08*Math.cos((e.age??0)/85);
        }
    }`]);
}
patch('client/mini/preview.html',[/const prefix=([^;]+);/,"const prefix='natural.'+(seat===1?'browser-only.':'browser-only.p'+seat+'.');"]);
patch('tests/mini-party-ui.mjs',[/\^browser-only/g,'^natural\\.browser-only'],["'browser-only.'","'natural.browser-only.'"]);
patch('tools/build-mini.mjs',[/4399/g,'4497']);
patch('server/start-mini.mjs',['4399','4497']);
if(!integrated)patch('configs/waves.ts',['restMs: 2400','restMs: 4000']);
patch('client/mini/preview.html',["'browser-only.room.","'natural.browser-only.room."]);
if(!integrated)patch('tests/waves.test.mjs',
['assert.equal(e.kind, kind);','assert.equal(e.kind, kind); Object.assign(e,{arrival:0,x:295,y:345});'],
['tick(a, 24000);','tick(a, 26600);'],
['tick(a, 5999);','tick(a, 3399);'],
["assert.equal(a.waves.phase, 'rest');\n    assert.equal(a.enemies.length, 0);","assert.equal(a.waves.phase, 'rest');\n    assert.ok(a.enemies.length && a.enemies.every(e=>e.retire>=0));"],
['assert.ok(boss.boss);','assert.ok(boss.boss); Object.assign(boss,{arrival:0,x:295,y:345});'],
['{ kind, x: 295','{ kind, arrival:0,x: 295'],
['Math.abs(e.x - outer.x) < 195 &&\n                Math.abs(e.y - outer.y) < 346','(Math.abs(e.x - outer.x) > 195 || Math.abs(e.y - outer.y) > 346)'],
['assert.ok(Math.abs(shell.x - a.player.x) < 195);','assert.ok(Math.abs(shell.x - a.player.x) > 900);']);
const readFileRoot=(await import('node:path')).resolve('../..');
if(!process.argv.includes('--source')){
    execFileSync(process.execPath,['../../node_modules/typescript/bin/tsc'],{stdio:'inherit'});
    const {build}=await import('esbuild');
    await build({absWorkingDir:process.cwd(),entryPoints:['client/main.ts'],bundle:true,minify:true,outfile:'client/play.js'});
    execFileSync(process.execPath,['tools/build-mini.mjs'],{stdio:'inherit'});
    await build({absWorkingDir:readFileRoot,entryPoints:['tests/natural-demo.mjs'],bundle:true,outfile:dir+'/compare.js'});
    cpSync('tools/natural.html','compare.html');
}
