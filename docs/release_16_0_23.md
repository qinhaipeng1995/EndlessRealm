# 无尽荒境 dev.16.0.23 公共测试

2026-12-24　接续 [dev.16.0.22](release_16_0_22.md)，合入 [PW02 四人弱网穿戴与重连](pw02.md)。保留 PW01 网页试衣、御剑使 R7、冒险手册、六分包、双端原存档和服务地址。未改变装备属性、掉落、强化和服务端结算规则。

## 试玩与下载

- [启动本机网页四人房](../start-party.cmd) 或 [下载网页四人包](../build/dev16/PW02/public/16.0.23/endless-web-party-dev16.0.23.zip)。完整解压，在装有 Node.js 24.22 或更新版本的电脑运行 start-party.cmd。网页使用本机 4398 端口。
- [小游戏四人包](../releases/dev16.0.23/endless-mini-party-v0.9.0-dev16.0.23.zip) 解压后运行 start-mini.cmd。保留本机 4399 服务和双端预览页。用同一平台、同一房号和四个独立账号及席位测试。各解压目录独立建库，压缩包均不带玩家存档。
- [微信](../releases/dev16.0.23/endless-wx-v0.9.0-dev16.0.23.zip) · [抖音](../releases/dev16.0.23/endless-tt-v0.9.0-dev16.0.23.zip) · [离线触控试玩](../build/mini/晨曦谷-触控试玩.html)

## 联机行为

1. 穿戴提交后关包再开，迟到的回执刷新当前背包，保留当前筛选和浏览位置。玩家已切到其他面板时不打断操作。
2. 沿用 2.5 秒单次请求上限与 600 毫秒重试间隔。持续中断时，在距最近有效快照约 3.75 秒补发一次只读心跳。心跳不提交装备指令，返回数据不覆盖当前角色。成功恢复或离开房间后取消尚未发送的心跳。
3. 一次截断或缺少关键字段的成功响应会使用相同请求编号重试。连续两次回包异常、席位失效或被接替时仍会断开。服务端连续 4.5 秒未收到有效请求后需手动重连。未到达的操作保持原装备，已提交的操作以服务端快照为准。

## 验收与归档

| 发行件 | 文件数 | SHA-256 |
| --- | ---: | --- |
| 微信 | 162 | `c9fe11e312caf27b3b0f19034d1d1f86b91abd448f4695942cda8d746cc9044a` |
| 抖音 | 162 | `3e584203ca55cbb04439079525059c39bdf895e3f463fc7670f7e94b3f6c51dd` |
| 小游戏四人 | 67 | `0c73470ca9a2f7a0553759ff4b22f18985536d642659b94c54846c52406bcdbd` |
| 网页四人 | 190 | `ac9fa49dcc87d2fbf5e8be912bb47eb17230d9d61fe7a920d399a302db39d841` |

双端[主包](../build/integration_16_0_23/build.log)各 2,986,244 字节，较上版增加 632 字节，距 3,000,000 字节上限各余 13,756 字节。各端总量 10,738,614 字节，六组分包和 90 条音频保留。

- 切换前通过严格编译、[654 项串行回归](../build/integration_16_0_23/serial-final.log)、[双职业旧档升级](../build/integration_16_0_23/upgrade.log)、[网页四人](../build/integration_16_0_23/pw02-ui.log)、[双端界面](../build/integration_16_0_23/mini-ui.log)、[联机界面](../build/integration_16_0_23/mini-party-ui.log)与[换装回退](../build/integration_16_0_23/mini-wardrobe-host.log)。[实战重复投递](../build/integration_16_0_23/loot.log)中 128 笔操作逐笔重发，8 件原装备和 1 件自然拾取品共 9 个唯一实例。
- 切换后核对[公共目录及三份 ZIP](../build/integration_16_0_23/public-check.log)、[网页包与发行件](../build/dev16/PW02/public/16.0.23/receipt.json)。网页以[项目入口](../build/integration_16_0_23/public-web.log)和[解压入口](../build/integration_16_0_23/public-web-zip.log)验证显示同步、丢失回执和断网 5.1 秒后手动重连。
- [公共专项](../build/integration_16_0_23/public-tests.log)共 109 项通过。[解压联机服务](../build/integration_16_0_23/public-party.log)、[小游戏四人界面](../build/integration_16_0_23/public-mini-party.log)、[双端主包换装回退](../build/integration_16_0_23/public-mini-wardrobe-host.log)通过复测。公共客户端联机模块与解压后的服务端完成[弱网模拟](../build/integration_16_0_23/public-pw02-weak.log)，微信、抖音各 19 笔成功事务，覆盖短断 3.3 秒、长断 5 秒、迟到、截断、重复投递、服务重启和跨平台隔离。[战斗复测](../build/integration_16_0_23/public-pw02-loot.log)中 128 次操作各重发一次，本轮无新增拾取，8 件原装备全部保留，未见重复结算。
- 本机 Edge 和微信、抖音宿主模拟完成。没有覆盖四台真机、运营商网络和系统长时间挂起。持续弱网仍可能等待重试，心跳需在席位过期前抵达。

接续 [build/integration_16_0_23](../build/integration_16_0_23/)，按 [touched.json](../build/integration_16_0_23/touched.json)、[input.json](../build/integration_16_0_23/input.json) 和 [release.json](../build/integration_16_0_23/release.json) 局部核差。公共构建共 330 项，改变 8 项。上一版构建保留在 previous。received.json 记录本次已同步到工作区的 3 份源码与 5 份测试，后续沿用归档输出即可。网页构建使用 npm run build，保留 client/web.ts 及试衣线程。
