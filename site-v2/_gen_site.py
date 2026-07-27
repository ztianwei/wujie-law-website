# -*- coding: utf-8 -*-
"""site-v2 双语站点生成器：中文根目录 + en/ 英文镜像，共 18 页。
改内容后重跑：python3 _gen_site.py"""
import io, json, os

BASE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(BASE, "en"), exist_ok=True)

FILES = ["index.html", "about.html", "practice.html", "teaching.html", "media.html",
         "articles.html", "quotes.html", "videos.html", "qa.html", "contact.html"]

NAV_NAMES = {
    "zh": ["首页", "个人介绍", "业务领域", "教学活动", "媒体采访", "文章观点", "武婕语录", "法律视界", "在线问答", "联系我们"],
    "en": ["Home", "Profile", "Practice", "Teaching", "Media", "Insights", "Quotes", "Video", "Q&amp;A", "Contact"],
}

ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>'
PLUS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
PHONE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>'

T = {
    "zh": {
        "html_lang": "zh-CN",
        "brand": "武婕",
        "brand_tag": "律师",
        "title_suffix": "武婕律师",
        "home_title": "武婕律师 — 刑事辩护 · 民商事争议解决 · 数据合规 | 北京",
        "home_desc": "武婕律师，北京市鑫诺律师事务所高级合伙人，专注重大职务犯罪、经济犯罪及死刑复核案件刑事辩护。《人民日报》两次专访报道。",
        "cta": "预约法律咨询",
        "lang_label": "EN",
        "menu_lang_label": "English",
        "footer_meta": "电话 010-8391 3636 · 北京市西城区宣武门外大街10号庄胜广场中央办公楼北翼16层<br>© 2026 武婕律师 · 北京市鑫诺律师事务所 · 京ICP备案号待补充 · 京公网安备案号待补充",
        "menu_aria": "全屏菜单", "nav_aria_l": "主导航（左）", "nav_aria_r": "主导航（右）", "toggle_aria": "打开菜单",
        "name_chars": '<span class="char">武</span><span class="char">婕</span><span class="home-name-tag anim d1">律师</span>',
        "name_aria": "武婕律师",
        "home_sub": '<span>刑事辩护</span> · <span>刑事合规</span> · <span>民商事争议解决</span> · <span>数据合规</span>',
        "home_motto": "不带评判地观察，是最高形式的智慧",  # 客户定稿座右铭
        "foot_left": "北京市鑫诺律师事务所 · 高级合伙人",
        "foot_right": "《人民日报》两次专访报道",
        "alt_portrait": "武婕律师肖像",
    },
    "en": {
        "html_lang": "en",
        "brand": "WU JIE",
        "brand_tag": "Lawyer",
        "title_suffix": "Wu Jie, Attorney-at-Law",
        "home_title": "Wu Jie — Criminal Defense & Dispute Resolution | Beijing",
        "home_desc": "Wu Jie, Senior Partner at Beijing Xinnuo Law Firm, focuses on major duty-related crime, economic crime and death penalty review defense. Profiled twice by People's Daily.",
        "cta": "Book a Consultation",
        "lang_label": "中文",
        "menu_lang_label": "中文",
        "footer_meta": "Tel 010-8391 3636 · 16F, North Wing, Central Office Tower, Zhuangsheng Plaza, No.10 Xuanwumen Outer Street, Xicheng District, Beijing<br>© 2026 Wu Jie · Beijing Xinnuo Law Firm · ICP filing no. pending · Beijing MPS filing no. pending",
        "menu_aria": "Menu", "nav_aria_l": "Primary navigation (left)", "nav_aria_r": "Primary navigation (right)", "toggle_aria": "Open menu",
        "name_chars": '<span class="char">WU</span>&nbsp;<span class="char">JIE</span>',
        "name_aria": "Wu Jie, Attorney-at-Law",
        "home_sub": "Criminal Defense · Compliance · Dispute Resolution",
        "home_motto": "To observe without judging is the highest form of wisdom.",
        "foot_left": "Senior Partner, Beijing Xinnuo Law Firm",
        "foot_right": "Featured twice by People's Daily",
        "alt_portrait": "Portrait of Wu Jie",
    },
}

def prefix(lang):
    return "" if lang == "zh" else "../"

def lang_href(lang, fname):
    return ("en/" + fname) if lang == "zh" else ("../" + fname)

def nav_link(lang, i, fname, active):
    cur = ' class="is-current"' if fname == active else ""
    return f'<a href="{fname}"{cur}>{NAV_NAMES[lang][i]}</a>'

def head(lang, title, desc, pfx):
    return f'''<!DOCTYPE html>
<html lang="{T[lang]["html_lang"]}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,700;1,400&family=Noto+Serif+SC:wght@200;300;600;700&family=Noto+Sans+SC:wght@300;400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{pfx}styles.css">
</head>'''

def top_nav(lang, active, brand_center):
    t = T[lang]
    left = "\n      ".join(nav_link(lang, i, FILES[i], active) for i in range(5))
    right = "\n      ".join(nav_link(lang, i, FILES[i], active) for i in range(5, 10))
    lang_a = ("" if brand_center else
              f'<a class="lang" href="{lang_href(lang, active)}">{t["lang_label"]}</a>')
    center = (f'''<div class="top-mid"><a class="top-brand" href="index.html">
    <span class="zh">{t["brand"]}</span><span class="tag">{t["brand_tag"]}</span>
  </a></div>''' if brand_center else '<div style="width:1px"></div>')
    return f'''<header class="top">
    <nav class="top-links left" aria-label="{t["nav_aria_l"]}">
      {left}
    </nav>
    {center}
    <nav class="top-links right" aria-label="{t["nav_aria_r"]}">
      {right}
      {lang_a}
    </nav>
    <button class="top-toggle" id="navToggle" aria-label="{t["toggle_aria"]}" aria-expanded="false">
      <span></span><span></span>
    </button>
  </header>'''

def menu_overlay(lang, active):
    t = T[lang]
    items = "\n    ".join(
        f'<a href="{FILES[i]}"{" class=\"is-current\"" if FILES[i] == active else ""}>{NAV_NAMES[lang][i]}</a>'
        for i in range(10))
    return f'''<div class="menu-overlay" id="menuOverlay" aria-hidden="true">
  <nav class="menu-list" aria-label="{t["menu_aria"]}">
    {items}
    <a class="lang" href="{lang_href(lang, active)}">{t["menu_lang_label"]}</a>
  </nav>
</div>'''

