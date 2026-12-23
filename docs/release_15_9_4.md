# 无尽荒境 dev.15.9.4 · 复活保护

2026-12-23　RV01-PUB。用户批准 [RV01 R1 手机稿](art/rv01/rv01_r1.png)，并要求“你合并到公共包里面”。本版从 [dev.15.9.3](release_15_9_3.md) 接续，保留 CB01 战斗、CB02 怪物美术和攻击预警。合入范围限于 [复活保护](rv01.md)，保留原来的存档、装备、联机协议和战斗数值。

[触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页版](../index.html) · [微信包](../releases/dev15.9.4/endless-wx-v0.9.0-dev15.9.4.zip) · [抖音包](../releases/dev15.9.4/endless-tt-v0.9.0-dev15.9.4.zip) · [本机四人包](../releases/dev15.9.4/endless-mini-party-v0.9.0-dev15.9.4.zip)

四人包完整解压后，用 Node.js 24 运行 start-mini.cmd。单机可直接打开包内 build/mini/mini-wx.html。

## 战斗中的变化

在安全点复活后，角色满血，保护 8 秒。队友救起后保护 3 秒，营地传送保护 2.4 秒，原有保护更长时保留余量。护盾只免伤，怪物仍会接近。单人复活清除上次受击动作和扣血红字，保护到期时消除计时浮点余差。

| R1 状态 | 公共构建运行截图 | 核对结果 |
| --- | --- | --- |
| [刚复活](art/rv01/start.png) | [微信剑士](art/rv01/public_wx_clear.png) · [抖音法师](art/rv01/public_tt_start.png) · [网页](art/rv01/public_web.png) | 盾光位于角色两侧，头顶显示「保护中 8 秒」，人物和朝向清晰 |
| [首领预警](art/rv01/warn.png) | [保护剩余 1.2 秒](art/rv01/public_wx_warn.png) | 最后 2 秒转金色。预警时收起盾光，保留倒计时、震地范围和逃生箭头 |
| [保护到期](art/rv01/end.png) | [同场景归零](art/rv01/public_wx_end.png) | 盾光和倒计时同步撤掉，危险提示保留 |

截图来自本地 Edge。微信模拟 390×693，抖音模拟 360×640。测试使用预置存档复现倒地、复活及首领预警。临时离线样例和专项存档前缀未进入公共包。

## 验收与交接

- 在 build/integration_15_9_4 中通过严格编译及 TEST_PUBLIC_SPLIT=1 的 358 项串行测试。工作区单独通过严格编译和 18 项复活、生存与战斗回归。
- rv01-ui 通过双职业倒地、复活、暂停停表、读档续时、末秒、到期与减弱动态效果检查。mini-ui、mini-party-ui、mini-wardrobe-host、cb01-web、party-ui 和 ui 通过，覆盖触控、坏档保护、换装、四人救援、离队重连和平台存档隔离。
- 使用 `node tools/build-mini.mjs --public-split --reuse` 和 `tools/pack-mini.ps1 -Version 15.9.4`。微信和抖音各主包 2,911,018 字节，总包各 8,482,278 字节。保留六分包、90 条音频、Three.js 许可、browser-only. 前缀和本机 4399 服务。
- 切换前对照上一版检查全部 292 个公共文件，仅替换网页脚本、两端脚本、三个试玩页面和两份体积清单。两端 ZIP 各 143 项，四人包 52 项，逐项核验文件和哈希。项目根目录和 releases/dev15.9.4 的三份包均与整合归档一致。
- 从项目根目录运行 `node build/integration_15_9_4/publish.mjs --check` 可复核本次公共构建。[变更清单](../build/integration_15_9_4/delta.json)记录新旧哈希，previous 目录保留 8 个旧文件。回退前确认当前文件仍匹配清单，再按原路径还原并切回 [上一版下载包](../releases/dev15.9.3/)。
- 未合入 HF01 红闪和 ER16-B 装备经济。未测微信、抖音原生开发工具、手机真机、真实弱网和长时性能。未向平台提交审核。
