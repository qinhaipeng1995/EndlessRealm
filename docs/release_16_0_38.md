# 无尽荒境 dev.16.0.38 公共测试

2026-12-24　接续 [dev.16.0.37](release_16_0_37.md)，合入御剑使 R7 装备首开和网页联机转身优化。沿用 .37 的六分包、原光照、衣装、动作、怪潮绘制、存档、联机规则与广告预览配置。

[网页四人包](../build/integration_16_0_38/build/fast/endless-web-party-dev16.0.38.zip) · [微信](../releases/dev16.0.38/endless-wx-v0.9.0-dev16.0.38.zip) · [抖音](../releases/dev16.0.38/endless-tt-v0.9.0-dev16.0.38.zip) · [小游戏本机四人包](../releases/dev16.0.38/endless-mini-party-v0.9.0-dev16.0.38.zip)

[手机实绘与指标](art/jv01_e/fast_r7/index.html) · [专项说明](jade_fast.md) · [启动四人网页](../start-party.cmd) · [单机](../index.html) · [微信预览](../build/mini/mini-wx.html) · [抖音预览](../build/mini/mini-tt.html)

## 打开角色装备

进入好友房后点装备，横拖御剑使转向背面，替换武器后检查手中的剑与八槽。返回战场再打开。首帧已准备好时直接显示立体人物，尚未准备好时可先用图集选装备。点击试穿、旋转和换装时不再堆积旧角度。流畅档仍用图集。

| 低配网页四窗口模拟 | .37 | .38 |
| --- | ---: | ---: |
| 首次立体可用中位数 | 4,756 ms | 648 ms |
| 再次打开中位数 | 332 ms | 211 ms |
| 旋转时相邻模型帧间隔 P95 | 320 ms | 87 ms |
| 拖动含首尾最长停帧 | 1,782 ms | 116 ms |

[原包实测](../build/dev16/JV01-E02-R7-FAST/evidence/match37-web/summary.json)和[候选实测](../build/dev16/JV01-E02-R7-FAST/evidence/match38-web/summary.json)均完成四人 12 次换装。模拟器共用电脑，软件绘制，主线程按 4 倍耗时运行。数字说明本轮操作等待时间，不能推算物理手机帧率。另有并发重载轮次发生席位过期，过程与复测见专项。真实低端手机、平台原生容器及公网未测。

## 合入检查

- [790 项串行](../build/integration_16_0_38/serial-final.log)、[50 项专项](../build/integration_16_0_38/regression.log)、[公共 81 项](../build/integration_16_0_38/public-regression.log)和两次严格编译均通过。五套穿搭、五个角度、两种渲染尺寸共 50 组画面对照，像素差异为零。
- 两端主包分别为 2,897,040 字节，比 .37 各增 3,356 字节，各余 102,960 字节。每端合计 11,199,977 字节。对齐 344 个公共文件，更新 12 个源码与测试文件、8 个构建结果。六个资源分包逐文件不变。微信、抖音各 169 项，本机小游戏四人包 70 项，网页四人包 201 项。
- [网页公共重跑](../build/dev16/JV01-E02-R7-FAST/evidence/post38check-web/summary.json)四席 12 笔各结算一次，关包后继续观察 6.2 秒，原四席保持在线。[首轮](../build/dev16/JV01-E02-R7-FAST/evidence/post38-web/summary.json)一席关包后超时。高并发争用下仍可能超过 4.5 秒门槛。双端立体、流畅档、单机旧档、网页四人下载件及小游戏四人下载件复测通过，数据和异常记录见[专项](jade_fast.md)。

## 交接

按 [touched.json](../build/integration_16_0_38/touched.json)、[input.json](../build/integration_16_0_38/input.json)、[release.json](../build/integration_16_0_38/release.json) 局部接续。切换前的旧文件在 [previous](../build/integration_16_0_38/previous/)，保留 .37 最终归档 build/integration_16_0_37_jv05。不要接入含暂缓 .36 的旧预演目录。后续穿戴变化保留试衣首帧匹配、位图关闭、衣装分包流量开关和密集战斗节奏判断。
