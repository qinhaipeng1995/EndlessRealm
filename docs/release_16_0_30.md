# 无尽荒境 dev.16.0.30 公共测试

2026-12-24　接续 [dev.16.0.29](release_16_0_29.md)，按用户批准的 [JV04-01～03 R1](art/jv04/review.md) 合入六种常见怪与三种远程威胁。

[运行画面与原稿](art/jv04/play/index.html) · [微信触控试玩](../build/integration_16_0_30/build/mini/mini-wx.html) · [抖音触控试玩](../build/integration_16_0_30/build/mini/mini-tt.html) · [开发与验收](jv04.md)

## 画面变化

- 蜜橙果冻、青柠跳跳、石壳团子、星芒水灵、角角冲锋手、琥珀近卫采用批准稿的立体造型，战斗和图鉴统一。保留地域、精英与首领各自的识别点。
- 豆荚团子的种子在绿色主体外增加深色底和淡黄边，弱动效保留高光。月光蝙蝠发射三枚紫色月牙。毒菇投手抛出独立毒瓶，毒池画在角色脚下，倒计时与边缘提示可见。
- 保留职业动作、试衣、六分包、服务器、联机协议和存档。没有改变射速、判定半径、伤害、毒层或掉落。

## 本地测试包

| 下载 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信小游戏](../releases/dev16.0.30/endless-wx-v0.9.0-dev16.0.30.zip) | 167 | `a993ebcb2070445b6f4e70f4fb4343f87a64f019fee39437443d6c7d19c9985e` |
| [抖音小游戏](../releases/dev16.0.30/endless-tt-v0.9.0-dev16.0.30.zip) | 167 | `fc915588817c79967bc1f5236f1acdc2381a271468c4962756c3662a03d8146b` |
| [小游戏四人包](../releases/dev16.0.30/endless-mini-party-v0.9.0-dev16.0.30.zip) | 67 | `f15665d13145233d41266b0f607b4eeb9bbc73fb1760bd6f6e60619f4a5f97d1` |
| [网页四人包](../build/integration_16_0_30/build/jv04/endless-web-party-dev16.0.30.zip) | 196 | `ced087b1710ef1bfe685efac9fb3a9cddf7d403c0c2e8dc214135ef77844c8f4` |

四人包完整解压后运行对应的 start-mini.cmd 或 start-party.cmd。微信与抖音各保留六个分包，主包各余 69,497 字节。此处为项目本地公共测试包，未上传平台。

## 验证与后续接续

[705 项整合测试](../build/integration_16_0_30/serial.log)和[发布后 55 项公共专项](../build/integration_16_0_30/public-tests.log)均通过。已核对 [340 个公共文件](../build/integration_16_0_30/public-check.log)、[解压联机](../build/integration_16_0_30/public-party.log)和[网页四人包](../build/integration_16_0_30/public-web.log)。主图为固定进度下的游戏运行截图，小游戏由浏览器模拟宿主。仍需在真机复核户外草地可见度和低端设备长局表现。

下组从 build/integration_16_0_30 的 [touched.json](../build/integration_16_0_30/touched.json)、[input.json](../build/integration_16_0_30/input.json) 和 [release.json](../build/integration_16_0_30/release.json) 局部接续。保留客户端新分格及工具保护，六分包继续使用新怪物图集。previous 和 retired 只用作本次切换前的归档。
