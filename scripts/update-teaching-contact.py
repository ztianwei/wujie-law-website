#!/usr/bin/env python3
"""按客户 2026-08-13 提供的素材，更新 pages.ts 里教学活动页与联系页的三语内容。

教学页：三组实拍照片 + 三段配文（区块链课 / 案例研讨 / 辩护方案研讨），保留原有导语两段。
联系页：contact-list 之后插入微信二维码块。

一次性脚本；再次调整内容直接改这里重跑。
"""
import json
import re
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES_TS = os.path.join(BASE, 'site-v4', 'src', 'content', 'pages.ts')

# ---------- 教学活动：三组配文 ----------
CAPTIONS = {
    'zh': [
        '本组照片为武婕律师在“区块链与数字经济”课程上的讲授场景。该课程为新兴交叉学科课程，内容涉及区块链技术的基本原理、智能合约的法律效力、数字货币的监管框架及数据合规问题。武律师以 PPT 展示技术架构与法律规范对照表，结合板书梳理去中心化交易中的法律关系与责任主体，并穿插近年来涉及数字货币诈骗、挖矿合同效力等典型案例，将技术逻辑与法律分析相结合，帮助学生理解新兴业态中的法律适用边界。',
        '本组照片记录武婕律师在理论课中引导案例研讨的过程。她选取涉及抢劫罪与敲诈勒索罪定性争议的真实改编案例，先陈述案情核心事实，再逐一抛出争议问题——如被害人是否陷入心理强制、财产处分是否基于恐惧——并引用最高人民法院指导性案例中的裁判观点进行比对分析，帮助学生建立从案件事实到法律规范的论证逻辑。',
        '本组照片为武婕律师在小组研讨中指导辩护方案。她以故意伤害致人死亡案卷为素材，逐页提示侦查阶段可能存在的取证问题——如鉴定意见的程序合规性、供述时间的合理性——并针对因果关系是否中断、被害人是否有过错等争议点，给出多种辩护路径的分析。武律师随后比较不同方案的可行性，总结阅卷细节与辩护效果之间的关键关联。',
    ],
    'en': [
        'These photographs show Wu Jie teaching “Blockchain and the Digital Economy,” an interdisciplinary course covering the fundamentals of blockchain technology, the legal effect of smart contracts, the regulatory framework for digital currencies and data compliance. Using slides that set technical architecture against legal rules, and a blackboard to map out the legal relationships and responsible parties in decentralised transactions, she works through recent cases on digital-currency fraud and the validity of mining contracts — joining technical logic to legal analysis so that students can see where the law applies in emerging sectors.',
        'These photographs record a case discussion led by Wu Jie in a theory class. Working from a real case, adapted, that turns on the line between robbery and extortion, she first sets out the core facts and then raises the contested questions one by one — whether the victim was under psychological compulsion, whether the disposition of property was driven by fear — comparing them against the reasoning in guiding cases of the Supreme People’s Court, so that students learn to argue from facts to legal rules.',
        'These photographs show Wu Jie guiding defense strategy in a small-group seminar. Using the file of a case involving intentional injury causing death, she goes through it page by page, flagging problems that may arise in the investigation stage — the procedural validity of expert opinions, the plausibility of the timing of confessions — and sets out several defense paths for contested points such as whether causation was broken and whether the victim was at fault. She then compares the viability of each approach, drawing out how details found in the file translate into the outcome of a defense.',
    ],
    'ja': [
        'この一連の写真は、武婕弁護士が「ブロックチェーンとデジタル経済」の講義を行う場面である。ブロックチェーン技術の基礎、スマートコントラクトの法的効力、暗号資産の規制枠組み、データコンプライアンスを扱う学際的な科目であり、技術構成と法規範を対照させたスライドに板書を交えて、分散型取引における法律関係と責任主体を整理する。暗号資産詐欺やマイニング契約の効力といった近年の事例を随所に挟み、技術のロジックと法的分析を結びつけることで、新しい業態における法適用の境界を学生が理解できるようにしている。',
        'この一連の写真は、理論科目で武婕弁護士が事例討論を進める過程を記録したものである。強盗罪と恐喝罪の区別が争点となる実際の事件をもとにした教材を用い、まず事実関係の核心を示したうえで、被害者が心理的強制の下にあったか、財産の処分が畏怖に基づくものであったかといった論点を一つずつ提示する。最高人民法院の指導的事例における判断と照らし合わせながら、事実から法規範へと至る論証の筋道を学生に身につけさせている。',
        'この一連の写真は、グループ討論で武婕弁護士が弁護方針を指導する場面である。傷害致死事件の記録を素材に、鑑定意見の手続的な適法性、供述時刻の合理性など、捜査段階で生じうる証拠上の問題を一頁ずつ指摘していく。因果関係が中断していないか、被害者に落ち度はなかったかといった争点については複数の弁護方針を示し、それぞれの実現可能性を比較したうえで、記録の細部と弁護の成果とを結ぶ要点を総括している。',
    ],
}

