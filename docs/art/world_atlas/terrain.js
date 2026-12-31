'use strict';
const hasRelief=s=>s.wide&&(s.mode==='field'||s.mode==='party')&&loc(s.n)>=0;
// 横向范围与坡脚位置来自全幅布局。在同侧叠接地势可形成长墙、转角与围合的战斗空地。
// N 上沿、S 下沿、I 独立障碍。末尾是地域内独立素材编号和局部坡脚高差。
function wall(type,l,r,top,bot,k,d=0){
 return {type,l,right:r,top,bot,x:(l+r)/2,r:(r-l)/2,y:(top+bot)/2,k,d}
}
const N=(l,r,y,k,d=0)=>wall('N',l,r,158,y,k,d);
const S=(l,r,y,k,d=0)=>wall('S',l,r,y,884,k,d);
const I=(l,r,t,b,k,d=0)=>wall('I',l,r,t,b,k,d);
function layout(name,note,arena,relief,main,alt){
 return {name,note,arena,relief,main,alt,mid:(arena[0]+arena[1])/2,fightY:(arena[2]+arena[3])/2}
}
const regions={
 2:layout('倒木分岔','倒木两侧都能通行。上路在岩墙前急转向下，与下路汇合，再沿长岩台下缘展开。',
  [1700,2240,535,766],
  [I(653,1178,413,629,23,-9),N(1040,1610,291,7),N(1375,1678,664,20),N(1631,2322,499,25,-14)],
  [[371,545],[742,350],[1130,356],[1422,723],[1585,723],[1940,646],[2200,610],[2388,545]],
  [[380,545],[739,704],[1150,690],[1450,723],[1585,723],[1940,646],[2200,610],[2388,545]]),
 3:layout('折角岩台','贴着左下苔岩进入，绕过盘藤后穿过宽地，再向上绕开林边树桩。',
  [1140,1680,460,746],
  [S(304,634,598,2,4),N(826,1120,661,11),N(1063,1510,431,24,-12),S(1786,1950,420,19)],
  [[400,500],[594,476],[873,719],[1065,719],[1370,605],[1510,557],[1800,352],[1950,352],[2320,532]]),
 4:layout('密林隘口','从两道苔石之间直入，穿过林间的中庭，再从右侧密林下方绕出。',
  [1060,1600,316,550],
  [N(377,980,402,4,12),S(322,793,551,26),S(721,1050,565,22,-11),S(1310,1670,581,21),N(1290,2116,300,6),N(1815,2160,670,1)],
  [[480,479],[920,470],[1300,432],[1620,463],[1860,723],[2100,723],[2380,535]]),
 7:layout('斜碑回廊','沿残墙的背面低走，再贴斜坡从右上方进入宽阔的墓坪。',
  [1650,2210,308,621],
  [N(480,945,613,19,-38),S(480,1050,746,7),N(825,1240,506,22,-56),S(1000,1640,568,5,-106),S(1568,2280,665,6,25)],
  [[299,513],[530,699],[808,675],[967,610],[1210,490],[1440,373],[1600,374],[1870,463],[2250,513]]),
 8:layout('双墙内庭','入口的下墙把路抬高，依次穿过内庭、下沉的墙缝和偏上的窄口。',
  [526,1090,309,570],
  [S(365,1120,595,26,-12),N(1150,1710,605,1,17),S(1270,1715,749,25),S(1900,2280,503,20,-36),N(1950,2260,347,21)],
  [[450,453],[800,436],[1030,504],[1230,671],[1650,691],[1935,434],[2170,395],[2380,520]]),
 9:layout('双台岔口','两座石台把通路分成两段。可以两次选路，也可以穿过中间的平台直接换边。',
  [1000,1550,380,680],
  [I(533,924,423,634,2,20),N(910,1540,361,4),S(991,1630,695,8),I(1644,2190,441,641,23,-17)],
  [[330,520],[587,692],[813,716],[1085,529],[1440,532],[1710,372],[2100,358],[2370,520]],
  [[327,520],[590,349],[824,379],[1100,529],[1440,532],[1710,715],[2050,696],[2380,520]]),
 10:layout('深切冰舌','先在冰湾上方会合。巨型冰舌一直压到下沿，沿底部弧线绕行后顺着冰架回升。',
  [462,1022,311,608],
  [S(368,1090,650,6,19),N(1140,1738,641,22,28),N(1650,2020,547,20,-74),N(1918,2280,428,21,-28),S(1960,2310,696,5,-50)],
  [[480,455],[943,484],[1200,697],[1635,721],[1840,638],[2090,553],[2270,510]]),
 11:layout('层冰双门','第一道冰门偏上，第二道冰门偏下，越过两门后下沿收拢成冰湾。',
  [1632,2220,336,647],
  [N(380,890,397,3,-21),S(365,984,538,26,-31),N(1182,1580,602,19),S(1170,1530,736,2),S(1590,2320,676,7,18),N(1560,2140,316,25)],
  [[514,478],[846,430],[1197,665],[1530,659],[1730,509],[1960,492],[2320,547]]),
 12:layout('冰洲环线','积雪和冰架先围出入口，穿过冰峡中的会战区，再沿长冰洲任一侧抵达出口。',
  [871,1450,352,644],
  [S(370,862,474,1,-36),N(845,1450,335,4),S(807,1540,665,8,8),I(1510,2192,424,629,24,31)],
  [[542,398],[788,365],[1080,492],[1300,497],[1600,681],[2130,717],[2405,540]],
  [[542,398],[788,365],[1080,492],[1300,497],[1610,342],[2110,375],[2395,540]]),
 13:layout('三折火脊','入场先在火山台地展开。三道岩脊交错探出，沿上、下、上三次折转。',
  [433,973,378,686],
  [N(370,985,370,3),S(425,975,697,25),S(1012,1280,454,19),N(1460,1769,609,20),S(1958,2252,476,1,-12)],
  [[870,530],[1035,370],[1240,380],[1490,688],[1710,681],[1980,398],[2205,389],[2390,536]]),
 14:layout('柱林环岛','长岩台横贯中段，上沿窄，下沿更宽。绕行后从两岸黑岩之间进入开阔地。',
  [1690,2245,438,716],
  [N(370,798,425,4,16),S(402,814,641,2),I(876,1622,425,620,24,-21),N(1670,2310,408,26,-23),S(1710,2320,730,6)],
  [[510,533],[735,508],[957,371],[1550,350],[1770,554],[2050,577],[2300,519]],
  [[510,533],[736,545],[950,713],[1480,688],[1830,577],[2050,577],[2300,519]]),
 15:layout('冷岩双湾','两片冷凝的岩台从上沿伸出，第一湾较浅，第二湾逼近下沿。中间的冷岩湾留给四人会战。',
  [980,1520,309,587],
  [N(474,956,567,22,-32),S(426,901,737,7),S(958,1535,613,5),N(1612,2088,671,21),N(1980,2298,533,23,-36)],
  [[288,520],[527,675],[874,632],[1110,463],[1410,459],[1664,724],[2037,724],[2306,585]]),
 16:layout('断角风口','沿断角上行后遇到风蚀岩岛，迎风侧路窄，背风侧较宽。两路汇到骨丘下方。',
  [1648,2220,422,719],
  [S(413,814,467,19,-37),I(993,1570,414,602,2,16),N(1629,2320,397,25,20),S(1670,2270,746,8)],
  [[552,399],[753,354],[1070,678],[1450,696],[1840,579],[2260,550]],
  [[552,399],[753,354],[1100,351],[1460,362],[1780,575],[2260,550]]),
 17:layout('长肋栈道','前半段在两道骨墙间行进，随后沿岩壁下方低走，穿过末端两骨之间的高口。',
  [466,1010,403,696],
  [N(375,1006,379,4,-9),S(430,1040,714,7),N(1045,1775,614,22,-23),S(1130,1660,753,6),S(1932,2310,490,21,14),N(1945,2260,366,1,-12)],
  [[470,552],[912,552],[1150,699],[1580,679],[1710,648],[1970,418],[2210,427],[2395,536]]),
 18:layout('盘脊沙谷','龙脊从下沿拱起两次，头顶的挑岩挡住直线。穿过鞍部后从上坡转进谷地。',
  [1680,2230,315,632],
  [S(411,797,481,3,-24),N(955,1115,588,20),S(819,1204,745,24),S(1271,1645,458,26,17),S(1560,2310,668,5,-16)],
  [[522,404],[743,385],[993,664],[1054,670],[1304,361],[1557,396],[1869,469],[2250,533]]),
 19:layout('错断石阶','从左侧狭缝绕进平台，后半段两块向内斜切的浮岩组成斜道，越走越高。',
  [809,1360,358,677],
  [N(465,783,618,19),S(843,1390,704,6),N(855,1350,348,8),N(1410,2020,530,21,-117),S(1544,2230,620,4,-120)],
  [[310,519],[522,697],[710,689],[1025,514],[1280,532],[1450,679],[1630,633],[1900,519],[2130,411],[2398,519]]),
 20:layout('悬塔外环','从塔前的孤岩上侧绕向下沿，或贴着崖边直走。狭长的塔墙尽头接一片开阔平台。',
  [1655,2255,311,588],
  [I(492,986,448,642,2,-20),N(1125,1618,629,22,-32),S(1642,2315,611,26,17),N(1620,2090,293,7)],
  [[312,529],[563,382],[903,357],[1196,699],[1465,677],[1560,639],[1778,457],[2160,451],[2400,529]],
  [[320,529],[550,719],[953,689],[1178,702],[1465,677],[1560,639],[1778,457],[2160,451],[2400,529]]),
 5:layout('锁链回环','穿过黑岩下的低廊，沿中庭向上走。横卧的黑岩把出口前的最后一段路一分为二。',
  [956,1500,332,603],
  [N(462,809,633,1,18),S(922,1530,633,5,-10),N(944,1520,320,25),I(1630,2180,439,628,23,-36),S(2220,2340,630,20)],
  [[309,525],[529,693],[739,711],[1053,464],[1433,465],[1728,382],[2100,340],[2362,526]],
  [[309,525],[529,693],[739,711],[1053,464],[1433,465],[1700,713],[2090,675],[2290,534]])
};
// 画面留白用于生成路肩。青框限定四人都可以站稳的实际集合区。
const gatherings={
 2:[1723,2263,525,761],
 3:[1145,1685,454,686],
 4:[1060,1600,316,550],
 5:[1031,1571,354,593],
 7:[1660,2200,325,602],
 8:[536,1076,323,557],
 9:[1005,1545,390,670],
 10:[472,1012,329,596],
 11:[1656,2196,349,637],
 12:[890,1430,362,629],
 13:[433,973,401,659],
 14:[1697,2237,452,698],
 15:[980,1520,338,577],
 16:[1664,2204,434,704],
 17:[468,1008,429,677],
 18:[1685,2225,340,611],
 19:[814,1354,387,667],
 20:[1685,2225,324,578]
};
for(const [id,points] of Object.entries(gatherings)){
 const z=regions[id],[l,r,t,b]=points;
 z.clearing=z.arena;z.arena=points;z.mid=(l+r)/2;z.fightY=(t+b)/2
}
const formations=n=>regions[n].relief;
// 两道边墙确定可行走的纵向范围，圆角由距端头的距离计算。独立障碍将道路分成两条。
function edgeHeight(o,x){
 const t=clamp((x-o.x)/o.r,-1,1),radius=Math.min(66,o.r*.48);
 const u=clamp((Math.abs(x-o.x)-o.r+radius)/radius,0,1);
 const bevel=radius*(1-Math.sqrt(1-u*u));
 return [o.top+t*o.d+bevel,o.bot+t*o.d-bevel]
}
function turf(x,n){
 const t=clamp((Math.min(x,2700-x)-270)/150,0,1),y=roadY(n);
 return [y-30+(295-y+30)*t,y+30+(779-y-30)*t]
}
function naturalLimits(x,n){
 let [lo,hi]=turf(x,n);
 for(const o of formations(n)){
  if(o.type==='I'||x<o.l||x>o.right)continue;
  const [a,b]=edgeHeight(o,x);
  if(o.type==='N')lo=Math.max(lo,b);else hi=Math.min(hi,a)
 }
 return [lo,hi]
}
// 让路肩随路线收拢。弯道提前留出转身余量，四人会战区和分岔上下两条路同时保留。
const rimCache=new Map();
function rims(n){
 if(rimCache.has(n))return rimCache.get(n);
 const {clearing:[l,r,t,b],alt}=regions[n],a=[];
 for(let x=0;x<=2700;x++){
  let top=999,bot=0;
  const bend=55+17*Math.sin(x/157+n);
  for(const u of [x-bend,x,x+bend]){
   const y=guideY(n,u),z=alt?guideY(n,u,true):y;
   top=Math.min(top,y,z);bot=Math.max(bot,y,z)
  }
  const pad=n<=4?40:0;
  const spread=clamp(1-Math.max(l-x-pad,x-r-pad,0)/130,0,1);
  const high=top-70-10*Math.sin(x/87+n),low=bot+75+12*Math.cos(x/150-n);
  a.push([high+Math.min(0,t-4-pad*.55-high)*spread,low+Math.max(0,b+4+pad*.55-low)*spread])
 }
 rimCache.set(n,a);return a
}
function terrainLimits(x,n){
 const [a,b]=naturalLimits(x,n),[c,d]=rims(n)[clamp(Math.round(x),0,2700)];
 return [Math.max(a,c),Math.min(b,d)]
}
function islandAt(o,x){return edgeHeight(o,x)}
function landSpans(x,n){
 const [lo,hi]=terrainLimits(x,n);
 for(const o of formations(n)){
  if(o.type==='I'&&Math.abs(x-o.x)<o.r){
   const [top,bottom]=islandAt(o,x);
   return [[lo,top],[bottom,hi]]
  }
 }
 return [[lo,hi]]
}
function guideY(n,x,alt=false){
 const l=regions[n],points=(alt&&l.alt)||l.main;
 let left=290,y=roadY(n);
 for(let i=0;i<=points.length;i++){
  const [right,z]=points[i]||[2410,roadY(n)];
  if(x<=right){
   const t=clamp((x-left)/(right-left),0,1);
   return y+(z-y)*t*t*(3-2*t)
  }
  left=right;y=z
 }
 return roadY(n)
}

