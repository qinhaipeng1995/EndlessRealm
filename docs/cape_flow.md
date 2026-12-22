# 晨曦谷 · 披风与肩饰动作

## CF01 R1 已获公共发布指令

2026-12-17 整理既有独立候选。用户明确要求发布本轮改动，已局部合入[公共版](release_15_9_2.md)，无玩法数值变更。以下两张 390 × 693 截图来自本机小游戏模拟，未在手机上实测。

| 图号 | 画面 | 检查重点 |
| --- | --- | --- |
| [CF01-01 R1](art/cape_flow_wx.png) | 微信四人入队 | 同屏披风轮廓、肩部和名牌 |
| [CF01-02 R1](art/cape_flow_tt.png) | 抖音离队重入 | 外观恢复、角色重叠时的辨识度 |
| [CF01-03 R1](art/cape_flow_idle.png) | 试衣间待机 | 六种造型及衣领衔接 |
| [CF01-04 R1](art/cape_flow_run.png) | 试衣间跑动 | 发尾、披风和抬腿的边界 |
| [CF01-05 R1](art/cape_flow_down.png) | 试衣间倒地 | 法师后脚和下摆的残片 |

[离线试衣间](../build/cape_flow/outfits.html) · [微信模拟](../build/cape_flow/build/mini/mini-wx.html) · [抖音模拟](../build/cape_flow/build/mini/mini-tt.html)

## 使用与表现

选「立体套装」或「混搭」，勾选「待机披风与宝石动效」看呼吸摆动，也可点「跑动」查看与步频的配合。试衣间默认保留静止待机以便对照。传说和史诗上衣的肩饰每 2.6 秒闪光一次，持续 520 毫秒。三套装错开闪光时间。卸装或选择「缺图回退」可核对原有披风。

战场自动读取当前上衣、品质、角色动作、步态相位与战斗时间。披风围绕肩部摆动，战斗暂停时冻结。倒地、减少动态、附近危险预警和高密度怪群会关闭新增的装饰动画。危险圈和倒计时保留原绘制顺序。队友使用已有公开外观与本地插值步态，未新增网络字段或修改存档、资产、平台隔离规则。

两职业各 11 帧遮罩按原图的 444 格坐标设置。跑动时只在上半身裁切，腿部单独绘制。倒地法师的遮罩避开后脚。立体服饰图缺失、尺寸异常或无有效上衣时保留原图。设计目标是减少旧披风露色，衣领和部分内衬仍使用原图。换角色底图后需复核每帧边界。

## 构建与验收

最终候选已核对源码和包体。严格编译通过，[串行回归](../build/cape_flow/rerun.log)共 240 项，失败、跳过、取消各零项。另已通过无 DOM 初始化、[双端触控和离线存档](../build/cape_flow/check.log)、[微信四窗口](../build/cape_flow/wx-check.log)及[抖音四窗口](../build/cape_flow/tt-check.log)的穿戴同步、觉醒、离队重连和平台隔离验证。离线试衣间检查待机动效开关、五种动作、混搭、六档品质、缺图回退及 320 像素宽显示。

本轮只修改代码，沿用 build/cloth_fit 的已验收图集。使用 `node tools/build-cape-flow.mjs` 编译，运行 `node tools/party-wear-preview.mjs --flow` 和 `node tests/party-wear-preview.mjs --flow` 生成及检查试衣间。进入 build/cape_flow 后运行以下检查。

```powershell
$env:TEST_PUBLIC_SPLIT='1'
node --test --test-concurrency=1 tests/cape-flow.test.mjs tests/cloth-fit.test.mjs tests/party-wear.test.mjs tests/runner.test.mjs tests/subpackages.test.mjs
node tests/mini-wardrobe-host.mjs
node tests/mini-ui.mjs --regions
node tests/mini-party-ui.mjs --awake --outfits
node tests/mini-party-ui.mjs --awake --awake-tt --outfits
```

双端各自主包 2,916,195 字节，全包 8,534,015 字节。新增代码占主包 1,934 字节。未新增图片。以上体积仅对应独立候选。真实设备的帧耗、低端机发热、弱网和跨设备联机仍待验证。

![套装对照](art/cape_flow_idle.png)

![倒地检查](art/cape_flow_down.png)
