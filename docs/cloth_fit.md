# 晨曦谷 · 战场立体服饰

[离线试衣间](../build/cloth_fit/outfits.html) · [微信模拟](../build/cloth_fit/build/mini/mini-wx.html) · [抖音模拟](../build/cloth_fit/build/mini/mini-tt.html)

穿戴或试穿时，按基础职业、部位、套装和品质选择服饰。晨风剑士采用青玉白袍，星砂以弧形披风及星线区分，青岚使用叶形分片。衣领和腰带跟随胸腰位置，受击与倒地限制转角，靴饰跟随双脚。下装的腰带绘制在袍身之上。

试衣间可选择整套、按上衣分组的混搭或缺图回退，切换六档品质。主手固定强化 +12。五种动作、本人和队友视角、卸装仅改变演示，未增加首屏入口。实战沿用本地穿戴与服务端公开外观字段，不修改存档、跨世界资产或平台隔离规则。

## 素材与构建

使用 client/tailoring.ts 的袍身、披风、发饰和 client/modelParts.ts 的几何组件制作肩甲、腰带、靴饰。由 Three.js 离线渲染成六行六列的 [36 格图集](art/cloth_fit_atlas.png)，战场按动作锚点分层绘制。角色原图仍含底衣和围巾，局部会露出原色。缺失或尺寸错误时走原有矢量绘制。

1. 在根目录运行 `node tools/bake-cloth-fit.mjs` 生成 576×576 的 cloth_fit.webp。该图为双端战场通用基础素材，71,438 字节，常驻图像按 RGBA 估算增加 1.27 MiB。
2. 运行 `node tools/build-cloth-fit.mjs`，接续 build/party_wear，严格编译并重建六分包。每端主包 2,914,261 字节，全包 8,532,081 字节。主包距项目上限还余 85,739 字节。后续大型服装优先按需加载。完整重建后[291 个文件哈希](../build/cloth_fit/rebuild.json)与此前验收包一致。
3. 运行 `node tools/party-wear-preview.mjs --fit` 和 `node tests/party-wear-preview.mjs --fit`。在 build/cloth_fit 内运行 `node --test tests/cloth-fit.test.mjs tests/party-wear.test.mjs`，并沿用[联机穿戴验收](party_wear.md)的双端命令。

## 验收记录

237 项串行回归通过。混搭检查覆盖两职业各 11 个基础姿态和 84 种跑动组合，验证裁图范围、图层顺序和本人、队友一致性。独立预览检查三种模式、六档品质、双视角、五种动作、卸装和 320 像素宽显示。双端触控、无 DOM 初始化、四窗口觉醒和重连已通过。模拟图像占用见[图集报告](../build/cloth_fit/build/atlas-budget.json)。原生真机帧率、弱网、跨设备联机和大规模同屏待验证。未切换公共包。

![试衣间截图](art/cloth_fit_sets.png)

![抖音四人模拟截图](art/cloth_fit_party.png)
