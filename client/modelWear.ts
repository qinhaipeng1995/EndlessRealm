import * as T from 'three';
import type { Appearance } from '../shared/appearance.ts';
import type { Armor } from '../shared/equipment.ts';
import { ARMOR_TONES } from './armorTrim.ts';
import { GEAR } from '../configs/equipment.ts';
import { Parts } from './modelParts.ts';
import { mageHat } from './mageModel.ts';
import { wearRole } from './wearRole.ts';
import { FABRICS as COLORS, robe, drape, hairpin } from './tailoring.ts';
import { finishHero, heroMaterial, prepareDrape } from './heroFinish.ts';

type Rig = {
    head: T.Object3D;
    body: T.Mesh;
    ribbon: T.Mesh;
    tail: T.Mesh;
    legs: T.Object3D[];
    arms: T.Object3D[];
    pivot: T.Object3D;
};
const GOLD = 0xe7ae5d;
const SIDES = [-1, 1];
const STAFF_HEIGHTS = [26, 30, 24];
const enamel = heroMaterial(28, 0x392e3e);
function bevel(path: T.Shape, depth: number, size: number) {
    const mesh = new T.ExtrudeGeometry(path, {
        depth,
        bevelSegments: 2,
        bevelSize: size,
        bevelThickness: size,
        curveSegments: 5,
    });
    return mesh.translate(0, 0, -depth * 0.5);
}
function jewel(
    p: Parts,
    set: number,
    x: number,
    y: number,
    z: number,
    r: number,
    points = set === 1 ? 5 : 4,
) {
    const shape = new T.Shape();
    for (let i = 0; i < points * 2; i++) {
        const a = (Math.PI * i) / points;
        const scale = i % 2 === 0 ? 1 : points === 5 ? 0.57 : 0.69;
        const dx = Math.sin(a) * scale,
            dy = Math.cos(a) * scale;
        if (i) shape.lineTo(dx, dy);
        else shape.moveTo(dx, dy);
    }
    shape.closePath();
    p.put(bevel(shape, 0.32, 0.1), GOLD, x, y, z, r, r, r);
    p.ball(COLORS[set].gem, x, y, z + 0.25 * r, 0.47 * r, 0.55 * r, 0.29 * r);
    p.ball(
        0xffffff,
        x - 0.12 * r,
        y + 0.2 * r,
        z + 0.51 * r,
        0.12 * r,
        0.12 * r,
        0.05 * r,
    );
}

function arm(
    p: Parts,
    side: number,
    coat: number,
    ring: number,
    cuff: number,
    q: number,
    mage: boolean,
    jade: boolean,
    role: number,
    armor?: Armor,
) {
    if (coat >= 0) {
        const c = COLORS[coat];
        const lining = coat !== 1 && (mage || coat === 2) ? 0xfff2de : c.main;
        p.ball(jade ? 0xfff5e4 : lining, 0, -3, 0, role===3 ? 6.5 : 5.42, 8, 5.42);
        p.ball(c.deep, 0, -7.2, 0, 5.3, 2, 5.3);
        p.ball(GOLD, 0, -7.1, 0, 5.5, .6, 5.5);
        if (role === 4) {
            for (const edge of [false,true]) {
                const sleeve = new T.CylinderGeometry(edge ? 8.35 : 5.45, 8.8, edge ? .8 : 10, 24,1,true);
                const pos = sleeve.attributes.position;
                for(let i=0;i<pos.count;i++){
                    const hem = edge ? 1 : .5-pos.getY(i)/10;
                    pos.setY(i,pos.getY(i) - hem * (1-pos.getZ(i)/9)*2.3);
                }
                sleeve.computeVertexNormals();
                p.put(sleeve,edge ? GOLD : lining,0,edge ? -8.8 : -4,0,1,1,1);
            }
        }
        if (role === 1 || (role === 0 && side === 1)) {
            const w = role === 1 ? 9.55 : 6.6;
            p.ball(GOLD, side, -1, 0, w, 4, w);
            p.ball(c.main, side, 0, 0, w - 0.15, w * 0.75, w - 0.15);
            jewel(p, coat, side, 0, w - 0.2, 2.1);
            if (role === 1) {
                p.ball(c.deep,0,-4,0,7.3,2.4,7.3);
                p.ball(GOLD,0,-5.4,0,7,.9,7);
            }
        } else if (mage) {
            p.ball(GOLD,side,1,0,7.5,3,7);
            p.ball(c.main,side,1.6,0,7.45,3,7);
        }
        if (side === (mage ? -1 : 1) && role !== 1 && role !== 4) {
            if (coat !== 1) for(let k=0;k<3;k++)
                p.ball(coat === 0 ? 0xfffaff : k ? c.light : c.main,side*(5+k*.95),3-k*1.8,5,1.7,6-k*.6,1.15,-side*(.76+k*.32));
            jewel(p,coat,side*1.4,1,6.7,q>=4 ? 3.2 : 2.6);
        }
        if(armor) p.ball(ARMOR_TONES[armor].main,0,-6,0,5.5,.75,5.5);
    }
    if (cuff >= 0) {
        const c = COLORS[cuff];
        p.put(
            new T.CylinderGeometry(5.6, 5.25, 4.4, 14),
            jade ? 0x603f32 : c.main,
            0,
            -9,
            0,
            1,
            1,
            1,
        );
        for (const s of SIDES) p.ball(GOLD, 0, -9 + s * 1.95, 0, 5.6, 0.6, 5.6);
        jewel(p, cuff, 0, -9, 5.35, 1.6);
    }
    if (ring >= 0) {
        p.put(
            new T.TorusGeometry(4, 0.92, 6, 16),
            GOLD,
            0,
            -14,
            0,
            1,
            1,
            1,
            0,
            Math.PI * 0.5,
        );
        p.ball(COLORS[ring].main, 1, -14, 4.1, 2.25, 2.25, 1.9);
        p.ball(COLORS[ring].light, 0.8, -13.4, 5.6, 1.15, 1.15, 0.72);
    }
}