def home_page(lang):
    t = T[lang]
    pfx = prefix(lang)
    return f'''{head(lang, t["home_title"], t["home_desc"], pfx)}
<body>

<main class="home">
  {top_nav(lang, "index.html", brand_center=False)}

  <div class="home-mast">
    <h1 class="home-name" aria-label="{t["name_aria"]}">
      {t["name_chars"]}
    </h1>
    <p class="home-sub anim d1">{t["home_sub"]}</p>
    <p class="home-motto anim d2">{t["home_motto"]}</p>
  </div>

  <figure class="home-photo">
    <img src="{pfx}assets/wujie-hero-cut.png" alt="{t["alt_portrait"]}" fetchpriority="high">
  </figure>

  <div class="home-foot">
    <p class="home-foot-side anim d3">{t["foot_left"]}</p>
    <div class="home-foot-cta anim d3">
      <a class="btn btn-wine" href="contact.html">
        {t["cta"]}
        {ARROW}
      </a>
    </div>
    <p class="home-foot-side right anim d3">{t["foot_right"]}</p>
  </div>
</main>

{menu_overlay(lang, "index.html")}

<script src="{pfx}main.js"></script>
<script src="{pfx}palette-tuner.js" defer></script>
</body>
</html>
'''

def content_page(lang, fname, page_title, content, desc=""):
    t = T[lang]
    pfx = prefix(lang)
    float_cta = "" if fname == "contact.html" else (
        f'<a class="btn btn-wine float-cta" href="contact.html">\n  {t["cta"]}\n  {ARROW}\n</a>\n')
    title = f'{page_title.replace("&amp;", "&")} — {t["title_suffix"]}'
    return f'''{head(lang, title, desc or title, pfx)}
<body>

{top_nav(lang, fname, brand_center=True)}

<div class="page-head">
  <h1 class="page-title">{page_title}</h1>
  <div class="page-rule"></div>
</div>

{content}

<footer class="footer">
  <p class="footer-name">{t["brand"]}</p>
  <p class="footer-meta">{t["footer_meta"]}</p>
  <p class="footer-lang"><a href="{lang_href(lang, fname)}">{t["lang_label"]}</a></p>
</footer>

{float_cta}
{menu_overlay(lang, fname)}

<script src="{pfx}main.js"></script>
<script src="{pfx}palette-tuner.js" defer></script>
</body>
</html>
'''

# ============================================================
# 各页内容
# ============================================================
PAGES = {}

