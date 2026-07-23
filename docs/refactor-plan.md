# 网站现代化改造方案（Next.js + i18n + 动态内容）

> 分支：`refactor/nextjs-i18n` · 起草：2026-07 · 状态：待评审
>
> 本文档描述如何把当前的静态 HTML 原型（`prototype/`）改造为现代前端架构：组件化、通用 i18n 方案、内容与代码分离、可在"本地文件"与"数据库"之间自由切换的数据层。

---

## 1. 现状与问题

当前原型为 7 个手写 HTML 页面 + 一份全局 CSS + 少量 JS（约 2700 行）：

| 问题 | 影响 |
|------|------|
| 内容硬编码在 HTML 里 | 187 条抖音视频、公众号文章、问答无法批量维护 |
| 双语靠每个元素塞 `zh-text` / `en-text` 两份文本 + JS 切换 class | 文案改动要改两处标签；SEO 无法分语言收录；HTML 体积翻倍 |
| 导航/页脚在每个页面重复一份 | 改一处要同步 7 个文件 |
| 表单 / 在线问答无后端 | Q&A 页面无法真正运作 |
| 无构建流程 | 无法做图片优化、代码拆分、内容管道 |

设计本身（藏青 + 金、律所排版、页面结构）已获认可，**改造只换骨架，不换皮肤**。

---

## 2. 技术选型

| 层 | 选型 | 理由 |
|----|------|------|
| 框架 | **Next.js 15+（App Router）** | React 生态标准；SSG/ISR/API Route 齐备；`standalone` 输出便于自托管 |
| 样式 | **Tailwind CSS** | 与团队技术偏好一致；现有 `style.css` 的设计 token 迁入 Tailwind 主题 |
| 多语言 | **next-intl**（通用 i18n 方案） | App Router 事实标准；路由级语言前缀；ICU 消息格式；SEO 友好 |
| 内容 | **Markdown（文章/问答）+ JSON（视频数据）** | git 可追踪、零运维；经数据访问层隔离，可换数据库 |
| 动态数据 | **SQLite**（better-sqlite3 或 Drizzle ORM） | 表单提交、问答收件箱；单文件零运维，与轻量服务器匹配 |
| 部署 | **阿里云轻量应用服务器 + Docker + Nginx** | 已定方案；固定 IP 可兼做抖音同步脚本宿主 |

---

## 3. 目标目录结构

```
wujie-law-website/
├── app/
│   └── [locale]/                    # next-intl 语言前缀路由（zh 默认 / en）
│       ├── layout.tsx               # 全局布局：NavBar / Footer / 语言切换
│       ├── page.tsx                 # 首页
│       ├── about/page.tsx           # 个人介绍
│       ├── practice/page.tsx        # 业务领域
│       ├── publications/page.tsx    # 著作文章（列表）
│       ├── articles/[slug]/page.tsx # 文章详情（Markdown 渲染）
│       ├── videos/page.tsx          # 热点资讯 → 视频墙
│       ├── qa/page.tsx              # 在线问答
│       └── contact/page.tsx         # 联系我们
├── app/api/
│   ├── consult/route.ts             # 咨询表单提交 → SQLite + 通知
│   └── questions/route.ts           # 问答提交 → SQLite（待审核队列）
├── components/                      # NavBar / Footer / VideoCard / ArticleCard /
│                                    # SeriesFilter / QaList / ConsultForm ...
├── lib/
│   ├── content.ts                   # ★ 数据访问层（见 §4）
│   ├── db.ts                        # SQLite 连接与 schema
│   └── i18n.ts                      # next-intl 配置
├── messages/
│   ├── zh.json                      # 界面文案（中文）
│   └── en.json                      # 界面文案（英文）
├── content/
│   ├── articles/*.md                # 公众号搬运文章（frontmatter：标题/日期/摘要/封面/原文链接）
│   └── qa/*.md                      # 已审核发布的问答
├── data/
│   ├── douyin-videos.json           # 抖音视频清单（187 条，已抓取）
│   └── site.db                      # SQLite（运行时数据，gitignore）
├── public/
│   ├── covers/                      # 抖音封面（179 张，已下载）
│   └── img/                         # 律师照片等（自 prototype/img 迁移）
├── prototype/                       # 原型保留作视觉参照，不再维护
└── scripts/
    └── sync-douyin.mjs              # 增量同步脚本（Playwright，见 §7）
```

---

## 4. 数据访问层（核心设计）

页面**只**通过 `lib/content.ts` 取内容，不直接读文件或数据库：

```ts
// lib/content.ts — 唯一数据入口
export async function getVideos(): Promise<Video[]>        // v1: 读 data/douyin-videos.json
export async function getVideoSeries(): Promise<Series[]>  // 按系列分组（内幕交易100问 / 政策解读 / ...）
export async function getArticles(): Promise<Article[]>    // v1: 扫描 content/articles/*.md
export async function getArticle(slug: string)
export async function getPublishedQAs(): Promise<QA[]>     // v1: content/qa/*.md
```

- **v1 实现**：本地文件（JSON + Markdown），构建时读取，页面全部 SSG。
- **v2 切换**：若内容量或协作需求增长，仅重写此文件内部实现（SQLite / 远程 DB / Headless CMS），所有页面与组件零改动。
- 写路径（表单、问答提交）从第一天就走 SQLite（`lib/db.ts`），因为提交是真动态请求。

渲染策略：

