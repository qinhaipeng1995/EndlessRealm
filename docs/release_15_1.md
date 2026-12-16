# dev.15.1 人物动作公共测试版

[触控试玩](../build/mini/晨曦谷-触控试玩.html) · [近景演示](../build/motion_15_1/index.html) · [动作表](../build/motion_15_1/cycle.png)

## 范围与素材

以 build/integration_15 为基线，验收副本 build/integration_15_1。保留花园、立体图标、背包试穿和图集降级。微信、抖音各增加一张 run_legs.webp，更新 game.js。四人包调整对应两个 HTML 与 configs/mini.ts 资源清单。没有更换服务端、世界、装备结算或存档规则。独立试炼及其他会话开发中的玩法不随包发布。

工具 tools/bake-stride.mjs 使用项目 Three.js 和原创腿部几何，按 client/legCycle.ts 中的髋、膝、踝姿势离线渲染。两职业各 12 格，合计 1152×448，56,092 字节，RGBA 解码约 1.97 MiB。运行时按距离取帧，沿用原上身与武器图集。普通浏览器的 hero_states.webp 与小游戏同源，分别置于各自资源目录。现有实时 3D 实验模式沿用关节动画。

运行 `node tools/bake-stride.mjs` 重新烘焙，`node tools/build-motion.mjs --next` 生成独立演示。运行 `node tests/runner-ui.mjs` 和 `node tests/stride-ui.mjs --next` 检查 24 个迈步姿势、12 个攻击与待机姿势及反向、暂停、受击。截图使用 Edge 模拟渲染。

## 已测与未测

- 严格编译通过。首次并行执行多个浏览器和测试任务时，独立同步样例中好友轮询返回一次 409。该测试耗时超过示例的 4500 毫秒离线阈值。单独复测 2 项通过，限制测试并发后 `node --test --test-concurrency=3 tests/*.test.mjs` 全部 238 项通过。未改服务端或放宽断言。
- Edge 检查 ui、wear-ui、pickup-ui、pickup-party、party-ui、mini-ui、mini-party-ui。验证换装、重复拾取、双端离线存档、组队、重入与平台隔离。mini-wardrobe-host 检查无 DOM 环境的启动和回退。
- 单端代码及资源 3,975,837 字节。微信与抖音各 36 个文件，四人包 43 个文件逐项验证；解压后两端页面均返回 200。公共入口、演示和包合计 88 个文件与验收副本一致。原 dev.15 包保留。
- 未测低端真机帧率、内存峰值、跨设备弱网或平台审核。本机四人包只用于本地测试。后续整合核对职业模块与这个版本的差异，不用早期候选覆盖已验收模板。

## 归档 SHA-256

| 包 | SHA-256 |
| --- | --- |
| [微信](../endless-wx-v0.9.0-dev15.1.zip) | DBD81AEA7FB56CA82BADD57567CEC93CE03AD18CE024BCF67861E8FE33622189 |
| [抖音](../endless-tt-v0.9.0-dev15.1.zip) | 91DF73CD34A3F38C3C6D414CD032DCFBFA579E63F5210335089A730251EB2FC1 |
| [本机四人](../endless-mini-party-v0.9.0-dev15.1.zip) | C950C90CF442132D27307BAB186E111F2ECD2254FBD237FBE721BE8C686F12E7 |