function leg(
    p: Parts,
    side: number,
    pants: number,
    boot: number,
    lower: number,
    shoe: number,
    jade: boolean,
    pantsType?: Armor,
    bootType?: Armor,
) {
    if (pants >= 0) {
        const c = COLORS[pants];
        p.ball(pants === 1 ? c.deep : 0xf2e6d3, 0, -4, 0, 5.8, 8.3, 5.9);
        if(pantsType) p.ball(ARMOR_TONES[pantsType].main,0,-7,0,5.75,1,5.9);
        if (pantsType === 'heavy' || pantsType === 'light') {
            p.ball(GOLD, 0, -5, 4.9, 5.1, 4.9, 2);
            p.ball(c.deep, 0, -5, 5.2, 4.6, 4.4, 2);
        }
        if (lower >= 1) p.ball(c.main, 0, -6, 0, 5.6, 1.4, 5.7);
        if (lower >= 3) p.ball(GOLD, side * 4, -6, 3, 1, 1, 1);
    }
    if (boot >= 0) {
        const c = COLORS[boot];
        const leather =
            boot === 0 ? 0x784830 : boot === 2 ? 0x406334 : 0x483254;
        if(bootType) p.ball(ARMOR_TONES[bootType].main,0,-11,1,5.55,1.05,5.6);
        p.ball(leather, 0, -11, 0, 5.25, 6.5, 5.4);
        p.ball(leather, 0, -14, 2, 5.3, 4.3, 7.6);
        p.ball(0x352339, 0, -16.8, 2, 5.45, 1.85, 7.7);
        p.ball(jade ? GOLD : c.main, 0, -8.4, 0, 5.6, 1.8, 5.8);
        if (jade || boot !== 0) {
            p.ball(GOLD, 0, -16.2, 2, 5.52, 0.65, 7.8);
            p.ball(GOLD, side * 3, -12, 4.8, 1.35, 2.7, 1.1, side * 0.46);
        }
        if (shoe >= 2) p.ball(GOLD, 0, -9.6, 0, 5.55, 0.68, 5.75);
        if (shoe >= 4)
            p.put(
                new T.OctahedronGeometry(),
                GOLD,
                side * 2,
                -9.4,
                5.15,
                1.7,
                2.3,
                0.9,
            );
    }
}

