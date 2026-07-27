/**
 * 武婕律师网站 · 抖音新视频自动同步
 *
 * 每日由 launchd 调用：
 *   node sync.mjs          — 无头抓取抖音主页首屏作品 → 对比 videos.json → 下载新封面
 *                            → 重新生成站点 → 部署 Vercel
 *   node sync.mjs --login  — 有头模式打开抖音主页，人工完成滑块验证/登录（一次性），
 *                            通过后 cookie 持久化在 chrome-profile/，之后无头运行免验证
 */
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '../../site-v2');
const VIDEOS_JSON = path.join(SITE, 'data/videos.json');
const COVERS_DIR = path.join(SITE, 'assets/covers');
const PROFILE_DIR = path.join(HERE, 'chrome-profile');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const NODE_BIN = path.dirname(process.execPath); // vercel 与 node 同目录（nvm）
const USER_URL = 'https://www.douyin.com/user/MS4wLjABAAAARxajvPKN1sAU64ib7BrL6hrTLcDjAZWDH3BywTgSNxE';
const UA_REFERER = 'https://www.douyin.com/';
const LOGIN_MODE = process.argv.includes('--login');
const DRY_RUN = process.argv.includes('--dry-run'); // 只抓取对比，不生成不部署

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

function notify(title, body) {
  try {
    execFileSync('/usr/bin/osascript', ['-e',
      `display notification ${JSON.stringify(body)} with title ${JSON.stringify(title)}`]);
  } catch { /* 无桌面会话时忽略 */ }
}

function cleanTitle(desc) {
  return (desc || '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
}

async function main() {
  const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
    executablePath: CHROME,
    headless: !LOGIN_MODE,
    viewport: { width: 1280, height: 900 },
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = ctx.pages()[0] || await ctx.newPage();

  // 收集主页作品列表 XHR（页面自带签名，无需自己算 a_bogus）
  const awemes = new Map(); // id -> {id, title, coverUrl}
  page.on('response', async (res) => {
    if (!res.url().includes('/aweme/v1/web/aweme/post/')) return;
    try {
      const data = await res.json();
      for (const a of data.aweme_list || []) {
        const cover = a.video?.cover?.url_list?.[0] || a.video?.origin_cover?.url_list?.[0] || '';
        awemes.set(String(a.aweme_id), { id: String(a.aweme_id), title: cleanTitle(a.desc), coverUrl: cover });
      }
    } catch { /* 非 JSON 响应忽略 */ }
  });

  await page.goto(USER_URL, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});

  if (LOGIN_MODE) {
    log('已打开抖音主页（有头模式）。请在窗口中完成滑块验证（如有登录墙可直接关掉或扫码登录）。');
    log('检测到作品列表加载成功后会自动退出……');
    const deadline = Date.now() + 5 * 60 * 1000;
    while (Date.now() < deadline && awemes.size === 0) {
      await page.waitForTimeout(1500);
    }
    await ctx.close();
    if (awemes.size > 0) {
      log(`验证通过，已拿到 ${awemes.size} 条作品数据。cookie 已保存，之后每日无头同步免验证。`);
      process.exit(0);
    } else {
      log('5 分钟内未检测到作品列表，请重试 npm run login。');
      process.exit(2);
    }
  }

  // 无头模式：等待作品列表接口返回
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline && awemes.size === 0) {
    await page.waitForTimeout(1000);
  }

  if (awemes.size === 0) {
    await ctx.close();
    log('未拿到作品列表——可能触发了抖音验证。请手动运行一次: npm run login');
    notify('抖音同步失败', '触发风控验证，请在 douyin-sync 目录运行 npm run login 重新验证');
    process.exit(2);
  }

  // 首屏批次即可覆盖“新增视频”（新作品置顶展示）
  const fetched = [...awemes.values()];
  log(`抓到首屏作品 ${fetched.length} 条`);

  const existing = JSON.parse(fs.readFileSync(VIDEOS_JSON, 'utf8'));
  const known = new Set(existing.map((v) => String(v.id)));
  const fresh = fetched.filter((v) => !known.has(v.id));

  if (fresh.length === 0) {
    await ctx.close();
    log('没有新增视频。');
    process.exit(0);
  }
  log(`发现新增视频 ${fresh.length} 条: ${fresh.map((v) => v.title || v.id).join(' / ')}`);

  // 下载新封面（签名 URL 会过期，趁新鲜转存）
  for (const v of fresh) {
    let ok = false;
    if (v.coverUrl) {
      try {
        const res = await page.request.get(v.coverUrl, { headers: { Referer: UA_REFERER } });
        if (res.ok()) {
          fs.writeFileSync(path.join(COVERS_DIR, `${v.id}.jpg`), await res.body());
          ok = true;
        }
      } catch { /* 封面失败不阻塞 */ }
    }
    v.cover = ok;
  }
  await ctx.close();

  // 按接口返回顺序重排头部（置顶视频保持在前），其余保持原顺序
  const fetchedIds = fetched.map((v) => v.id);
  const byId = new Map(existing.map((v) => [String(v.id), v]));
  const head = fetchedIds.map((id) =>
    byId.get(id) || { id, title: awemes.get(id).title, cover: awemes.get(id).cover ?? false });
  const rest = existing.filter((v) => !fetchedIds.includes(String(v.id)));
  const merged = [...head, ...rest];
  if (DRY_RUN) {
    log(`[dry-run] 将写入 ${merged.length} 条（原 ${existing.length}），不落盘不部署。`);
    process.exit(0);
  }
  fs.writeFileSync(VIDEOS_JSON, JSON.stringify(merged, null, 1), 'utf8');
  log(`videos.json 已更新: ${existing.length} → ${merged.length} 条`);

  // 重新生成站点 + 部署
  execFileSync('/Library/Frameworks/Python.framework/Versions/3.12/bin/python3',
    ['_gen_site.py'], { cwd: SITE, stdio: 'inherit' });
  execFileSync(path.join(NODE_BIN, 'vercel'),
    ['deploy', '--prod', '--yes'], { cwd: SITE, stdio: 'inherit' });

  log(`完成：新增 ${fresh.length} 条视频已上线。`);
  notify('武婕网站已更新', `新增 ${fresh.length} 条抖音视频已发布上线`);
}

main().catch((e) => {
  log(`同步出错: ${e.stack || e}`);
  notify('抖音同步出错', String(e.message || e).slice(0, 100));
  process.exit(1);
});
