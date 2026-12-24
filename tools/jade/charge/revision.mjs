export const r5=process.argv.includes('--r5');
export const r4=r5||process.argv.includes('--r4');
export const revision=r5?5:r4?4:3;
export const dir='build/dev16/JV01-E02-R'+revision+'/';
export const art='docs/art/jv01_e/charge_r'+revision+'/';
export const rest=r5?'build/dev16/JV01-E02-R4/':dir;
