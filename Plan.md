# Law Firm Website — Project Plan

## Overview

This document captures research-backed best practices for law firm websites and maps them into a concrete plan for building a personal law firm website for a solo practitioner. It is the living reference for all decisions made in this project.

---

## Part 1: What Makes a Good Law Firm Website

Research consistently points to four pillars that separate high-performing law firm websites from average ones.

### 1. Trust & Credibility
Potential clients arrive scared, overwhelmed, and skeptical. The website's primary job is to make them feel they've found the right person.

- Real professional headshot of the attorney (never stock photos)
- Visible bar admissions, credentials, and years of experience
- Client testimonials, ideally sourced from Google/Avvo with star ratings
- Awards, associations (ABA, state bar), and media mentions near CTAs
- Clear specialty — e.g. "Estate Planning Attorney in Chicago" not just "Attorney"

### 2. Clarity & Navigation
Visitors decide in ~15 seconds whether to stay. Confusion is fatal.

- Menu should have 5 items or fewer
- Every page has one clear next action
- White space should comprise 40–60% of layouts
- Color palette: 3–5 colors maximum (navy and deep tones signal trust)
- Hero section leads with what you do *for clients*, not the firm's history

### 3. Accessibility (Legal & Ethical Requirement)
Under Title III of the ADA, law firms are public accommodations. WCAG 2.1 Level AA is the benchmark.

- Sufficient color contrast (4.5:1 minimum for body text)
- All images have descriptive alt text
- Site is fully navigable by keyboard
- Screen reader compatibility
- Logical heading structure (H1 → H2 → H3, never skipped)
- Captions on any video content

### 4. Mobile-First Performance
Over 55% of legal website traffic comes from phones. Google uses mobile-first indexing.

- Design for mobile screen first, then scale up
- Phone number is tap-to-call on mobile
- No elements that require hover interactions on mobile
- Fast load time — Core Web Vitals must be green (LCP < 2.5s, CLS < 0.1)

---

## Part 2: Page Structure — Confirmed by Client (July 2026)

Seven pages, confirmed by 武婕. Navigation recommendation: group pages 4 & 5 under a "内容中心" dropdown to keep the top nav to 6 items rather than 7 (avoids cognitive overload per research).

| # | Page | 中文 | Purpose |
|---|------|------|---------|
| 1 | **Home** | 首页 | Most important information at a glance; drives visitors to the right page |
| 2 | **About** | 个人介绍 | 5 fixed sections: 个人简介 / 教育背景 / 社会职务 / 执业经历 / 执业理念 |
| 3 | **Practice Areas** | 业务领域 | All 5 practice areas + corresponding case results on one page (or click-through sub-sections) |
| 4 | **Publications** | 著作文章 | Section A: published books/articles; Section B: WeChat public account & platform articles as links |
| 5 | **News & Legal Knowledge** | 热点资讯/法律知识 | Link cards to 视频号 and other video platform content |
| 6 | **Online Q&A** | 在线问答 | Public Q&A: visitors submit questions; attorney posts answers |
| 7 | **Contact** | 联系我们 | Section A: phone / email / office address; Section B: online consultation form |

**Recommended nav structure:**
```
首页 | 个人介绍 | 业务领域 | 内容中心 ▾ | 在线问答 | 联系我们
                              ├─ 著作文章
                              └─ 热点资讯
```

**Privacy Policy** (required whenever personal data is collected via a form) — add as a footer link, not a main nav item.

---

## Part 3: Page-by-Page Content Guide — 武婕律师

*Client: 武婕 (Wu Jie) — criminal defense attorney, Beijing. Previously Senior Partner & Management Committee Deputy Director at 鑫诺律师事务所 (Xingnuo Law Firm). Now starting her own solo practice. Full draft copy lives in `content/website-copy.md`.*

*Still needed from client: new firm name, new firm contact details, professional headshot, client testimonials, consent to cite 凉子访谈录 interview publicly.*

### Who She Is

