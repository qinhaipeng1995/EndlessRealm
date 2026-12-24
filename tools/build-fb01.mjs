import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { scene, modes } from '../tests/fbScenes.mjs';
const out = 'build/fb01';
await mkdir(out, { recursive: true });
for (const platform of ['wx', 'tt']) {
    const html = await readFile('build/mini/mini-' + platform + '.html', 'utf8');
    const setups = Object.fromEntries(
        Object.keys(modes).map((key) => [
            key,
            JSON.stringify({ version: 1, platform, battle: scene(key) }),
        ]),
    );
    const prelude = `
    const sample=new URLSearchParams(location.search).get('scene')||'camp';
    const previews=${JSON.stringify(setups)};
    const temp=new Map([['endless-realm.mini.${platform}.v1',previews[sample]||previews.camp]]);
    wx.getStorageSync=key=>temp.get(key)||null;
    wx.setStorageSync=(key,value)=>temp.set(key,value);
    const demoTag=document.createElement('a');
    demoTag.href='index.html';
    demoTag.textContent='‹ 场景';
    demoTag.style.cssText='position:fixed;right:5px;bottom:1px;color:#fff6cf;background:#083936c9;padding:1px 8px;border-radius:8px;text-decoration:none;font:12px/17px sans-serif';
    document.body.appendChild(demoTag);
    `;
    await writeFile(
        out + '/' + platform + '.html',
        html.replace('</script>', () => prelude + '</script>'),
    );
}
const tips = [
    '点「进入营地」绑定复活地，再去找四位帮手。点角色选中，点下方按钮进入服务。',
    '点左上地图，查看怪物、营地与路线。',
    '倒计时结束后观察首领进场和攻击预警。',
    '选择营地复活，跟随导航找回遗失箱。',
    '点右上背包，选择物品穿戴。升级点会保留。',
    '打开精灵服务，任选六项功能。本人离开安全圈后服务结束。',
    '进入营地，找强化师恢复剑的等级。',
    '进入营地，找锻造师，查合成图并制作神器晨风剑。',
    '找锻造师尝试制作，检查满包保护。',
];
const buttons = Object.entries(modes)
    .map(
        ([k, v], i) =>
            '<article><b>0' +
            (i + 1) +
            '　' +
            v +
            '</b><p>' +
            tips[i] +
            '</p><a href="wx.html?scene=' +
            k +
            '">微信试玩</a> <a class="lt" href="tt.html?scene=' +
            k +
            '">抖音试玩</a></article>',
    )
    .join('');
await writeFile(
    out + '/index.html',
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>无尽荒境 · 营地与冒险</title>
<style>*{box-sizing:border-box}body{max-width:1020px;margin:auto;padding:32px 18px;background:linear-gradient(125deg,#0b403b,#174554);color:#fff3d1;font:16px/1.6 'Microsoft YaHei',sans-serif}h1{margin:6px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(274px,100%),1fr));gap:16px;margin:30px 0}article{background:#fffbef;color:#154642;border-radius:20px;padding:22px;box-shadow:0 4px 0 #112e2a}b{font-size:19px}p{min-height:53px;font-size:15px}a{display:inline-block;background:#067567;color:white;border-radius:14px;font-size:15px;padding:10px 15px;text-decoration:none;font-weight:bold}.lt{background:#ffdb83;color:#62431b}small{color:#b7f7db}</style><small>无尽荒境　 /　 FB01-AB　 公共版本场景试玩</small><h1>从狩猎区到营地</h1>选择场景后点「继续冒险」。各场景使用实际游戏程序和独立的示例数据，刷新后复原。<main>${buttons}</main><a href="../mini/mini-wx.html">从新角色开始 · 微信</a> <a class="lt" href="../mini/mini-tt.html">从新角色开始 · 抖音</a></html>`,
);
