# 无尽荒境 dev.16.0.27 公共测试

2026-12-24　接续 [dev.16.0.26](release_16_0_26.md)，按已批准的 [JV05-01～03 R1](art/jv05/review.md) 合入六地域怪，保留首领、精英、星兽与觉醒、御剑使 R7、试衣、弱网修复、原存档和联机规则。

[地域图鉴与战斗对照](jv05.html) · [实现与验证](jv05.md) · [离线触控试玩](../build/integration_16_0_27/build/mini/晨曦谷-触控试玩.html)

## 下载

[微信小游戏](../releases/dev16.0.27/endless-wx-v0.9.0-dev16.0.27.zip) · [抖音小游戏](../releases/dev16.0.27/endless-tt-v0.9.0-dev16.0.27.zip) · [小游戏四人包](../releases/dev16.0.27/endless-mini-party-v0.9.0-dev16.0.27.zip) · [网页四人包](../build/integration_16_0_27/build/jv05/endless-web-party-dev16.0.27.zip)

四人包完整解压后使用 Node.js 24.22 或更新版本。网页运行 `start-party.cmd`，端口 4398。小游戏运行 `start-mini.cmd`，端口 4399。平台、账号和存档隔离规则沿用前版。

## 本版变化

打开怪物图鉴的「地域」，可依次查看藤蔓飞兔、幽灯灵龟、冰晶水灵、熔芯果冻、龙骨冲锋手、虚空近卫。进入详情后点击「地域试炼」。近卫两种形态同屏对照。六地域共七形态、28 格动作，战斗与图鉴共用图集。两冲之间保留单箭头，蓝盾提示改用物理攻击。冰爆锁起手落点，熔芯果冻原地喷火。只调整表现，战斗数值、掉落和存档格式不变。

## 验收

- 严格编译、[684 项串行](../build/integration_16_0_27/serial-final.log)、双端模拟、网页七形态及实验立体模式、四人穿戴与觉醒、离队重入、无 DOM 回退和 [旧档迁移](../build/integration_16_0_27/upgrade.log) 通过。归档与通过预合并验证的 1,159 个输入和构建文件逐一相同。前期图鉴测试和截图等待调整见[验证说明](jv05.md)。
- [发布后 113 项专项](../build/integration_16_0_27/public-tests.log) 通过。微信和抖音的高清、基础图各 13 个固定时点，公共包实绘 52 张与验收归档一致。比较页已检查 390 和 1280 宽度。未做真实手机帧率、耗电、发热或外网压测，未上传平台，未使用 Meshy。
- 两端主包各 2,961,267 字节，余 38,733 字节，怪物分包 1,576,728 字节，含六个分包共 11,142,978 字节。保留原双端存档键与 90 条音频。新图 `region_forms_d21f72c1fd068e3e.webp` 仅进入怪物高清分包，主包基础图 57,016 字节。
- 共核对 338 个公共文件、28 项源码和素材变化，12 项构建变化，旧高清图两份已移入 `retired`。小游戏四人下载件解包启动、两端入口与四席验证通过，网页四人包解包启动并逐项核对资源。前版发行包保留。

| 发行件 | 文件数 | SHA-256 |
| --- | ---: | --- |
| 微信 | 166 | `5353a0bba13686d7bb48278355566c86769c4cb950c6074a10bc653e702a98df` |
| 抖音 | 166 | `96bfd31f7ac3ce2019899618b2aafff7a284b314297c678804f5260e267bc647` |
| 小游戏四人 | 67 | `63207e8f5651e6cb133d3888d395d27b48578c087674f8b362a23329521b721c` |
| 网页四人 | 193 | `b4826024776efdca7f36c14e6a32f982f562e04d0fb13cbbdbcbd456eeeabdfb` |

后续从 [build/integration_16_0_27](../build/integration_16_0_27/) 的 [touched.json](../build/integration_16_0_27/touched.json)、[input.json](../build/integration_16_0_27/input.json) 和 [release.json](../build/integration_16_0_27/release.json) 核差。保留 `previous`、`retired`、地域图鉴、双端提示与 `tools/bake-jv05.mjs` 的双档采样。
