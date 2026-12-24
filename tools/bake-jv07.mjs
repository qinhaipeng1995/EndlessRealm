// Rebuild JV07 clothing plates from the approved original R1 concept sheets.
// Run from project root, or supply docs/art/jv07 path when building an isolated copy.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const dir = process.argv[2] || 'docs/art/jv07';
const sources = [1,2].map(n=>'data:image/png;base64,'+readFileSync(dir+'/r1_0'+n+'.png').toString('base64'));
const browser = await chromium.launch({channel:'msedge',headless:true});
try {
const page = await browser.newPage();
const sheets = await page.evaluate(async src=>{
const images=await Promise.all(src.map(async url=>{const a=new Image();a.src=url;await a.decode();return a}));
if(images[0].width!==1254 || images[1].width!==1774)throw Error('Wrong design revision');
const plate=document.createElement('canvas');
const d=192;
plate.width=plate.height=d*9;
const g=plate.getContext('2d');
g.imageSmoothingQuality='high';
function cell(i,j){
 g.setTransform(d/100,0,0,d/100,i*d,j*d);
 g.lineCap=g.lineJoin='round';
}
function uv(set,coords,x=2,y=2,w=96,h=96,angle=0) {
 const a=coords.split(' ').map(Number);
 const u=a.filter((_,i)=>!(i%2)), v=a.filter((_,i)=>i%2);
 const left=Math.min(...u),top=Math.min(...v),width=Math.max(...u)-left,height=Math.max(...v)-top;
 g.save();g.translate(x+w/2,y+h/2);g.rotate(angle);g.scale(w/width,h/height);
 g.translate(-left-width/2,-top-height/2);
 g.beginPath();for(let k=0;k<u.length;k++)g.lineTo(u[k],v[k]);g.closePath();g.clip();
 g.drawImage(images[+!!set],0,0);g.restore();
}
// Tunics include their sewn waist and edging. Trousers and wearable jewellery are separate.
const coats=[
['173 295 237 297 252 345 251 389 289 455 274 474 235 411 200 503 112 478 156 420 176 395',
'546 279 625 281 650 320 643 386 685 476 650 496 622 450 611 472 590 451 576 505 531 469 480 462 532 394 537 360',
'995 300 1078 300 1080 389 1150 480 1106 497 1066 423 1025 455 1010 446 993 498 937 477 1004 388',
'180 865 254 865 276 906 256 912 262 953 323 1084 285 1108 196 1109 132 1090 101 1070 190 955 198 914 145 904',
'519 848 635 847 615 869 645 896 622 900 623 943 695 1084 650 1079 616 1108 579 1048 545 1095 474 1080 559 944 571 900 523 901',
'950 857 1049 857 1075 903 1046 899 1059 950 1086 1025 1062 1036 1032 978 1022 1047 930 1023 980 945 989 899 950 900'],
['135 207 188 210 199 274 228 339 212 358 181 300 155 364 96 343 133 288 146 251 141 232 101 238 110 221',
'397 200 463 201 484 224 476 272 504 336 489 350 471 303 459 341 449 305 429 353 362 332 399 273 397 242 414 230',
'725 222 781 223 782 279 825 348 794 361 771 322 759 351 751 317 728 360 679 346 712 311 729 277',
'1008 225 1066 225 1080 254 1066 254 1070 284 1116 382 1089 395 1083 384 1040 386 1029 398 951 380 1020 286 1026 257 991 255',
'1251 217 1294 216 1314 227 1334 216 1346 217 1334 238 1351 251 1337 253 1344 295 1377 387 1328 399 1305 373 1290 393 1228 387 1286 296 1296 256 1262 252 1277 239',
'1548 225 1622 226 1635 252 1621 254 1624 292 1644 344 1626 350 1611 305 1598 356 1534 342 1555 298 1574 257 1539 250'],
['133 612 185 616 196 681 230 751 212 769 181 713 149 771 94 753 144 690 141 640 94 648 108 623',
'403 610 464 610 480 629 475 687 507 750 488 767 477 728 463 761 440 727 424 769 359 749 398 691 397 655 412 639',
'719 632 780 633 784 692 825 757 792 771 774 740 759 770 751 734 724 771 679 757 727 688',
'1006 635 1060 637 1086 665 1068 668 1069 696 1122 794 1087 813 1069 795 1038 795 1031 805 949 791 1017 694 1024 670 989 665',
'1248 620 1290 620 1316 632 1338 618 1353 616 1337 643 1352 655 1336 662 1340 695 1388 791 1347 795 1329 805 1306 772 1283 793 1232 791 1287 695 1293 664 1259 657 1273 643',
'1549 635 1618 634 1638 662 1621 665 1626 705 1649 757 1628 761 1611 732 1596 767 1529 752 1548 710 1577 668 1536 663']];
const hat=['126 782 157 764 128 734 154 735 125 701 153 704 180 719 194 717 241 717 258 731 206 750 176 776',
'975 163 1008 140 1006 112 1017 104 1019 116 1042 118 1056 124 1071 127 1080 134 1048 145 1026 141',
'978 569 1000 548 980 547 998 542 988 516 1010 522 1034 521 1051 530 1081 539 1052 546 1034 558 1011 552'];
const hood=['949 864 916 852 891 830 893 807 920 755 898 703 946 730 1001 719 1045 730 1067 681 1076 710 1067 754 1085 809 1076 845 1051 858 1031 853 1058 839 1052 793 1031 770 1005 756 978 763 946 794 932 837 944 851',
'1545 230 1519 222 1503 204 1510 171 1543 135 1558 131 1559 112 1573 120 1590 125 1613 105 1617 138 1634 161 1643 201 1633 222 1610 229 1627 208 1624 180 1610 162 1584 150 1558 160 1533 189 1529 210',
'1541 638 1515 629 1503 611 1512 580 1548 547 1538 527 1579 532 1569 515 1593 525 1614 533 1634 569 1644 608 1634 627 1609 636 1628 607 1620 580 1590 557 1565 566 1538 593 1530 618'];
const crown=['526 787 500 775 492 746 513 756 505 711 540 749 530 714 539 684 578 740 591 746 601 736 616 748 643 711 649 682 662 718 648 753 676 734 664 764 685 755 659 784 638 774 615 772 600 784 582 772 557 771',
'1256 164 1243 146 1256 149 1250 124 1269 142 1257 123 1266 104 1273 129 1303 141 1312 126 1328 143 1342 121 1335 103 1349 128 1341 145 1357 127 1354 148 1361 144 1347 164 1324 154 1314 163 1300 153 1270 157',
'1257 573 1243 538 1268 546 1265 524 1299 544 1313 529 1328 545 1347 524 1344 541 1358 533 1350 555 1341 565 1323 559 1311 571 1297 558 1274 562'];
const shoulder=['437 322 469 261 493 246 527 248 551 270 555 308 533 325 500 322 463 315 440 335',
'329 238 344 199 365 183 391 177 411 198 414 227 401 242 356 232 329 246',
'325 649 346 604 374 586 394 586 409 608 410 639 394 649 352 640 329 656'];
const flare=['443 937 467 923 559 900 559 939 527 1004 471 1050 489 1013 478 978',
'1214 277 1243 267 1287 255 1286 292 1256 337 1225 357 1238 327',
'1210 688 1243 675 1286 659 1286 692 1252 747 1226 764 1239 730'];
const color=[
 ['#102654','#21489b','#638fee','#17bafc','#eafaff','#fff7e6'],
 ['#2c144b','#572476','#9a55cd','#b960ff','#ffe9ff','#ffda95'],
 ['#102f2a','#205336','#60a234','#0fcb89','#eeffda','#adce32']];
function paint(path,fill,line,width=2){
 const p=new Path2D(path);
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p)}
}
function grad(colors,y=0,z=100){
 const a=g.createLinearGradient(0,y,0,z);
 colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a;
}
const gold=['#fffadd','#ffc653','#a45524','#ffe692'];
for(let j=0;j<3;j++) {
 const [dark,mid,bright,gem,ice,cloth]=color[j], trim=grad(gold,12,89);
 function jewel(x,y,s) {
  g.save();g.translate(x,y);g.scale(s,s);g.translate(-50,-50);
  paint(j===1?'M50 5L63 36 93 50 63 64 50 95 36 64 6 50 36 36Z':'M50 4Q66 30 88 50Q67 68 50 96Q34 72 12 50Q33 30 50 4',trim,'#783b1f',3);
  paint('M50 16L76 50 50 83 24 50Z',grad([ice,gem,mid,dark],12,84),'#ffefad',4);
  paint('M50 18L55 45 73 50 48 54 36 70 25 50Z',gem);
  paint('M50 20L42 45 26 49Z M51 21L73 47 57 40Z',ice);
  g.restore();
 }
 for(let r=0;r<6;r++){cell(r,j);uv(j,coats[j][r])}
 cell(6,j);uv(j,hat[j]);cell(7,j);uv(j,hood[j]);cell(8,j);uv(j,crown[j]);
 cell(6,j+3);uv(j,shoulder[j]);cell(7,j+3);uv(j,flare[j]);
 cell(8,j+3);
 if(j===1)paint('M39 6C3 18 3 78 49 82Q81 82 92 50Q35 80 39 6Z',trim,'#8a4921');
 else for(let i=0;i<3;i++){g.save();g.translate(60,65);g.rotate(.55-i*.55);paint('M0 1Q-48 3 -60 -38Q-5 -38 0 1',grad([cloth,ice,j?mid:'#d1af98'],-38,4),'#bb793e');g.restore()}
 jewel(66,68,.6);
 for(let r=0;r<3;r++) {
  cell(r,j+3);
  const reach=r===1?30:r===0?19:12,edge=r===1?74:82;
  g.save();g.translate(0,50);g.scale(1,reach/25);
  paint('M11 -17 L'+edge+' -25 98 0 '+edge+' 25 11 17Z',grad([ice,bright,gem,mid,dark],-25,25),ice,3);
  paint('M13 0L98 0 '+edge+' 22 14 16Z',grad([mid,gem],0,22));
  paint('M13 -2 L66 -4 '+edge+' -24 78 -4 97 0 70 3 13 2Z',ice);
  g.restore();
  for(let sign of [1,-1]){
   g.save();g.translate(12,50);g.scale(.6,sign);
   paint(j===0?'M0 1Q-17 -23 12 -46Q2 -25 35 -17L10 -10Z':j===1?'M0 0L-12 -21 6 -46 11 -24 32 -30 13 -4Z':'M3 2Q-16 -23 26 -43Q22 -14 3 2Z',grad(['#ffe8ab',j===2?cloth:'#f1a72f','#864623'],-46,0),'#fff3a6',2.4);
   g.restore();
  }
  jewel(14,50,.32);
 }
 for(let r=3;r<6;r++){
  cell(r,3+j);
  paint('M2 47H48V53H2Z',trim,'#81451e',3);
  if(r===4) {
   paint('M15 50Q41 54 43 23L48 22Q52 53 15 57Q41 67 42 78L36 79Q34 63 15 60Z',trim,'#ffe7a2');
   for(let i=0;i<2;i++){g.save();g.translate(i?63:69,i?76:28);g.rotate(i?.28:-.31);
    paint('M-23 0L-9 -17 27 0 -7 17Z',grad([ice,gem,mid],-16,16),ice,2);
    paint('M-20 0L28 0 -8 14 -4 3Z',bright);g.restore()}
  }else{
   paint(r===3?'M16 50Q22 41 26 33Q49 -2 78 25Q40 3 39 50Q40 95 78 75Q49 102 26 67Q22 58 16 50Z':'M56 10A40 40 0 1 1 55.9 10Z',r===3?trim:null,trim,6);
   const core=g.createRadialGradient(66,39,0,57,50,29);
   [ice,gem,mid,dark].forEach((c,i)=>core.addColorStop(i/3,c));
   paint('M56 23A27 27 0 1 1 55.9 23Z',core,ice,2);
   paint('M63 28L66 37 76 39 67 42 65 49 61 42 53 39 61 36Z','#fff');
   if(r===5)paint('M26 86Q35 99 63 55Q93 10 84 9Q69 4 61 18',null,trim,6);
  }
  jewel(19,50,.35);
 }
 for(let r=0;r<2;r++){
  cell(r,j+6);
  paint(r?'M97 5Q57 3 30 31T4 94Q31 74 63 90L98 34Z':'M97 29Q63 -15 33 18T4 67Q26 22 61 43T97 29 M95 32Q54 52 40 60T15 97Q62 73 79 75Z',grad([bright,mid,dark,bright]),j===1?'#eda34e':'#fff3b8',1.6);
  if(j===1)paint('M13 37L38 23 52 31 78 22 M31 81L48 65 62 71 85 54',null,'#ffe9a2',2);
 }
 cell(2,j+6);
 paint('M24 8L88 25Q99 58 62 95L8 69Q12 29 24 8',grad([bright,mid,dark]),trim,6);
 paint('M11 54L75 76',null,trim,7);jewel(51,55,.49);
 cell(3,j+6);
 paint('M16 7L89 4Q101 68 80 86Q41 103 18 84Q-4 59 16 7',grad([dark,mid,j?bright:'#fffae7',dark]),'#573a32');
 paint('M16 80Q41 97 82 82',null,trim,6);
 cell(4,j+6);paint('M5 9Q51 17 95 6L80 84Q48 97 17 85Z',grad([mid,dark,'#784532','#9c6536','#432133']),trim,4);
 paint('M7 11Q53 30 91 11 M16 80Q54 94 81 80',null,trim,8);jewel(51,42,.56);
 cell(5,j+6);paint('M8 12Q50 28 92 9L86 84Q47 95 11 83Z',grad([bright,mid,dark]),trim,8);jewel(50,51,.55);
 cell(6,j+6);paint('M6 8Q31 46 50 53Q78 40 94 8',null,trim,7);jewel(50,61,.72);
 cell(7,j+6);paint('M50 14A36 36 0 1 1 49.9 14',null,trim,19);jewel(58,36,.7);
 cell(8,j+6);jewel(50,50,1);
}
return [[36,.66],[96,.77]].map(([size,q])=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size*9;
 const c=canvas.getContext('2d');c.imageSmoothingQuality='high';
 c.drawImage(plate,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/webp',q).split(',')[1];
});
},sources);
for(const [k,dir] of ['mini/assets','assets'].entries()){
 const data=Buffer.from(sheets[k],'base64');
 writeFileSync('client/'+dir+'/cloth_fit.webp',data);
 console.log(dir, data.length);
}
} finally {await browser.close()}
