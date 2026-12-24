// JV04-P01 R2。离线烘焙，坐标单位是毒池半径。只供 pack-jv04.mjs 的最后一格使用。
export function venomCell(size) {
    const rgba = Buffer.alloc(size * size * 4);
    const { cos, sin, exp, hypot, atan2, min, max, pow } = Math;
    const gauss = t => exp(-t*t);
    const clamp = x => min(1,max(0,x));
    for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
        const x = (i+.5-size/2)/(size*.47), y = (j+.5-size/2)/(size*.47);
        const r = hypot(x,y), a = atan2(y,x);
        if (r>1.045) continue;
        // 以错开的细波勾出表面张力。所有凸起都留在实际判定线以内。
        const wave = .024*sin(7*a+1.4) + .018*sin(12*a+.4) + .011*cos(19*a);
        const edge = .943+wave-r;
        const theta = a + 1.9*r + .4*sin(3*a+2*r);
        const cloud = sin(7*r+theta*2+sin(theta*4))*.5+.5;
        const bend = y-.11-.15*sin(5*x+2*y-.3)-.045*sin(9*x+4*y)+.042*sin(5*x-12*y);
        let red=101+50*cloud, green=33+24*cloud, blue=144+58*cloud;
        let alpha=.49+.27*r+.074*cloud;
        function tint(R,G,B,w){
            w=clamp(w);
            red+=(R-red)*w;green+=(G-green)*w;blue+=(B-blue)*w;
        }
        tint(48,7,93,.72*gauss((edge-.19)/.13));
        tint(255,182,255,.32*gauss((y+.36+.14*cos(4*x+6*y))/.075)*gauss(x/.56));
        tint(255,171,246,.43*gauss((bend+.126)/.048)*gauss((x+.13)/.52));
        const vein=gauss((x+.06)/.55)*gauss(bend/(.05+.07*gauss(x/.24)));
        tint(197,255,39,.74*vein);
        tint(241,255,123,gauss((bend-.048)/.017)*gauss((x+.095)/.55));
        tint(209,247,80,.7*gauss((bend+.035)/.023)*gauss((x+.4)/.29));
        alpha+=.31*vein;
        const lens=gauss((edge-.032)/.095);
        tint(193,24,248,.8*lens);
        tint(250,130,255,.69*gauss((edge-.01)/.036));
        const sun = pow(.5+.5*cos(4*a+1.1+sin(9*a)),3);
        tint(255,249,255,(.38+.82*sun)*gauss((edge-.014)/.015));
        tint(255,230,255,.74*sun*gauss((edge-.073)/.008));
        alpha += .26*lens;
        if(edge<0){
            tint(88,17,119,1-exp(47*edge));
            alpha=.92*exp(32*edge)*clamp(22*(1.03-r));
        }
        const k=4*(j*size+i);
        rgba[k]=Math.round(red);rgba[k+1]=Math.round(green);rgba[k+2]=Math.round(blue);
        rgba[k+3]=Math.round(255*clamp(alpha));
    }
    return rgba;
}
