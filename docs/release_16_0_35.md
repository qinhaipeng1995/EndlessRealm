# 无尽荒境 dev.16.0.35 公共测试

2026-12-24　接续 [dev.16.0.34](release_16_0_34.md)，合入 [JV06 R2 三首领与精英战斗精修](jv06_r2.md)。[R1 与本版三端实绘](art/jv06/r2/public/index.html)可切换首领、招式、时刻和平台。另有 [独立候选 11 段动作回放](art/jv06/r2/index.html)与 [最终构建 96 怪四人同屏](art/jv06/r2/public/crowd.html)。

[微信预览](../build/mini/mini-wx.html) · [抖音预览](../build/mini/mini-tt.html) · [网页单机](../index.html) · [本机四人启动](../start-party.cmd)

## 本版可测内容

- 果冻王蓄力压低、起跳、落地回弹。看血条和披风跟随、脚下阴影与橙色弹波。
- 石壳长老分段抬爪和点亮晶簇，三处落点增加岩层和青晶裂纹。星芒女王分开驱动翼尖、短杖与裙摆，命中星核放在人物身后，狂暴时五个落点保持可辨。
- 震地、双星、疾冲、弧光横扫和空心雷环沿用原判定。看精英肩章、撤离提示、冲锋方向与雷环内外沿。摇杆压住环带时减淡，拖动范围不变。
- 玩家密集时加粗边线，收起贴身觉醒装饰与普通朝向提示。超过 24 只怪时精简关节分层。沿用原图集和基础图回退。首领贴近顶栏时收起重复名称，离开后恢复，保留头顶血条与方向提示。没有新增物种、贴图页或付费模型。

## 下载

| 文件 | 内容 |
| --- | --- |
| [微信](../releases/dev16.0.35/endless-wx-v0.9.0-dev16.0.35.zip) | 169 项 |
| [抖音](../releases/dev16.0.35/endless-tt-v0.9.0-dev16.0.35.zip) | 169 项 |
| [小游戏本机四人服务](../releases/dev16.0.35/endless-mini-party-v0.9.0-dev16.0.35.zip) | 70 项 |
| [网页四人版](../build/integration_16_0_35/build/jv06-r2/endless-web-party-dev16.0.35.zip) | 201 项，解压后启动 start-party.cmd |

微信和抖音各保留六分包，主包各 2,888,073 字节，余 111,927 字节，总包各 11,191,010 字节。保留原存档、四人房规则、4399 服务地址、PW03、UX17、职业与装备绘制及 AD01 模拟视频。没有上传平台。

## 验收和接续

- [严格编译](../build/integration_16_0_35/strict.log)、[775 项串行](../build/integration_16_0_35/regression.log)、[双端界面](../build/integration_16_0_35/mini.log)、[试衣间](../build/integration_16_0_35/wardrobe.log)、[四人联机](../build/integration_16_0_35/party.log)与[候选汇总](../build/integration_16_0_35/checked.json)通过。
- 首轮网页校验把远征手记头像当成首领战斗帧。[分层追踪](../build/integration_16_0_35/layers.log)确认战斗图宽 960 像素、图标图宽 480 像素。修订测试仅采集接收移动输入的战斗画布，保留帧序、分辨率、半径和数量断言。常态取景使用亮相页的跳过入口，避免把大图特写当作正常战斗距离。
- [134 项公共专项](../build/integration_16_0_35/public-focus.log)、[三端首领与五招](../build/integration_16_0_35/public-jv06.log)、[本地基础图](../build/integration_16_0_35/public-low.log)、[双端图鉴与存档隔离](../build/integration_16_0_35/public-guide.log)、[联机](../build/integration_16_0_35/public-party.log)、[三份下载包](../build/integration_16_0_35/public-download.log)、[解压回退](../build/integration_16_0_35/public-packed.log)、[网页四人包](../build/integration_16_0_35/public-web-qa.log)与[原图对照检查](../build/integration_16_0_35/public-gallery.log)通过。
- [15 项局部改动](../build/integration_16_0_35/touched.json)包含 13 项表现和 2 项测试。按 [输入](../build/integration_16_0_35/input.json) 和 [发布清单](../build/integration_16_0_35/release.json) 局部接续。[344 个公共文件复核](../build/integration_16_0_35/check.log)，其中构建更新 8 个。保留 [回退副本](../build/integration_16_0_35/previous/)。
- 整合后又用同一批本机四人房快照验证 [微信模拟](../build/integration_16_0_35/crowd-wx.log) 和 [抖音模拟](../build/integration_16_0_35/crowd-tt.log)，每端 8 类招式、每招 2 帧。切换后按游戏脚本和图像内容重新核对。
- 画面来自本机 Edge 双端模拟和网页。四人贴身同位时名牌与人物可能相叠，未验证实体手机持续帧率或内存。等级同步旧用例在[原版与 R2 相同的 8 个种子](../build/dev16/JV06-R2/sync-probe.log)中出现近战未命中，本版没有改动战斗逻辑。
