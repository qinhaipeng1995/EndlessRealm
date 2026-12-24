# 无尽荒境 dev.16.0.26 公共测试

2026-12-24　接续 [dev.16.0.25](release_16_0_25.md)，合入用户批准的 [JV06-01～03 R1](art/jv06/review.md)。保留御剑使 R7 出战和试衣、星兽与觉醒、四人弱网修复、六分包及原存档。

[看三端运行画面](jv06.html)　·　[首领与精英预警说明](jv06.md)　·　[离线触控试玩](../build/mini/晨曦谷-触控试玩.html)

## 下载

[微信小游戏](../releases/dev16.0.26/endless-wx-v0.9.0-dev16.0.26.zip)　·　[抖音小游戏](../releases/dev16.0.26/endless-tt-v0.9.0-dev16.0.26.zip)　·　[网页四人包](../build/integration_16_0_26/build/jv06-web/endless-web-party-dev16.0.26.zip)　·　[小游戏四人联机](../releases/dev16.0.26/endless-mini-party-v0.9.0-dev16.0.26.zip)

四人包完整解压后使用 Node.js 24.22 或更新版本。网页运行 `start-party.cmd`，使用 4398 端口。小游戏运行 `start-mini.cmd`，使用 4399 端口。平台、账号和原存档隔离规则沿用前版。

## 本版看点

- 第 5、10、15 波依次查看果冻王、石壳长老、星芒女王。观察压低起跳、抬爪压地、举杖星落和半血后的新一轮锁定。已锁定的招式沿用原半径和计时。
- 在怪物图鉴切换到「首领」或「精英」，点卡片进入走位演示。红边给出落点，双星避开两个圈，横扫从侧边撤离，雷环可以靠近内圈或退出外圈。图鉴内练习不写入战斗进度。
- 图集沿用 `bosses` 和 `boss_states`。前者三列两行，后者三列三行。主包基础图、高清怪物分包和网页同步切换。分包失败时自动使用基础图。旧分包文件保留在本版回滚目录。

## 验证与交接

| 检查 | 结果 |
| --- | --- |
| 类型与逻辑 | [严格类型检查](../build/integration_16_0_26/strict-final.log)通过，[整合串行](../build/integration_16_0_26/serial-final.log)共 675 项，[公共专项](../build/integration_16_0_26/public-tests.log)共 130 项 |
| 画面 | [微信、抖音模拟与网页](../build/integration_16_0_26/ui6.log)高清图格、半径及落点通过，[主包回退](../build/integration_16_0_26/low.log)、[双端完整交互](../build/integration_16_0_26/mini-ui.log)、[公共三端实绘](../build/integration_16_0_26/public-ui.log)、[图鉴](../build/integration_16_0_26/guide6.log)、[星兽与觉醒 21 个场景](../build/integration_16_0_26/cross-jv08.log)通过 |
| 联机和升级 | [存档回读](../build/integration_16_0_26/upgrade.log)、[四人组队和重入](../build/integration_16_0_26/party-ui.log)、[解压后联机验证](../build/integration_16_0_26/public-party-smoke.log)通过 |
| 分包 | 微信与抖音主包各 2,964,273 字节，余 35,727 字节。各端怪物分包 1,498,066 字节，总计 11,067,322 字节 |
| 发行核对 | [338 个公共文件与三包](../build/integration_16_0_26/public-check.log)均已核对。微信、抖音各 166 个文件，小游戏联机 67 个文件，另核对[网页四人包 193 个文件](../build/integration_16_0_26/public-web.log) |

完整回归中已更新果冻王从普通图集迁到首领图集后的取格断言，另修正高清解码检查与模拟时钟争用。复跑均通过。画面验证使用本机浏览器与平台宿主模拟。未做真机长时间帧率与内存测试，未上传平台，未使用 Meshy。

下一版从 [35 项变更](../build/integration_16_0_26/touched.json)、[输入](../build/integration_16_0_26/input.json)与[输出及逐包摘要](../build/integration_16_0_26/release.json)局部接续。保留 `client/leaderArt.ts`、`eliteArt.ts`、首领和精英预警前景边线、图鉴取格、试衣资源目录与星兽调度。保留 `previous` 和 `retired`。