# ---------- 个人介绍（单栏统一内容，依据官网修改方案·最终版） ----------
PAGES["about.html"] = {
"zh": ("个人介绍", '''
<div class="container prose" data-reveal>
  <p class="lede">武婕律师——一位曾推动国家政策出台、被《人民日报》两次专访、让央视三大王牌栏目同时聚焦的刑辩律师。</p>
  <p class="muted" style="letter-spacing:.14em;">关键词：刑事辩护 · 刑事合规 · 民商事争议解决 · 数据合规</p>

  <figure class="photo-band">
    <img src="{PFX}assets/photos/about-portrait.jpg" alt="武婕律师" loading="lazy">
  </figure>

  <h2>律师介绍</h2>
  <p>武婕，北京市鑫诺律师事务所高级合伙人、管委会副主任。师从国内刑法学权威，致力于构建横跨民商法与刑事法两大领域、贯通理论与实务的复合型知识体系。武婕律师执业多年以来，始终专注于重大职务犯罪、经济犯罪及死刑复核案件的刑事辩护，其辩护业绩涵盖从省部级、厅局级要案到最高院死刑复核专案，形成了覆盖职务犯罪全链条的辩护体系，尤其擅长在疑难、复杂、敏感案件中精准把握辩护节点，实现有效辩护；同时，武婕律师长期从事民商经济类争议解决，擅长办理各类重大、疑难、复杂的商事纠纷法律案件。</p>
  <p>《人民日报》曾两次以专题文章对武婕律师进行报道，以“微光相聚，也是灯塔”为题，高度评价其在公益法律领域的独特贡献。其所办理的“以房养老”特大诈骗案引发全国性舆论风暴——《人民日报》《中国青年报》等权威报纸，央视《焦点访谈》《今日说法》《新闻1+1》三大王牌栏目，北京卫视《法治进行时》等具有全国影响力的媒体进行了持续追踪报道。该案直接推动中华人民共和国司法部于 2017 年 8 月 14 日出台《关于公证执业“五不准”的通知》。通知出台后，全国公证行业“以房养老”案件中基本杜绝了违法违规公证的情况。从个案正义到社会正义——武婕律师用专业能力证明：律师不仅可以改变当事人的命运，更可以推动整个行业制度的完善。</p>

  <h2>教育背景</h2>
  <p>博士研究生（在读）：北京师范大学 刑法学 纪检监察专业<br>
  硕士研究生：中国政法大学 法商管理专业<br>
  本科：中国政法大学 民商经济法学院 法学专业</p>

  <h2>执业律所与职务</h2>
  <p>北京市鑫诺律师事务所<br>高级合伙人 · 管委会副主任</p>

  <h2>专业领域</h2>
  <p><strong>职务犯罪辩护领域</strong>，武婕律师先后代理原陕西中烟党组书记、总经理严某职务犯罪案，原北京银行副行长许某职务犯罪案，外交部某司负责人职务犯罪案（涉密专案），中国人民银行某单位陈某贪污案，某央企董事长刘某受贿罪案，某国际信托公司总经理张某贪污、受贿罪案，某市农业局局长刘某贪污、挪用公款案等一系列重大职务犯罪案件，所代理案件涉及贪污、受贿、挪用公款、滥用职权等全部主要职务犯罪罪名，办案质量与辩护成效在业内享有盛誉。</p>
  <p><strong>死刑复核辩护领域</strong>，武婕律师入选最高人民法院、司法部死刑复核法律援助律师库，受司法部直接指派承办死刑复核案件。其所代理的洛某兹（哥伦比亚国籍）走私毒品罪案，最高人民法院作出不予核准死刑裁定，撤销原审判决、发回重审，在死刑复核辩护领域取得了极为罕见的标志性成果。</p>
  <p><strong>无罪及免刑辩护方面</strong>，武婕律师同样成绩斐然——刘某抢劫罪案获不起诉决定（无罪释放），王某内幕交易罪案获不起诉决定（无罪释放），张某非法经营罪案定罪免刑（保留公职），刑某妨害公务罪案、黄某故意伤害罪案均获定罪免刑。韩某故意杀人罪案中，武婕律师在四名被告中实现唯一量刑改判；欣某走私武器弹药罪案获不予批捕并判处缓刑，显著低于当地其他既往类案量刑；于某抢劫罪案（致人死亡）获有期徒刑十年，同样显著低于类案量刑。在刑事辩护这一“刀尖上的舞蹈”中，武婕律师以一系列硬核战绩证明了其作为顶尖刑辩律师的专业实力。</p>
  <p><strong>在民商经济类争议解决领域</strong>，武婕律师长期为中共中央党校《学习时报》、深交所上市公司富春股份等提供常年法律顾问服务。代理诉讼、仲裁争议解决类案件累计标的额逾十亿元，涵盖公司纠纷、合同纠纷、投资并购、建筑施工等多元类型，具备处理超大规模复杂商事争议的丰富经验。</p>

  <h2>社会职务</h2>
  <ul>
    <li>最高人民法院、司法部死刑复核法律援助律师库 入库律师</li>
    <li>北京市律师协会会员事务委员会 副秘书长</li>
    <li>北京市律师协会第十二届刑法专业委员会 委员</li>
    <li>北京市律师协会科技与大数据法律事务专业委员会 委员</li>
    <li>北京市法学会互联网金融法治研究会 理事</li>
    <li>北京市法学会谈判研究会 理事</li>
    <li>鑫诺数据产业发展法律研究与合规中心 执行主任</li>
    <li>中国政法大学商学院 MBA 实践导师</li>
    <li>中国政法大学 外聘讲师</li>
    <li>北海国际仲裁院 仲裁员</li>
    <li>九江仲裁委员会 仲裁员</li>
    <li>玉林仲裁委员会第三届 仲裁员</li>
  </ul>

  <h2>著作文章</h2>
  <div class="work-item">
    <h3>《一本书讲透数据资产入表》</h3>
    <p class="meta">机械工业出版社 · 2023 · 核心作者</p>
    <p>武婕律师是数据资产与数字经济领域资深法律专家，作为核心作者参与编撰的《一本书讲透数据资产入表》于 2023 年正式出版。作为该书法律板块的执笔人，凭借在数据合规、企业数据资产确权及价值转化领域十余年的实务经验，深度参与数据资产会计处理法律基础、数据权属认定机制、数据资产合规确权路径等核心章节的撰写工作。</p>
  </div>
  <div class="work-item">
    <h3>《生成式人工智能数据应用合规指南》</h3>
    <p class="meta">工业和信息化部电子第一研究所 · 团体标准 · 主要起草人</p>
    <p>武婕律师作为主要起草人，参与由国家工业信息安全发展研究中心（工业和信息化部电子第一研究所）立项并牵头、中国电子商会归口管理、智合标准中心组织编制的《生成式人工智能数据应用合规指南》团体标准，该标准自 2024 年 5 月 1 日起正式实施。</p>
  </div>

  <h2>个人荣誉</h2>
  <ul>
    <li>律新社年度风云榜：2024 年度特别推荐菁英律师 40 佳<small>面向全国律师评选，表彰 40 岁以下具有突出专业表现和社会影响力的青年律师</small></li>
    <li>北京市鑫诺律师事务所优秀刑辩律师</li>
  </ul>

  <h2>执业理念</h2>
  <p>以专业勇气直面人性最复杂的角落，在每一宗案件中倾注对个体命运的真切关怀；以精湛的刑辩能力为当事人守住自由与生命的底线。律师的终极使命，是以专业的锋芒守护正义，以担当的姿态回应时代，让法律的光芒照进每一个需要被看见的角落。</p>
</div>
'''),
"en": ("Profile", '''
<div class="container prose" data-reveal>
  <p class="lede">Wu Jie — a criminal defense lawyer whose work has driven national policy change, been profiled twice by People&rsquo;s Daily, and drawn the simultaneous attention of CCTV&rsquo;s three flagship programs.</p>
  <p class="muted" style="letter-spacing:.1em;">Criminal Defense · Criminal Compliance · Civil &amp; Commercial Dispute Resolution · Data Compliance</p>

  <figure class="photo-band">
    <img src="{PFX}assets/photos/about-portrait.jpg" alt="Wu Jie" loading="lazy">
  </figure>

  <h2>About</h2>
  <p>Wu Jie is a Senior Partner and Deputy Director of the Management Committee at Beijing Xinnuo Law Firm. Trained under a leading authority in Chinese criminal law, she has built a hybrid body of expertise spanning civil-commercial and criminal law, bridging theory and practice. Throughout her career she has focused on the defense of major duty-related crimes, economic crimes and death penalty review cases — from matters involving provincial and ministerial officials to Supreme People&rsquo;s Court death penalty review — developing a full-chain defense practice for duty-related crimes and a particular strength for identifying the decisive points of defense in difficult, complex and sensitive cases. She also maintains a longstanding civil and commercial dispute resolution practice handling major and complex commercial matters.</p>
  <p>People&rsquo;s Daily has profiled Wu Jie twice, under the headline &ldquo;Gathered sparks become a lighthouse,&rdquo; in recognition of her contribution to public interest law. The &ldquo;housing-for-pension&rdquo; fraud case she handled sparked nationwide attention, with sustained coverage from People&rsquo;s Daily, China Youth Daily, CCTV&rsquo;s Focus Report, Legal Report and News 1+1, and Beijing TV&rsquo;s Justice in Action. The case directly prompted the Ministry of Justice to issue the &ldquo;Five Prohibitions&rdquo; notice on notarization practice on August 14, 2017 — after which unlawful notarization in housing-for-pension schemes was essentially eliminated nationwide. From individual justice to social justice, Wu Jie&rsquo;s work shows that a lawyer can change not only a client&rsquo;s fate but the institutions of an entire industry.</p>

  <h2>Education</h2>
  <p>Ph.D. Candidate in Criminal Law (Discipline Inspection &amp; Supervision), Beijing Normal University<br>
  Master in Business Law, China University of Political Science and Law<br>
  LL.B., School of Civil, Commercial and Economic Law, China University of Political Science and Law</p>

  <h2>Firm &amp; Position</h2>
  <p>Beijing Xinnuo Law Firm<br>Senior Partner · Deputy Director of the Management Committee</p>

  <h2>Expertise</h2>
  <p><strong>Duty-related crime defense.</strong> Wu Jie has defended a series of major duty-related crime cases — involving a former provincial tobacco company party secretary and general manager, a former vice president of Bank of Beijing, a Ministry of Foreign Affairs department official (classified case), a People&rsquo;s Bank of China unit officer, a central SOE chairman, an international trust company general manager and a municipal bureau chief — covering all principal duty-related offenses including embezzlement, bribery, misappropriation of public funds and abuse of power.</p>
  <p><strong>Death penalty review defense.</strong> Selected for the death penalty review legal aid panel of the Supreme People&rsquo;s Court and the Ministry of Justice, Wu Jie takes review cases on direct assignment from the Ministry. In the drug smuggling case of a Colombian national, the Supreme People&rsquo;s Court declined to approve the death sentence, vacated the judgment and remanded the case — a landmark outcome rarely achieved in death penalty review practice.</p>
  <p><strong>Acquittal and non-punishment defense.</strong> Her record includes non-prosecution decisions (acquittals) in robbery and insider trading cases, conviction without punishment in illegal business operation and other cases (with public office preserved), the only sentence reduction among four defendants in a homicide case, and sentences significantly below local benchmarks in arms smuggling and robbery cases.</p>
  <p><strong>Civil and commercial dispute resolution.</strong> Wu Jie serves as long-term general counsel to the Central Party School&rsquo;s Study Times and Shenzhen-listed Fortune Software, among others. Her litigation and arbitration matters exceed RMB 1 billion in aggregate value, spanning corporate, contract, investment and M&amp;A, and construction disputes.</p>

  <h2>Appointments</h2>
  <ul>
    <li>Panel Lawyer, Death Penalty Review Legal Aid Program of the Supreme People&rsquo;s Court and the Ministry of Justice</li>
    <li>Deputy Secretary-General, Membership Affairs Committee, Beijing Lawyers Association</li>
    <li>Member, 12th Criminal Law Committee, Beijing Lawyers Association</li>
    <li>Member, Technology &amp; Big Data Legal Affairs Committee, Beijing Lawyers Association</li>
    <li>Council Member, Internet Finance Rule of Law Research Society, Beijing Law Society</li>
    <li>Council Member, Negotiation Research Society, Beijing Law Society</li>
    <li>Executive Director, Xinnuo Data Industry Legal Research &amp; Compliance Center</li>
    <li>MBA Practice Mentor, Business School, China University of Political Science and Law</li>
    <li>Adjunct Lecturer, China University of Political Science and Law</li>
    <li>Arbitrator, Beihai International Arbitration Court</li>
    <li>Arbitrator, Jiujiang Arbitration Commission</li>
    <li>Arbitrator, Yulin Arbitration Commission (3rd term)</li>
  </ul>

  <h2>Publications</h2>
  <div class="work-item">
    <h3>Data Assets on the Balance Sheet</h3>
    <p class="meta">China Machine Press · 2023 · Core Author</p>
    <p>A seasoned legal expert in data assets and the digital economy, Wu Jie co-authored the book published in 2023, writing its legal chapters on the legal foundations of data asset accounting, data ownership determination and compliant pathways for data asset rights confirmation.</p>
  </div>
  <div class="work-item">
    <h3>Compliance Guidelines for Data Application in Generative AI</h3>
    <p class="meta">First Research Institute of MIIT · Group Standard · Principal Drafter</p>
    <p>Wu Jie served as a principal drafter of this group standard, initiated and led by the National Industrial Information Security Development Research Center. The standard took effect on May 1, 2024.</p>
  </div>

  <h2>Honors</h2>
  <ul>
    <li>Lvxinshe Annual List: 40 Outstanding Young Lawyers of 2024<small>A nationwide selection recognizing lawyers under 40 with exceptional professional achievement and social impact</small></li>
    <li>Outstanding Criminal Defense Lawyer, Beijing Xinnuo Law Firm</li>
  </ul>

  <h2>Philosophy</h2>
  <p>To face the most complicated corners of human nature with professional courage; to bring genuine care for each individual&rsquo;s fate into every case; to hold the line of liberty and life for clients with masterful criminal defense. The ultimate mission of a lawyer is to guard justice with professional edge, to answer the times with accountability, and to let the light of the law reach every corner that needs to be seen.</p>
</div>
'''),
}