武婕 is a Beijing-based criminal defense lawyer with 13+ years of practice, specializing in capital cases (死刑辩护及死刑复核). She holds a jointly-issued designation from the **Supreme People's Court and the Ministry of Justice** as a legal aid attorney for death penalty cases — the national-level credential that defines her practice.

She trained entirely at elite law institutions: Bachelor's and Master's both from **中国政法大学 (China University of Political Science and Law)**, and is currently a doctoral candidate at **北京师范大学 (Beijing Normal University)** in criminal law and disciplinary oversight. She has served as Vice Secretary-General of the Beijing Bar Association's Member Affairs Committee and as an external lecturer at CUPL, teaching 500+ students.

Her highest-profile case involved the "以房养老" (housing-for-elderly) fraud scheme targeting elderly Beijing residents — she represented the victims, the case generated nationwide media coverage, and directly prompted Ministry of Justice reforms to notarization procedures.

She came to wider public attention through a 2024 interview on **凉子访谈录** (Liangzi Interview Series, Episode 746, "困境与解法"), where she discussed how years of capital casework reshaped her view of human nature and life. Her defining quote:

> "我觉得人的一生就是一个周期。既然只有一次，就应该认真对待自己。"
> "I believe a person's life is a cycle. Since we only get one, we should take it — and ourselves — seriously."

This is the voice the website carries: not a corporate firm, but one person who has spent 13 years looking at death and built something to say about life from it.

---

### Page 1 — 首页 (Home)
Goal: confirm the visitor is in the right place and drive them to either 个人介绍, 业务领域, or 联系我们.

- **Hero**: 武婕律师 · 刑事辩护 · 北京 — tagline: "每一条生命，都值得被认真对待"
- **Trust bar**: 4 key stats — 13+ years / SPC+MoJ capital designation / 5 practice areas / 500+ students taught
- **Value proposition**: 2–3 sentences; what she does, who for, why her over a larger firm
- **Practice areas overview**: 5 tiles linking to 业务领域 page sections
- **Attorney intro teaser**: Her voice + headshot placeholder + link to 个人介绍
- **Philosophy pull-quote**: 凉子访谈录 2024 quote (pending consent)
- **Latest content preview**: 1–2 recent articles from 著作文章 + 1–2 recent 热点资讯 cards
- **CTA block**: "刑事案件的关键期往往在最初几天" + 联系我们 button

---

### Page 2 — 个人介绍 (About)
Five fixed sections — confirmed by client. Single-page layout with in-page anchor navigation.

| Section | 中文标题 | Content |
|---------|---------|---------|
| 1 | 个人简介 | Short first-person intro, headshot, core identity as criminal defense attorney |
| 2 | 教育背景 | Doctoral candidate BNU (criminal law) · Master's CUPL (法商管理) · Bachelor's CUPL (民商经济法学院) |
| 3 | 社会职务 | Beijing Bar Association roles (3) · CUPL external lecturer · Shandong arbitrator · Data certs (GDPR-DPO, CIPP-PIP, ISACA, MIIT) |
| 4 | 执业经历 | SPC/MoJ capital designation · Key outcomes (acquittals, non-prosecution, commutations) · "以房养老" case → MoJ reform · Xingnuo firm senior partner history |
| 5 | 执业理念 | Her philosophy anchored in 凉子访谈录 2024 quote; the belief that every life deserves serious treatment; why she chose criminal defense |

**Assets still needed from client**: headshot, consent to cite 凉子访谈录, new firm name.

---

### Page 3 — 业务领域 (Practice Areas)
All 5 areas + corresponding case results/achievements on one page. Each area has an anchor; the nav strip at top lets visitors jump directly.

| Area | 中文 | Case results to include |
|------|------|------------------------|
| 01 | 死刑辩护及死刑复核 | SPC/MoJ designation; death sentence commutations achieved |
| 02 | 重大刑事案件辩护 | Acquittals and non-prosecution decisions across homicide, fraud, corruption |
| 03 | 无罪辩护与不起诉申请 | Track record of acquittals; evidence/procedure review methodology |
| 04 | 刑事申诉与再审 | Post-conviction correction cases |
| 05 | 侦查及羁押阶段介入 | Early intervention outcomes |

