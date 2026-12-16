import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// 复用微信抖音模拟宿主，场景只在隔离目录运行。
for (const name of ['before', 'trial']) {
    const cwd = 'build/combat_impact/' + name;
    const host = readFileSync(cwd + '/tests/mini-ui.mjs', 'utf8').split(
        '        await boot();',
    )[0];
    if (!host.endsWith('        });\n') && !host.trimEnd().endsWith('});'))
        throw Error('模拟入口有变');
    writeFileSync(
        cwd + '/tests/impact-scenes.mjs',
        host +
            String.raw`
        for (const scene of ['sword', 'mage', 'dense']) {
            const dense = scene === 'dense';
            const b = new Battle(scene === 'mage' ? '法师' : '剑士', 2026);
            b.started = true;
            b.wave = b.waves.wave = 3;
            b.waves.left = 17000;
            b.chainCount = 2;
            b.chainUntil = 1200;
            const template = b.enemies[0];
            b.enemies = Array.from({length: dense ? 31 : 7}, (_, i) => ({
                ...template, id: i+1, hp: i < 3 ? 6 : 90, max: 90,
                kind: i === 3 && scene === 'mage' ? 'shell' : 'jelly',
                x: i < 4 ? [267,280,276,304][i] : 46 + ((i-4)%6)*58,
                y: i < 4 ? [342,301,386,345][i] : 142 + Math.floor((i-4)/6)*92,
                cooldown: 1600,
            }));
            if (dense) Object.assign(b.enemies[5], {
                kind: 'guard', elite: true, x: 110, y: 300,
                warning: {type:'slam', x:182, y:355, left:580,total:900,radius:82},
            });
            await boot(JSON.stringify({version:1, platform, battle:b}));
            await tap(195,412);
            await step(13);
            await screenshot('impact_' + scene);
            console.log(platform, scene, await p.evaluate(()=>window.labels.slice(-22)));
        }
        assert.deepEqual(errors, []);
        await p.close();
    }
} finally { await browser.close(); }
`,
    );
    execFileSync(process.execPath, ['tests/impact-scenes.mjs'], {
        cwd,
        stdio: 'inherit',
    });
}