# ---------- 业务领域（案例业绩来自 data/cases.json，源 Excel 见素材目录） ----------
CASES = json.load(open(os.path.join(BASE, "data", "cases.json"), encoding="utf-8"))
# (Excel 类别, 中文标签, 英文标签, 中文副题, 英文副题)
CASE_CATS = [
    ("职务犯罪类（省部级、厅局级要案、专案）", "职务犯罪", "Duty-related Crimes",
     "省部级、厅局级要案 · 专案", "Major cases involving provincial and ministerial officials"),
    ("最高院死刑核准/复核类案件", "最高院死刑核准 / 复核", "Death Penalty Review",
     "最高人民法院死刑复核程序", "Supreme People's Court death penalty review proceedings"),
    ("经济犯罪类", "经济犯罪", "Economic Crimes",
     "金融 · 涉税 · 涉众型经济案件", "Financial, tax-related and business crime cases"),
    ("人身犯罪类", "人身犯罪", "Crimes Against the Person",
     "重大人身类刑事案件辩护", "Defense in major violent crime cases"),
    ("妨害社会管理秩序类", "妨害社会管理秩序", "Public Order Offenses",
     "相关罪名辩护与危机应对", "Defense and crisis response"),
    ("重罪改判/降档案件", "重罪改判 / 降档", "Charge &amp; Sentence Reduction",
     "罪名剔除 · 量刑降档", "Charges dismissed and sentences reduced"),
    ("民商事领域业绩", "民商事领域", "Civil &amp; Commercial",
     "争议解决 · 重大收并购非诉专项", "Dispute resolution and major M&amp;A transactions"),
]

def _practice_zh():
    tabs, groups = [], []
    for i, (cat, zh, _en, sub, _esub) in enumerate(CASE_CATS):
        items = [c for c in CASES if c["cat"] == cat]
        tabs.append(
            f'    <button class="chip case-tab{" is-active" if i == 0 else ""}" type="button" '
            f'data-cat="cg{i}">{zh}<span class="n">{len(items)}</span></button>')
        arts = "\n".join(
            f'''      <article class="case-item">
        <div class="case-head">
          <h3>{c["name"]}</h3>
          <span class="case-badge{" is-personal" if c["personal"] else ""}">{"个人业绩" if c["personal"] else "团队业绩"}</span>
        </div>
        <p>{c["result"]}</p>
      </article>''' for c in items)
        groups.append(f'''    <div class="case-group" id="cg{i}"{"" if i == 0 else " hidden"}>
      <p class="case-group-sub">{sub}</p>
{arts}
    </div>''')
    total = len(CASES)
    return f'''
<div class="container wide">
  <p style="text-align:center; max-width:42rem; margin:0 auto 2.6rem; color:var(--mist); font-size:.9rem;" data-reveal>武婕律师及团队代表性案例业绩，共 {total} 起，按业务类别呈现。「团队业绩」为武婕律师团队综合业绩。</p>
  <div class="case-tabs" data-reveal>
{chr(10).join(tabs)}
  </div>
  <div class="case-wall" data-reveal>
{chr(10).join(groups)}
  </div>
</div>
'''

def _practice_en():
    rows = "\n".join(
        f'''    <li><div class="practice-row"><span class="t">{en}<span class="case-n">{(lambda n: f"{n} matter" + ("s" if n != 1 else ""))(sum(1 for c in CASES if c["cat"] == cat))}</span></span><span class="s">{esub}</span></div></li>'''
        for cat, _zh, en, _sub, esub in CASE_CATS)
    return f'''
<div class="container wide">
  <p style="text-align:center; max-width:42rem; margin:0 auto 3rem; color:var(--mist); font-size:.9rem;" data-reveal>Representative matters of Wu Jie and her team, {len(CASES)} in total, by practice area.</p>
  <ul class="practice-list" data-reveal>
{rows}
  </ul>
  <p class="prose placeholder" style="margin-top:3rem;" data-reveal>Case names and details are maintained in Chinese. Summaries of representative matters are available in the Chinese version or upon request.</p>
</div>
'''

PAGES["practice.html"] = {
    "zh": ("业务领域", _practice_zh()),
    "en": ("Practice Areas", _practice_en()),
}