**Specific named cases** and anonymised case summaries to be provided by 武婕 (within bar ethics rules — no identifying client information without consent).

---

### Page 4 — 著作文章 (Publications)
Two sections on one page, toggled by tab or stacked vertically.

**Section A — 发表著作 (Published Works)**
- List format: Title · Publication · Year · [Link or PDF]
- Content to be provided by 武婕
- Placeholder: "待补充 — 武婕律师发表的学术论文、著作及媒体文章"

**Section B — 公众号及平台文章 (WeChat & Platform Articles)**
- Card grid: Article title · Platform name · Date · [阅读全文 →] link
- Links open in new tab to WeChat public account article or other platform
- Content to be provided by 武婕 (article titles + URLs)
- Note: WeChat articles require reader to have WeChat installed; add a note to this effect on the page

---

### Page 5 — 热点资讯/法律知识 (News & Legal Knowledge)
Link cards to video content. WeChat 视频号 cannot be embedded externally — display as cards with thumbnail (screenshot), title, platform label, and "观看视频 →" link that opens in WeChat.

- Card layout: thumbnail image · title · platform badge (视频号 / 抖音 / 微博 etc.) · date · link
- Content to be provided by 武婕 (video titles, URLs, thumbnails)
- Fallback for non-WeChat visitors: note that 视频号 requires WeChat app; suggest following the public account directly
- Optional: embed YouTube/Bilibili videos directly if any content exists there (full iframe embed possible)

---

### Page 6 — 在线问答 (Online Q&A)
⚠️ **Requires backend or third-party service — cannot be fully static.**

