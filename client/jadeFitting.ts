import * as T from 'three';
import type {Appearance} from '../shared/appearance.ts';
import {FABRICS} from './tailoring.ts';
import {ARMOR_TONES} from './armorTrim.ts';
import {Parts} from './modelParts.ts';
import {blade} from './modelWear.ts';

export type JadeData = {
    parts:[string, number, string, string, number, string][];
    skin:HTMLImageElement | ImageBitmap;
};

// 微信和抖音都不依赖浏览器的 atob。顶点和索引只在首次进入试衣时展开。
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const codes=new Uint8Array(128);
for(let i=0;i<64;i++)codes[alphabet.charCodeAt(i)]=i;
function bytes(text:string) {
    const data=new Uint8Array(Math.floor(text.replace(/=+$/,'').length*3/4));
    let a=0,bits=0,j=0;
    for(let i=0;i<text.length && text[i]!=='=';i++){
        a=a<<6|codes[text.charCodeAt(i)];
        bits+=6;
        if(bits>=8)data[j++]=a>>>(bits-=8);
    }
    return data;
}

// 固定的三角形索引流。按原次序累加到 Float32，避免每个三角形反复读写通用属性。
function normals(p: Float32Array, indices: Uint16Array) {
    const n = new Float32Array(p.length);
    for (let i = 0; i < indices.length; i += 3) {
        const a = 3 * indices[i], b = 3 * indices[i + 1], c = 3 * indices[i + 2];
        const x = p[c] - p[b], y = p[c + 1] - p[b + 1], z = p[c + 2] - p[b + 2];
        const u = p[a] - p[b], v = p[a + 1] - p[b + 1], w = p[a + 2] - p[b + 2];
        const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
        for (let j = i; j < i + 3; j++) {
            const k = 3 * indices[j];
            n[k] += nx;
            n[k + 1] += ny;
            n[k + 2] += nz;
        }
    }
    for (let i = 0; i < n.length; i += 3) {
        const x = n[i], y = n[i + 1], z = n[i + 2];
        const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
        n[i] = x * scale;
        n[i + 1] = y * scale;
        n[i + 2] = z * scale;
    }
    return new T.BufferAttribute(n, 3);
}

