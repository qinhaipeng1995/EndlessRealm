# V0.9.0-dev.15 · 花园换装公共测试版

[公共触控试玩](../build/mini/晨曦谷-触控试玩.html) · [本版留存试玩](../build/integration_15/build/mini/晨曦谷-触控试玩.html) · [直接试穿，不读写存档](../build/wardrobe/dev15/index.html) · [浏览器冒险](../index.html)

| 原设计图 | 微信入口模拟运行 | 触控详情 |
| --- | --- | --- |
| ![设计](art/inventory.png) | ![微信模拟](art/dev15_mini_wx_bag.png) | ![抖音模拟](art/dev15_mini_tt_bag_detail.png) |

[剑士换装体验截图](art/dev15_overview_sword.png) · [法师换装体验截图](art/dev15_overview_mage.png) · [图集降级](art/dev15_mini_wx_fitting_flat.png)

## 入口与操作

打开普通背包先看居中角色、八槽、三项装备加成和五列三行物品。点击选择后展示对比与操作。拾取定位、首件装备等场景可直接展开。触控点整理筛选或排序，点详情中的更多进行锻造。横拖转身，轻点角色试穿，明确穿卸才提交。手动切换图集或三维引擎不可用时仍可正常换装。换装后保留面板，版本冲突或写入失败时提示。

参考图用于造型和布局。真实物品格只显示已有装备，保留锁定、强化、提升和未读标识。截图为 Edge 模拟与预设样例，非原生真机。立体模型与原设计的五官、发束和衣料细节仍有差异。

## 整合与验收

从 build/integration_14_1 复制稳定工程，在 build/integration_15 合入换装模块、双职业造型、动作锚点、图集、主题与测试。保留原协议、资产结算、存档及其他已发布功能。未合入同时开发的走攻、职业、音频、图鉴与生存反馈专项。交接时从本版隔离副本继续增量，避免用开发目录直接覆盖发行包。

- 独立目录严格编译及 234 项自动化测试通过。通过 mini-wardrobe-host、mini-ui、mini-party-ui、wardrobe-trial、wear-ui、ui、pickup-ui、pickup-party、party-ui。覆盖轻点与旋转、试穿、属性变化、背包不自动关闭、掉落定位、强化、失败回退、断线重入和平台隔离。无 DOM 宿主检查验证启动及穿戴保存。
- 微信和抖音单端代码与资源分别为 3,915,938 字节，各 35 文件。本机四人包 43 文件。归档逐项校验，解压后两端页面 HTTP 200。公共脚本、试玩、项目目录和三个包共 77 个文件通过 SHA-256 对照。上一版保存在 build/integration_15/previous，原 dev.14 与 dev.14.1 归档保留。
- 未做原生设备编译、长期内存、帧率、弱网跨设备和正式部署。三维能力受宿主离屏画布与 WebGL 2 支持影响。本机四人包只用于隔离目录的本机测试，禁止覆盖现有数据库。

| 文件 | SHA-256 |
| --- | --- |
| [微信](../endless-wx-v0.9.0-dev15.zip) | F3F7C5D8BBF9DB8433B636A2C08ED4F28854C918F83BBDD0B0AFB1CAF124C04A |
| [抖音](../endless-tt-v0.9.0-dev15.zip) | 50B4F0C9F6D3B789992EFADFD4D42A6F6664464EAD64849E0E9DBA234045F1EE |
| [四人本机](../endless-mini-party-v0.9.0-dev15.zip) | 8625CAF0FDC3F2E46E52BB790DF16D6EEED911348E201293714A4888728E5B3A |

## 素材来源

内置 imagegen 参考项目 inventory.png 生成独立空景 wardrobe_garden.png（exec-33e67781-8825-49be-927b-bbc07dfaef49）与透明物品图集 wardrobe_items.png（exec-7523a01f-766b-4843-b553-1786ce5d255e）。原件在 docs/art。运行 node tools/bake-wardrobe.mjs 输出两端 WebP，client/wardrobeItems.ts 映射职业与部位。角色与界面均为运行时绘制，三维引擎许可随包保留。
