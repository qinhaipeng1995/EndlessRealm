
export const CAP=100;
export function cost(l:number){
 if(l<10)return [0,10,22,38,85,140,200,280,350,390][l];
 if(l<15)return 390+(l-10)*45;
 if(l<30)return 550+(l-15)*90;
 return 2200+(l-30)*420;
}