// 每个障碍绑定一张独立透明图。逻辑碰撞与取景方式不随画质变化。
const terrainGroups=['grove','tomb','ice','basalt','dune','rift'];
const spriteId=(n,k)=>terrainGroups[loc(n)]+'-'+num(k);
const spritePath=(n,k)=>'parts/'+terrainGroups[loc(n)]+'/'+spriteId(n,k)+'.png';
const spriteSize={"basalt-01":[442,434],"basalt-02":[449,290],"basalt-03":[570,330],"basalt-04":[544,315],"basalt-05":[566,314],"basalt-06":[553,126],"basalt-07":[529,123],"basalt-19":[155,295],"basalt-20":[208,296],"basalt-21":[237,281],"basalt-22":[287,261],"basalt-23":[303,208],"basalt-24":[289,135],"basalt-25":[301,172],"basalt-26":[308,186],"dune-01":[443,419],"dune-02":[460,282],"dune-03":[548,317],"dune-04":[589,282],"dune-05":[559,311],"dune-06":[547,125],"dune-07":[562,130],"dune-08":[552,119],"dune-19":[199,273],"dune-20":[161,305],"dune-21":[217,253],"dune-22":[294,221],"dune-24":[298,191],"dune-25":[306,166],"dune-26":[304,212],"grove-01":[432,420],"grove-02":[451,282],"grove-04":[551,324],"grove-06":[554,159],"grove-07":[538,161],"grove-11":[448,392],"grove-19":[218,291],"grove-20":[239,293],"grove-21":[289,265],"grove-22":[285,234],"grove-23":[302,199],"grove-24":[292,200],"grove-25":[294,205],"grove-26":[302,177],"ice-01":[430,411],"ice-02":[452,282],"ice-03":[548,320],"ice-04":[550,341],"ice-05":[562,336],"ice-06":[553,118],"ice-07":[556,127],"ice-08":[560,123],"ice-19":[207,256],"ice-20":[206,281],"ice-21":[268,238],"ice-22":[265,258],"ice-24":[290,128],"ice-25":[301,157],"ice-26":[306,235],"rift-01":[447,425],"rift-02":[458,286],"rift-04":[550,315],"rift-05":[546,309],"rift-06":[530,118],"rift-07":[545,109],"rift-08":[535,115],"rift-19":[209,312],"rift-20":[134,300],"rift-21":[300,246],"rift-22":[229,271],"rift-23":[297,165],"rift-25":[296,174],"rift-26":[305,184],"tomb-01":[437,411],"tomb-02":[457,279],"tomb-04":[567,340],"tomb-05":[540,296],"tomb-06":[547,130],"tomb-07":[554,159],"tomb-08":[557,126],"tomb-19":[205,288],"tomb-20":[203,292],"tomb-21":[211,280],"tomb-22":[247,252],"tomb-23":[306,170],"tomb-25":[299,135],"tomb-26":[301,145]};
const reliefCache=new Map();
function reliefPieces(n){
 if(!reliefCache.has(n)){
  const parts=formations(n).map((o,i)=>{
   const {type,x,r,top,bot,k,d}=o,key=spriteId(n,k);
   const [pw,ph]=spriteSize[key],island=type==='I',north=type==='N';
   // 以脚下轮廓为准，只用一个缩放因子。陡坡由附着的坡脚接续，不斜切原稿。
   const hMax=island?bot-top+6:north?bot-40:978-top;
   const wMax=r*(island?2.02:ph>pw?2.24:2.04);
   const scale=Math.min(hMax/ph,wMax/pw),w=pw*scale,h=ph*scale;
   const shift=island?(r-w*.5)*(.41*(k%2===0?1:-1)):0;
   const foot=island?(bot+top+h)/2:north?bot+2:top+h-4;
   return {key,src:spritePath(n,k),slot:i+1,x:x+shift,foot,w,h,tilt:0,o}
  });
  reliefCache.set(n,parts.sort((a,b)=>a.foot-b.foot))
 }
 return reliefCache.get(n)
}
// 每区依次指定两处上侧洞窟和两处下侧地穴。行进方向、镜头和画质不改变出生点。
const mouths={
 2:[510,1186,1000,2125],
 3:[416,1860,1330,2210],
 4:[1364,2260,1180,1920],
 5:[911,2012,536,1670],
 7:[1370,2095,692,1740],
 8:[761,1830,1196,2286],
 9:[694,2060,413,1760],
 10:[553,1890,1199,1641],
 11:[528,2050,1074,2254],
 12:[608,1675,1045,2105],
 13:[1186,2184,802,1620],
 14:[1354,2054,913,1542],
 15:[692,1417,966,1926],
 16:[496,1460,1062,2040],
 17:[720,1645,1118,1805],
 18:[691,1620,1018,2002],
 19:[1136,2210,580,1536],
 20:[610,1910,921,1462]
};
const denCache=new Map();
function spawnSites(n){
 if(denCache.has(n))return denCache.get(n);
 const points=mouths[n],list=[0,2,1,3].map((i,j)=>{
  const x=points[i],north=i<2;
  const ground=landSpans(x,n),edge=north?ground[0][0]:ground.at(-1)[1],sign=north?1:-1;
  const all=spans(x,n),[lo,hi]=north?all[0]:all.at(-1);
  const k=27+(i^((bearing(n)+(north?1:0))%2));
  const inlet=north?Math.min(lo+10,hi):Math.max(hi-10,lo);
  const end=clamp((north?lo:hi)+sign*Math.min((hi-lo)*.63,133),lo+26,hi-26);
  const width=(north?212:204)+((j*17+n*5)%40)-22;
  return {x,k,north,idx:j+1,edge,inlet,end,width,src:spritePath(n,k)}
 });
 denCache.set(n,list);return list
}
function denBox(site,img){
 const {edge,north,x,width}=site,ratio=img.width/img.height;
 const h=Math.min(north?180:Math.min(165,954-edge),width/ratio);
 const y=north?edge+6-h:edge-8;
 return {x,y,w:h*ratio,h,mouth:y+h*(north?.666:.56)}
}
function spawnLabel(g,n,compact){
 g.save();g.textAlign='center';g.textBaseline='middle';
 for(const {x,edge,north,idx} of spawnSites(n)){
  const y=edge+(north?-1:1)*(compact?64:76),r=compact?33:18;
  ellipse(g,x,y,r,r,'#481b19ed');g.lineWidth=compact?6:3;g.strokeStyle='#ffad62';g.stroke();
  g.fillStyle='#fff1ca';g.font='bold '+(compact?45:23)+'px Arial';g.fillText(idx,x,y+1);
  const s=north?1:-1;
  g.beginPath();g.moveTo(x-r*.4,y+s*r*1.23);g.lineTo(x,y+s*r*1.68);g.lineTo(x+r*.4,y+s*r*1.23);g.stroke()
 }
 g.restore()
}
// 一次绘制整张地图的静态地形层。人物、阴影预警与出怪动作按帧单独处理。
const groundLayers=new WeakMap();
const earthInks=[
 ['#4d5915','#343918'],['#58495c','#302538'],['#6d8bc6','#304783'],
 ['#543034','#25182c'],['#ba5829','#843922'],['#272558','#141129']
];
function stain(g,x,y,w,h,ink,strength){
 g.save();g.translate(x,y);g.scale(w,h);
 const fill=g.createRadialGradient(0,0,.08,0,0,1);
 fill.addColorStop(0,ink);fill.addColorStop(.55,ink+'b2');fill.addColorStop(1,ink+'00');
 g.fillStyle=fill;g.globalAlpha=strength;g.fillRect(-1,-1,2,2);g.restore()
}
function paintGround(g,a,n,trace){
 let owner;
 const [soil,shade]=earthInks[loc(n)],parts=reliefPieces(n),sites=spawnSites(n);
 g.imageSmoothingQuality='high';
 function sprite(image,x,foot,w,flip=false,opacity=1){
  const h=w*image.height/image.width;
  if(trace)trace(image,x,foot,w,h,flip,owner);
  g.save();g.globalAlpha=opacity;g.translate(x,foot);if(flip)g.scale(-1,1);
  g.drawImage(image,-w/2,-h,w,h);g.restore()
 }
 function bank(i,x,foot,w,flip=false,alpha=1){
  const img=a.bank[31+(i%4)],h=w*img.height/img.width;
  stain(g,x,foot-h*.21,w*.57,h*.32,shade,.35*alpha);
  sprite(img,x,foot,w,flip,alpha)
 }
 // 沿新的道路边缘补出岩岸，错开上下两边和洞口。只在边缘留出阴影。
 for(const north of [false,true]){
  owner=north?'N':'S';
  const side=north?0:1,dir=north?-1:1;
  for(let x=328;x<2390;x+=35){
   const b=terrainLimits(x,n)[side],d=north?b-277:795-b;
   if(d<10)continue;
   stain(g,x,b+dir*50,103,96,soil,.065)
  }
  let last=175;
  for(let x=397+(n*23+side*119)%124;x<=2320;x+=43){
   if(x-last<315)continue;
   const b=terrainLimits(x,n)[side],d=north?b-282:787-b;
   if(d<48||parts.some(p=>p.o.type===(north?'N':'S')&&Math.abs(x-p.x)<p.w*.47+55))continue;
   const near=sites.find(p=>p.north===north&&Math.abs(p.x-x)<140);
   const key=(n+side+Math.floor(x/182))%4,w=Math.min(435,294+d*.8);
   const h=w*a.bank[key+31].height/a.bank[key+31].width;
   const edge=north?Math.min(...[-95,0,95].map(dx=>terrainLimits(x+dx,n)[0])):Math.max(...[-95,0,95].map(dx=>terrainLimits(x+dx,n)[1]));
   bank(key,x,(north?edge-3:edge+h+5)+(near?dir*31:0),w,x%2===1);
   last=x
  }
 }
 for(const p of parts){
  const {w,h,foot,x,key,o,slot}=p;
  owner=o.type;
  const island=o.type==='I',north=o.type==='N',south=o.type==='S';
  const back=foot-h,j=n+slot*3,sign=j%2?1:-1;
  const anchor=island?o.y:north?o.bot:o.top;
  // 地物底部同当地地表的暖冷色相接，浅色受光面和暗部接触影分开。
  stain(g,o.x,anchor+(north?-40:south?50:10),o.r*1.23,Math.min(h*.66,118),soil,.22);
  if(!island){
   const diff=north?back-197:875-foot;
   if(diff>54){
    const size=Math.min(486,Math.max(w*.89,336));
    bank(j,x-sign*w*.16,north?back+96:foot+Math.min(diff+38,134),size,sign>0)
   }
  }
  if(island&&w<1.85*o.r){
   const dir=o.x>=x?1:-1,delta=o.r-w*.5;
   const size=Math.max(217,delta*1.8+w*.28);
   bank(j,o.x+dir*(o.r-size*.43),foot-9,size,dir<0)
  }
  const base=foot-Math.min(54,h*.155);
  stain(g,x+w*.067,base+12,w*.565,Math.min(84,h*.31),shade,.32);
  stain(g,x,base,w*.49,Math.min(64,h*.21),shade,.52);
  g.save();g.shadowColor=shade+'9c';g.shadowOffsetX=5;g.shadowOffsetY=5;g.shadowBlur=9;
  sprite(a.land[key],x,foot,w);g.restore();
  // 用紧贴岩体的同地域坡脚打断切边，不让碎物单独散在路上。
  if(h>207&&w>200&&(!south||foot<907)&&(!island||w>o.r*1.78)){
   const size=Math.min(233,w*(island?.38:.48));
   const bx=x+sign*w*.286;
   if(!sites.some(d=>Math.abs(d.x-bx)<96&&Math.abs(d.edge-foot)<112)){
    bank(j+1,bx,foot+Math.min(10,h*.05),size,sign<0,.98)
   }
  }
 }
 for(const site of sites){
  owner=site.north?'N':'S';
  const img=a.bank[site.k],{x,y,w,h}=denBox(site,img);
  stain(g,x,y+h*.69,w*.65,h*.53,soil,.46);
  stain(g,x+5,y+h*.79,w*.54,h*.32,shade,.58);
  sprite(img,x,y+h,w,bearing(n)===1)
 }
}
function drawRelief(g,a,n,cam=0,width=2700){
 if(!groundLayers.has(a)){
  const c=document.createElement('canvas');c.width=2700;c.height=960;
  paintGround(c.getContext('2d'),a,n);groundLayers.set(a,c)
 }
 const from=Math.max(0,Math.floor(cam)),to=Math.min(2700,Math.ceil(cam+width));
 g.drawImage(groundLayers.get(a),from,0,to-from,960,from,0,to-from,960)
}
function routeStroke(g,n,color,weight,dash=[],alt=false){
 g.save();g.beginPath();
 for(let x=0;x<=2700;x+=5)g.lineTo(x,detourY(n,x,alt));
 g.lineWidth=weight;g.strokeStyle=color;g.setLineDash(dash);g.stroke();g.restore()
}
function drawArena(g,n){
 const [l,r,top,bot]=regions[n].arena;
 g.save();g.fillStyle='#27a89935';g.strokeStyle='#a3ffe2';g.lineWidth=6;
 g.beginPath();g.roundRect(l,top,r-l,bot-top,20);g.fill();g.stroke();g.restore()
}
function mapRoutes(g,n,alt=false){
 drawArena(g,n);
 if(regions[n].alt){
  routeStroke(g,n,'#29172bb0',14,[],!alt);
  routeStroke(g,n,'#ffbe65',7,[18,10],!alt)
 }
 routeStroke(g,n,'#142423b5',13,[],alt);routeStroke(g,n,'#fffbe6',6,[],alt);spawnLabel(g,n,true)
}