ALT = {
    'zh': ['「区块链与数字经济」课程讲授', '课堂板书讲解', '理论课案例研讨',
           '案例研讨中的师生互动', '学生分组讨论', '小组研讨指导辩护方案',
           '逐页讲解案卷材料', '辩护路径分析', '研讨现场'],
    'en': ['Teaching “Blockchain and the Digital Economy”', 'Working through a point at the blackboard',
           'Case discussion in a theory class', 'Exchange with students during the discussion',
           'Students working in groups', 'Guiding defense strategy in a small-group seminar',
           'Going through the case file page by page', 'Analysing defense paths', 'The seminar in progress'],
    'ja': ['「ブロックチェーンとデジタル経済」の講義', '板書による解説',
           '理論科目での事例討論', '討論中の学生とのやり取り', 'グループでの検討',
           'グループ討論での弁護方針の指導', '記録を一頁ずつ確認する', '弁護方針の分析', '討論の様子'],
}


def teaching_html(lede, intro, lang):
    c, a = CAPTIONS[lang], ALT[lang]
    P = '/assets/photos'
    return f'''
<div class="container prose" data-reveal>
  {lede}
  {intro}

  <figure class="photo-duo">
    <img src="{P}/teaching-blockchain-1.jpg" alt="{a[0]}" loading="lazy">
    <img src="{P}/teaching-blockchain-2.jpg" alt="{a[1]}" loading="lazy" style="object-position:50% 22%;">
  </figure>
  <p>{c[0]}</p>

  <figure class="photo-band">
    <img src="{P}/teaching-seminar-1.jpg" alt="{a[2]}" loading="lazy" style="aspect-ratio:2.17/1;">
  </figure>
  <figure class="photo-duo">
    <img src="{P}/teaching-seminar-2.jpg" alt="{a[3]}" loading="lazy">
    <img src="{P}/teaching-seminar-3.jpg" alt="{a[4]}" loading="lazy">
  </figure>
  <p>{c[1]}</p>

  <figure class="photo-grid">
    <img src="{P}/teaching-defense-1.jpg" alt="{a[5]}" loading="lazy">
    <img src="{P}/teaching-defense-2.jpg" alt="{a[6]}" loading="lazy">
    <img src="{P}/teaching-defense-3.jpg" alt="{a[7]}" loading="lazy">
    <img src="{P}/teaching-defense-4.jpg" alt="{a[8]}" loading="lazy">
  </figure>
  <p>{c[2]}</p>
</div>
'''


# ---------- 联系页：微信二维码块 ----------
WECHAT = {
    'zh': ('微信', 'WJ15901102514', '扫码添加，请注明来意', '武婕律师微信二维码'),
    'en': ('WeChat', 'WJ15901102514', 'Scan to add; please note your reason for contact', 'WeChat QR code'),
    'ja': ('WeChat', 'WJ15901102514', 'QRコードから追加のうえ、ご用件をお書き添えください', 'WeChat QRコード'),
}


def wechat_block(lang):
    k, wid, note, alt = WECHAT[lang]
    return f'''  <div class="contact-qr">
    <img src="/assets/photos/contact-wechat-qr.png" alt="{alt}" loading="lazy">
    <div>
      <span class="k">{k}</span>
      <span class="id">{wid}</span>
      <p class="note">{note}</p>
    </div>
  </div>
'''


def grab(src, slug, lang):
    i = src.index('export const PAGE_HTML')
    j = src.index(f'"{slug}": {{', i)
    k = src.index(f'"{lang}":', j)
    q = src.index('"', k + len(lang) + 3)
    e = q + 1
    while True:
        if src[e] == '\\':
            e += 2
            continue
        if src[e] == '"':
            break
        e += 1
    return json.loads(src[q:e + 1]), q, e + 1


def main():
    src = open(PAGES_TS, encoding='utf-8').read()
    for lang in ('zh', 'en', 'ja'):
        # 教学页：保留原有导语两段，替换其后的全部图文
        old, q, e = grab(src, 'teaching', lang)
        lede = re.search(r'<p class="lede"[^>]*>.*?</p>', old, re.S)
        intro = re.search(r'<p style="text-align:center;[^"]*">.*?</p>', old, re.S)
        if not (lede and intro):
            raise SystemExit(f'teaching/{lang}: 未找到导语段，结构可能已变')
        new = teaching_html(lede.group(0), intro.group(0), lang)
        src = src[:q] + json.dumps(new, ensure_ascii=False) + src[e:]

        # 联系页：在 contact-list 的 </ul> 之后插入微信块
        old, q, e = grab(src, 'contact', lang)
        if 'contact-qr' in old:
            new = re.sub(r'  <div class="contact-qr">.*?\n  </div>\n', wechat_block(lang), old, flags=re.S)
        else:
            new = old.replace('  </ul>\n', '  </ul>\n' + wechat_block(lang), 1)
        if new == old:
            raise SystemExit(f'contact/{lang}: 未找到插入点')
        src = src[:q] + json.dumps(new, ensure_ascii=False) + src[e:]
        print(f'  {lang}: teaching + contact 已更新')

    open(PAGES_TS, 'w', encoding='utf-8').write(src)
    print(f'\n已写入 {PAGES_TS}')


if __name__ == '__main__':
    main()
