# 世界地图 · 晨曦谷沙盘

## 战斗地图按钮与六分包

[微信模拟](../build/map_button_15_9/.test-mini_wx_map_button.png) · [抖音模拟](../build/map_button_15_9/.test-mini_tt_map_button.png) · [六分包试玩](../build/map_button_15_9/build/mini/mini-wx.html)

沿用 canExplore 和原触区。使用 tools/bake-map-button.mjs 将 [按钮原图](art/map_button_v1.png) 烘焙成 112 × 112 的 WebP，4,750 字节。战斗界面以 56 × 56 绘制，主包独立加载，失败回退旧图标。网页按钮保留地图替代文字。无存档、联机和导航规则变化。

本轮 node tools/build-map.mjs 从 build/integration_15_9_detail 局部合入地图及按钮，输出 build/map_button_15_9，使用 --public-split 重新烘焙。两端各 2,990,659 字节主包，总计各 8,283,273 字节。主包剩余 9,341 字节，公共接续需重测。严格编译、8 项地图与入口测试、双端触控、无 DOM 回退、网页遗迹、四人重连通过。共享开发副本另有图鉴演示 pending 断言失败，未带入该分支。未测真机，未切换公共包。原地图专项 build/map_trial/build/mini 已同步 293 个文件并核对 SHA-256，旧副本在同级 mini_before_button。

## 首轮地图记录

[原稿](art/world_map_concept_v1.png) · [直接体验](../build/map_trial/map.html) · [运行截图](../build/map_trial/map.png) · [完整触控试玩](../build/map_trial/build/mini/mini-wx.html)

触控版打开地图后，拖动平移，减加缩放，定位按钮回到角色。轻点已探索的地标或地面后确认目的地。保留近营、遗失箱、巡查、遗迹、首领战利品切换与清除导航。危险、波次和探索数来自本局。地图按真实河道、桥和出生地投影，草甸小径仅为装饰。多人沿用原有分区报告和个人掉落。没有新增存档字段、服务器命令或资产写入。

直达预览使用固定样例，展示选中营地、缩放、选点与切换信息。营地列表键在样例中聚焦近营，关闭进入完整触控试玩。完整游戏保留营地列表和真实导航。传统网页入口保留原有六项工具布局，共用地形与地标。

## 制作与验收

- 按原稿 941 × 1672 映射至 390 × 693。标题、边框、云边、按钮、营地插画及七个独立图标由 tools/bake-map-frame.mjs 提取。原稿动态文字清空后按选点绘制。map_meadow.png 和 map_sprites.png 用 imagegen 参考原稿生成。tools/bake-map.mjs 压缩补充图集。资源缺失时保留基础绘制和点击。
- 运行 node tools/build-map.mjs 后进入 build/map_trial，运行 node tests/map-preview.mjs、node tests/ruin-ui.mjs、node tests/mini-ui.mjs。未覆盖公共试玩。只重建地图副本时直接使用已烘焙 WebP。
- 严格检查、地图与首领掉落 6 项、浏览器遗迹导航、微信和抖音模拟通过。核对[遗失箱](../build/map_trial/lost.png)、[双图缺失回退](../build/map_trial/fallback.png)和[抖音模拟](../build/map_trial/.test-mini_tt_map.png)。独立快照两端各 4,181,836 字节，公共合包后需重新核算。未测真机、多人重连和低端机帧率。

## 换装立体模式分析

[目标](art/wardrobe_concept_v1.png)与[立体模型样例](../build/wardrobe/portrait/.test-mini_tt_bag.png)对照。触控 Fitting 使用 288 方形离屏画布，普通展示边长 185，浏览器工作室默认 384。实时模式复用 makeHero 和换装关节，小游戏 overlay 跳过实时阴影。金属分类、高光、局部遮蔽、眼部眨动和脚底接触阴影已有实现。

建议在独立试衣副本先解决构图。按角色投影包围盒适配两列装备间的净空，头顶避开职业条，脚底固定在台面，背景仅虚化远景。用专用发片、衣摆内外层和袖口厚度还原轮廓，烘焙发束遮蔽与金边纹样，保留实时旋转、眼睛和配装关节。图集作为原有回退。验收需对照两职业正侧背、眨眼、八槽试穿和低能力回退。本轮未改角色模型。
