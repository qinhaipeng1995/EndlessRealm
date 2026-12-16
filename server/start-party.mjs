import { startPartyServer } from './party.mjs';
import { spawn } from 'node:child_process';

const room = await startPartyServer({
    port: 4398,
    db: new URL('./.party.sqlite', import.meta.url),
});
const link = room.url + '/#party';
console.log('好友冒险已启动，关闭本窗口将停止本机联机。\n' + link);
if (process.platform === 'win32' && !process.argv.includes('--no-browser')) {
    const ui = spawn('explorer.exe', [link], {
        windowsHide: true,
        stdio: 'ignore',
    });
    ui.on('error', () => console.warn('请用浏览器打开上方链接'));
    ui.unref();
}
process.once('SIGINT', () => room.close());
