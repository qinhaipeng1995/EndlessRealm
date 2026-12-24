# 无尽荒境 dev.16.0.41 公共测试

2026-12-24　接续 [dev.16.0.40](release_16_0_40.md)，已合入 [AD01-HIDE](ad01_hide.md)。没有配置本端的激励视频广告位 ID 时，隐藏六处广告入口和相关提示，保留免费操作。

[微信包](../releases/dev16.0.41/endless-wx-v0.9.0-dev16.0.41.zip)　·　[抖音包](../releases/dev16.0.41/endless-tt-v0.9.0-dev16.0.41.zip)　·　[小游戏四人包](../releases/dev16.0.41/endless-mini-party-v0.9.0-dev16.0.41.zip)　·　[网页四人包](../build/integration_16_0_41/build/ad01-hide/endless-web-party-dev16.0.41.zip)

[微信预览](../build/mini/mini-wx.html)　·　[抖音预览](../build/mini/mini-tt.html)　·　[网页试玩](../index.html)　·　[独立临时档快速试玩](../build/dev16/AD01/try/index.html)

## 玩家能看到什么

- 首领倒地时直接走原来的回营续战流程。保留首领进度与出营保护。营地不显示额外补给箱、寄存提示或精灵寻物，原有战斗结算不变。
- 每日赠礼只保留免费 200 金币，领取后显示已领取。强化师保留正常操作。技能每段仍可免费换一组，换组后可点选或稍后再选。地图仍可导航到遗失箱。
- 未配置的端不显示视频奖励、剩余次数或播放弹窗，也不会创建广告实例。已保存的资格和次数保持原样。联机战斗与救援沿用原规则。

## 接入与复测

微信和抖音分别读取 `WX_REWARDED_AD_UNIT_ID`、`TT_REWARDED_AD_UNIT_ID`。未设置、空白或运行环境缺少原生激励视频能力时隐藏。网页及浏览器预览不模拟广告，旧参数 `--ad-preview` 不再生效。后续在构建环境配置需要开通的平台 ID 后重新打包。网页入口是 `client/web.ts`，小游戏按 `node tools/build-mini.mjs --public-split --reuse` 构建。

- [完整回归](../build/integration_16_0_41/regression.log) 818 项与[公共包复测](../build/integration_16_0_41/public-focus.log) 95 项通过。两端主包各 2,992,281 字节，余 7,719 字节。六分包资源不变。
- [解包操作](../build/integration_16_0_41/ui.log)与[公共入口操作](../build/integration_16_0_41/public-ui.log)均通过。实测三端回营、每日领取防重、免费换组后选卡、强化和导航。[小游戏四人房](../build/integration_16_0_41/public-download.log)验证两端各四席、重连与重复请求。[网页四人包](../build/integration_16_0_41/public-webZip.log)验证 201 个文件和本机服务。
- [接收清单](../build/integration_16_0_41/input.json)、[七个改动文件](../build/integration_16_0_41/touched.json)、[逐项合并校验](../build/integration_16_0_41/source.json)、[发行清单](../build/integration_16_0_41/release.json)。复核 346 个公共文件，八处构建输出变更。微信与抖音各 170 项，小游戏四人包 70 项。存档键与本机联机地址不变。

本次未接收正式广告位 ID，未上传到平台，也未验证真实广告的加载、结算与收益。单端配置及回调测试使用独立测试宿主，详见[独立验收](ad01_hide.md)。预览与截图来自本地 Edge。

## 后续接续

只读归档位于 `build/integration_16_0_41`。相同美术和说明资源、previous 备份及发行件使用 NTFS 硬链接节约空间。工作树和游戏构建输出独立。后续从归档复制到新目录再修改，保留 .40 的法系动作与联机优化、原有六分包和各端独立配置。
