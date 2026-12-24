// JV03 R1 审定原稿 → 10 × 3 法系分层图集。node tools/bake-casters.mjs [原画目录]
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = process.argv[2] || 'docs/art/jv03';
// 图、横向裁切、腰中线、底、比例，握点、出光点、冠、肩、腰、近远靴、领、戒、腕。
// 最后一组沿裙摆切出独立下肢，按位移驱动 12 步相。
const rows = [
    [
        [0,0,724,395,650,.603,[550,348,656,313,338,111,342,360,413,438,171,541,507,534,418,373,263,442,292,423],
            [0,525,185,510,236,493,253,518,272,539,289,551,314,552,336,548,371,541,400,529,422,506,442,489,456,484,476,489,725,479]],
        [1,0,1254,693,1186,.337,[1030,426,1153,259,550,165,579,637,712,783,280,949,883,976,710,631,380,807,431,772],
            [0,885,423,894,433,895,443,919,469,951,511,980,538,994,560,988,579,969,613,972,651,964,688,946,737,899,770,877,791,875,827,894,1254,854]],
        [0,1448,2172,1800,682,.59,[1964,487,2070,532,1755,127,1749,373,1813,464,1593,569,1835,598,1829,391,1683,439,1711,416],
            [1448,516,1632,524,1649,511,1663,539,1688,557,1707,567,1720,565,1735,552,1761,551,1791,544,1811,535,1845,512,1863,509,1880,522,2172,490]],
        [4,0,661,356,710,.545,[454,355,475,228,261,120,286,360,409,393,299,589,512,550,360,325,121,418,170,401]],
        [5,0,613,343,856,.463,[495,450,543,333,338,136,240,449,346,506,253,715,443,710,346,434,174,562,206,535]],
        [5,613,1165,924,855,.47,[1031,462,1062,368,911,137,903,450,965,512,897,735,937,731,973,443,898,577,893,549]],
        [5,1165,1774,1465,854,.463,[1282,459,1262,333,1486,148,1580,445,1477,537,1553,720,1378,718,1472,441,1653,570,1627,545]],
        [8,0,609,341,848,.486,[508,463,552,348,321,174,315,458,425,516,276,716,440,725,401,445,238,579,270,552]]
    ],
    [
        [2,0,842,412,706,.535,[555,375,736,313,478,191,331,336,415,441,184,561,588,585,468,341,310,425,284,395],
            [0,526,158,546,216,519,240,534,294,576,331,539,330,585,380,560,434,530,448,537,495,495,522,480,546,490,843,470]],
        [2,842,1415,1109,710,.59,[1246,254,1317,90,1160,164,1020,281,1125,384,991,554,1217,589,1113,270,1164,418,1131,408],
            [842,490,926,524,964,508,941,541,975,536,991,523,1002,517,1025,529,1061,500,1096,462,1112,510,1084,607,1131,560,1152,516,1161,556,1209,526,1217,552,1258,551,1415,487]],
        [2,1415,2172,1781,705,.554,[1908,476,2077,483,1900,199,1736,332,1802,428,1533,607,1903,618,1841,350,1674,444,1670,410],
            [1415,532,1581,543,1606,534,1631,557,1655,593,1697,559,1698,602,1756,574,1803,538,1770,529,1864,484,1892,483,1958,497,2172,535]],
        [4,661,1400,1018,710,.548,[1176,317,1157,120,965,120,908,304,1064,356,927,581,1197,547,1028,277,800,426,842,411]],
        [6,0,619,330,850,.487,[502,439,508,235,342,175,230,365,328,457,269,702,389,701,327,335,202,519,199,490]],
        [6,619,1139,922,850,.487,[1004,433,1016,236,905,185,875,355,927,457,896,704,921,708,940,353,877,534,872,495]],
        [6,1139,1774,1450,850,.487,[1272,452,1260,235,1491,186,1549,351,1450,459,1519,710,1395,712,1454,332,1603,530,1594,490]],
        [8,609,1155,870,850,.49,[1030,447,1054,232,886,165,756,368,882,460,723,723,926,718,889,348,746,522,728,489]]
    ],
    [
        [3,0,765,376,625,.55,[531,328,695,278,389,134,317,317,380,395,189,511,507,511,401,352,140,315,177,323],
            [0,498,152,511,178,493,208,499,224,494,248,506,276,514,326,524,350,520,379,501,410,461,431,453,448,459,765,407]],
        [3,765,1400,1092,675,.554,[1233,245,1282,67,1095,123,1024,320,1111,411,910,539,1130,559,1099,345,879,345,910,347],
            [765,495,888,521,936,513,949,517,985,510,1009,523,1034,520,1059,507,1086,482,1110,470,1131,473,1145,486,1400,430]],
        [3,1400,2172,1795,682,.553,[1922,452,2093,480,1856,151,1776,357,1824,435,1578,570,1811,604,1854,374,1574,342,1601,345],
            [1400,496,1588,496,1612,511,1627,506,1650,524,1684,541,1711,537,1735,548,1757,548,1794,531,1790,527,1817,523,1847,509,1863,507,1877,514,1891,510,1920,469,2172,447]],
        [4,1400,2172,1771,708,.532,[1948,334,1961,158,1747,153,1655,351,1794,416,1690,595,1901,567,1814,340,1544,425,1611,411]],
        [7,0,640,288,850,.46,[491,444,530,244,305,205,178,436,297,541,201,735,374,736,302,435,84,423,119,421]],
        [7,640,1119,919,850,.481,[1012,449,1029,243,907,207,827,427,946,528,872,733,926,725,937,419,820,472,823,443]],
        [7,1119,1774,1464,850,.456,[1246,430,1231,244,1479,202,1593,432,1464,539,1540,742,1388,742,1474,427,1684,415,1656,423]],
        [8,1155,1774,1444,850,.5,[1596,463,1628,278,1462,230,1325,435,1455,541,1371,738,1507,735,1455,445,1215,440,1252,443]]
    ]
];
// 踝靴保留材质和鞋底朝向。装入末列，旋正后在运行时按腿部相位摆动。
const boots = [[1844,552,651,1788,1940,685],[1911,527,663,1860,2010,707],[1834,521,646,1778,1932,683]];
const sources = ['source/mage','source/raise','source/element','source/astral','source/hurt','r1_02_mage','r1_02_element','r1_02_summoner','r1_01_lineup'];
const png = await Promise.all(sources.map(async f=>'data:image/png;base64,'+(await readFile(resolve(root,f+'.png'))).toString('base64')));
const browser = await chromium.launch({ channel:'msedge',headless:true });
try {
    const page=await browser.newPage();
    const result=await page.evaluate(async ({rows,boots,png})=>{
        const make=(w,h=w)=>{
            const c=document.createElement('canvas'); c.width=w;c.height=h;
            const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
            return g;
        };
        const art=await Promise.all(png.map(async (s,i)=>{
            const im=new Image();im.src=s;await im.decode();
            const g=make(im.width,im.height);g.drawImage(im,0,0);
            const p=g.getImageData(0,0,im.width,im.height), d=p.data;
            if(i<5){
                for(let j=3;j<d.length;j+=4)d[j]=Math.max(0,Math.min(255,(d[j]-42)*1.32));
            } else {
                // 棚拍底板仅保留与角色相连的非背景像素，保护象牙色袖口。
                const w=im.width;
                for(let j=0;j<d.length;j+=4){
                    const y=Math.floor(j/4/w),r=d[j],b=d[j+2],v=d[j+1];
                    if(y<52 || y>857 || (r>157 && r-v>=3 && r-v<31 && Math.abs(v-b)<14 && r<247) ||
                        (y>817 && r>110 && r-v<34 && Math.abs(v-b)<18)) d[j+3]=0;
                }
                const mark=new Uint8Array(d.length/4),q=new Int32Array(mark.length);
                for(let n=0;n<mark.length;n++)if(!mark[n]&&d[n*4+3]){
                    let count=1;q[0]=n;mark[n]=1;
                    for(let head=0;head<count;head++){
                        const k=q[head];
                        for(const a of [k+1,k-1,k+w,k-w])if(!mark[a]&&d[a*4+3]){q[count++]=a;mark[a]=1;}
                    }
                    if(count<480)for(let j=0;j<count;j++)d[q[j]*4+3]=0;
                }
            }
            g.putImageData(p,0,0); return g.canvas;
        }));
        const book=make(4440,1332),map=[];
        for(const [r,row] of rows.entries()){
            for(const [i,[img,l,right,cx,feet,k,points,hem]] of row.entries()){
                const artboard=make(444);
                const left=222-cx*k,top=404-feet*k;
                const a=points.map((x,j)=>Math.round(x*k+(j%2?top:left)));
                artboard.save();artboard.translate(left,top);artboard.scale(k,k);
                artboard.drawImage(art[img],l,0,right-l,feet+2,l,0,right-l,feet+2);
                if(hem){
                    artboard.beginPath();
                    for(let j=0;j<hem.length;j+=2)artboard.lineTo(hem[j],hem[j+1]);
                    artboard.lineTo(right,feet+10);artboard.lineTo(l,feet+10);artboard.closePath();
                    artboard.clip();
                    const end=i===2?[1937,2010,1932][r]:right;
                    artboard.clearRect(l,0,end-l,feet+10);
                }
                artboard.restore();
                const x=a[2], y=a[3], radius=[36,54,53][r];
                const pixels=artboard.getImageData(x-74,y-74,148,148),d=pixels.data;
                const body=artboard.getImageData(0,0,444,444);
                const dx=x-a[0],dy=y-a[1],len=Math.hypot(dx,dy);
                for(let j=0;j<d.length;j+=4){
                    const u=(j/4)%148-74, v=Math.floor(j/592)-74;
                    // 杖环与鼻尖、帽沿之间只隔数像素，换杖时必须留下侧脸。
                    const edge=[[0,0,0,424,490,1013,1317,502],[0,0,0,1062,426,950,1346,970],[0,0,0,1865,455,969,1305,1540]][r][i];
                    const safe=i<3 || (i===6?u+x<left+edge*k:u+x>left+edge*k);
                    if(!safe||Math.hypot(u,v)>radius||(u*dx+v*dy)/len< -len+15) d[j+3]=0;
                    else if(u+x>=0&&u+x<444&&v+y>=0&&v+y<444)
                        body.data[((v+y)*444+u+x)*4+3]=0;
                }
                book.putImageData(body,444*i,444*r);
                book.putImageData(pixels,444*8+i%3*148,444*r+Math.floor(i/3)*148);
                map.push(a.map(v=>String.fromCharCode(35+Math.round(v/5))).join(''));
            }
            const [x,y,,l,right,bottom]=boots[r];
            const part=make(444);
            part.save();
            part.translate(100,63);
            part.beginPath();part.moveTo(-31,22);part.quadraticCurveTo(-5,-11,27,9);
            part.lineTo(right-x,53);part.lineTo(right-x,bottom-y);
            part.lineTo(l-x,bottom-y);part.lineTo(l-x,41);part.closePath();part.clip();
            part.drawImage(art[row[2][0]],-x,-y);
            part.restore();
            const tone=[['#37273b','#69516b','#48334d','#281e32'],['#261f30','#504256','#362937','#1f1825'],['#362435','#644955','#4b3441','#291928']][r];
            const gradient=part.createLinearGradient(260,0,380,0);
            tone.forEach((c,j)=>gradient.addColorStop([0,.32,.71,1][j],c));
            part.fillStyle=gradient;part.beginPath();part.roundRect(260,15,120,250,60);part.fill();
            book.drawImage(part.canvas,444*9,444*r);
        }
        const encode=(n,quality)=>{
            const g=make(n*10,n*3);
            g.drawImage(book.canvas,0,0,n*10,n*3);
            const p=g.getImageData(0,0,n*10,n*3);
            for(let j=3;j<p.data.length;j+=4) {
                const z=p.data[j], t=n<150?51:17;
                p.data[j]=z<18?0:z>237?255:t*Math.round(z/t);
            }
            g.putImageData(p,0,0);
            return g.canvas.toDataURL('image/webp',quality).split(',')[1];
        };
        return {map,high:encode(240,.91),low:encode(108,.76)};
    },{rows,boots,png});
    for(const [name,key] of [['casters','high'],['casters_base','low']]){
        const bytes=Buffer.from(result[key],'base64');
        console.log(name,bytes.length);
        await writeFile('client/assets/'+name+'.webp',bytes);
    }
    await writeFile('client/casterAnchors.ts','// 由 tools/bake-casters.mjs 生成，沿用 wearPoses 的 444 坐标。\nexport const CASTERS = '+JSON.stringify(result.map,null,4)+';\n');
} finally {await browser.close();}