# ---------- 教学活动 ----------
PAGES["teaching.html"] = {
"zh": ("教学活动", '''
<div class="container prose" data-reveal>
  <p class="lede" style="text-align:center;">武婕律师受聘为中国政法大学商学院实践导师及外聘讲师，参与本科生及研究生课程教学工作。</p>
  <p style="text-align:center; max-width:44rem; margin-left:auto; margin-right:auto;">主讲课程包括《公益法》《区块链与数字经济》《刑事辩护实务》等，注重理论与实践结合，将多年办理重大职务犯罪、死刑复核及经济犯罪案件的一线经验融入课堂教学，深受学生好评。</p>
  <figure class="photo-duo">
    <img src="{PFX}assets/photos/teaching-hall.jpg" alt="武婕律师讲座现场" loading="lazy">
    <img src="{PFX}assets/photos/teaching-speech.jpg" alt="武婕律师演讲" loading="lazy">
  </figure>
  <p class="placeholder" style="margin-top:2rem;">更多课堂照片待补充。</p>
</div>
'''),
"en": ("Teaching", '''
<div class="container prose" data-reveal>
  <p class="lede" style="text-align:center;">Wu Jie serves as practice mentor at the Business School of China University of Political Science and Law and as an adjunct lecturer, teaching undergraduate and graduate courses.</p>
  <p style="text-align:center; max-width:44rem; margin-left:auto; margin-right:auto;">Her courses include Public Interest Law, Blockchain and the Digital Economy, and Criminal Defense Practice, integrating first-hand experience from major duty-related crime, death penalty review and economic crime cases into the classroom.</p>
  <figure class="photo-duo">
    <img src="{PFX}assets/photos/teaching-hall.jpg" alt="Wu Jie lecturing" loading="lazy">
    <img src="{PFX}assets/photos/teaching-speech.jpg" alt="Wu Jie speaking" loading="lazy">
  </figure>
  <p class="placeholder" style="margin-top:2rem;">More photos to be added.</p>
</div>
'''),
}

# ---------- 媒体采访 ----------
PAGES["media.html"] = {
"zh": ("媒体采访", '''
<div class="container prose" data-reveal>
  <h2>“以房养老”骗局公益法律援助</h2>
  <p>自 2015 年以来，北京有数十位老人遭遇打着“以房养老”旗号的理财骗局，将自己的房产抵押出去而最终失去房产，或无家可归，或背负巨额债务。武婕律师受政府部门委托，带领公益律师团队为“以房养老套路贷”的受害人群体提供法律援助。</p>
  <div style="margin-top:2rem; margin-bottom:2.5rem;">
    <div class="media-item">
      <span class="year">2017</span>
      <div>
        <h3>央视《焦点访谈》专题报道</h3>
        <p>2017 年 3 月 20 日，央视《焦点访谈》栏目以《大爷大妈请留神：“以房生财”的圈套》为题进行专题报道。（配图待补充）</p>
      </div>
    </div>
    <div class="media-item">
      <span class="year">2018</span>
      <div>
        <h3>央视《今日说法》专访</h3>
        <p>2018 年 6 月 30 日，央视《今日说法》栏目以《经过“公证”的骗局》为题，对武婕律师进行专访，深入报道该骗局。</p>
        <figure class="media-shot"><img src="{PFX}assets/photos/media-cctv.jpg" alt="央视《今日说法》节目画面" loading="lazy"><figcaption>央视《今日说法》节目画面</figcaption></figure>
      </div>
    </div>
    <div class="media-item">
      <span class="year">追踪</span>
      <div>
        <h3>全国性媒体持续报道</h3>
        <p>《中国青年报》、北京卫视《法治进行时》等具有全国影响力的媒体持续追踪报道。</p>
      </div>
    </div>
  </div>

  <h2>《人民日报》专访“微光相聚，也是灯塔”</h2>
  <p>《人民日报》以专题文章对武婕律师的公益历程进行报道，以“微光相聚，也是灯塔”为题，高度评价其在公益法律领域的贡献。（文章链接及图片待补充）</p>
</div>
'''),
"en": ("In the Media", '''
<div class="container prose" data-reveal>
  <h2>&ldquo;Housing-for-Pension&rdquo; Fraud Legal Aid</h2>
  <p>Since 2015, dozens of elderly homeowners in Beijing fell victim to investment scams operating under the banner of &ldquo;housing-for-pension&rdquo; schemes, mortgaging their homes only to lose them. Entrusted by government authorities, Wu Jie led a team of public interest lawyers providing legal aid to the victims.</p>
  <div style="margin-top:2rem; margin-bottom:2.5rem;">
    <div class="media-item">
      <span class="year">2017</span>
      <div>
        <h3>CCTV &ldquo;Focus Report&rdquo; Feature</h3>
        <p>On March 20, 2017, CCTV&rsquo;s Focus Report aired a feature titled &ldquo;Seniors Beware: The Housing-for-Profit Trap.&rdquo;</p>
      </div>
    </div>
    <div class="media-item">
      <span class="year">2018</span>
      <div>
        <h3>CCTV &ldquo;Legal Report&rdquo; Interview</h3>
        <p>On June 30, 2018, CCTV&rsquo;s Legal Report interviewed Wu Jie in an episode titled &ldquo;A Scam Behind Notarization.&rdquo;</p>
        <figure class="media-shot"><img src="{PFX}assets/photos/media-cctv.jpg" alt="CCTV Legal Report broadcast" loading="lazy"><figcaption>CCTV Legal Report broadcast</figcaption></figure>
      </div>
    </div>
    <div class="media-item">
      <span class="year">Ongoing</span>
      <div>
        <h3>Sustained National Coverage</h3>
        <p>China Youth Daily, Beijing TV&rsquo;s Justice in Action and other national media provided sustained follow-up coverage.</p>
      </div>
    </div>
  </div>

  <h2>People&rsquo;s Daily Profile: &ldquo;Gathered Sparks Become a Lighthouse&rdquo;</h2>
  <p>People&rsquo;s Daily profiled Wu Jie&rsquo;s public interest work in a feature article titled &ldquo;Gathered sparks become a lighthouse,&rdquo; in recognition of her contribution to public interest law. (Link and images to be added)</p>
</div>
'''),
}

# ---------- 文章观点（公众号及其他平台文章，待同步） ----------
PAGES["articles.html"] = {
"zh": ("文章观点", '''
<div class="container wide">
  <div class="article-list" data-reveal>
    <p class="article-empty">文章整理同步中，敬请期待。</p>
  </div>
</div>
'''),
"en": ("Insights", '''
<div class="container wide">
  <div class="article-list" data-reveal>
    <p class="article-empty">Articles will be synced here.</p>
  </div>
</div>
'''),
}