export function blade(p: Parts, set: number, q: number, role = 2) {
    const c = COLORS[set];
    const shape = new T.Shape();
    const width = role===1 ? 6.1 : role===2 ? 2.65 : 3.35;
    const end = role===0 ? 34 : 40;
    shape.moveTo(-width*.8,6);
    shape.lineTo(-width,end-9);
    shape.lineTo(0,end);
    shape.lineTo(width,end-9);
    shape.lineTo(width*.8,6);
    shape.closePath();
    p.put(
        bevel(shape, 0.7, 0.48),
        [0x99ecff, 0xe3bcff, 0x92ffd4][set],
        0,
        0,
        0,
        1,
        1,
        1,
    );
    p.put(
        new T.OctahedronGeometry(1),
        [0x38bbff, 0xa970fa, 0x31ce98][set],
        0,
        end-10,
        0,
        width,
        10,
        2.6,
        0,
    );
    p.put(new T.CylinderGeometry(width, width*.8, end-16,4), c.gem,0,(end-4)/2,0,1,1,.52);
    p.ball(c.light,0,(end-4)/2,width*.52,.23,(end-16)/2,.15);
    p.ball(c.deep, 0, -1, 0, 1.8, 8.8, 1.8);
    p.ball(GOLD, 0, -7, 0, 2.6, 2.6, 2.6);
    for (const s of SIDES) {
        p.ball(GOLD, s * 3.4, 6, 0, role===1 ? 6 : 4.7, 1.35, 1.6, s * 0.34);
        if(set===1) {
            p.put(new T.TorusGeometry(3.4,.92,7,24,3.58),GOLD,s*5.4,8.1,0,1,1,1,s*.25+3);
            p.put(new T.OctahedronGeometry(1),c.light,s*8.15,8.8,0,.85,1.68,.8);
        }
        if(set===2) p.ball(c.main,s*5.3,8,1,1.4,4,1,-s*.76);
        if (q >= 4) p.ball(c.gem, s * 7, 7, 0, 1, 1.3, 1);
    }
    jewel(p, set, 0, 6, 2.2, set===1 ? 4.2 : q === 5 ? 3 : 2.6,4);
    p.ball(c.gem, 0, 6, -1.8, 2, 2, 1);
}

// 以掌心为原点，杖首沿局部 Y 轴。初始装备和换装均使用同一握点。
function handle(p: Parts, color: number, gem: number) {
    p.put(new T.CylinderGeometry(2, 1.65, 28, 12), color, 0, 5, 0, 1, 1, 1);
    for (const y of [-8, -5, 6, 16, 18]) p.ball(GOLD, 0, y, 0, 2.35, 1, 2.35);
    p.ball(gem, 0, -9.6, 0, 2.4, 2.5, 2.4);
}

export function starterStaff(p: Parts) {
    handle(p, 0x654093, 0x70defa);
    p.ball(GOLD, 0, 20, 0, 5, 2.6, 4);
    p.ball(0x24bde9, 0, 26, 0, 6, 6.6, 6);
    p.ball(0xc5ffff, -1.6, 28.7, 4.8, 1.6, 1.6, 1.1);
    p.put(
        new T.TorusGeometry(6, 0.85, 6, 24),
        GOLD,
        0,
        26,
        0,
        1,
        1,
        1,
        0,
        1.13,
    );
}

function staff(p: Parts, set: number, role: number) {
    const c = COLORS[set];
    handle(p, 0x724333, c.gem);
    const y=STAFF_HEIGHTS[set], x=set===1 ? 2 : 0;
    if (role===4) {
        for(const side of SIDES) {
            p.ball(GOLD,side*3,21,0,1.85,7.2,2,-side*.75);
            p.put(new T.OctahedronGeometry(),c.gem,x+side*5.1,y+1-side*2,0,3.85,side===1?6:10,3.7,-side*.27);
            p.ball(c.light,x+side*5.1,y+2-side*2,2.8,.55,3,.35,-side*.27);
        }
    } else {
        const orbit=role===5;
        p.ball(c.gem,x,y,0,5.8,6,5.8);
        p.ball(0xf5ffff,x-1.6,y+2.4,5,1.2,1.1,.7);
        p.put(new T.TorusGeometry(orbit?10:7.3,1.22,7,32,orbit?Math.PI*2:Math.PI*1.25),GOLD,x,y,0,1,1,1,orbit?0:Math.PI*.88);
        if (orbit) {
            p.put(new T.TorusGeometry(12,1,6,32),GOLD,x,y,0,1,1,1,0,1.28,.3);
            jewel(p,set,x,y+11,0,2.5);
        }
    }
    if(set===2) {
        for(const side of SIDES) p.ball(c.main,side*3.6,18,0,1.8,5.9,1.5,-side*.71);
    } else if(set===1) p.put(new T.TorusGeometry(4.1,.82,7,24,3.45),GOLD,x,y-6,0,1,1,1,3);
    jewel(p,set,0,17,2,2.35);
}

