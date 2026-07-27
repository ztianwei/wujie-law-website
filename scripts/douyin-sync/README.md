# douyin-sync — 抖音新视频每日自动同步（备选方案，未启用）

> 注意：法律视界前台现已从线上 Blob 索引（/api/videos）动态渲染，日常增删改查用
> https://wj2.313818.xyz/admin.html 管理后台即可。本爬虫若启用，更新完
> `data/videos.json` 并部署后，还需运行 `python3 ../migrate-index.py <管理密码>`
> 把数据整体同步进线上索引（会覆盖后台手动做的修改，慎用）。

每天 10:30 由 launchd 触发,无头 Chrome 打开武婕律师抖音主页,抓首屏作品列表(新视频置顶,首屏足够覆盖新增),与 `site-v2/data/videos.json` 对比:

- 无新增 → 直接退出
- 有新增 → 下载封面到 `site-v2/assets/covers/` → 更新 videos.json(按抖音展示顺序重排头部,置顶保持在前) → `python3 _gen_site.py` 重新生成 → `vercel deploy --prod --yes` 上线 → 桌面通知

## 一次性初始化(必须)

抖音对全新浏览器环境弹滑块验证,需人工过一次,cookie 之后持久化在 `chrome-profile/`:

```bash
cd scripts/douyin-sync
npm run login   # 弹出 Chrome 窗口,拖滑块完成验证(登录墙可关掉),检测到列表后自动退出
```

## 定时任务

```bash
launchctl bootstrap gui/501 ~/Library/LaunchAgents/com.wujie.douyin-sync.plist   # 启用
launchctl bootout gui/501/com.wujie.douyin-sync                                  # 停用
launchctl kickstart gui/501/com.wujie.douyin-sync                                # 立即跑一次
```

Mac 在 10:30 睡眠时,唤醒后 launchd 会补跑当天错过的任务。

## 手动运行 / 调试

```bash
node sync.mjs            # 完整同步
node sync.mjs --dry-run  # 只抓取对比,不写盘不部署
tail -20 logs/sync.log   # 查看日志
```

## 失败处理

- 日志出现「未拿到作品列表」+ 桌面通知「触发风控验证」→ 重新 `npm run login` 过一次滑块即可
- 为什么不放 Vercel Cron / CF Worker:实测抖音对纯 HTTP 请求返回 JS 挑战壳(无数据),对无 cookie 的浏览器直接弹滑块;数据中心 IP 风控更严,必须本地住宅 IP + 已验证的持久化浏览器 profile