# ---------- 武婕语录 ----------
PAGES["quotes.html"] = {
"zh": ("武婕语录", '''
<div class="container prose quotes" data-reveal>
  <p class="muted" style="text-align:center; color:var(--mist); font-size:.9rem; margin-bottom:2.5rem;">摘自《人民日报》专访、凉子访谈录、法合家“名律访谈”及播客节目。</p>
  <h2>关于律师职业与责任</h2>
  <figure class="quote-item">
    <blockquote>每一个刑事案件都涉及人的自由乃至生命——你办的不是案子，而是别人的人生。既然接了，就要全心全意、负责到底，因为每一个刑事案件都涉及人的自由乃至生命，自由无价、生命无价！</blockquote>
    <figcaption>法合家“名律访谈”《因为热爱 所以坚守》</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>作为刑辩律师，她要违背所谓的“道义”为死刑犯辩护，久之也逐渐理解了人性的斑驳。</blockquote>
    <figcaption>凉子访谈录《武婕：做了多年死刑案件 我看到人性的斑驳》</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>以前在我的认知中，总觉得社会是扁平的，人和人有差距但并不大。接触这些案件和当事人后，发现其实世界是非常立体的，是多层次的。对我来说这是一个非常大的收获。</blockquote>
    <figcaption>《人民日报》2017 年专访“微光相聚，也是灯塔”</figcaption>
  </figure>
  <h2>关于人性的“斑驳”</h2>
  <figure class="quote-item">
    <blockquote>每个人背后都是一个很深的故事，每个人都不能用简单的好人或坏人的二元标签来框定。</blockquote>
    <figcaption>《人民日报》2017 年专访“微光相聚，也是灯塔”</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>要问我以前是个黑白分明的人吗？那绝对是。做了这么多年死刑案件，现在你再跟我说黑或白，我一定认为你带着某种目的性。真实的世界不是这样的，我看到的人性是斑驳的，没有绝对的黑白。斑驳不是灰，斑驳是所有颜色都在。</blockquote>
    <figcaption>凉子访谈录《武婕：做了多年死刑案件 我看到人性的斑驳》</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>真正的深度理解不是把自己代入对方，而是接受一个事实：他就是呈现出来的那个样子。一个人成为今天这个样子，背后可能有上亿个原因，而我们总习惯找一两个原因来解释——所有那些自洽，可能都只是为了让自己好受一点而已。</blockquote>
    <figcaption>凉子访谈录《武婕：做了多年死刑案件 我看到人性的斑驳》</figcaption>
  </figure>
  <h2>关于生命、死亡与“周期”</h2>
  <figure class="quote-item">
    <blockquote>我觉得人的一生就是一个周期。既然人生只有一次，那我们应该用力活好这一生，尊重自己的命。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>当记忆不能连续的时候，有轮回也无意义。你记得上辈子做过什么吗？那它对你现在有什么意义呢？除了一个自我安慰以外。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>你会觉得人只有活着的时候，才有一切意义。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>老说死亡很可怕，人最可怕的是等死。监狱也没那么可怕，可怕的是在等待进监狱的过程。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <h2>关于“主动性”</h2>
  <figure class="quote-item">
    <blockquote>我们经常说不要苛求自己，其实是放弃主动性。我们不苛求的是努力后的结果，而苛求的是主动化的行为——对于自己主动去对这个世界做功、做表达，要苛求；对于最终的结果，不苛求。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>人之所以活着，活就是流动，就是动，就是主动，要不你怎么活啊？</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>人生的意义，不在于你记得多少，而在于你感受多少。你感受过爱，感受过恨，感受过痛苦，感受过快乐。这些感受，会沉淀在你的潜意识里，成为你生命的一部分。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>看守所里的那扇栅栏，真正封住的是自由本身。但你知道吗，很多人没进去，心里也有那么一扇栅栏。外面的人觉得自己是自由的，可未必真的敢行使自己的主动权。</blockquote>
    <figcaption>凉子访谈录</figcaption>
  </figure>
  <h2>关于女性保护与自我成长</h2>
  <figure class="quote-item">
    <blockquote>委屈自己不是解决方案，委屈自己比造成自己委屈的原因，对你的伤害更大。人可以失败，但不能窝囊。</blockquote>
    <figcaption>播客《早知道就好了》女性保护主题节目</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>女性在遭遇暴力、性侵或其他伤害时，要敢于反抗和维权自己的权益。</blockquote>
    <figcaption>播客《早知道就好了》女性保护主题节目</figcaption>
  </figure>
  <h2>关于初心与成长</h2>
  <figure class="quote-item">
    <blockquote>在法学院读书时我就酷爱刑法课程，也在内心种下了“维护公平正义、保障人权法治”的种子。</blockquote>
    <figcaption>法合家“名律访谈”《因为热爱 所以坚守》</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>我非常幸运，遇到了一位好师父。师父经常以哲学思辨能力以及法哲学思维方式带我进入另一个维度的认识高度，对问题看得更深入、更透彻，办案能力也得到快速提升。</blockquote>
    <figcaption>法合家“名律访谈”《因为热爱 所以坚守》</figcaption>
  </figure>
</div>
'''),
"en": ("Quotes", '''
<div class="container prose quotes" data-reveal>
  <p class="muted" style="text-align:center; color:var(--mist); font-size:.9rem; margin-bottom:2.5rem;">Selected from interviews with People&rsquo;s Daily, Liangzi Interviews, Fahejia and podcast programs. Translations are unofficial.</p>
  <h2>On the Profession and Its Responsibility</h2>
  <figure class="quote-item">
    <blockquote>Every criminal case concerns a person&rsquo;s liberty, even their life. What you handle is not a case — it is someone&rsquo;s life. Once you take it on, you owe it your whole heart, to the very end. Liberty is priceless; life is priceless.</blockquote>
    <figcaption>Fahejia &ldquo;Renowned Lawyers&rdquo; interview</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>As a criminal defense lawyer she must defy so-called moral judgment to defend those facing death — and over time she came to understand the mottled complexity of human nature.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>I used to think of society as flat — people differ, but not by much. Working these cases taught me the world is deeply three-dimensional, layered. That was a great gain for me.</blockquote>
    <figcaption>People&rsquo;s Daily, 2017 profile</figcaption>
  </figure>
  <h2>On the Mottled Nature of Humanity</h2>
  <figure class="quote-item">
    <blockquote>Behind every person lies a deep story. No one can be framed by the simple binary of good or bad.</blockquote>
    <figcaption>People&rsquo;s Daily, 2017 profile</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>Was I once a black-and-white person? Absolutely. After all these years of death penalty cases, if you speak to me of black or white, I will assume you have an agenda. The real world is not like that. The humanity I have seen is mottled — no absolute black or white. Mottled is not grey; mottled is every color present at once.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>True understanding is not projecting yourself into another, but accepting a fact: they are exactly as they appear. Behind who a person has become there may be a hundred million reasons — yet we habitually pick one or two to explain it. All that self-consistency may only exist to make ourselves feel better.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <h2>On Life, Death and Cycles</h2>
  <figure class="quote-item">
    <blockquote>A human life is a cycle. Since we live only once, we should live this life with all our strength, and honor the life we are given.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>When memory does not continue, reincarnation is meaningless. Do you remember what you did in a past life? What meaning does it hold for you now — beyond self-consolation?</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>You come to feel that only while a person lives does anything hold meaning.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>People say death is terrifying. What is truly terrifying is waiting for it. Prison is not so fearsome either — what is fearsome is the waiting to enter it.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <h2>On Agency</h2>
  <figure class="quote-item">
    <blockquote>We often say don&rsquo;t be hard on yourself — which can mean surrendering agency. Be undemanding about outcomes, but demanding about action: demand of yourself that you act upon the world, that you express — and let the results be.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>To live is to flow, to move, to act. How else would you live?</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>The meaning of life lies not in how much you remember, but in how much you feel. You have felt love, hatred, pain, joy — these feelings settle into you and become part of your life.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>The bars of the detention house truly seal away freedom itself. But many who never enter carry such bars within. Those outside believe themselves free, yet may never dare to exercise their own agency.</blockquote>
    <figcaption>Liangzi Interviews</figcaption>
  </figure>
  <h2>On Protecting Women and Growth</h2>
  <figure class="quote-item">
    <blockquote>Swallowing grievance is no solution — it wounds you more than whatever caused it. One may fail, but one must not cower.</blockquote>
    <figcaption>Podcast &ldquo;If Only I&rsquo;d Known&rdquo;</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>When women face violence, assault or other harm, they must dare to resist and defend their rights.</blockquote>
    <figcaption>Podcast &ldquo;If Only I&rsquo;d Known&rdquo;</figcaption>
  </figure>
  <h2>On Beginnings</h2>
  <figure class="quote-item">
    <blockquote>In law school I fell in love with criminal law, and the seed of defending fairness and justice, safeguarding human rights and the rule of law was planted in me.</blockquote>
    <figcaption>Fahejia &ldquo;Renowned Lawyers&rdquo; interview</figcaption>
  </figure>
  <figure class="quote-item">
    <blockquote>I was fortunate to find a great mentor, who through philosophical reasoning lifted me to another plane of understanding — seeing problems more deeply, my casework growing rapidly stronger.</blockquote>
    <figcaption>Fahejia &ldquo;Renowned Lawyers&rdquo; interview</figcaption>
  </figure>
</div>
'''),
}