function diadem(p: Parts, role:number, set:number, q:number) {
    const c=COLORS[set];
    if (role===2 || role===3) return hairpin(p,set,q,role===3);
    const y=role===5 ? 5 : role===4 ? 1 : 12, z=role>=3 ? 20 : 19;
    p.put(new T.TorusGeometry(20,1.1,8,40),GOLD,0,y,0,1,1,1,0,Math.PI/2);
    const size=role===4 ? 10 : role===1 ? 7 : 5;
    for(const side of SIDES) {
        if (set===1) p.put(new T.TorusGeometry(5,1.2,8,24,3.35),GOLD,side*9,y+4,z-2,1,1,1,3.1);
        else for(let i=0;i<3;i++){
            p.ball(set===0 ? 0xfffcf4 : i===1 ? c.light : c.main,side*(10+i*2.9),y+size-i*1.9,z-2-i,2.3,size-i*.65,1.9,-side*(.38+i*.32));
        }
    }
    jewel(p,set,0,y,z+1.2,q>=4?5:4,4);
}

// 每个关节仅合并一层穿戴网格。仅在相关部位的套装变化时更换并释放旧几何。
function layer(
    parent: T.Object3D,
    material = enamel,
    zone: 'leg' | 'other' = 'other',
) {
    let current: T.Mesh | undefined;
    let last = -1;
    return (code: number, build: (p: Parts) => void) => {
        if (last === code) return;
        last = code;
        if (current) {
            parent.remove(current);
            current.geometry.dispose();
            current = undefined;
        }
        if (!code) return;
        const pieces = new Parts();
        build(pieces);
        current = new T.Mesh(finishHero(pieces, zone), material);
        current.castShadow = parent.castShadow;
        current.receiveShadow = parent.receiveShadow;
        parent.add(current);
    };
}

// 只替换几何，保留关节与子节点。
function garment(mesh: T.Mesh, cape = false) {
    const original = mesh.geometry;
    if (cape) prepareDrape(mesh);
    let previous = 0;
    return (code: number, build: (p: Parts) => void) => {
        if (previous === code) return;
        if (mesh.geometry !== original) mesh.geometry.dispose();
        if (code) {
            const p = new Parts();
            build(p);
            mesh.geometry = finishHero(p, cape ? 'other' : 'body');
        } else mesh.geometry = original;
        if (cape) prepareDrape(mesh);
        previous = code;
    };
}

