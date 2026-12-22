// The endpoints are manual readings of the supplied 1774 × 887 turnaround.
// Bounds are mesh vertex extrema, not whole-surface similarity scores.
import fs from 'node:fs'
const root='build/dev16/JV01/'+(process.argv.includes('r4')?'r4/':process.argv.includes('r3')?'r3/':process.argv.includes('r2')?'r2/':'')
const {parts}=JSON.parse(fs.readFileSync(root+'bounds.json'))
const sideCenter=name=>934+(parts[name][0][1]+parts[name][1][1])/2
const items=[
    ['发顶',14,Math.min(...Object.values(parts).map(v=>v[0][2]))],
    ['虹膜中心',275,(parts.Limbus[0][2]+parts.Limbus[1][2])/2],
    ['下巴',336,parts.Face[1][2]],
    ['腰扣中心',458,(parts.Hub[0][2]+parts.Hub[1][2])/2],
    ['流苏底',573,parts.Tassel[1][2]],
    ['外袍下沿（布面）',662,parts.Wrap[1][2]],
    ['鞋底',829,parts.Outsole[1][2]],
    ['侧面鼻尖横坐标',1049,934+(parts.Nose??parts.Face)[1][1]],
    ['侧面虹膜横向中点',1020,sideCenter('Iris')],
    ['侧面耳朵横向中点',934,sideCenter('Ear')],
    ['侧面围巾后缘',878,934+Math.min(parts.Scarf[0][1],parts['Scarf.001'][0][1])],
    ['侧面围巾前缘',1010,934+Math.max(parts.Scarf[1][1],parts['Scarf.001'][1][1])],
    ['侧面手掌横向中点',916,sideCenter('Palm')],
    ['正面腰扣横坐标',449,(parts.Hub[0][0]+parts.Hub[1][0])/2],
    ['侧面鞋尖横坐标',1007,934+parts.Boot[1][1]],
    ['侧面鞋跟横坐标',882,934+parts.Boot[0][1]],
    ['正面飘带最左端',74,parts.Upper[0][0]]
]
const table=items.map(([feature,target,model])=>({feature,target,model,delta:+(model-target).toFixed(2)}))
console.table(table)
fs.writeFileSync(root+'landmarks.json',JSON.stringify(table,null,4)+'\n')