# ---------- 法律视界（中文全量滚动加载，数据 data/videos.json；英文精选带翻译） ----------
VIDEOS_ALL = json.load(open(os.path.join(BASE, "data", "videos.json"), encoding="utf-8"))
VIDEOS_EN = [
    ("7665319123672804776", "Do lawyers matter in duty-crime cases?"),
    ("7649637521009578088", "Party discipline is migrating into criminal law"),
    ("7647551799146577280", "Summoned by the supervisory commission — what next?"),
    ("7631243974833882432", "When a loan counts as bribery"),
    ("7662983526204141812", "Misappropriation vs. occupational embezzlement"),
    ("7629696323868609984", "New rules: private-sector staff held to official standards"),
    ("7650132075471508928", "Facing a joint supervisory-police investigation"),
    ("7626382986179090255", "'Tracing back 20 years'? Don't buy it"),
]
VIDEO_BATCH = 12

def _video_card(vid, title, hidden):
    h = " hidden" if hidden else ""
    return f'''    <a class="video-card"{h} href="https://www.douyin.com/video/{vid}" target="_blank" rel="noopener">
      <img src="{{PFX}}assets/covers/{vid}.jpg" alt="" loading="lazy">
      <span class="video-play" aria-hidden="true">{PLAY}</span>
      <span class="video-title">{title}</span>
    </a>'''

def _videos_html(lang):
    if lang == "zh":
        intro = ""
        cards = "\n".join(_video_card(v["id"], v["title"], i >= VIDEO_BATCH)
                          for i, v in enumerate(VIDEOS_ALL))
        sentinel = '\n  <div class="video-sentinel" aria-hidden="true"></div>'
        more = "前往抖音主页"
    else:
        intro = f"Selected clips from a library of {len(VIDEOS_ALL)} short legal-education videos (in Chinese), updated on Douyin."
        cards = "\n".join(_video_card(vid, t, False) for vid, t in VIDEOS_EN)
        sentinel = ""
        more = "Visit Douyin Profile"
    return f'''
<div class="container wide">
  {f'<p style="text-align:center; color:var(--mist); font-size:.9rem; margin-bottom:3rem;" data-reveal>{intro}</p>' if intro else ""}
  <div class="video-wall" data-reveal>
{cards}
  </div>{sentinel}
  <div class="video-more" data-reveal>
    <a class="btn btn-ghost" href="https://www.douyin.com/user/MS4wLjABAAAARxajvPKN1sAU64ib7BrL6hrTLcDjAZWDH3BywTgSNxE" target="_blank" rel="noopener">{more} {ARROW}</a>
  </div>
</div>
'''

PAGES["videos.html"] = {
    "zh": ("法律视界", _videos_html("zh")),
    "en": ("Video", _videos_html("en")),
}

# ---------- 在线问答（数据驱动：data/qa.json，新增问答改 json 后重跑） ----------
QAS = json.load(open(os.path.join(BASE, "data", "qa.json"), encoding="utf-8"))
QA_CATS = [("刑事", "Criminal"), ("商事股权及投资并购", "Corporate Equity &amp; M&amp;A"),
           ("民事", "Civil"), ("建筑工程", "Construction")]

def _qa_html(lang):
    zh = lang == "zh"
    items = QAS if zh else [q for q in QAS if q.get("q_en")]
    p1 = ("欢迎您就遇到的法律问题进行提问。我们将对收到的重要、疑难问题尽快给到专业支持及针对性回复，部分精选问答经脱敏处理后将在本栏目公开。" if zh else
          "You are welcome to submit your legal questions. Important and complex questions will receive professional support and targeted responses as soon as possible; selected Q&amp;As will be published here after anonymization.")
    p2 = (('以下回答仅供一般性参考，不构成法律意见，不产生委托代理关系。如需针对具体案件的法律帮助，请<a href="contact.html" style="color:var(--gold-400); border-bottom:1px solid var(--hairline);">预约正式咨询</a>。感谢您的理解与信任。') if zh else
          ('The answers below are for general reference only, do not constitute legal advice, and do not create an attorney-client relationship. For assistance with a specific case, please <a href="contact.html" style="color:var(--gold-400); border-bottom:1px solid var(--hairline);">book a formal consultation</a>. Selected Q&amp;As are maintained primarily in Chinese.'))
    all_label = "全部" if zh else "All"
    chips = [f'<button class="chip is-active" type="button" data-cat="all">{all_label}<span class="n">{len(items)}</span></button>']
    for zc, ec in QA_CATS:
        n = sum(1 for q in items if q["cat"] == zc)
        if n == 0 and not zh:
            continue
        chips.append(f'<button class="chip" type="button" data-cat="{zc}">{zc if zh else ec}<span class="n">{n}</span></button>')
    qa_items = "\n".join(
        f'''    <details class="qa-item" data-cat="{q["cat"]}"{" open" if i == 0 else ""}>
      <summary>{q["q"] if zh else q["q_en"]}{PLUS}</summary>
      <p>{q["a"] if zh else q["a_en"]}</p>
    </details>''' for i, q in enumerate(items))
    search_ph = "搜索问题或回答关键词" if zh else "Search questions and answers"
    empty_txt = "没有找到匹配的问答，换个关键词试试。" if zh else "No matching Q&amp;As. Try different keywords."
    form_title = "我要提问" if zh else "Ask a Question"
    f_name, f_name_ph = ("称呼", "您的称呼") if zh else ("Name", "How should we address you")
    f_contact, f_contact_ph = ("联系方式", "电话或邮箱（便于回复）") if zh else ("Contact", "Phone or email for our reply")
    f_q, f_q_ph = ("您的问题", "请描述您遇到的法律问题") if zh else ("Your question", "Describe the legal issue you are facing")
    submit = "提交问题" if zh else "Submit"
    hint = "已收到您的提问，重要疑难问题我们将尽快回复。" if zh else "Your question has been received. Important and complex questions will be answered as soon as possible."
    return f'''
<div class="container wide">
  <div class="prose" data-reveal>
    <p class="muted" style="color:var(--mist); font-size:.9rem;">{p1}</p>
    <p class="muted" style="color:var(--mist); font-size:.9rem;">{p2}</p>
  </div>

  <div class="qa-layout">
  <div class="qa-main">
  <div class="qa-tools" data-reveal>
    <label class="qa-search">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input type="search" placeholder="{search_ph}" aria-label="{search_ph}">
    </label>
    <div class="qa-cats" aria-label="{"问答分类" if zh else "Q&A categories"}">
      {"".join(chips)}
    </div>
  </div>

  <div class="qa-list" data-reveal>
{qa_items}
    <p class="qa-empty" hidden>{empty_txt}</p>
    <div class="qa-sentinel" aria-hidden="true"></div>
  </div>
  </div>

  <aside class="qa-side" data-reveal>
  <form class="form">
    <p style="text-align:center; font-family:var(--serif); font-weight:600; letter-spacing:.2em; margin-bottom:.4rem;">{form_title}</p>
    <div class="form-row">
      <label><span>{f_name}</span><input type="text" name="name" placeholder="{f_name_ph}"></label>
      <label><span>{f_contact}</span><input type="text" name="contact" placeholder="{f_contact_ph}"></label>
    </div>
    <label><span>{f_q}</span><textarea name="question" rows="8" placeholder="{f_q_ph}"></textarea></label>
    <button class="btn btn-wine" type="submit">{submit} {ARROW}</button>
    <p class="form-hint" hidden>{hint}</p>
  </form>
  </aside>
  </div>
</div>
'''