**What the page shows:**
- Pinned disclaimer: "以下回答仅供参考，不构成法律意见，不产生委托代理关系。"
- List of previous Q&As (question + 武婕's written answer), displayed publicly
- Question submission form: Name (optional) / Question text / Submit

**Backend options (decision pending):**

| Option | Cost | Effort | Notes |
|--------|------|--------|-------|
| Email-only (prototype) | Free | Low | Form submits via mailto or Formspree; 武婕 replies by email; Q&As manually posted to page | 
| Formspree + manual CMS | ~$0–10/mo | Low | Form submissions go to inbox; approved Q&As pasted into a JSON file that the page reads |
| Headless CMS (Notion / Airtable) | Free tier | Medium | 武婕 adds Q&As in a database; page fetches and renders them automatically |
| WeChat Mini Program | Higher | High | Native WeChat experience; best for Chinese mobile users but separate codebase |

**Recommendation**: Start with Formspree (free tier) for the prototype and first launch. Upgrade to Airtable-backed if volume grows.

**Legal note**: Publicly answering legal questions carries professional liability risk. Add the disclaimer prominently and ensure answers do not name specific clients or cases.

---

### Page 7 — 联系我们 (Contact)
Two clearly separated sections — confirmed by client.

**Section A — 联系方式**
- Phone number (large, tap-to-call on mobile) — *TBD from client*
- Email address — *TBD from client*
- Office address, Beijing — *TBD from client*
- Working hours

**Section B — 在线咨询表单**
- 4 fields: 姓名 / 联系电话 / 电子邮件 / 简述情况
- Note: "请勿填写涉密内容，初步咨询即可"
- Response time commitment: 1 business day
- Submit via Formspree (or equivalent)
- Footer disclaimer: website contact does not form attorney-client relationship (required under Chinese bar rules)

---

## Part 4: Design Principles

### Visual Identity
- Color palette: To be defined with client. Suggestion: deep navy + gold/cream + white (conveys authority and approachability)
- Typography: Serif for headings (trust, tradition), clean sans-serif for body (readability)
- Photography: Real attorney photos + local/contextual imagery (courthouse, office)

### Layout
- Sticky header with phone number and "Schedule Consultation" button on every page
- Footer with sitemap, contact info, bar disclaimer, and copyright
- Consistent CTA placement: end of every major content block

### Content Voice
- Direct and plain — avoid legal jargon in client-facing copy
- Empathetic — acknowledge the stress clients are under
- Confident but not boastful

---

## Part 5: Technical Requirements

| Area | Requirement | Notes |
|------|------------|-------|
| **Hosting** | TBD | Options: Vercel (free, fast), Alibaba Cloud (Chinese CDN, better mainland speed), Webflow |
| **Domain** | Attorney's name or firm name (.cn or .com) | .cn preferred for Chinese SEO; requires ICP filing (备案) — allow 2–4 weeks |
| **ICP Filing** | Required for any .cn domain hosted on mainland servers | Cannot go live without 备案; apply early |
| **SSL** | HTTPS on all pages | Free via Let's Encrypt or included with hosting |
| **Analytics** | Google Analytics 4 (blocked in China) or Baidu Analytics | For mainland Chinese visitors, use Baidu Tongji (百度统计); GA4 for international |
| **SEO** | Baidu SEO priority (not Google) | Submit sitemap to Baidu Search Console; schema markup in Chinese; Baidu meta tags |
| **Contact Form** | Formspree (prototype) → upgrade as needed | Encrypted submission; PIPL-compliant data handling |
| **Q&A Backend** | Formspree → Airtable as volume grows | See Page 6 options above |
| **Video Embeds** | WeChat 视频号: link-only. Bilibili/YouTube: iframe embed | Confirm which platforms 武婕 uses |
| **WeChat Integration** | Public account (公众号) link in nav/footer | Consider WeChat Share meta tags for article pages |
| **Accessibility** | WCAG 2.1 AA | Required; Chinese law also has GB/T 37668-2019 standard |
| **Performance** | Core Web Vitals green; LCP < 2.5s | Chinese CDN critical if hosted for mainland audience |
| **Legal disclaimers** | Attorney-client relationship disclaimer on every page | Required under Chinese bar advertising rules |
| **PIPL Compliance** | Personal Information Protection Law (个人信息保护法) | Contact form must state data purpose, retention period; privacy policy required |

---

## Part 6: Project Phases

### Phase 0 — Discovery ✅ Largely Complete
- [x] Confirm client identity and background (武婕, Beijing, criminal defense)
- [x] Confirm practice areas (5 areas)
- [x] Confirm page structure (7 pages — July 2026)
- [x] Research and document best practices
- [x] Build HTML/CSS prototype (v1 — 4 pages, July 2026)
- [ ] Resolve open decisions: Q&A backend approach / Publications+News nav grouping
- [ ] Collect remaining assets from client (headshot, firm name, contact details, publications list, article links, video links, case summaries)
- [ ] Confirm consent to cite 凉子访谈录 interview

### Phase 1 — Foundation
- [ ] Register domain (.cn preferred; start ICP 备案 immediately — 2–4 week lead time)
- [ ] Set up hosting (Vercel or Alibaba Cloud)
- [ ] Confirm brand identity — colors, fonts, logo (current prototype uses navy + gold; confirm with client)
- [ ] Write and finalise all copy for all 7 pages
- [ ] Collect all content: publications list, article links, video links, case summaries (anonymised)

### Phase 2 — Design
- [ ] Prototype v2: update to 7-page structure (Home, About/5-section, Practice+Cases, Publications, News, Q&A, Contact)
- [ ] Client review of v2 prototype
- [ ] High-fidelity mockups for Home and About if needed
- [ ] Final design sign-off

### Phase 3 — Development
- [ ] Build all 7 pages from approved prototype
- [ ] Contact form — Formspree integration with email routing to 武婕
- [ ] Q&A page — implement chosen backend solution
- [ ] Publications page — article link cards
- [ ] News/Legal Knowledge page — video link cards (视频号 + any embeddable platforms)
- [ ] Baidu Analytics setup (百度统计)
- [ ] SEO: Baidu-optimised meta tags, schema markup, sitemap
- [ ] WeChat Share meta tags on article/content pages
- [ ] Accessibility audit
- [ ] PIPL privacy policy page

### Phase 4 — Launch
- [ ] ICP 备案 approved (must be complete before going live on mainland China hosting)
- [ ] Cross-browser testing (Chrome, Safari, WeChat browser, mobile)
- [ ] Mobile testing — especially WeChat in-app browser (critical for Chinese users)
- [ ] Performance audit — Chinese CDN speed test
- [ ] Legal disclaimer review with 武婕
- [ ] DNS cutover and go-live
- [ ] Submit sitemap to Baidu Search Console and Google Search Console

### Phase 5 — Post-Launch
- [ ] Monitor Baidu Analytics for first 30 days
- [ ] Set up / verify Baidu Business profile (百度地图 / 百度知道)
- [ ] WeChat public account linked in footer
- [ ] 武婕 briefed on how to add new content (articles, Q&A answers, videos)
- [ ] Establish content update schedule for 著作文章 and 热点资讯

---

## Part 7: Open Questions — Awaiting Client Input

### Resolved ✅
- Practice areas: 5 confirmed
- City: Beijing confirmed
- Education and credentials: confirmed from sino-law.cn
- Page structure: 7 pages confirmed July 2026

### Still Open ❌

| # | Question | Why it matters |
|---|----------|---------------|
| 1 | New firm name | Hero, header logo, domain, all pages |
| 2 | New firm phone number | Contact page, header, footer |
| 3 | New firm email | Contact page, Q&A notifications |
| 4 | Office address | Contact page, schema markup |
| 5 | Professional headshot | About page, Home teaser — single highest-trust element |
| 6 | Q&A backend decision | Email-only vs Airtable vs other — affects build complexity |
| 7 | Publications & News nav: separate pages or grouped under "内容中心"? | Nav structure decision |
| 8 | List of published articles / books | 著作文章 Section A |
| 9 | WeChat public account article URLs | 著作文章 Section B |
| 10 | 视频号 / video platform links and content | 热点资讯 page |
| 11 | Case summaries (anonymised) per practice area | 业务领域 case results sections |
| 12 | Client testimonials | Home page, optional |
| 13 | Consent to cite 凉子访谈录 interview on the website | About page 执业理念 section, Home quote |
| 14 | Domain preference (.cn or .com) | Affects ICP 备案 timeline — start early |
| 15 | Target launch date | Drives phase planning; ICP filing needs 2–4 week lead |
| 16 | Preferred primary CTA — call, form, or WeChat | Affects header and CTA blocks sitewide |

---

## Sources & References

- [Law Firm Website Design: 2026 Essential Guide](https://bytezeroinc.com/law-firm-website-design-2026-essential-guide-best-practices/)
- [How to Create a User-Friendly Law Firm Website](https://www.hypelegal.com/insights/how-to-create-a-user-friendly-law-firm-website-best-practices)
- [Law Firm Website Trends for 2026](https://www.attorneyatwork.com/law-firm-website-design-trends-2026/)
- [Why Website Accessibility is Key for Law Firms](https://accessibe.com/blog/knowledgebase/why-an-open-digital-door-is-the-key-to-law-firm-growth-in-2026)
- [Solo Attorney Website Design Guide (Clio)](https://www.clio.com/blog/solo-attorney-website-design/)
- [14 Essential Elements for a Law Firm Homepage](https://onward.justia.com/14-essential-elements-for-your-law-firm-website-homepage/)
- [Trust Signals Every Law Firm Website Needs](https://ymmdigital.com/trust-signals-every-law-firm-law-firm-website-needs/)
- [Law Firm Web Design: What Actually Converts](https://venbit.com/articles/web-design-for-law-firms)
- [ABA: What to Keep in Mind When Designing Your Website](https://www.americanbar.org/groups/business_law/resources/business-law-today/2023-february/designing-your-law-firms-website/)
- [Law Firm Website Must-Have Pages Checklist](https://legalwebinsider.com/law-firm-website-pages/)
