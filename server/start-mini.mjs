import { startPartyServer } from './party.mjs';
import { spawn } from 'node:child_process';

const room = await startPartyServer({
    port: 4399,
    db: new URL('./.mini-party.sqlite', import.meta.url),
});
const wx = room.url + '/build/mini/mini-wx.html';
const tt = room.url + '/build/mini/mini-tt.html';
console.log(
    '小游戏本机联机已启动，关闭本窗口将停止服务。\n' +
        '微信预览  ' +
        wx +
        '\n' +
        '抖音预览  ' +
        tt +
        '\n' +
        '请用独立窗口打开同一平台链接，末尾分别加 ?player=2、?player=3 或 ?player=4，进入暂停菜单的好友组队。',
);
if (process.platform === 'win32' && !process.argv.includes('--no-browser')) {
    const ui = spawn(
        'explorer.exe',
        [process.argv.includes('--tt') ? tt : wx],
        {
            windowsHide: true,
            stdio: 'ignore',
        },
    );
    ui.on('error', () => console.warn('请用浏览器打开上方链接'));
    ui.unref();
}
process.once('SIGINT', () => room.close());
