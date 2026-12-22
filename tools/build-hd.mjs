import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { createHash } from 'node:crypto';

const root = 'build/hd/';
const names = [
    'hero_moves',
    'hero_states',
    'mage',
    'creatures',
    'bosses',
    'boss_states',
    'creature_states',
    'bridge',
    'flora',
    'turf',
];
mkdirSync(root + 'raw', { recursive: true });
mkdirSync(root + 'cdn', { recursive: true });
if (!process.argv.includes('--reuse')) {
    for (const [tool, ...args] of [
        ['bake-mini', ...names],
        ['bake-wardrobe'],
        ['bake-regions'],
        ['pack-guide'],
    ])
        execFileSync(
            process.execPath,
            ['tools/' + tool + '.mjs', '--hd', ...args],
            { stdio: 'inherit' },
        );
}
const files = {};
for (const name of [
    ...names,
    'wardrobe_garden',
    'wardrobe_items',
    'guide_book',
    ...(existsSync(root + 'raw/region_forms.webp') ? ['region_forms'] : []),
]) {
    const b = readFileSync(root + 'raw/' + name + '.webp');
    if (b.toString('ascii', 8, 16) !== 'WEBPVP8X') throw Error(name);
    const id = createHash('sha256').update(b).digest('hex').slice(0, 16);
    const path = name + '_' + id + '.webp';
    files[name] = {
        path,
        bytes: b.length,
        crc: crc32(b),
        w: b.readUIntLE(24, 3) + 1,
        h: b.readUIntLE(27, 3) + 1,
    };
    writeFileSync(root + 'cdn/' + path, b);
}
writeFileSync(
    root + 'cdn/manifest.json',
    JSON.stringify(files, null, 4) + '\n',
);
if (!process.argv.includes('--manifest-only')) {
    process.argv.push('--hd');
    await import('./build-mini.mjs');
}