PAGES["qa.html"] = {
    "zh": ("在线问答", _qa_html("zh")),
    "en": ("Q&amp;A", _qa_html("en")),
}

# ---------- 联系我们 ----------
_contact = {
"zh": {
    "k_tel": "电话", "k_mail": "邮箱", "mail_ph": "待补充", "k_addr": "办公地址",
    "addr": "北京市西城区宣武门外大街10号<br>庄胜广场中央办公楼北翼16层",
    "map": "地图导航 · 接入高德 / 百度地图",
    "wechat_k": "微信", "wechat_t": "扫码添加微信咨询", "wechat_ph": "二维码待补充",
    "form_title": "在线咨询", "f_name": "姓名", "f_name_ph": "您的称呼",
    "f_phone": "电话", "f_phone_ph": "便于回访的联系电话",
    "f_case": "案件基本情况", "f_case_ph": "请简要描述案件事实、目前所处阶段等",
    "f_demand": "简要诉求", "f_demand_ph": "希望获得的法律帮助",
    "submit": "提交咨询", "hint": "已收到您的咨询，我们将尽快与您联系。",
},
"en": {
    "k_tel": "Phone", "k_mail": "Email", "mail_ph": "To be added", "k_addr": "Office",
    "addr": "16F, North Wing, Central Office Tower, Zhuangsheng Plaza<br>No.10 Xuanwumen Outer Street, Xicheng District, Beijing",
    "map": "Map navigation · AMap / Baidu Maps",
    "wechat_k": "WeChat", "wechat_t": "Scan to consult via WeChat", "wechat_ph": "QR code pending",
    "form_title": "Online Consultation", "f_name": "Name", "f_name_ph": "How should we address you",
    "f_phone": "Phone", "f_phone_ph": "A number we can reach you at",
    "f_case": "Case summary", "f_case_ph": "Briefly describe the facts and the current stage of the case",
    "f_demand": "Your request", "f_demand_ph": "The legal assistance you are seeking",
    "submit": "Submit", "hint": "Your inquiry has been received. We will contact you soon.",
},
}
def _contact_html(lang):
    c = _contact[lang]
    return f'''
<div class="container wide">
  <div class="contact-grid">
  <div class="contact-info" data-reveal>
  <ul class="contact-list">
    <li>
      {PHONE}
      <div><span class="k">{c["k_tel"]}</span><a href="tel:01083913636">010-8391 3636</a></div>
    </li>
    <li>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
      <div><span class="k">{c["k_mail"]}</span><em>{c["mail_ph"]}</em></div>
    </li>
    <li>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
      <div><span class="k">{c["k_addr"]}</span>{c["addr"]}</div>
    </li>
  </ul>
  <div class="contact-wechat">
    <div class="qr" aria-hidden="true"><span>{c["wechat_ph"]}</span></div>
    <div><span class="k">{c["wechat_k"]}</span>{c["wechat_t"]}</div>
  </div>
  <div class="contact-map" aria-hidden="true"><span>{c["map"]}</span></div>
  </div>

  <form class="form" id="form" data-reveal>
    <p style="text-align:center; font-family:var(--serif); font-weight:600; letter-spacing:.2em; margin-bottom:.4rem;">{c["form_title"]}</p>
    <div class="form-row">
      <label><span>{c["f_name"]} <i>*</i></span><input type="text" name="name" required placeholder="{c["f_name_ph"]}"></label>
      <label><span>{c["f_phone"]} <i>*</i></span><input type="tel" name="phone" required placeholder="{c["f_phone_ph"]}"></label>
    </div>
    <label><span>{c["f_case"]}</span><textarea name="case" rows="4" placeholder="{c["f_case_ph"]}"></textarea></label>
    <label><span>{c["f_demand"]}</span><textarea name="demand" rows="3" placeholder="{c["f_demand_ph"]}"></textarea></label>
    <button class="btn btn-wine" type="submit">{c["submit"]} {ARROW}</button>
    <p class="form-hint" hidden>{c["hint"]}</p>
  </form>
  </div>
</div>
'''
PAGES["contact.html"] = {
    "zh": ("联系我们", _contact_html("zh")),
    "en": ("Contact", _contact_html("en")),
}

# ============================================================
# 生成
# ============================================================
for lang in ("zh", "en"):
    outdir = BASE if lang == "zh" else os.path.join(BASE, "en")
    pfx = prefix(lang)
    with io.open(os.path.join(outdir, "index.html"), "w", encoding="utf-8") as f:
        f.write(home_page(lang))
    print("written", ("" if lang == "zh" else "en/") + "index.html")
    for fname, langs in PAGES.items():
        title, content = langs[lang]
        content = content.replace("{PFX}", pfx)
        html = content_page(lang, fname, title, content)
        with io.open(os.path.join(outdir, fname), "w", encoding="utf-8") as f:
            f.write(html)
        print("written", ("" if lang == "zh" else "en/") + fname)
