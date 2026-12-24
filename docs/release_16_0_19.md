# 无尽荒境 dev.16.0.19 公共测试 · 星翼转职

2026-12-23　JC01-PUB 接续 [dev.16.0.18](release_16_0_18.md)。已按用户批准的 [JC01-01 R1](jc01.md) 接入战斗中的转职入口。

[公共微信入口](../build/mini/mini-wx.html) · [公共抖音入口](../build/mini/mini-tt.html) · [网页](../index.html)

**直接试转职**　[剑士 · 抖音模拟](../build/integration_16_0_19/build/jc01/tt.html)　[法师 · 微信模拟](../build/integration_16_0_19/build/jc01/wx.html)

独立试玩从 15 级开始，点「继续冒险」，再点右侧星翼徽章。进度只留在当前页面，刷新可重选。公共入口沿用原有存档。

![批准稿与抖音运行截图](art/jc01/pub_16_0_19/comparison.png)

## 入口和操作

- 初始剑士、法师从 15 级起可查看方向。按住时下沉，抬手进入，滑出或系统取消不会选中。首次出现时徽章亮约 0.55 秒，使用界面时间，倍速不会缩短提示。
- 「稍后选择」保留按钮，选定职业后隐藏。未改职业分支、数值、存档、技能学习、拾取、好友房确认或战斗时钟。
- 设计使用 360 × 640 画面。实际绘制跟随安全区缩放，保留金翼、玉星、青底金边、文字和箭头。小游戏缺图时显示星标，操作仍可用。

| 入口 | 战场 | 按住 | 方向 | 稍后 | 已转职 | 法师 |
| --- | --- | --- | --- | --- | --- | --- |
| 微信模拟 | [查看](art/jc01/pub_16_0_19/wx_ready.png) | [查看](art/jc01/pub_16_0_19/wx_down.png) | [查看](art/jc01/pub_16_0_19/wx_branches.png) | [查看](art/jc01/pub_16_0_19/wx_later.png) | [查看](art/jc01/pub_16_0_19/wx_promoted.png) | [查看](art/jc01/pub_16_0_19/wx_mage.png) |
| 抖音模拟 | [查看](art/jc01/pub_16_0_19/tt_ready.png) | [查看](art/jc01/pub_16_0_19/tt_down.png) | [查看](art/jc01/pub_16_0_19/tt_branches.png) | [查看](art/jc01/pub_16_0_19/tt_later.png) | [查看](art/jc01/pub_16_0_19/tt_promoted.png) | [查看](art/jc01/pub_16_0_19/tt_mage.png) |

[网页 320](art/jc01/pub_16_0_19/web_320.png) · [联机服务网页 390](art/jc01/pub_16_0_19/web_390.png) · [首次提示](art/jc01/pub_16_0_19/tt_shine.png)

## 交付与验证

两端主包各 2,995,793 字节，余 4,207 字节。单端总包 10,930,153 字节。徽章取自批准稿，透明 WebP 为 84 × 84、4,976 字节。小游戏构建精简 Three.js 着色器字符串中的空白，逐行验证词法单元、指令和注释，保留许可证。前版图像、90 条音频与六分包保持原样。

| 包 | 文件数 | SHA-256 |
| --- | ---: | --- |
| [微信](../releases/dev16.0.19/endless-wx-v0.9.0-dev16.0.19.zip) | 162 | d6ef256bcf66a0cc42a18cfb6622292a6eacfc3744cf89a2f81e0d8f8fe4379e |
| [抖音](../releases/dev16.0.19/endless-tt-v0.9.0-dev16.0.19.zip) | 162 | f848e7b56120a6fc54c5c82d0d91faa74d701da2ba57360126cf827757449bbf |
| [本机四人](../releases/dev16.0.19/endless-mini-party-v0.9.0-dev16.0.19.zip) | 65 | fbe057169cbce323fcdeefb41271c8672dfd2c5077d3bb69c6aa83b3820cc0cf |

- 严格编译和 [622 项串行回归](../build/integration_16_0_19/serial-final.log)通过。[旧档接续](../build/integration_16_0_19/upgrade.log)及 [11 组界面与联机回归](../build/integration_16_0_19/ui/status.log)按最后一次结果核对。
- 网页四人联机初测在穿戴、重入环节出现等待超时，重跑发现网页从小游戏目录请求徽章时返回 404。网页改为读取服务原有的 client/assets 目录，未放宽服务器路径。新增[本地与 HTTP 加载、解码和转职检查](../build/integration_16_0_19/jc01-ui.log)，复测穿戴、离开重入、救援和倍速锁定。
- [公共专项 53 项](../build/integration_16_0_19/public-focused.log) · [公共双端及网页复测](../build/integration_16_0_19/public-ui/status.log) · [公共转职检查](../build/integration_16_0_19/public-ui/jc01.log) · [发行包解压启动](../build/integration_16_0_19/public-zip.log)。
- [公共文件和压缩包复核](../build/integration_16_0_19/public-verify.log)覆盖 330 个文件、3 份 ZIP。按[清单](../build/integration_16_0_19/release.json)局部更新 10 个构建文件与 [14 项源码、素材、测试和工具](../build/integration_16_0_19/touched.json)。上版保留在 [previous](../build/integration_16_0_19/previous/) 与原归档。
- 验收基于本机 Edge 模拟宿主、浏览器和本机四人服务。未测微信、抖音真机及公网弱网，未上传到平台。
