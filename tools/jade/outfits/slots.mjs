export const suits=['晨风','星砂','青岚']
export const labels=['武器','头盔','上衣','下装','鞋子','项链','戒指','手镯']
const equipped=[
    ['Sword'],['Crown','HairPin'],['Robe','UpperRibbon','LowerRibbon','Shoulder','SashTabs'],
    ['Trousers'],['Boots','FootPins'],['Necklace'],['FingerRing'],['Bracers']
]
const inner=[
    [],['PlainTie'],['UnderTunic','Hem','Sash','SleeveL','SleeveR','Collar','Waist'],
    ['InnerLegL','InnerLegR','AnkleL','AnkleR'],['Gaiters'],[],[],['WristWrap']
]
const hip=['HipL','HipR','BindingL','BindingR']
const body=['HairFace','HandL','HandR','WristL']
export function allParts(suit){
    return [...body,...equipped.flat(),...inner.flat(),...hip,...(suit===1?['StarTrail']:[])]
}
export function resolve(state){
    const sets=[[...body],[],[]]
    state.forEach((suit,slot)=>{
        if(suit===-1)sets[0].push(...inner[slot])
        else if(slot===3&&state[2]===-1)sets[suit].push(...hip)
        else sets[suit].push(...equipped[slot])
    })
    if(state[2]===1)sets[1].push('StarTrail')
    return sets
}
