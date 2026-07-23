# 武婕律师 · Wu Jie Law

Bilingual (Chinese / English) personal law firm website for **武婕 (Wu Jie)**, a Beijing-based criminal defense attorney with 13 years in practice.

**Live site:** [wujie-law.vercel.app](https://wujie-law.vercel.app)

---

## About the Client

Wu Jie is a criminal defense attorney based in Beijing, specialising in capital cases, civil-commercial disputes, and internet & technology law. She is a Senior Partner and Deputy Director of the Management Committee at Beijing Xingnuo Law Firm (北京市鑫诺律师事务所), a registered lawyer in the SPC & MoJ Capital Review Legal Aid Pool, and a host/lecturer on CCTV's *Legal Lecture Hall* (法律讲堂).

---

## Project Structure

```
/
├── prototype/              # Website source (HTML · CSS · JS · images)
│   ├── index.html          # Home
│   ├── about.html          # Personal profile (6 sections)
│   ├── practice.html       # Practice areas + case results
│   ├── publications.html   # Books, standards, platform articles
│   ├── news.html           # Video content & legal news
│   ├── qa.html             # Moderated online Q&A
│   ├── contact.html        # Contact details + consultation form
│   ├── css/style.css       # All styles
│   ├── js/main.js          # Language toggle, scroll animations, counters
│   └── img/               # Attorney photos
│
├── Plan.md                 # Master project plan & best practices
├── content/                # Website copy (Chinese + English)
├── research/               # Law firm website research & findings
├── requirements/           # Client intake checklist & functional requirements
├── designs/                # Visual direction & design notes
├── product/                # Roadmap & decisions log
└── docs/                   # Project overview
```

---

## Website Pages

| Page | Chinese | Description |
|------|---------|-------------|
| Home | 首页 | Hero, trust stats, practice areas, attorney intro, content preview |
| About | 个人介绍 | 6-section profile: 个人简介 · 教育背景 · 社会职务 · 专业领域 · 执业经历 · 执业理念 |
| Practice | 业务领域 | 7 practice areas with case results |
| Publications | 著作文章 | Books, standards (《一本书讲透数据资产入表》, 《生成式人工智能数据应用合规指南》) + platform articles |
| News | 热点资讯 | WeChat Video and other platform content |
| Q&A | 在线问答 | Public Q&A with moderation (admin selects which questions to answer publicly) |
| Contact | 联系我们 | Real contact info + consultation form |

---

## Tech Stack

- **Frontend:** Pure HTML5 · CSS3 · Vanilla JavaScript — no framework, no build step
- **Fonts:** Noto Serif SC (headings) + Noto Sans SC (body) via Google Fonts
- **Hosting:** [Vercel](https://vercel.com) (free tier, auto-deploy from this repo)
- **Images:** Attorney photos in `prototype/img/`
- **Language switching:** CSS class toggle (`lang-zh` / `lang-en`) on `<html>`, preference saved to `localStorage`

---

## Key Features

- **Fully bilingual** — every piece of text has a Chinese and English version; a toggle button in the header switches the entire site instantly, persisting across pages
- **Scroll animations** — fade-in-up on all sections, staggered card entrances, counter animation on trust bar stats, hero parallax
- **Real contact info** — phone `010-83913636`, email `Wujie_lawyer@126.com`, full office address with map link
- **Moderated Q&A** — visitors submit questions; only admin-selected questions (with answers) appear publicly
- **No emojis** — all icons replaced with CSS shapes, text labels, or styled elements
- **Mobile-responsive** — hamburger nav on mobile, all layouts stack cleanly
- **WCAG 2.1 AA** — accessible colour contrast, semantic HTML, keyboard-navigable

---

## Running Locally

No build step needed. Open any HTML file directly in a browser, or use a local server for cleaner routing:

```bash
cd prototype
python3 -m http.server 8080
# then open http://localhost:8080
```

---

## Deploying to Vercel

The site is already connected to Vercel. To redeploy after changes:

```bash
cd prototype
vercel --prod
```

Or push to this repo's `main` branch — Vercel auto-deploys if the project is connected via the Vercel dashboard (set output directory to `prototype`).

---

## Content Still Needed from Client

| Item | Status |
|------|--------|
| New firm name (if different from 鑫诺) | Pending |
| Professional headshot (high-res) | Placeholder in use |
| Client testimonials | Pending |
| Practice area case summaries | Pending |
| WeChat public account article links | Pending |
| Video channel links (视频号) | Pending |
| Consent to cite 凉子访谈录 interview | Pending |
| Blog / resources section decision | Pending |
| Q&A backend (Formspree / Airtable) | Pending setup |

---

## Q&A Backend Note

The online Q&A page (`qa.html`) currently shows static example Q&As. For the live moderated system, the recommended setup is:

1. **Submission:** Visitor submits via form → goes to Airtable (or Formspree)
2. **Review:** Wu Jie opens Airtable, picks questions worth answering, writes answers, marks as "Published"
3. **Display:** Page fetches only "Published" rows from Airtable API and renders them

See `Plan.md § Page 6 — 在线问答` for full backend options and cost comparison.

---

## Contact

**Wu Jie (武婕)** — Beijing Criminal Defense Attorney  
Phone: 010-83913636  
Email: Wujie_lawyer@126.com  
Office: 北京市西城区宣武门外大街10号庄胜广场中央办公楼北翼16层
