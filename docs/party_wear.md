# 晨曦谷 · 联机穿戴与套装对照

[离线试衣间](../build/party_wear/outfits.html) · [微信模拟](../build/party_wear/build/mini/mini-wx.html) · [抖音模拟](../build/party_wear/build/mini/mini-tt.html)

## 显示与交互

角色穿戴后，战场和队友视角共用八个部位的图层顺序、外观轮廓、动作锚点。晨风双翼、星砂星芒、青岚叶冠沿用现有套装编号。强化达到 +10 时主手出现更厚的金边。披风保留布料高光，肩甲和衣摆改用弧线。队友省略模糊光效，简化部分小配件渐变，避免多人重叠时的过度发光。使用既有 B 版角色图集和实时绘制的服饰，未新增贴图分包。现有背包立体模型独立渲染。

离线试衣间沿用小游戏绘制函数，展示剑士和法师各三套搭配。按待机、跑动、出手、受击、倒地切换动作，底部切换视角和穿戴。固定八件史诗和主手 +12 仅用于离线预览，页面不连接服务器、不写存档、不增加首屏入口。

## 联机和异常

客户端从服务器的 look.sets、look.qualities、look.glow 读取套装、品质和主手强化。其他部位的强化数值不公开。缺失品质按普通处理，空槽或越界套装跳过，无外观时只画基础角色。保留旧协议，未修改掉落、强化、账号资产、跨世界和平台隔离规则。

## 验收

从项目根运行 `node tools/build-party-wear.mjs`，基线为 build/field_stream。运行 `node tools/party-wear-preview.mjs` 与 `node tests/party-wear-preview.mjs` 生成并检查独立试衣间。切换至 build/party_wear 后执行以下命令。

```powershell
node --test tests/party-wear.test.mjs tests/appearance.test.mjs tests/peer-motion.test.mjs
node tests/mini-ui.mjs --regions
node tests/mini-wardrobe-host.mjs
node tests/mini-party-ui.mjs --awake --outfits
node tests/mini-party-ui.mjs --awake --awake-tt --outfits
```

严格类型检查、234 项串行回归、双端模拟、四窗口独立测试角色、旧外观兼容与 320 像素宽离线页面通过。两职业三套装分别比对 11 个基础姿态和 84 组跑动锚点的绘制路径。四席验证八部位、主手强化、觉醒、离队重入、前后台恢复与平台隔离。主包各 2,841,484 字节，全包各 8,459,304 字节。公共版本未切换。真机帧率、跨设备联机、真人审美及大规模并发待验证。

![套装对照页](art/party_wear_sets.png)

![微信模拟四席穿戴](art/party_wear_wx.png)