function geometry([tag,color,raw,encoded,size,extra]:JadeData['parts'][number]){
    const data=new DataView(bytes(raw).buffer);
    const count=data.byteLength/(color<0?10:6);
    const positions=new Float32Array(count*3),uv=color<0?new Float32Array(count*2):undefined;
    for(let i=0,p=0,u=0;i<data.byteLength;){
        for(let j=0;j<3;j++,i+=2)positions[p++]=(data.getUint16(i,true)-32768)/16384;
        if(uv)for(let j=0;j<2;j++,i+=2)uv[u++]=data.getUint16(i,true)/65535;
    }
    const array=bytes(encoded),indices=new Uint16Array(size);
    let last=0,k=0;
    for(let i=0;i<size;i++){
        let b,d=0,shift=0;
        do{
            b=array[k++];d|=(b&127)<<shift;shift+=7;
        }while(b&128);
        indices[i]=last+=(d>>>1)^-(d&1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    if(uv)geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(extra)geo.setAttribute(tag==='HairFace'?'bindPoint':'color',new T.BufferAttribute(bytes(extra),3,true));
    geo.setIndex(new T.BufferAttribute(indices,1));
    geo.setAttribute('normal', normals(positions,indices));
    return geo;
}

// 血怒共用顶点解码器。贴图四象限依次是晨风、星砂、青岚和职业内衬。
// 两位数字分别标记所属槽和附件款式，单个数字为共用网格。
function rageFit(data:JadeData){
    const root=new T.Group(), center=new T.Group();
    center.position.set(-.1,.92,-.19);
    root.add(center);
    const skin=new T.Texture(data.skin);
    skin.flipY=false;
    skin.colorSpace=T.SRGBColorSpace;
    skin.repeat.set(.5,.5);
    const maps=[0,1,2,3].map(i=>{
        const map=skin.clone();
        map.offset.set(i%2*.5,(i>>1)*.5);
        map.needsUpdate=true;
        return map;
    });
    const parts=data.parts.map(part=>{
        const [tag,c]=part, node=new T.Mesh(geometry(part),new T.MeshPhongMaterial({
            map:c<0?maps[0]:null,vertexColors:c>=0,side:T.DoubleSide,shininess:22,specular:0x18141a,
        }));
        center.add(node);
        return {slot:+tag[1],kind:tag[2],node};
    });
    return {root,center,pose(look:Appearance,angle:number,t:number){
        for(const {slot,kind,node} of parts){
            const set=slot>=8?0:look.sets[slot], k=set<0?3:set;
            if(kind)node.visible=+kind===k;
            else if(node.material.map)node.material.map=maps[k];
        }
        root.rotation.y=angle;
        root.scale.setScalar(43);
        root.scale.y*=1+.005*Math.sin(2.3*t);
    },dispose(){
        root.removeFromParent();
        for(const {node} of parts){node.geometry.dispose();node.material.dispose()}
        maps.forEach(m=>m.dispose());
        skin.dispose();
    }};
}
export function makeJadeFit(data:JadeData){
    if(data.parts[0][0]==='R1')return rageFit(data);
    const root=new T.Group(),center=new T.Group();
    center.position.set(-.101,.95,-.165);
    root.add(center);
    const map=new T.Texture(data.skin);
    map.flipY=false;
    map.colorSpace=T.SRGBColorSpace;
    map.needsUpdate=true;
    const clock={value:0},wink={value:0};
    const dressing:((look:Appearance)=>void)[]=[];
    for(const part of data.parts){
        const [tag,color]=part,geo=geometry(part);
        const face=tag==='HairFace';
        const paint=new T.MeshPhongMaterial({
            map:color<0?map:null,color:color<0?0xffffff:color,
            vertexColors:!!geo.attributes.color,side:T.DoubleSide,
            shininess:face?22:39,specular:face?0x271919:0x353232,
        });
        const node=new T.Mesh(geo,paint);
        node.name=tag;
        center.add(node);
        const sword=tag.startsWith('Sword_')||tag==='LotusGuard';
        const slot=({Crown:1,Robe:2,UpperRibbon:2,LowerRibbon:2,Trousers:3,Boots:4,Bracers:7} as Record<string,number>)[tag];
        if(sword)dressing.push(look=>{node.visible=look.sets[0]<0});
        if(slot){
            const base=paint.color.clone();
            dressing.push(({sets,armor,qualities})=>{
                const fabric=FABRICS[sets[slot]],kind=armor?.[slot];
                paint.color.copy(base);
                paint.emissive.setHex(0);
                if(!fabric)return;
                const dye=tag.endsWith('Ribbon') ? fabric.main :
                    tag==='Robe' && sets[slot]===2 ? 0xfff4cf :
                    tag==='Trousers' && sets[slot]===0 ? 0xf5dfc6 :
                    tag==='Boots' && sets[slot]===0 ? 0xfbd598 : fabric.main;
                paint.color.setHex(dye);
                if(kind && !tag.endsWith('Ribbon')) paint.color.lerp(new T.Color(ARMOR_TONES[kind].light),.12);
                paint.emissive.setHex(fabric.gem).multiplyScalar(.036+.009*(qualities?.[slot]||0));
            });
        }
        if(slot && color<0){
            // Preserve the original gold embroidery and highlights when dyeing the fabric.
            const textile=tag==='Trousers'?'leg':tag==='Boots'||tag==='Bracers'?'leather':tag==='Robe'?'collar':'gold';
            paint.customProgramCacheKey=()=> 'jv07Satin'+textile;
            paint.onBeforeCompile=s=>{
                if(textile==='collar'){
                    s.vertexShader='varying float seamHeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseamHeight=position.y;');
                    s.fragmentShader='varying float seamHeight;\n'+s.fragmentShader;
                }
                s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
                    vec3 tint=diffuseColor.rgb;
                    diffuseColor.rgb=vec3(1.);
                    #include <map_fragment>
                    vec3 silk=diffuseColor.rgb;
                    float gilt=smoothstep(.21,.46,silk.r-silk.g)*smoothstep(.05,.25,silk.g-silk.b);
                    float dye=1.-smoothstep(2.75,2.99,tint.r+tint.g+tint.b);
                    vec3 litSilk=mix(silk,vec3(dot(silk,vec3(.28,.54,.18))),.68)*tint;
                    ${textile==='leg' ? 'litSilk=tint*min(1.05,.40+2.65*dot(silk,vec3(.28,.54,.18)));' :
                      textile==='leather'?'litSilk*=1.72;':textile==='collar'?`
                        litSilk*=1.13;
                        float green=smoothstep(.74,.9,tint.r)*smoothstep(.145,.181,seamHeight);
                        litSilk=mix(litSilk,vec3(.055,.31,.094)*(.48+silk.g),green);
                      `:'litSilk*=1.13;'}
                    diffuseColor.rgb=mix(silk,litSilk,dye*(1.-gilt));
                `);
            };
        }
        if(face||tag==='SilkLocks'||tag.endsWith('Ribbon')){
            paint.customProgramCacheKey=()=>face?'jadeFace':'jadeTail';
            paint.onBeforeCompile=s=>{
                s.uniforms.fitTime=clock;
                s.vertexShader='uniform float fitTime;\n'+(face?'attribute vec3 bindPoint; varying vec3 bp;\n':'')+
                   s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
                    float swing=smoothstep(.105,.97,-position.z);
                    transformed.x+=.056*swing*sin(fitTime*2.2+position.z*2.);
                    transformed.y+=.027*swing*sin(fitTime*2.4+position.z*2.3);
                    ${face?'bp=(bindPoint*255.-128.)/400.;':''}`);
                if(!face)return;
                s.uniforms.wink=wink;
                s.fragmentShader='varying vec3 bp; uniform float wink;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
                    float plane=smoothstep(-.085,-.007,bp.z)*(1.-smoothstep(.067,.14,bp.y));
                    float ink=1.-smoothstep(.12,.36,diffuseColor.r);
                    float x=abs(bp.x);
                    vec2 eye=vec2(x-.093,bp.y+.001);
                    float lens=1.-smoothstep(.033,.05,length(eye));
                    float cheek=1.-smoothstep(.05,1.,length(vec2(x-.146,bp.y+.053)/vec2(.052,.032)));
                    float smile=1.-smoothstep(.5,1.,length(vec2(x,bp.y+.078-5.6*x*x)/vec2(.052,.005)));
                    vec3 lit=outgoingLight;
                    lit=lit/(1.+max(lit-.46,vec3(0.))*.54*(1.-ink));
                    lit+=vec3(.09,.044,.032)*(1.-ink);
                    lit=mix(lit,vec3(1.,.26,.14),cheek*.42);
                    lit*=1.-.38*lens*ink;
                    lit+=vec3(.48,.17,.03)*ink*(1.-smoothstep(.003,.024,length(eye+vec2(0.,.024))));
                    lit+=vec3(.6,.44,.27)*(1.-smoothstep(.005,.011,length(vec2(bp.x-.093*sign(bp.x)+.011,bp.y-.013))));
                    lit=mix(lit,vec3(.14,.026,.012),.9*smile);
                    float lid=1.-smoothstep(.003,.008,abs(eye.y+.006-3.*eye.x*eye.x));
                    lit=mix(lit,mix(vec3(.96,.58,.32),vec3(.054,.018,.009),lid),wink*(1.-smoothstep(.86,1.16,length(eye/vec2(.054,.046)))));
                    outgoingLight=mix(outgoingLight,lit,plane);
                    outgoingLight+=smoothstep(.09,.17,bp.y)*vec3(.11,.052,.033)*pow(max(0.,dot(normal,normalize(vec3(-.38,.54,.82)))),12.);
                    #include <opaque_fragment>`);
            };
        }
    }
    // 由掌心指向原剑尖，换剑沿用原有三套造型与品质。
    const weapon=new T.Mesh(new T.BufferGeometry(),new T.MeshPhongMaterial({vertexColors:true}));
    weapon.position.set(-.32,-.078,.452);
    weapon.scale.setScalar(.024);
    weapon.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.321,.18,.724).normalize());
    weapon.rotateY(-.38);
    center.add(weapon);
    let lastWeapon='';
    dressing.push(({sets,qualities,glow})=>{
        const set=sets[0],quality=qualities?.[0]||0;
        weapon.visible=set>=0;
        if(!weapon.visible)return;
        if(lastWeapon!==set+':'+quality){
            const p=new Parts();
            blade(p,set,quality,2);
            weapon.geometry.dispose();
            weapon.geometry=p.finish();
            lastWeapon=set+':'+quality;
        }
        weapon.material.emissive.setHex(FABRICS[set].gem).multiplyScalar(.01*glow);
    });
    dressJade(center,dressing);
    let previous:Appearance|undefined;
    return {root,center,pose(look:Appearance,angle:number,t:number){
        if(previous!==look){
            dressing.forEach(update=>update(look));
            previous=look;
        }
        root.rotation.y=angle;
        root.scale.setScalar(39.5);
        root.scale.y*=1+.005*Math.sin(2.3*t);
        clock.value=t;
        wink.value=1-T.MathUtils.smoothstep(Math.abs(t%3.65-2.4),.027,.105);
    },dispose(){
        root.removeFromParent();
        center.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});
        map.dispose();
    }};
}

