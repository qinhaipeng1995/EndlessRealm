export const RANGED = {
    version: 2,
    firstWave: {bean: 3, bat: 6},
    limit: 5,
    charging: 2,
    cap: 18,
    range: 215,
    stop: 142,
    hit: 14,
    duration: 1650,
    bean: { name: '豆荚团子', hp: 32, attack: 8, speed: 38, physical: 0, elemental: 0,
        cast: 680, interval: 2600, velocity: 202, spread: [0] },
    bat: { name: '月光蝙蝠', hp: 29, attack: 6, speed: 43, physical: 0, elemental: 0,
        cast: 880, interval: 3400, velocity: 172, spread: [-0.38, 0, 0.38] },
} as const;

export const VENOM = {
    name:'毒菇投手', wave:16, wind:800, flight:550, duration:6000, interval:12000,
    radius:46, still:2400, rates:[.006,.012,.02,.03,.04],
} as const;
export const shooterSlots=(w:number)=>w<11?RANGED.limit:w<16?6:w<21?7:8;
export const shooterGap=(w:number)=>w<6?10:w<11?8:w<16?6:5;
export function waveBonus(w:number){
    return .02*Math.min(10,Math.max(0,w-10))+.015*Math.min(10,Math.max(0,w-20))+
        .01*Math.min(15,Math.max(0,w-30));
}
