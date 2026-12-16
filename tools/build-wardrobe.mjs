import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const dir = process.argv.includes('--stardust')
    ? 'build/wardrobe/stardust/trial'
    : 'build/wardrobe/trial';
await mkdir(dir + '/client', { recursive: true });
const html = await readFile('index.html', 'utf8');
const header = html.slice(0, html.indexOf('<main>'));
for (const [, path] of header.matchAll(/href="(client\/[\w-]+\.css)"/g))
    await cp(path, dir + '/' + path);
await cp('client/assets', dir + '/client/assets', { recursive: true });
await cp('client/three-license.txt', dir + '/client/three-license.txt');
await build({
    entryPoints: ['client/wardrobeTrial.ts'],
    bundle: true,
    minify: true,
    outfile: dir + '/trial.js',
});
await writeFile(
    dir + '/index.html',
    header.replace(/<title>[\s\S]*?<\/title>/, '<title>晨曦谷 · 换装体验</title>') +
        `<style>
        #veil .gear-box header button[aria-label="切换职业"]:not(.jade-back) {width:15cqw;font-size:3.6cqw}
        </style>
        <main><div id="veil"><section></section></div></main>
        <script src="trial.js"></script></html>`,
);
