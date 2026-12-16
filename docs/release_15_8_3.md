# dev.15.8.3 高清六分包公共测试

[公共触控试玩](../build/mini/晨曦谷-触控试玩.html) · [微信](../endless-wx-v0.9.0-dev15.8.3.zip) · [抖音](../endless-tt-v0.9.0-dev15.8.3.zip) · [本机四人](../endless-mini-party-v0.9.0-dev15.8.3.zip)

从 build/integration_15_8_2 局部合入高清加载、图集取帧、画质和音乐回退。保留远程怪、原存档、4399、职业、战斗与网页 client/play.js。未整体带入背包交互、图鉴练习和地图专项。青玉花园及装备使用高清素材，原背包交互保持不变。

进入战斗后暂停，点击音量上方的画质按钮。默认自动，仅 Wi-Fi 下载。选角加载人物包，战斗补怪物和地形，背包与图鉴按需载入，扩展音乐首次播放时加载。下载异常继续用基础图和基础音乐，切换画质或网络后可重试。HTML 使用内嵌图片模拟分包，保留 browser-only. 存档前缀。七牛资源目录见[独立构建说明](subpackages.md)，公共版未配置云地址。

## 本轮验收

归档 build/integration_15_8_3。两端各 2,908,030 字节主包，六个分包合计 5,292,614 字节，整体各 8,200,644 字节。[微信明细](../build/integration_15_8_3/build/mini/wx-sizes.json)和[抖音明细](../build/integration_15_8_3/build/mini/tt-sizes.json)按本地文件统计。

严格编译、[319 项串行回归](../build/integration_15_8_3/serial.log)、[双端触控](../build/integration_15_8_3/mini-ui.log)、[四人重连](../build/integration_15_8_3/mini-party-ui.log)、无 DOM 初始化、穿戴保存和图集回退通过。双平台 ZIP 各 141 项、四人 ZIP 48 项逐文件 SHA-256 通过。四人包解压启动，两端页面均返回 200。公共目录 287 个文件与三份 ZIP 和候选一致。原 247 个文件保留在 previous/build/mini，旧版 ZIP 保留。

后续接续本版或更新的公共归档。按 [AGENTS.md](../AGENTS.md) 在干净候选目录构建，保留六分包源文件、高清清单、基础图和远程怪配置。未上传微信、抖音和七牛云，未验收平台编译、真机下载、长期弱网或峰值内存。