| 内容 | 策略 |
|------|------|
| 全部展示页面 | SSG（构建时生成） |
| 视频/文章数据更新 | 同步脚本更新文件 → 触发 `next build`（秒级）→ 平滑重启 |
| 表单 / 问答提交 | API Route 动态处理 |

---

## 5. i18n 方案（next-intl）

- 路由：`/`（中文，默认，不带前缀）与 `/en/...`（英文），`localePrefix: 'as-needed'`。
- 文案：全部界面文本抽入 `messages/zh.json` / `messages/en.json`，组件内 `useTranslations()` 取值；淘汰现有 `zh-text`/`en-text` 双标签 + class 切换机制。
- 内容双语：文章 Markdown 支持 `title_en` / 对应英文文件可选；视频标题暂只有中文，英文界面下卡片保留中文标题 + 英文 UI 框架（法律短视频受众为中文用户，可接受）。
- SEO：`generateMetadata` 按 locale 输出 `hreflang`、独立 title/description；sitemap 分语言生成。
- 语言切换组件放 NavBar，切换时保持当前路径映射。

---

## 6. 页面迁移映射

| 原型文件 | 新路由 | 内容来源 | 备注 |
|----------|--------|----------|------|
| index.html | `/` | messages + 最新内容摘要 | 首页"最新内容"改为从 getVideos/getArticles 取真实数据 |
| about.html | `/about` | messages | 纯静态文案 |
| practice.html | `/practice` | messages | 5 个业务领域 + 案例 |
| publications.html | `/publications` | getArticles() | A 区著作列表 + B 区文章卡片 |
| —（新增） | `/articles/[slug]` | Markdown | 公众号文章站内阅读页（替代仅外链方案） |
| news.html | `/videos` | getVideoSeries() | **视频墙**：179 张本地封面 + 系列筛选 + 点击跳抖音播放页（`douyin.com/video/{id}`，target=_blank）；页面附视频号二维码导流位 |
| qa.html | `/qa` | getPublishedQAs() + 提交表单 | 提交入 SQLite 待审核；审核后落 md 发布 |
| contact.html | `/contact` | messages + ConsultForm | 提交入 SQLite + Telegram 通知 |

设计迁移：`prototype/css/style.css` 中的颜色、字体、间距抽为 Tailwind 主题 token（`tailwind.config` / CSS variables），逐组件对照原型还原，**视觉验收标准 = 与原型无可感知差异**。

---

## 7. 内容管道

### 抖音视频（已就绪）
- 存量：187 条已抓取（`data/douyin-videos.json`），179 张封面已落盘。
- 增量：`scripts/sync-douyin.mjs`（Playwright + 登录 cookie）定时抓主页首屏 → 对比新 ID → 下载新封面 → 更新 JSON → 触发 rebuild；失败或连续多日零新增时发 Telegram 告警。
- 数据补全：8 条缺封面、9 条缺标题的条目，从各自视频页补齐；给每条视频人工/半自动标注 `series` 字段。

### 公众号文章（人工搬运）
- 每篇一个 `content/articles/YYYY-MM-DD-slug.md`，frontmatter 记录标题/日期/摘要/封面/公众号原文链接；正文图片存 `public/img/articles/`。

### 问答
- 提交 → SQLite `questions` 表 → 人工审核作答 → 转为 `content/qa/*.md` 发布上线。

---

## 8. 部署（阿里云）

```
轻量应用服务器 (2C2G，固定 IP)
├── Nginx：HTTPS 终结、反代 3000、静态资源缓存
├── Docker：next start（standalone 输出）
├── cron：sync-douyin（每日）→ 有更新则 build + 重启
├── cron：SQLite + content/ 每日备份至 OSS
└── ICP 备案：域名确定后立即启动（2–4 周前置）
```

- 上线前可继续用 Vercel 做预览环境（`wujie-law.vercel.app`），正式环境走阿里云 + 备案域名。
- 图片经 `next/image` 优化；如后续流量增长，`public/covers` 与文章图片迁 OSS + CDN，仅改资源前缀。

---

## 9. 实施步骤

| # | 里程碑 | 产出 |
|---|--------|------|
| 1 | 脚手架 | create-next-app + Tailwind + next-intl 骨架；设计 token 迁入主题 |
| 2 | 布局与静态页 | Layout/NavBar/Footer 组件化；首页、about、practice、contact 迁移；双语文案入 messages |
| 3 | 视频墙 | 数据层 getVideos/getVideoSeries；/videos 页；封面、系列筛选、跳转抖音 |
| 4 | 文章管道 | Markdown 渲染；/publications 列表 + /articles/[slug] 详情 |
| 5 | 动态能力 | SQLite + 咨询表单 + 问答提交/展示 + Telegram 通知 |
| 6 | 部署 | Dockerfile、Nginx 配置、同步/备份 cron、上线核对清单（备案/合规/性能） |

每个里程碑独立可验收；里程碑 1–3 完成后即可看到"设计不变、内容真实"的新版网站。

---

## 10. 风险与注意

- **抖音风控**：同步脚本依赖无头浏览器 + 登录 cookie；cookie 过期需人工刷新（告警提醒）。存量数据已在手，最坏情况退化为手动补新视频，不影响网站运行。
- **封面版权/防盗链**：封面已本地化，不依赖抖音临时签名 URL。
- **合规**：联系/问答表单涉及个人信息 → 隐私政策页（PIPL）、免责声明（不构成委托关系）随里程碑 5 一起上线；页面披露执业信息遵守律师广告规范。
- **原型处置**：`prototype/` 保留为视觉参照，新架构验收后归档删除。
