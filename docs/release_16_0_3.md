# 无尽荒境 dev.16.0.3 公共测试

2026-12-23　JV01-PUB。用户“根据建议继续，你可以先放到公共包里面”授权将 [御剑使 D01～05 R4](jade_studio.md) 的战斗表现先接入 [dev.16.0.2](release_16_0_2.md)。保留自动穿戴与白装分解、本人受击反馈、职业规则、旧档和联机地址。

[直接试御剑使](../build/integration_16_0_3/build/jade/御剑使试玩.html) · [正常公共入口](../build/mini/晨曦谷-触控试玩.html) · [微信](../releases/dev16.0.3/endless-wx-v0.9.0-dev16.0.3.zip) · [抖音](../releases/dev16.0.3/endless-tt-v0.9.0-dev16.0.3.zip) · [本机四人包](../releases/dev16.0.3/endless-mini-party-v0.9.0-dev16.0.3.zip)

## 看动作

- 快速试玩使用单独的 23 级御剑使，点「继续冒险」，拖摇杆靠近果冻，松手看定身连击。角色只保存在页面内存里，刷新重置。公共入口继续使用原存档，剑士转职御剑使后可见。
- 双端小游戏在战场有御剑使本人或队友时按需解码 heroes 包内的高清图。选择基础画质、分包失败、内存告警或角色倒地沿用原图。网页普通画布按需加载同一张图，原立体试验和背包模型维持原状。
- 使用 R4 高清模型的青玉原套，取 28° 视角左右镜像。72 个动作格各带原剑、换剑两个版本。按变形后的剑刃与骨骼投影定位八个穿戴槽。待机、受击、三段定身攻击及持剑跑分别取样，走攻的四种上身姿势共用十二步相。法阵、飞剑、觉醒与命中沿用游戏逻辑。预览里的接触闪光没有写进图集。
- 游戏内没有新增实时 GLB 渲染，未替换头像、全套职业换装或其他角色。高清图集在高倍放大时会比 [实时模型](../build/dev16/JV01-D4/index.html) 柔和。为控制主包，基础剑士动作图的 WebP 编码质量由 0.61 调到 0.53，保留 640 × 320 尺寸和帧序。

## 同场景检查

[微信原剑](../build/integration_16_0_3/build/jade/wx.png) · [微信回退](../build/integration_16_0_3/build/jade/wx_base.png) · [抖音换剑](../build/integration_16_0_3/build/jade/tt.png) · [抖音回退](../build/integration_16_0_3/build/jade/tt_base.png) · [触控跑动](../build/integration_16_0_3/build/jade/run.png)

截图来自 Edge 运行候选包和独立试玩。严格编译、464 项串行测试、双端触控与背包、无 DOM 换装回退、四人移动与重连、图集预算、御剑使原剑及换剑实绘、内存告警回退和解压后服务器冒烟均通过。试玩检查记录到 24 个不同动作格，没有写入本地存储。未做微信、抖音真机长时间帧率、耗电、平台提审或全套混搭穿插验收。

双端各主包 2,998,614 字节，角色包 1,909,982 字节，总计 9,143,192 字节。新图 526,758 字节，1920 × 1440，解码为 RGBA 约需 10.55 MiB。主包余量 1,386 字节。后续合入请重测字节预算。

## 交接

接续 build/integration_16_0_3。保留 client/jade*、actors、partyView、outfit、mini 下的 hd、start、field、peers、tools/subpackages.mjs 与相关测试。根据 R4 重新取帧用 node tools/bake-jade.mjs，素材变化后在干净候选执行 node tools/build-mini.mjs --public-split。候选清单有 15 张高清图，jade 从 client/assets 追加，沿用根目录旧版分包试验的独立清单。未上传云端。

切换后已复核 300 项公共文件、17 项源码及素材，微信和抖音包各 147 项，含六分包与 90 条音频，本机四人包 54 项。逐文件对比与 SHA-256 校验见 [发布记录](../build/integration_16_0_3/publish.log)。替换前文件在候选 previous 下，回退时核对 dev.16.0.2 基线及本次新增文件，禁止整体覆盖后续专项。
