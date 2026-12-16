# 立体换装候选与公共包接入评估

建议进入下一轮公共测试整合，先保留 dev.14.1 作为对照。原生设备验证前暂缓替换公共默认包。现有公共包、版本号、仓库历史均未由装备会话改写。

[触控候选试玩](../build/wardrobe/candidate/晨曦谷-立体换装.html) · [不存档换装体验](../build/wardrobe/candidate/trial/index.html) · [后续灯光与衣装试验](../build/wardrobe/candidate/lighting/index.html)

| 触控三维 | 手动图集 | 浏览器分类 |
| --- | --- | --- |
| ![三维](art/wardrobe_touch_model.png) | ![图集](art/wardrobe_touch_flat.png) | ![筛选](art/wardrobe_filter.png) |

截图来自 Edge 模拟及预置装备。左上图集按钮可以切回轻量显示。上下文丢失或能力不足时自动降级。只有角色区域接收转身手势，轻点可试穿，正式换装仍要点穿戴、替换或卸下。满包提示保留容量，卸下前需腾出空位。三项变化含套装、强化与词条，绿色提升、红色降低。试穿不发装备指令。

## 候选归档

与公共 dev.14.1 按归档路径和 SHA-256 逐项比对。微信和抖音只变更 game.js，四人包只变更两端 HTML。其余资源、配置、服务端和共享文件一致。未附加测试资产和试炼入口。

| 包 | 文件数 | 公共压缩字节 | 候选压缩字节 | 候选展开字节 |
| --- | ---: | ---: | ---: | ---: |
| [微信](../build/wardrobe/candidate/wardrobe-wx-candidate.zip) | 33 | 3050834 | 3198096 | 3749245 |
| [抖音](../build/wardrobe/candidate/wardrobe-tt-candidate.zip) | 33 | 3050833 | 3198094 | 3749245 |
| [四人本机](../build/wardrobe/candidate/wardrobe-mini-party-candidate.zip) | 43 | 6207586 | 6502091 | 9688338 |

- 微信 SHA-256 为 78FEDDC9B4E39135729323D4ABFD542F4E867D0B6454071E274BBC15195D366B
- 抖音 SHA-256 为 768C4B152A7738FECF90E9EEE1450FE57DB7DE9F371B4599451B5FEB2A2B5E7B
- 四人 SHA-256 为 09AE8CBDFFDAAA6C25F1F0FB65A0B2DB44A31FEEEC19B646559E4255B3DA2237

本机冻结副本位于 .test-wardrobe-review。归档仅供本地测试，四人服务使用本机地址。解压到空目录，避免混用其他测试数据库。保留 Three.js 授权。后续会话调整了模型和灯光，另一个副本 .test-wardrobe-latest 已通过无 DOM 检查、双职业体验、双端界面和离线 HTML 测试，[新灯光截图](art/wardrobe_touch_lighting.png)不代表上述归档。

## 验收与风险

- 候选严格编译通过。隔离副本 235 项自动化测试通过。修复了满包掉落打开背包时提示缺少“背包”的问题。Edge 模拟覆盖横拖、轻点、图集切换、上下文丢失、穿卸防连点、锻造、坏档、平台存档隔离及四人重连。独立解压四人包后两个页面均返回 200。
- 无 DOM 检查发现旧接入方式在缺少 AbortController 时会启动失败。改为开包才初始化引擎，失败走原有图集。构建后运行 `node tests/mini-wardrobe-host.mjs` 验证双端在缺少该能力时仍可启动、换装和保存，再运行 `node tests/mini-ui.mjs` 与 `node tests/mini-party-ui.mjs`。
- 正式整合前用两个平台原生工具检查实际包体和运行环境。低端设备检查首次开包耗时、转身帧率、反复开关的内存变化、后台恢复和手动图集模式。联机补测跨设备弱网、断线重连、旧档与跨世界状态。未测正式部署，公共默认包仍指向 dev.14.1。出现崩溃、重复资产或丢档时停止发布。
