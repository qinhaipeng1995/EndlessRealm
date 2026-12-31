// 微信小游戏上传（可选）：需要 AppID、后台下载的代码上传密钥和版本号。
// 示例：node tools/upload-mini.mjs --appid wx1234567890 --key D:\keys\private.wx123.key --version 0.9.0 --desc "dev16 试玩"
// 缺少参数、密钥或构建产物时直接报错退出，不会发起上传。
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
    const name = process.argv[i];
    const value = process.argv[i + 1];
    if (!name?.startsWith('--') || value === undefined)
        fail('参数格式应为 --name value：' + (name ?? ''));
    args.set(name.slice(2), value);
}

function fail(message) {
    console.error('上传中止：' + message);
    process.exit(1);
}

const appid = args.get('appid') || process.env.MINI_APPID;
const key = args.get('key') || process.env.MINI_UPLOAD_KEY;
const version = args.get('version');
const desc = args.get('desc');
const root = resolve(args.get('root') || 'build/mini/wx');
const robot = Number(args.get('robot') || 1);

if (!appid) fail('缺少 --appid（或环境变量 MINI_APPID）');
if (!/^wx[0-9a-f]{16}$/.test(appid)) fail('AppID 形式应为 wx + 16 位十六进制：' + appid);
if (!key) fail('缺少 --key（微信公众平台后台下载的代码上传密钥文件路径）');
if (!existsSync(key)) fail('密钥文件不存在：' + key);
if (!version) fail('缺少 --version（上传到后台的开发版版本号）');
if (!desc) fail('缺少 --desc（版本描述）');
if (!existsSync(root + '/game.js') || !existsSync(root + '/game.json'))
    fail('构建产物缺失，请先运行 npm run build:mini:split：' + root);

const sizes = JSON.parse(readFileSync(root + '-sizes.json', 'utf8'));
if (sizes.main >= 4 * 1024 * 1024) fail('主包超出微信小游戏 4MB 上限：' + sizes.main);
if (sizes.total > 20000000) fail('总包超出 20MB 上限：' + sizes.total);
console.log('包体核对通过：主包 ' + sizes.main + ' 字节，总包 ' + sizes.total + ' 字节');

let ci;
try {
    ci = await import('miniprogram-ci');
} catch {
    fail('缺少 miniprogram-ci，请先执行 npm i -D miniprogram-ci');
}

const project = new ci.Project({
    appid,
    type: 'miniGame',
    projectPath: root,
    privateKeyPath: resolve(key),
    ignores: ['node_modules/**/*'],
});

try {
    await ci.upload({
        project,
        version,
        desc,
        setting: { es6: false, es7: false, minify: false, autoPrefixWXSS: false },
        robot,
        onProgressUpdate: (task) => {
            if (task?._msg) console.log(task._msg);
        },
    });
    console.log('已上传为开发版：' + version + '（' + (desc || '无描述') + '），请到后台生成体验版。');
} catch (error) {
    console.error('上传失败：' + (error?.message || error));
    process.exit(1);
}
