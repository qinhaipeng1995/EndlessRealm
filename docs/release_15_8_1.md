# dev.15.8.1 普通怪追击修复

[触控试玩](../build/mini/晨曦谷-触控试玩.html) · [网页战斗](../index.html) · [微信](../endless-wx-v0.9.0-dev15.8.1.zip) · [抖音](../endless-tt-v0.9.0-dev15.8.1.zip) · [本机四人](../endless-mini-party-v0.9.0-dev15.8.1.zip)

以 dev.15.8 归档为基线，仅合入[追击调整](pursuit.md)及回归。原有波末撤退、首领与精英规则、平台存档和 4399 服务地址保留。先前存档中已开始撤退的怪物仍会完成撤退。工作区地图、青玉白袍背包增量未打入本版。

候选在 build/integration_15_8_1。严格编译和[299 项串行回归](../build/integration_15_8_1/serial.log)通过。微信、抖音各 4,042,876 字节，两个平台包各 121 项，四人包 46 项，逐项比对 SHA-256 通过。首次沙箱 Edge 启动失败，本机重跑[双端四人重连](../build/integration_15_8_1/party-check.log)通过。

[双端触控](../build/integration_15_8_1/touch-check.log)、营地传送及离线存档通过。已切换公共入口，246 个公共文件与 3 份 ZIP 均与候选逐字节一致。替换的 6 个旧文件备份在候选目录 previous，旧版 ZIP 保留。

未测手机真机、长时间弱网、平台开发者工具和审核，未上传外部平台。