type Point = [number, number, number];
type Surface = (u: number, v: number) => Point;
const gold = 0xf4b448,
    rim = 0xffda81,
    milk = 0xfff6df;
const sides = [-1, 1];
const { sin, cos, PI } = Math;

// Each rigid slot is batched once. Only rebuild the slot whose set changed.
function piece(slot: number, set: number) {
    const p = new Parts(true),
        c = FABRICS[set];
    const sky = set === 0,
        star = set === 1;
    const vein = sky ? 0xd7eaff : star ? 0xffd694 : 0xe0f199;
    const trim = sky ? 0x2a69cb : star ? 0x7130a1 : 0x176040;
    function pipe(points: Point[], r: number, color = gold) {
        p.put(
            new T.TubeGeometry(
                new T.CatmullRomCurve3(points.map((x) => new T.Vector3(...x))),
                Math.max(5, points.length * 2),
                r,
                5,
                false,
            ),
            color,
            0,
            0,
            0,
            1,
            1,
            1,
        );
    }
    function silk(f: Surface, color: number, cols = 8, rows = 6) {
        const pos = [],
            idx = [],
            step = cols + 1;
        for (let j = 0; j <= rows; j++)
            for (let i = 0; i <= cols; i++) {
                pos.push(...f(i / cols, j / rows));
                const a = j * step + i;
                if (j < rows && i < cols)
                    idx.push(a, a + 1, a + step, a + 1, a + 1 + step, a + step);
            }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute(
            'uv',
            new T.Float32BufferAttribute(
                new Float32Array((pos.length / 3) * 2),
                2,
            ),
        );
        g.setIndex(idx);
        g.computeVertexNormals();
        p.put(g, color, 0, 0, 0, 1, 1, 1);
    }
    function badge([x, y, z]: Point, r: number, gem = c.gem) {
        p.ball(gold, x, y, z, r, r * 1.07, r * 0.52);
        p.put(
            new T.OctahedronGeometry(1),
            gem,
            x,
            y,
            z + r * 0.33,
            r * 0.85,
            r * 0.96,
            r * 0.58,
        );
        p.ball(
            0xfff7cf,
            x - r * 0.21,
            y + r * 0.33,
            z + r * 0.74,
            r * 0.15,
            r * 0.12,
            r * 0.09,
        );
    }
    function flare([x, y, z]: Point, r: number) {
        for (const a of [0, PI / 2])
            p.put(
                new T.OctahedronGeometry(1),
                rim,
                x,
                y,
                z,
                r * 0.34,
                r,
                r * 0.18,
                a,
            );
    }
    // A curved, folded blade with a raised spine. The base lies inside the clasp.
    function feather(
        [x, y, z]: Point,
        dx: number,
        dy: number,
        dz: number,
        w: number,
        col: number,
    ) {
        const L = Math.hypot(dx, dy);
        const f: Surface = (u, t) => {
            const v = u * 2 - 1,
                a = 0.015 + sin(t * PI) ** 0.76;
            return [
                x + dx * t - (v * w * a * dy) / L,
                y + dy * t + (v * w * a * dx) / L + t * (1 - t) * 0.036,
                z + dz * t + w * a * (0.63 - 0.72 * Math.abs(v)),
            ];
        };
        silk(f, col, 4, 7);
        pipe(
            [f(0.5, 0.03), f(0.5, 0.3), f(0.5, 0.6), f(0.5, 0.91)],
            0.003,
            vein,
        );
    }
    if (slot === 1) {
        const at: Point = [0.204, 0.877, 0.15];
        if (star) {
            p.put(
                new T.TorusGeometry(0.087, 0.017, 7, 24, 3.74),
                gold,
                0.216,
                0.921,
                0.132,
                1,
                1,
                1,
                2.4,
            );
            flare([0.29, 0.967, 0.137], 0.042);
        } else
            for (let i = 0; i < 3; i++)
                feather(
                    at,
                    0.096 + 0.053 * i,
                    0.19 - 0.068 * i,
                    -0.066 + 0.008 * i,
                    0.036,
                    sky
                        ? i === 1
                            ? 0xe6f1ff
                            : milk
                        : [0x6aa02f, 0xaacf3b, 0x41812a][i],
                );
        badge(at, 0.051);
    }
    if (slot === 2) {
        // The robe is asymmetric. Its centre seam sits just left of the root.
        for (const s of sides) {
            const x = 0.087 + 0.17 * s,
                side = s < 0;
            const at: Point = [x, 0.12, side ? 0.276 : 0.264];
            if (star) {
                const pad: Surface = (u, t) => {
                    const a = (u - 0.49) * 2.66,
                        b = 0.14 + t * 0.106 + 0.06 * Math.abs(sin(PI * u));
                    return [
                        0.087 + s * (b * cos(a) * 0.81 + 0.066),
                        0.156 - t * (0.09 + 0.064 * (1 - Math.abs(2 * u - 1))),
                        0.154 + b * sin(a) * 0.49,
                    ];
                };
                silk(pad, trim);
                pipe(
                    Array.from({ length: 10 }, (_, i) => pad(i / 9, 1)),
                    0.008,
                );
                flare([x, 0.126, at[2] + 0.005], 0.065);
            } else {
                for (let i = 0; i < 3; i++)
                    feather(
                        at,
                        s * (0.174 - i * 0.018),
                        0.055 - 0.055 * i,
                        -0.093 + i * 0.024,
                        0.039,
                        sky
                            ? i === 1
                                ? 0xeaf3ff
                                : milk
                            : [0xb2c949, 0x509838, 0x286d34][i],
                    );
            }
            badge(at, 0.038);
            // Split lapel. The two curves follow the chest down to the sash.
            pipe(
                [
                    [0.086 + s * 0.123, 0.139, 0.267],
                    [0.086 + s * 0.088, 0.082, 0.299],
                    [0.086 + s * 0.052, 0.022, 0.335],
                    [0.086 + s * 0.026, -0.04, 0.356],
                ],
                0.012,
                sky ? milk : rim,
            );
            if (!sky) {
                // Gold-bound split overskirt over the original hem, open behind the knees.
                for (const rear of [false, true]) {
                    const f: Surface = (u, t) => {
                        // R7's hem rises into a trail behind the legs. Use the radial
                        // sections measured from the actual robe rather than a cone.
                        const a = rear ? 1.51 + 1.45 * u : 0.52 + 0.99 * u;
                        const fall = star
                            ? 1 - Math.abs(u * 2 - 1)
                            : sin(PI * u);
                        const edge = rear
                            ? 0.3 + 0.113 * u + 0.091 * fall
                            : 0.226 + 0.074 * u + 0.081 * fall;
                        const r = 0.147 + (edge - 0.147) * t;
                        const k = Math.max(0, r - 0.207);
                        const slope = 1.59 - 1.22 * Math.max(0, a - 0.79);
                        const front = 0.183 + k * Math.max(0.52, slope);
                        const back =
                            0.194 +
                            0.58 * Math.min(0.065, k) +
                            0.21 * Math.max(0, k - 0.065);
                        const f = Math.min(1, Math.max(0, (a - 1.53) / 0.37));
                        const y =
                            r < 0.207
                                ? 0.117 + 1.1 * (r - 0.147)
                                : front * (1 - f) +
                                  back * f +
                                  0.019 * f * t * t;
                        return [
                            0.09 + s * r * sin(a),
                            -y + 0.009 * sin(PI * t) * fall,
                            0.16 + r * cos(a),
                        ];
                    };
                    silk(f, rear ? c.deep : trim);
                    const edge = Array.from({ length: 9 }, (_, i) =>
                        f(i / 8, 1),
                    );
                    pipe(edge, 0.008);
                    pipe([f(0, 0), f(0, 0.33), f(0, 0.67), edge[0]], 0.006);
                    if (!rear) {
                        const [px, py, pz] = f(0.5, 0.81);
                        if (star)
                            flare(
                                [px + s * 0.009, py + 0.007, pz + 0.012],
                                0.044,
                            );
                        else
                            pipe(
                                [0.12, 0.36, 0.61, 0.95].map((v) => f(0.5, v)),
                                0.005,
                                vein,
                            );
                    }
                }
            }
            if (star) flare([0.09 + s * 0.11, -0.136, 0.36], 0.036);
            else
                p.ball(
                    gold,
                    0.083 + s * 0.054,
                    -0.119,
                    0.378,
                    0.039,
                    0.03,
                    0.022,
                );
        }
        if (star) flare([0.085, -0.122, 0.409], 0.095);
        else if (!sky)
            for (const s of sides)
                feather(
                    [0.084, -0.124, 0.401],
                    0.087 * s,
                    0.073,
                    -0.021,
                    0.033,
                    0x79b628,
                );
        badge([0.083, -0.122, 0.397], 0.048);
    }
    if (slot === 4)
        for (const s of sides) {
            const x = 0.103 + 0.174 * s;
            p.put(
                new T.TorusGeometry(0.109, 0.009, 6, 20),
                gold,
                x,
                -0.672,
                0.157,
                1,
                1,
                0.9,
                0,
                1.57,
            );
            if (star) flare([x, -0.748, 0.24], 0.042);
            if (!sky && !star)
                feather(
                    [x, -0.789, 0.252],
                    0.057 * s,
                    0.089,
                    -0.015,
                    0.02,
                    0x97b941,
                );
        }
    if (slot === 5) {
        for (const s of sides)
            pipe(
                [
                    [0.077 + s * 0.092, 0.166, 0.293],
                    [0.077 + s * 0.051, 0.13, 0.322],
                    [0.077, 0.095, 0.337],
                ],
                0.006,
                rim,
            );
        badge([0.077, 0.08, 0.344], 0.036);
    }
    if (slot === 6) badge([-0.356, -0.086, 0.506], 0.025);
    if (slot === 7) {
        p.put(
            new T.TorusGeometry(0.081, 0.012, 6, 24),
            gold,
            0.393,
            -0.126,
            0.294,
            1,
            1,
            0.9,
            0,
            1.25,
        );
        badge([0.417, -0.127, 0.371], 0.031);
    }
    return p.finish();
}

function dressJade(
    center: T.Group,
    dressing: ((look: Appearance) => void)[],
) {
    for (const slot of [1, 2, 4, 5, 6, 7]) {
        const mount = new T.Mesh(
            new T.BufferGeometry(),
            new T.MeshPhongMaterial({
                vertexColors: true,
                shininess: 48,
                side: T.DoubleSide,
                specular: 0x49342c,
            }),
        );
        mount.name = 'R7_slot_' + slot;
        center.add(mount);
        let last = -1;
        dressing.push(({ sets, qualities }) => {
            const set = sets[slot];
            mount.visible = set >= 0;
            if (!mount.visible) return;
            if (last !== set) {
                const next = piece(slot, set);
                mount.geometry.dispose();
                mount.geometry = next;
                last = set;
            }
            mount.material.emissive
                .setHex(FABRICS[set].gem)
                .multiplyScalar(0.005 * (qualities?.[slot] || 0));
        });
    }
}
