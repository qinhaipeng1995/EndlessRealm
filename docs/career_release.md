# dev.15.2 四职业公共整合

[正式冒险](../build/career_public_15_2/release/index.html) · [触控试玩](../build/career_public_15_2/release/build/mini/晨曦谷-触控试玩.html) · [四职业试炼](../build/career_public_15_2/release/build/careers/index.html)

在正式冒险的设置中点「角色外观」，切到「实验 3D」后继续冒险。正式战斗沿用已有转职和觉醒条件。要快速对比四种觉醒，可用独立试炼的 30 级角色，不读写正式存档。

| 职业 | 正式浏览器实时模型截图 | 觉醒表现 |
| --- | --- | --- |
| 血怒战士 | [左移挥斩](../build/career_public_15_2/release/.test-career-sword0.png) | 压身蓄力，转肩甩出火星 |
| 御剑使 | [御剑领域](../build/career_public_15_2/release/.test-career-sword1.png) | 抬手聚剑，八剑分批飞出 |
| 元素术士 | [星雨降临](../build/career_public_15_2/release/.test-career-mage0.png) | 举杖腾起，冰火流星落下 |
| 星界召唤师 | [群星守护](../build/career_public_15_2/release/.test-career-mage1.png) | 展臂召唤，三只星兽环绕 |

浏览器实时模型去掉重复的平面飞剑和宠物，普通果冻受击压缩后回弹。浏览器觉醒复用现有音效开关和四组音高，小游戏复用剑士、法师两种提示音。小游戏战斗与原画使用分层纹章。未变更伤害判定、冷却、存档格式或服务端协议。

## 交付与验收

基于 build/integration_15_1 的走攻与背包副本，产物只取 build/career_public_15_2/release。上层目录仅供开发自测。保留独立试炼和走攻演示，调试开关不进入正式冒险。

| 本地候选包 | 归档文件数 | 字节数 |
| --- | ---: | ---: |
| [微信](../build/career_public_15_2/release/endless-wx-v0.9.0-dev15.2.zip) | 36 | 3419159 |
| [抖音](../build/career_public_15_2/release/endless-tt-v0.9.0-dev15.2.zip) | 36 | 3419157 |
| [四人本机](../build/career_public_15_2/release/endless-mini-party-v0.9.0-dev15.2.zip) | 43 | 6944870 |

- 严格类型检查、240 项单测、三包逐文件哈希和双端无 DOM 启动通过。
- Edge 正式入口四职业觉醒、左移和保存通过。模型切换、上下文丢失回退、试穿、换装、双端组队、离队重入和平台隔离通过。隔离版 wear-ui 用装备合计按钮定位套装详情，避免匹配两个同名入口。
- 试炼半速、暂停、单步、[反向走攻](../build/career_public_15_2/release/build/careers/reverse.png)、[背射](../build/career_public_15_2/release/build/careers/backcast.png)和[密集预警](../build/career_public_15_2/release/build/careers/dense.png)通过。走攻演示验证双职业跑步、待机和受击。截图为抽帧检查，未逐帧测量所有装备的穿插。
- 未测微信、抖音真机帧率与音频延迟、线上多人弱网。未提交平台审核。
