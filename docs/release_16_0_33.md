# 无尽荒境 dev.16.0.33 公共测试

2026-12-24　接续 [dev.16.0.32](release_16_0_32.md)，合入 [PW03 四人联机恢复与换装](pw03.md)。保留六职业试衣、前序美术、AD01 模拟视频、六分包、装备规则和原存档。

[微信包](../releases/dev16.0.33/endless-wx-v0.9.0-dev16.0.33.zip) · [抖音包](../releases/dev16.0.33/endless-tt-v0.9.0-dev16.0.33.zip) · [小游戏本机四人包](../releases/dev16.0.33/endless-mini-party-v0.9.0-dev16.0.33.zip) · [网页四人包](../build/integration_16_0_33/build/pw03/endless-web-party-dev16.0.33.zip)

使用 Node.js 24.22 或更高版本。解压后，网页用 [start-party.cmd](../start-party.cmd) 启动本机 4398 服务，小游戏用 [start-mini.cmd](../start-mini.cmd) 启动本机 4399 服务。四名玩家需选同一平台、同一房间和四个不同席位。保留测试编号及本机服务限制，不向公网开放。

## 玩家可见变化

- 小游戏短暂切后台会松开移动和救援，暂停轮询。返回时恢复绘制，仍用原票据和未确认的换装编号。网页往返缓存恢复也沿用原会话。主动离队和普通关闭网页仍会离房。
- 网络恢复时合并重复通知，忽略切网前迟到的回调，避免旧装备覆盖已确认的换装。保留 2.5 秒单次请求时限。服务端连续 4.5 秒收不到有效请求或席位已被接替时，仍需手动重连。离开画面期间房间战斗不会暂停。
- 单机中断模拟奖励时保留原有取消逻辑。未接入真实广告。后续小游戏公共测试沿用 `node tools/build-mini.mjs --public-split --reuse --ad-preview`，网页从 client/web.ts 构建。

## 合并与验收

按 [变更范围](../build/integration_16_0_33/touched.json)、[输入校验](../build/integration_16_0_33/input.json) 和 [发行清单](../build/integration_16_0_33/release.json) 核对。867 个接收文件与前一版相符，5 个运行文件和 5 个测试文件变化。344 个公共构建文件中更新了 8 个，旧版保留在 previous。双端主包各 2,953,581 字节，各余 46,419 字节，总包各 11,256,518 字节。

- [747 项串行回归](../build/integration_16_0_33/serial-final.log)通过。重启测试原来固定等待 500 毫秒，旧服务关闭时仍可能有离房请求。将离房延迟到 880 毫秒后[复现旧端口拒绝](../build/integration_16_0_33/restart-before.log)，改为等待在途请求完成后[相同注入通过](../build/integration_16_0_33/restart-after.log)。保留所有换装、去重和重启断言。
- [高负载长测](../build/integration_16_0_33/stage-soak.log)有两次请求发送间隔约 4.81 秒和 4.77 秒，导致席位过期，未通过零额外重连断言。两次重连后装备与回执均核对通过。[再次长测](../build/integration_16_0_33/stage-soak-final.log)用时 301 秒，829 次换装、45 次换网、34 次后台切换、5 次复活，未额外入房。未延长席位超时。

## 切换后的公共包复测

| 测试 | 结果 |
| --- | --- |
| [公共文件和归档](../build/integration_16_0_33/public-check.log) | 核对公共入口与下载件。微信、抖音各 169 项，本机四人包 69 项，网页四人包 200 项。 |
| [自动回归](../build/integration_16_0_33/public-regression.log) | 113 项全部通过，无跳过。 |
| [解压包四人持续战斗](../build/integration_16_0_33/public-soak.log) | 300 秒，806 次成功换装、43 次换网、33 次短后台、3 次复活，初始入房 4 次，额外入房 0 次。注入 165 次传输异常和 71 次重复请求。背包、遗失箱、穿戴槽、三名队友外观及数据库回执核对通过，追踪 30 件装备未见丢失或重复。 |
| [弱网和重启](../build/integration_16_0_33/public-weak.log) · [战斗重放](../build/integration_16_0_33/public-loot.log) | 双端各 19 笔成功事务。另测 128 次操作和同数重复请求，未重复结算。 |
| [公共微信](../build/integration_16_0_33/public-wx.log) · [公共抖音](../build/integration_16_0_33/public-tt.log) · [解压微信](../build/integration_16_0_33/public-zip-wx.log) · [解压抖音](../build/integration_16_0_33/public-zip-tt.log) | 各开四个 Edge 窗口。短后台 450、1,100、2,400 毫秒恢复原连接，5.2 秒后旧票据被拒绝，手动重入成功。绘制恢复、旧回调隔离和单机存档对照均通过。 |
| [公共网页](../build/integration_16_0_33/public-web.log) · [下载件重测](../build/integration_16_0_33/public-zip-web-retry.log) | 两次通过的测试各 48 笔换装、12 次页面暂存与恢复，原票据有效，队友外观和落库一致。 |
| [单机奖励](../build/integration_16_0_33/public-solo.log) | 双端模拟视频中途连续隐藏、显示，材料与次数不变。完整播放后仅发放一次。 |

### 测试边界

- 网页下载件[第一次运行](../build/integration_16_0_33/public-zip-web.log)等待人为延迟的首个回包标记超过 25 秒。日志不能确认原因。用原脚本和原超时上限单独重跑通过。25 秒是自动化等待上限。公共长测中换装等操作确认耗时的第 95 百分位为 2.94 秒，最大 4.73 秒，包含人为断网及延迟。
- 小游戏公共入口和解压件入房后合计 10,001 次绘制回调，1 次达到 100 毫秒，实测 129 毫秒。网页公共入口入场时最长 589 毫秒，打开背包后无回调达到 100 毫秒，网页下载件重测打开背包后有 2 次达到 100 毫秒。未见持续停画，仍有偶发长帧。
- 持续战斗使用本机 HTTP 与临时 SQLite、四个模拟账号和实际客户端联机模块。界面另用四窗口复测。没有覆盖四台实体手机、运营商切换和系统回收进程。