function teamSlots(s,cx,lineY){
 const desired=[[1,-117,-68],[2,-104,97],[3,126,84]];
 if(!hasRelief(s))return desired.map(([i,u,v])=>[i,cx+u,lineY+v]);
 const [start,end,top,bot]=regions[s.n].arena;
 const lane={...s};matchBranch(lane);
 const spread=clamp((Math.min(cx-start,end-cx)-116)/142,0,1);
 const a=1-spread*spread*(3-2*spread);
 const center=clamp(s.y,top+79,bot-101);
 const entry=s.x<245,exit=s.x>2425;
 const line=[0,-212,-107,117];
 if(entry||exit){
  const space=entry?s.x-65:2635-s.x;
  const sign=entry?1:-1;
  let offsets=space>=180?[-180,-90,104]:space>=90?[-90,110,212]:[105,210,314];
  return offsets.map((dx,j)=>{
   const px=clamp(s.x+sign*dx,65,2635);
   return [j+1,px,laneY(lane,px)]
  })
 }
 return desired.map(([i,u,v])=>{
  const ease=i===1?1-Math.pow(1-a,3):a;
  const px=clamp(cx+u+(line[i]-u)*ease,65,2635);
  const route=laneY(lane,px),[lo,hi]=intervalAt(px,s.n,route),py=center+v;
  const target=route+(i===2?17:-13);
  return [i,px,clamp(py+(target-py)*a,lo+7,hi-7)]
 })
}
// 洞内和行走区之间先沿洞口法向出场。穿越分流时保持在入口所在的分支。
function emergeAt(site,u){
 const f=clamp(u,0,1);
 return {x:site.x,y:site.inlet+(site.end-site.inlet)*f*f*(3-2*f)}
}
function approach(n,site,tx,ty,u){
 const x=site.x;
 const [lo,hi]=intervalAt(x,n,site.end);
 let alt=false;
 if(regions[n].alt){
  const matches=(a)=>{const y=detourY(n,x,a);return y>=lo&&y<=hi};
  alt=!matches(false)||matches(true)&&Math.abs(detourY(n,tx,true)-ty)<Math.abs(detourY(n,tx)-ty)
 }
 const from=detourY(n,x,alt),to=detourY(n,tx,alt);
 const [a,b]=intervalAt(tx,n,to),finish=clamp(ty,a+15,b-15);
 const start=Math.abs(site.end-from),dist=Math.abs(tx-x),end=Math.abs(to-finish);
 let left=(start+dist+end)*clamp(u,0,1);
 if(left<start)return [x,site.end+(from-site.end)*left/start];
 left-=start;
 if(left<dist){const px=x+Math.sign(tx-x)*left;return [px,detourY(n,px,alt)]}
 return [tx,to+Math.sign(finish-to)*Math.min(end,left-dist)]
}
function planWave(n,top,tx,ty){
 const sites=spawnSites(n).filter(p=>p.north===top);
 const site=sites.sort((a,b)=>Math.abs(a.x-tx)-Math.abs(b.x-tx))[0];
 return {site,tx,ty}
}
function wavePosition(n,wave,u){
 if(u<.32){const p=emergeAt(wave.site,u/.32);return [p.x,p.y]}
 return approach(n,wave.site,wave.tx,wave.ty,(u-.32)/.68)
}
const oreCache=new Map();
function oreSlots(n){
 if(oreCache.has(n))return oreCache.get(n);
 const spots=[],used=[];
 for(const [x,y] of [[490,414],[985,726],[1680,422],[2190,731]]){
  let best,cost=Infinity;
  for(let u=440;u<=2260;u+=10)for(const v of [330,370,414,465,515,575,620,680,730,760]){
   if(used.some(p=>Math.abs(p-u)<148))continue;
   if(spawnSites(n).some(p=>Math.abs(u-p.x)<103&&Math.abs(v-p.edge)<90))continue;
   if(!spans(u,n).some(([a,b])=>v>=a+12&&v<=b-12))continue;
   if(Math.abs(v-detourY(n,u))<68||Math.abs(v-detourY(n,u,true))<68)continue;
   const c=Math.abs(u-x)+Math.abs(v-y)*.46+(u>=regions[n].arena[0]&&u<=regions[n].arena[1]?200:0);
   if(c<cost){best=[u,v];cost=c}
  }
  if(best){used.push(best[0]);spots.push([best[0]/2700,best[1]])}
 }
 oreCache.set(n,spots);return spots
}
