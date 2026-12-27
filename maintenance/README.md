# 无尽荒境的历史构建清理

任务 `EndlessRealm-Build-Retention` 在当前 Windows 用户登录时每小时检查一次，以普通权限运行。它与启动、开发、打包及发布脚本相互独立。新版本发布或存在临时占用等待重试项时重新扫描。版本未变且上次没有需要重试的项目时只做快速检查，满 24 小时重新扫描。快速检查不覆盖上一次完整报告，手动运行始终执行完整检查。所有版本均指本机有发行包的版本，以数字顺序排序。

默认完整保留 README 标明的公共测试版及它之前的 3 个已发布版本。只识别 `build/integration_数字_数字_数字`。较老的目录仍会保留，用于保管源码、验证记录、离线试玩页、独立 ZIP 和回滚文件。

- 仅处理已发布目录中的微信、抖音生成文件和指定验包临时目录中的副本。清理前校验同版本发行包的 SHA-256、条目数和具体文件内容。清单不完整、存在同号候选或版本不符时跳过。
- 不清理根目录的公共输出、任何 ZIP、`releases`、`build/dev16`、存档、`previous` 和 `retired`。不删除整个目录。只读文件、硬链接、修改过的副本和不在白名单里的文件都会保留。
- 清理前检查公共构建的 5 个入口、开发工具和测试代码中的引用、进程命令行及未完成工作的基线。当前版本标识不明确、公共入口和清单不符或无法核验 Git 索引时暂停。
- 30 分钟内新建或改过的目录及内容暂缓处理。有目录链接、锁文件或保留标志时跳过。在需要长期保留或计划重新开发的老版本目录下放一个空的 `.keep` 文件即可锁定。外部工具未在命令行显示路径时，建议先锁定再打开。
- 每个处理过的版本会留下 `build/history-retention/integration_数字_数字_数字.tsv`。清单先于删除写入，已处理过的版本不再自动清理。不要删除清单、原包或对应的 release.json。最近一次成功执行的摘要在 `build/history-retention/last-run.json`。字节数为清理文件的逻辑大小，实际释放空间受 NTFS 压缩等因素影响。

## 在项目根目录运行

只预览，不改动构建。确认后可用第二条命令手动执行。

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\maintenance\clean-history.ps1
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\maintenance\clean-history.ps1 -Apply
```

如要恢复某个有清单的版本，替换下例中的版本号。脚本会重新校验原包，补回缺失文件，保留已存在的同名文件。中断后也可用相同命令恢复。

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\maintenance\clean-history.ps1 -Restore 16.0.41
```

安装或修改任务时可调整保留数量和冷却时间。以下使用默认设置。

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\maintenance\install-history-cleanup.ps1 -Keep 3 -MinAgeMinutes 30
Get-ScheduledTaskInfo -TaskName 'EndlessRealm-Build-Retention'
```

暂停和恢复自动清理分别使用以下命令。

```powershell
Disable-ScheduledTask -TaskName 'EndlessRealm-Build-Retention'
Enable-ScheduledTask -TaskName 'EndlessRealm-Build-Retention'
```

独立测试只操作新建的临时模拟项目。

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\maintenance\Test-History.ps1
```
