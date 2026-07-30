# 武婕律师 · Wu Jie Law

武婕律师（北京市鑫诺律师事务所高级合伙人，刑事辩护方向）的中英双语个人网站。

**Live:** https://wj2.313818.xyz （英文版 https://wj2.313818.xyz/en ）

---

## 当前版本：site-v4（本分支）

`site-v4/` 为线上正式版本，Next.js 全栈架构，内容全部后台可管理。

### 技术栈

- **Next.js 16**（App Router，SSG + Route Handlers）+ **Tailwind CSS 4**
- **next-intl 4** 双语路由：中文根路径 `/`，英文前缀 `/en`；语言偏好 cookie 记忆
- **Vercel Blob** 内容存储（版本化 JSON 索引，规避同名覆盖的边缘缓存问题）
- 管理后台 `/admin`：React + shadcn/ui（官方 sidebar-07 布局，light/dark，dashboard 数据表：拖拽排序 / 批量删除 / 列显隐 / 搜索）
- 字体经 `next/font` 构建期自托管（国内可访问）

### 内容板块（后台 8 个数据集合）

| 板块 | 集合 | 说明 |
| --- | --- | --- |
| 主要业绩 | `cases` | 46 条案例，一级分类，中英对照 |
| 采访集锦 | `media` + `mediathemes` | 报道条目归属主题实体（主题名/简介双语，可排序） |
| 文章观点 | `articles` | 标题/分类/来源/链接，中英对照 |
| 武婕语录 | `quotes` | 按主题分组，中英对照 |
| 法律视界 | `videos` | 178 条抖音视频，分「专业内容/律师感悟」两板块，全部含英文标题 |
| 在线问答 | `qa` | 预置分类，填了英文才在英文版展示 |
| 用户提问 / 咨询预约 | `consults` | 前台表单提交收件箱（PII 保护：索引随机后缀、无公开读接口） |

双语规则：英文版只显示填写了英文字段的内容，绝不中英混排；分类/主题等结构性文案同样双语。

### 本地开发

```bash
cd site-v4
npm install
# .env.local 需配置：BLOB_READ_WRITE_TOKEN、ADMIN_PASS
npm run dev
```

### 部署（Vercel）

正式域名挂在 `wujie-law-v2` 项目上（历史原因），该项目 Framework Preset 为空，**必须用 prebuilt 流程发版**：

```bash
cd site-v4
npx vercel build --prod && npx vercel deploy --prebuilt --prod --yes
```

注意：`practice`（主要业绩）与 `videos`（法律视界）页面在 `src/content/pages.ts` 中烘焙了静态首帧快照，相关数据大规模变动后需重新生成快照以避免首帧闪变。

### 内容备份 / 迁移

```bash
python3 scripts/export-backup.py   # 导出 8 个集合 JSON + Blob 图片到 backup/<日期>/
```

数据访问收口在 `site-v4/src/lib/storage.ts`（readCol / writeCol / uploadCover 三接口）。迁移至阿里云等自托管环境时，仅需将该文件换成本地文件或 OSS 实现，并导入备份数据包，其余代码不变。

---

## 历史版本

- **site-v2**（分支 `site-v2-static`，目录 `site-v2/`）：Python 生成器驱动的静态站 + Vercel Functions 内容管理，v4 的设计与内容来源，可独立部署
- `prototype/`、`nextjs/` 等目录为早期探索存档

## 目录速览

```
site-v4/            # 当前线上版本（Next.js 全栈）
site-v2/            # 上一代静态站（保留可部署）
scripts/            # 内容导出备份、数据迁移脚本
docs/ product/ …    # 需求与设计过程文档
```
