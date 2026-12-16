import { readFile, writeFile, copyFile } from 'node:fs/promises';
const out = 'build/action_polish/';
await copyFile('build/motion_15_1/index.html',out+'stride.html');
process.argv.push('--next');
for (const name of ['stride-ui','careers-ui','career-public']) {
    const code = (await readFile('tests/'+name+'.mjs','utf8'))
        .replaceAll("from '../","from '../../")
        .replaceAll("new URL('../build/","new URL('../../build/")
        .replaceAll("'build/careers/","'"+out)
        .replaceAll("'.test-career-","'"+out+"public-")
        .replace("'build/motion_15_1/'","'"+out+"'")
        .replace("dir + 'index.html'","dir + 'stride.html'");
    await writeFile(out+name+'.mjs',code);
    await import('../'+out+name+'.mjs');
    console.log(name,'通过');
}
