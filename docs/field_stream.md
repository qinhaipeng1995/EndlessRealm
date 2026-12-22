# 晨曦谷 · 首屏分包和场景恢复

[微信模拟](../build/field_stream/build/mini/mini-wx.html) · [抖音模拟](../build/field_stream/build/mini/mini-tt.html) · [双端图集明细](../build/field_stream/build/atlas-budget.json)

## 调度规则

战场读取队友职业、怪物类型和地域形态。首波六只果冻使用基础表情。远程怪有独立的主包动作。异职业队友出现时优先补齐对应人物，再补场景贴图。普通怪和地域怪的高清图各在首次使用后保留至切场景，跨批次复用。果冻王的常态使用普通怪图，升空和狂暴使用首领动作。长老、女王还需要独立本体图。首领离场恢复其专用图的基础引用。平台仍按整个资源组下载，同一组内按需解码。

换界面时保留仍有用的加载，对已无需求的图解除等待。切后台、内存告警与画质切换使旧任务失效。过期的包、图片和下载回调不能覆盖新场景、清掉新的任务或写入旧图片缓存。平台不能取消的请求仍可能返回。内存告警恢复基础图，缺包与断网继续使用本地动作和预警。本次只改表现和资源调度，不改变世界、存档、资产、双平台隔离或多人战斗协议。

## 实测素材与估算

双端各自的主包为 2,840,623 字节，怪物分包 1,714,018 字节，总计 8,458,443 字节。用浏览器解码双端各 29 张主包图和 14 张高清图，再用实际尺寸驱动 Hd 调度。下表按每像素四字节统计基础图和仍被引用的高清图，不含画布、GPU、临时解码或系统缓存，不能当作设备实测内存。

| 场景 | 图像估算 MiB |
| --- | ---: |
| 基础图或内存告警后 | 28.24 |
| 剑士开局 | 46.87 |
| 普通怪出现 | 54.04 |
| 普通怪与长老同场 | 62.23 |
| 长老离场 | 54.04 |
| 混合职业、普通怪、地域怪和长老同屏 | 72.88 |
| 图鉴 / 地域试炼 | 44.02 / 60.67 |
| 背包 / 角色 | 43.17 / 34.24 |

前版开局同时引用普通怪及首领图，对应 62.23 MiB。新方案开局少约 15.36 MiB，复杂场景仍可能达到 72.88 MiB。建议先在低端设备记录首次进入复杂场景、返回图鉴和切后台后的峰值及回收，再扩充常驻图集。

## 复现与验收

项目根运行 `node tools/build-field-stream.mjs`，使用已有 build/region_party 源码、基础贴图和高清清单。在 build/field_stream 目录运行以下命令。

```powershell
$env:TEST_PUBLIC_SPLIT='1'
node --test --test-concurrency=1 tests/field-stream.test.mjs tests/guide-hd.test.mjs tests/hd.test.mjs tests/subpackages.test.mjs
node tests/atlas-budget.mjs
node tests/mini-ui.mjs --regions
node tests/mini-wardrobe-host.mjs
node tests/mini-party-ui.mjs --awake
node tests/mini-party-ui.mjs --awake --awake-tt
```

新增八项用例在改动前均失败，现已通过。严格类型检查、含战斗和旧档的 221 项串行回归、双端触控、无 DOM 宿主、四窗口联机重连和觉醒通过。新手首屏检查排除怪物包请求，首领演示检查仅一次怪物包请求。模拟宿主覆盖迟到成功回调和内存告警。原生工具、真机弱网、跨设备和大规模并发未验证。独立候选未替换公共版本。

![抖音模拟开局](art/mini_stream_intro.png)