export function outfit(
    rig: Rig,
    starter: T.Mesh,
    mage = false,
    fitting = false,
) {
    const steel = heroMaterial(54, 0x574d64);
    const weaponLayer = layer(rig.pivot, steel);
    const crown = layer(mage ? rig.tail : rig.head);
    const hat = mage && garment(rig.tail);
    const halo = new T.Group();
    const gold = new T.MeshBasicMaterial({ color: 0xffcd43 });
    if (mage) {
        const ring = new T.Mesh(new T.TorusGeometry(13, 0.8, 6, 36), gold);
        ring.position.y = 26;
        halo.add(ring);
    } else {
        for (const side of SIDES) {
            const flare = new T.Mesh(new T.OctahedronGeometry(1), gold);
            flare.scale.set(0.58, 11, 0.6);
            flare.position.set(side * 4.6, 25, 0);
            flare.rotation.z = side * 0.075;
            halo.add(flare);
        }
    }
    halo.visible = false;
    rig.pivot.add(halo);
    const body = garment(rig.body);
    const cape = garment(rig.ribbon, true);
    const pendant = layer(rig.body);
    const stars = new T.Group();
    const sparkle = new T.OctahedronGeometry(1);
    const gleam = new T.MeshBasicMaterial({ color: 0xffefaa });
    for (let i = 0; i < 6; i++) stars.add(new T.Mesh(sparkle, gleam));
    stars.visible = false;
    rig.body.add(stars);
    let tier = 0;
    const grades = Array<number>(8).fill(0);
    const codes = Array<number>(8).fill(0);
    const materials = Object.keys(ARMOR_TONES);
    const arms = rig.arms.map((obj) => layer(obj));
    const legs = rig.legs.map((obj) => layer(obj, enamel, 'leg'));
    const glimmer = new T.Mesh(
        new T.OctahedronGeometry(1),
        new T.MeshBasicMaterial({
            blending: T.AdditiveBlending,
            transparent: true,
            depthWrite: false,
        }),
    );
    glimmer.visible = false;
    rig.pivot.add(glimmer);
    let strength = 0;

    const slots = Array<number>(8).fill(-1);
    let lastRole=-1;
    // Use the approved caster hair colours on the existing fitting head. Skin and eyes stay untouched.
    const locks = mage && rig.head instanceof T.Mesh ? rig.head.geometry.attributes.color : null;
    const natural = locks?.array.slice();
    function dress(look: Appearance, job?:string) {
        const role=wearRole(job,mage);
        const [weapon, head, coat, pants, boots, neck, ring, cuff] = look.sets;
        strength = weapon === -1 ? 0 : Math.min(1, look.glow / 15);
        glimmer.visible = strength > 0;
        halo.visible = weapon >= 0 && look.glow >= 10;
        let changed = lastRole!==role;
        if(changed && natural && locks){
            locks.array.set(natural);
            if(role>=4) for(let i=0;i<locks.count;i++){
                const r=locks.getX(i), b=locks.getZ(i);
                if(b>r*1.55 && b<.7){
                    if(role===4) locks.setXYZ(i,b*1.55,b*.16,b*.07);
                    else locks.setXYZ(i,.25+b,.21+b,.38+b);
                }
            }
            locks.needsUpdate=true;
        }
        lastRole=role;
        for (let i = 0; i < slots.length; i++) {
            const grade = look.qualities?.[i] ?? 0;
            const set = look.sets[i];
            const material = materials.indexOf(look.armor?.[i] ?? '') + 1;
            const code = set < 0 ? 0 : 1 + set * 6 + grade + 32 * material + 256*role;
            if (codes[i] === code) continue;
            changed = true;
            slots[i] = set;
            grades[i] = grade;
            codes[i] = code;
        }
        if (!changed) return;
        const counts = GEAR.sets.map(
            (_, set) => slots.filter((s) => s === set).length,
        );
        const most = Math.max(...counts);
        tier = GEAR.setBonus.filter((n) => most >= n).length;
        stars.visible = tier > 0;
        gleam.color.setHex(COLORS[counts.indexOf(most)].light);
        starter.visible = weapon === -1;

        rig.pivot.scale.setScalar(weapon === -1 || mage ? 1 : 1.22);
        if (weapon >= 0) {
            steel.emissive.setHex(COLORS[weapon].main);
            glimmer.material.color.setHex(COLORS[weapon].light);
        }
        weaponLayer(codes[0], (p) => {
            if (mage) {
                staff(p, weapon,role);
                if (grades[0] >= 3)
                    for (const side of SIDES) {
                        p.ball(
                            COLORS[weapon].light,
                            side * 9,
                            29,
                            0,
                            2.2,
                            7,
                            2,
                            -side * 0.6,
                        );
                        if (grades[0] === 5)
                            jewel(p, weapon, side * 12, 34, 0, 2.6);
                    }
            } else blade(p, weapon, grades[0],role);
        });
        const armor = look.armor;
        if(hat) hat(codes[1] || (role>=4?2000+role:0),p=>{
            const c=COLORS[head] || COLORS[1];
            if(role===3) mageHat(p,c);
            else if (role===4) {
                p.ball(0xa12622,0,-3,-1,20.4,12.7,19.9,0,0,0,32);
                for (const side of SIDES) {
                    p.ball(0xa12622,side*15,-3,8,5,10,5,-side*.39);
                    p.ball(0xe34d28,side*11,-.4,12,4.1,10,4.6,-side*.78);
                }
                p.ball(c.deep,0,1,0,20,1.8,19.9);
            }
            else {
                p.ball(c.main,0,-9,-5,26,25,22,0,0,0,32);
                for (const edge of [false,true]) {
                    const trim = new T.TorusGeometry(edge?21.4:22,edge?.96:3.35,10,44);
                    const pos=trim.attributes.position;
                    for(let i=0;i<pos.count;i++){
                        const h=pos.getY(i);
                        pos.setX(i,pos.getX(i)*(1-.009*h));
                        pos.setY(i,h+Math.max(0,h-15)*.35);
                    }
                    trim.computeVertexNormals();
                    p.put(trim,edge?GOLD:c.deep,0,-11,edge?13.35:10,1,1,1);
                }
            }
        });
        crown(codes[1], (p) => {
            diadem(p,role,head,grades[1]);
            const helmet = armor?.[1];
            if (helmet) {
                const w = helmet === 'heavy' ? 2.6 : 1.65;
                p.ball(ARMOR_TONES[helmet].main, mage ? -14 : 12, mage ? 6 : 13, 15, w, w + 1, 1.7);
            }
        });
        const jade = role===2;
        body(codes[2], (p) => robe(p, coat, grades[2], mage, false, armor?.[2],role));
        cape(codes[2], (p) => drape(p, coat, grades[2], mage, false,role));
        pendant(codes[5], (p) => {
            for (const s of SIDES)
                p.ball(GOLD, s * 3, 5, 10.8, 4.4, 0.4, 0.5, s * 0.55);
            jewel(p, neck,0,3.1,role===1?12.2:10.9,grades[5]>=3?2.35:1.9);
        });
        for (let i = 0; i < 2; i++) {
            const grip = i === Number(mage);
            // 11 bits per slot. A change to the ring affects only the gripping hand.
            arms[i]((codes[2]*2048+codes[7])*2048+(grip?codes[6]:0), (p) => {
                arm(
                    p,
                    SIDES[i],
                    coat,
                    grip ? ring : -1,
                    cuff,
                    grades[2],
                    mage,
                    jade,
                    role,
                    armor?.[2],
                );
                if (grip && codes[6] && grades[6] >= 3)
                    jewel(p, ring, 0, -14, 6, 1.3);
            });
            legs[i](codes[3] * 2048 + codes[4], (p) =>
                leg(
                    p,
                    SIDES[i],
                    pants,
                    boots,
                    grades[3],
                    grades[4],
                    role===2 && boots === 0,
                    armor?.[3],
                    armor?.[4],
                ),
            );
        }
    }
    function shine(seconds: number) {
        const waveWeights = rig.ribbon.morphTargetInfluences!;
        const step = Math.abs(rig.legs[0].rotation.x - rig.legs[1].rotation.x);
        const amplitude = 0.68 + Math.min(step, 1) * 0.35;
        const wind = seconds * 3.1 + 0.22 * Math.sin(seconds * 1.7);
        waveWeights[0] = amplitude * Math.cos(wind);
        waveWeights[1] = amplitude * Math.sin(wind);
        steel.emissiveIntensity =
            strength * (0.22 + 0.09 * Math.sin(seconds * 4));
        if (stars.visible)
            stars.children.forEach((star, i) => {
                star.visible = i < 2 * tier;
                if (!star.visible) return;
                const a = seconds * 0.85 + i * 2.4;
                const size = 0.75 + 0.45 * Math.sin(seconds * 3 + i * 5);
                star.position.set(
                    26 * Math.cos(a),
                    3 + 12 * Math.sin(a * 2 + i),
                    20 * Math.sin(a),
                );
                star.scale.set(size, size * 2, size);
            });
        if (!strength) return;
        const t = (seconds * (0.48 + strength * 0.33)) % 1;
        const wave = Math.sin(t * Math.PI);
        if (mage) {
            const height = STAFF_HEIGHTS[slots[0]];
            glimmer.position.set(
                slots[0] === 1 ? 2 : 0,
                height + 12 * (t - 0.5),
                4,
            );
        } else glimmer.position.set(0, 9 + t * 29, 0);
        glimmer.scale.set(
            (3.9 + strength * 3) * wave,
            5 + 3 * strength,
            4.1 * wave,
        );
        glimmer.material.opacity = wave * (0.21 + 0.56 * strength);
    }
    function staffTip(v: T.Vector3) {
        return v
            .set(slots[0] === 1 ? 2 : 0, STAFF_HEIGHTS[slots[0]] ?? 26, 0)
            .applyMatrix4(rig.pivot.matrixWorld);
    }
    return { dress, shine, staffTip };
}
