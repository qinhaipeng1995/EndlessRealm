# 无尽荒境项目备份

游戏基线为 dev.16.0.45，提交号为 `dc1ae7ac0ca40e08a8c402ef8c034fc3b14285fd`。本分支保留基线历史、当前可运行的小游戏文件、项目维护工具、部分宣传制作源文件，以及存放在 [备份附件](https://github.com/qinhaipeng1995/EndlessRealm/releases/tag/archive-20261227-dc1ae7a) 中的大文件恢复工具。

## 取回当前游戏

在新的空目录旁打开终端，运行以下命令。请保留原始分支作参照，继续开发时另建工作分支。

```powershell
git clone --single-branch --branch backup/local-20261227 https://github.com/qinhaipeng1995/EndlessRealm.git EndlessRealm-recovered
cd EndlessRealm-recovered
```

网页入口为 `index.html`，微信和抖音小游戏目录为 `build/mini/wx`、`build/mini/tt`。项目说明见 [README.md](README.md)。正式版本压缩包位于 [releases](releases/)。如需验证当前构建，请使用 [构建清单](build/integration_16_0_45/release.json) 中的 build 字段。

## 取回宣传资料与历史构建

从备份附件中选择需要的一组，下载同一前缀的全部编号 ZIP、index.tsv 和 SHA256SUMS，保持原名并放到同一个文件夹。下载过程中不必解压。这些 ZIP 按文件内容分块去重，直接打开会看到以哈希值命名的块。

| 组名 | 文件范围 |
| --- | --- |
| `extras` | 原仓库未收录的宣传制作包、概念图、交接材料、早期根目录 ZIP、部分试玩记录和维护脚本 |
| `history` | build 下的历史集成、开发候选、原始美术工程、旧验包归档、回滚副本和测试资料 |

以下命令在 Windows 的 PowerShell 7.4 或更高版本中运行。请把路径换成实际下载目录。远端若仍处于草稿状态，请先等待该组完整上传。

```powershell
$download = 'D:\GameDownloads'
$tool = '.\Restore-Game.ps1'
& $tool -Archives $download -Group extras -List | Select-Object -First 20
& $tool -Archives $download -Group extras -Verify
& $tool -Archives $download -Group extras -Destination 'D:\RecoveredExtras'
& $tool -Archives $download -Group history -Destination 'D:\RecoveredHistory' -PreserveLinks
```

单独恢复某个文件时可追加 `-Path '相对路径'`，路径按清单填写。工具校验分卷哈希、原始文件长度与 SHA-256，相同文件自动跳过，同名文件内容不同时停止。推荐先恢复到单独的空目录，再与 Git 克隆的项目按需合并。恢复整个历史构建时，建议预留至少 70 GiB 可用空间。使用 NTFS 的 `-PreserveLinks` 可保留原先共享的文件，编辑只读共享图片前请参阅对应批次的拆分说明。

## 仅取回旧试玩 HTML

无需下载整个 history 组。把附件 `legacy-pages.zip` 和 `legacy-candidates.zip` 存到 `build\旧验包归档-20261227`，分别改名为 `已结案版本的临时验包和测试网页.zip` 和 `旧候选与历史联调试玩页.zip`。在项目根目录运行以下命令。

```powershell
& '.\build\旧验包归档-20261227\恢复.ps1'
& '.\build\旧验包归档-20261227\恢复.ps1' -Name 'combat_impact\direction\trial.html'
```

本公开备份不包含本机存档、环境密钥、账号凭据、日志和本机依赖目录。通过仓库重新安装开发依赖。备份附件用于恢复历史项目，不改变原有公共测试版本。
