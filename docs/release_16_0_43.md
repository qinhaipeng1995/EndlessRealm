# dev.16.0.43 · 血怒战士三套八槽

2026-12-24　JV07-RAGE-PUB 接续 dev.16.0.42，已切换网页、微信、抖音的本地公共测试构建。

[公共版运行截图](art/jv07/pub_43/index.html) · [触控试玩](../build/mini/晨曦谷-触控试玩.html) · [独立原型和制作说明](jv07_rage.md)

![微信宿主模拟的三套重甲](art/jv07/pub_43/sets.png)

## 下载

- [微信小游戏](../releases/dev16.0.43/endless-wx-v0.9.0-dev16.0.43.zip) 和 [抖音小游戏](../releases/dev16.0.43/endless-tt-v0.9.0-dev16.0.43.zip)，各 174 项。
- [小游戏联机服务](../releases/dev16.0.43/endless-mini-party-v0.9.0-dev16.0.43.zip)，70 项。
- [网页四人包](../build/integration_16_0_43/build/jv07-rage/endless-web-party-dev16.0.43.zip)，202 项。

## 角色适配

沿用获准下载的晨风样模与已确认的血怒战士独立试玩。三套共用人物和骨架。武器、头盔、上衣、下装、鞋子、项链、戒指、手镯按槽号读取现有穿戴或试穿数据。卸下武器后显示职业默认剑，全卸后显示深红内衬。未增加第三方调用、上传或积分消费。

- 试衣间使用轻量立体网格，可横拖查看背面。共用身体以四象限贴图区分服装，套装附件独立显示。校正旋转中心，避免长剑斜向时越出画布。
- 战斗和队友按同一模型离线烘焙的 38 帧图集分层拼装。新图层沿用步相、起手、连斩阶段和武器强化数据。战斗不逐帧解算高模骨骼。试衣网格采用统一站姿，布料收缩和细小饰件精度与独立原型有差别。
- 微信、抖音保留原六分包。受包容量限制，动作图与矩形表在 monsters，试衣网格和皮肤在 music。画质、联网许可、分包加载与内存告警仍由现有逻辑控制。流畅档、资源不可用或内存降级时可见原有轻量外观。未改变职业规则、网络协议、存档键、联机服务与其他职业资源。
- 双端主包均为 2,998,880 字节，距项目上限余 1,120 字节。各端总计 13,328,104 字节。下次整合需重新核算主包。

## 验证记录

1. 类型检查与构建通过。[串行回归](../build/integration_16_0_43/regression.log) 828 项、公包切换后[专项复测](../build/integration_16_0_43/public-focus.log) 206 项全部通过。两批有重叠。
2. [自动化用例](../tests/jv07-rage.test.mjs)检查 32 组网格的全角度取景边界、三套逐槽替换和卸下、38 帧矩形边界、65,536 种组合的待机图层选择、跑攻帧可达性与换武器缓存。组合数指逻辑检查，未逐一人工审图。
3. 网页公共入口验证三套和混穿的战斗、背包、立体转身。小游戏从公共目录按发布清单逐文件核验后复制到隔离环境。[双端试衣](../build/integration_16_0_43/build/jv07-rage/public/gear.log)覆盖三套、混穿、卸装、旋转和内存告警。独立角色存档内容未被试穿和旋转改写。
4. [微信四人](../build/integration_16_0_43/build/jv07-rage/public/wx.log) 与 [抖音四人](../build/integration_16_0_43/build/jv07-rage/public/tt.log)均核对四席绘制、装备快照、强化品质、觉醒、移动、前后台和重入。另复测毒池齐射八场景、无广告位交互和四份压缩包。核对 354 个公共文件，涉及 16 个构建变化、29 个源码和资源等文件。
5. 以上为本机 Edge、宿主模拟和本地联机服务。未上传平台，未做手机真机帧率、长时间内存及所有动作逐像素穿模测量。

## 交接

[发布清单与包校验值](../build/integration_16_0_43/release.json) · [增量范围](../build/integration_16_0_43/touched.json) · [输入](../build/integration_16_0_43/input.json) · [逐项核差](../build/integration_16_0_43/source.json) · [构建和验收记录](../build/integration_16_0_43/checked.json)

从 build/integration_16_0_43 局部接续，previous 保存被替换前的文件。保留 client/rage、rageAtlas、试衣线程、mini/hd、两端角色绘制和 tools/subpackages.mjs、build-mini.mjs 的对应分包路径。原型在 build/dev16/JV07-RAGE，导出脚本在本版归档的 bake.mjs 与 baker.js，游戏直接读取已导出资源。不要把测试数据或原始 GLB 放入公共主包。
