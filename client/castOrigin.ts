import type { Battle, Effect } from '../shared/battle.ts';
import type { Peer } from './partyView.ts';
import { heldTip } from './casters.ts';
import { contact, gesture, view } from './actionPolish.ts';
import { gait, lean } from './motion.ts';
import { hurtAge } from './hurtFlash.ts';
import { openingLift, peerOpening } from './awakening.ts';

// 首段连到当帧手中的法杖。保留后续跳跃、分裂和怪物命中点的世界坐标。
export function chainOrigin(b: Battle, f: Effect, web: boolean) {
    const shot=b.effects.find(e=>e.kind==='star' && e.time<260);
    const firing=shot && shot.time<105;
    const walk=gait(b), moving=walk.weight>.01;
    const pose=contact(b,walk,shot);
    const hurt=hurtAge(b), recoil=!firing && hurt<150?Math.sin(hurt*Math.PI/150):0;
    const face=firing ? shot.castFacing??b.facing : b.facing;
    const turn=web || firing ? 1 : 1-.15*walk.turn;
    const tip=heldTip(b.job,shot,face,b.player.x,hurt,!!b.pending,moving,106,96.46,
        (firing || !(web || moving || view.round) ? 0 : pose.angle)-.075*recoil,face*turn);
    if(!tip)return;
    const idle=!moving && !shot && !b.pending;
    tip.x+=b.player.x-f.x+(firing?0:pose.x)-((web ? !idle : moving) ? 2 : 5)*recoil*face;
    tip.y+=b.player.y-f.y+28+(firing?0:pose.y-pose.lift);
    if(!web && idle && hurt>=150 && gesture(b,shot,8)===8)tip.y-=1-Math.cos(b.timer*.003);
    return tip;
}

export function peerOrigin(p:Peer,quiet:boolean,web=false) {
    const shot=p.swing, firing=shot && shot.time<105;
    const running=p.walk?p.walk.weight>.01:p.moving;
    const face=firing?shot.castFacing??p.facing:p.facing;
    const recoil=!firing && (p.hurtMs??Infinity)<150?Math.sin(p.hurtMs!*Math.PI/150):0;
    const tilt=!firing && running?lean(!!p.ready,shot?.time,shot?.stage):0;
    const tip=heldTip(p.job,shot,face,p.player.x,p.hurtMs,!!p.ready,!!running,web?82:84,web?55.6:56,
        tilt-.075*recoil,face);
    if(!tip)return;
    tip.x+=p.player.x-face*(running?2:4)*recoil;
    tip.y+=p.player.y-(peerOpening(p,quiet)?openingLift(p)*(running?.35:1):0);
    return tip;
}
