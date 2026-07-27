/* 调色板浮层（开发工具，移植自 Dreamline PaletteTuner）
   按色族选基色，族内全部变量按同一 HSL 差量平移；派生的半透明变量联动。
   Copy 导出当前值 → 粘回 styles.css :root。上线前删除本文件引用即可。 */
(function () {
  'use strict';

  /* ---- 色族定义（适配本站 :root 变量） ---- */
  const FAMILIES = [
    { key: 'ink', label: '墨蓝', vars: ['--ink-900', '--ink-800'], rep: '--ink-900' },
    { key: 'wine', label: '酒红', vars: ['--wine-500', '--wine-400'], rep: '--wine-500' },
    { key: 'gold', label: '鎏金', vars: ['--gold-400'], rep: '--gold-400' },
    { key: 'paper', label: '纸白', vars: ['--paper'], rep: '--paper' },
    { key: 'mist', label: '雾灰', vars: ['--mist'], rep: '--mist' },
  ];
  const STORE = 'wj-palette-v1';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* ---- 内联图标 ---- */
  const I = {
    palette: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 22C6.49 22 2 17.51 2 12S6.49 2 12 2s10 4.04 10 9c0 3.31-2.69 6-6 6h-1.77c-.28 0-.5.22-.5.5 0 .12.05.23.13.33.41.47.64 1.06.64 1.67A2.5 2.5 0 0 1 12 22zm0-18c-4.41 0-8 3.59-8 8s3.59 8 8 8c.28 0 .5-.22.5-.5a.54.54 0 0 0-.14-.35c-.41-.46-.63-1.05-.63-1.65a2.5 2.5 0 0 1 2.5-2.5H16c2.21 0 4-1.79 4-4 0-3.86-3.59-7-8-7z"/><circle cx="6.5" cy="11.5" r="1.5"/><circle cx="9.5" cy="7.5" r="1.5"/><circle cx="14.5" cy="7.5" r="1.5"/><circle cx="17.5" cy="11.5" r="1.5"/></svg>',
    drag: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 5V2L8 6l4 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  /* ---- 颜色数学 (h 0-360, s/l/v 0-100) ---- */
  function hexToHsl(hex) {
    const n = hex.replace('#', '');
    const r = parseInt(n.slice(0, 2), 16) / 255;
    const g = parseInt(n.slice(2, 4), 16) / 255;
    const b = parseInt(n.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    const l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    return { h, s: s * 100, l: l * 100 };
  }
  function hslToHex({ h, s, l }) {
    s /= 100; l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    const [r, g, b] =
      h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${to(r)}${to(g)}${to(b)}`;
  }
  const hexToRgb = (hex) => {
    const n = hex.replace('#', '');
    return `${parseInt(n.slice(0, 2), 16)}, ${parseInt(n.slice(2, 4), 16)}, ${parseInt(n.slice(4, 6), 16)}`;
  };
  const hslToHsv = ({ h, s, l }) => {
    s /= 100; l /= 100;
    const v = l + s * Math.min(l, 1 - l);
    return { h, s: (v === 0 ? 0 : 2 * (1 - l / v)) * 100, v: v * 100 };
  };
  const hsvToHsl = ({ h, s, v }) => {
    s /= 100; v /= 100;
    const l = v * (1 - s / 2);
    return { h, s: (l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l)) * 100, l: l * 100 };
  };

  /* ---- 原始值 ---- */
  const rootStyle = document.documentElement.style;
  const computed = getComputedStyle(document.documentElement);
  const original = {};
  for (const f of FAMILIES)
    for (const v of f.vars) {
      const hex = computed.getPropertyValue(v).trim();
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) original[v] = hexToHsl(hex);
    }

  const deltas = Object.fromEntries(FAMILIES.map((f) => [f.key, { h: 0, s: 0, l: 0 }]));
  try { Object.assign(deltas, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) {}
  const persist = () => localStorage.setItem(STORE, JSON.stringify(deltas));

  function varHex(fam, v) {
    const o = original[v];
    const d = deltas[fam.key];
    return hslToHex({ h: (((o.h + d.h) % 360) + 360) % 360, s: clamp(o.s + d.s, 0, 100), l: clamp(o.l + d.l, 0, 100) });
  }
  /* 派生半透明变量联动 */
  function applyDerived(fam, noop) {
    if (fam.key === 'gold') {
      if (noop) { rootStyle.removeProperty('--hairline'); rootStyle.removeProperty('--gold-dim'); }
      else {
        const rgb = hexToRgb(varHex(fam, '--gold-400'));
        rootStyle.setProperty('--hairline', `rgba(${rgb}, .22)`);
        rootStyle.setProperty('--gold-dim', `rgba(${rgb}, .28)`);
      }
    }
    if (fam.key === 'wine') {
      if (noop) rootStyle.removeProperty('--wine-glow');
      else rootStyle.setProperty('--wine-glow', `rgba(${hexToRgb(varHex(fam, '--wine-400'))}, .35)`);
    }
  }
  function applyFamily(fam) {
    const d = deltas[fam.key];
    const noop = d.h === 0 && d.s === 0 && d.l === 0;
    for (const v of fam.vars) {
      if (!original[v]) continue;
      if (noop) rootStyle.removeProperty(v);
      else rootStyle.setProperty(v, varHex(fam, v));
    }
    applyDerived(fam, noop);
  }

  /* ---- 预设：rep 变量的目标色，未列出的色族重置 ---- */
  const PRESETS = [
    { key: 'default', label: '绛红', targets: {} },
    { key: 'violet', label: '紫棠', targets: { wine: '#7c3558' } },
    { key: 'indigo', label: '靛青', targets: { wine: '#33507e', gold: '#b9a878' } },
    /* site-v3 配色：深墨蓝 + 深酒红 + 奶金 */
    { key: 'v3', label: '墨金', targets: { ink: '#101722', wine: '#7b1530', gold: '#c8a884', paper: '#f2eee8', mist: '#a9a9aa' } },
    /* 摄影棚裸粉方案：暖炭紫底 + 裸粉大字 + 玫瑰灰 */
    { key: 'blush', label: '粉黛', targets: { ink: '#1c171b', wine: '#9a5f68', gold: '#e3c3c0', paper: '#f5f0f0', mist: '#b3a8ad' } },
  ];
  function applyPreset(preset) {
    for (const fam of FAMILIES) {
      const target = preset.targets[fam.key];
      if (!target) {
        deltas[fam.key] = { h: 0, s: 0, l: 0 };
      } else {
        const o = original[fam.rep];
        const t = hexToHsl(target);
        let dh = t.h - o.h;
        if (dh > 180) dh -= 360;
        if (dh < -180) dh += 360;
        deltas[fam.key] = { h: dh, s: t.s - o.s, l: t.l - o.l };
      }
      applyFamily(fam);
    }
    persist();
    selectFamily(active);
  }

  /* ---- DOM ---- */
  const root = document.createElement('div');
  root.id = 'pt-root';
  root.innerHTML =
    `<button id="pt-fab" type="button" title="调色板" aria-label="调色板">${I.palette}</button>` +
    `<section id="pt-panel" hidden>` +
    `<header id="pt-head">${I.drag}<strong>调色板</strong>` +
    `<button type="button" id="pt-copy" title="复制 CSS 变量">${I.copy}</button>` +
    `<button type="button" id="pt-reset" title="全部重置">${I.reset}</button>` +
    `<button type="button" id="pt-close" title="关闭">${I.close}</button></header>` +
    `<nav id="pt-presets"></nav><nav id="pt-chips"></nav>` +
    `<div id="pt-picker">` +
    `<div id="pt-sv"><div id="pt-sv-white"></div><div id="pt-sv-black"></div><i id="pt-sv-cursor"></i></div>` +
    `<div id="pt-hue"><i id="pt-hue-thumb"></i></div>` +
    `<div id="pt-row"><span id="pt-swatch"></span><input id="pt-hex" type="text" spellcheck="false" maxlength="7">` +
    `<button type="button" id="pt-famreset" title="重置此色">${I.reset}</button></div>` +
    `<div id="pt-ramp"></div></div>` +
    `<footer id="pt-foot">Copy 导出当前值，粘回 styles.css :root</footer></section>`;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);

  let active = FAMILIES[0];
  const chips = $('pt-chips');
  for (const fam of FAMILIES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pt-chip';
    b.dataset.fam = fam.key;
    b.innerHTML = `<i style="background:var(${fam.rep})"></i><span>${fam.label}</span>`;
    chips.appendChild(b);
    applyFamily(fam);
  }

  const presetsNav = $('pt-presets');
  for (const p of PRESETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pt-preset';
    const c1 = p.targets.ink || hslToHex(original[FAMILIES[0].rep]);
    const c2 = p.targets.wine || hslToHex(original[FAMILIES[1].rep]);
    b.innerHTML = `<span class="pt-duo"><i style="background:${c1}"></i><i style="background:${c2}"></i></span><span>${p.label}</span>`;
    b.addEventListener('click', () => applyPreset(p));
    presetsNav.appendChild(b);
  }

  const svEl = $('pt-sv'), svCursor = $('pt-sv-cursor'), hueEl = $('pt-hue'), hueThumb = $('pt-hue-thumb');
  const hexInput = $('pt-hex'), swatch = $('pt-swatch'), rampEl = $('pt-ramp');

  let hsv = { h: 0, s: 0, v: 0 };

  function currentRepHsl(fam) {
    const o = original[fam.rep];
    const d = deltas[fam.key];
    return { h: (((o.h + d.h) % 360) + 360) % 360, s: clamp(o.s + d.s, 0, 100), l: clamp(o.l + d.l, 0, 100) };
  }

  function refreshPicker() {
    const hex = hslToHex(hsvToHsl(hsv));
    svEl.style.backgroundColor = `hsl(${hsv.h} 100% 50%)`;
    svCursor.style.left = `${hsv.s}%`;
    svCursor.style.top = `${100 - hsv.v}%`;
    svCursor.style.background = hex;
    hueThumb.style.left = `${(hsv.h / 360) * 100}%`;
    swatch.style.background = hex;
    if (document.activeElement !== hexInput) hexInput.value = hex;
    rampEl.innerHTML = active.vars.map((v) => `<i title="${v}" style="background:var(${v})"></i>`).join('');
  }

  function selectFamily(fam) {
    active = fam;
    for (const c of chips.children) c.classList.toggle('is-active', c.dataset.fam === fam.key);
    hsv = hslToHsv(currentRepHsl(fam));
    refreshPicker();
  }

  function pickerChanged() {
    const picked = hsvToHsl(hsv);
    const o = original[active.rep];
    let dh = picked.h - o.h;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    deltas[active.key] = { h: dh, s: picked.s - o.s, l: picked.l - o.l };
    applyFamily(active);
    refreshPicker();
    persist();
  }

  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('.pt-chip');
    if (chip) selectFamily(FAMILIES.find((f) => f.key === chip.dataset.fam));
  });

  function bindDrag(el, onPoint) {
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      onPoint(e);
      const move = (ev) => onPoint(ev);
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
    });
  }
  bindDrag(svEl, (e) => {
    const r = svEl.getBoundingClientRect();
    hsv.s = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
    hsv.v = clamp((1 - (e.clientY - r.top) / r.height) * 100, 0, 100);
    pickerChanged();
  });
  bindDrag(hueEl, (e) => {
    const r = hueEl.getBoundingClientRect();
    hsv.h = clamp(((e.clientX - r.left) / r.width) * 360, 0, 359.9);
    pickerChanged();
  });

  hexInput.addEventListener('change', () => {
    let v = hexInput.value.trim();
    if (!v.startsWith('#')) v = `#${v}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(v)) {
      hexInput.value = hslToHex(hsvToHsl(hsv));
      return;
    }
    hsv = hslToHsv(hexToHsl(v));
    pickerChanged();
    hexInput.blur();
  });

  $('pt-famreset').addEventListener('click', () => {
    deltas[active.key] = { h: 0, s: 0, l: 0 };
    applyFamily(active);
    hsv = hslToHsv(currentRepHsl(active));
    refreshPicker();
    persist();
  });
  $('pt-reset').addEventListener('click', () => {
    for (const fam of FAMILIES) {
      deltas[fam.key] = { h: 0, s: 0, l: 0 };
      applyFamily(fam);
    }
    hsv = hslToHsv(currentRepHsl(active));
    refreshPicker();
    persist();
  });

  $('pt-copy').addEventListener('click', async (e) => {
    const lines = [];
    for (const fam of FAMILIES)
      for (const v of fam.vars) if (original[v]) lines.push(`  ${v}: ${varHex(fam, v)};`);
    const gold = FAMILIES.find((f) => f.key === 'gold');
    const wine = FAMILIES.find((f) => f.key === 'wine');
    lines.push(`  --wine-glow: rgba(${hexToRgb(varHex(wine, '--wine-400'))}, .35);`);
    lines.push(`  --gold-dim: rgba(${hexToRgb(varHex(gold, '--gold-400'))}, .28);`);
    lines.push(`  --hairline: rgba(${hexToRgb(varHex(gold, '--gold-400'))}, .22);`);
    await navigator.clipboard.writeText(lines.join('\n'));
    const btn = e.currentTarget;
    btn.innerHTML = I.check;
    setTimeout(() => (btn.innerHTML = I.copy), 1200);
  });

  const fab = $('pt-fab'), panel = $('pt-panel');
  fab.addEventListener('click', () => {
    panel.hidden = false;
    fab.hidden = true;
    selectFamily(active);
  });
  $('pt-close').addEventListener('click', () => {
    panel.hidden = true;
    fab.hidden = false;
  });

  const head = $('pt-head');
  let drag = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = panel.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', (e) => {
    if (!drag) return;
    panel.style.left = `${e.clientX - drag.dx}px`;
    panel.style.top = `${e.clientY - drag.dy}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  });
  head.addEventListener('pointerup', () => (drag = null));

  selectFamily(active);

  /* ---- 样式（左下角 FAB，避开右下预约 CTA） ---- */
  const css = `
#pt-root{position:fixed;z-index:9999;font-family:ui-sans-serif,system-ui,sans-serif}
#pt-fab{position:fixed;left:16px;bottom:16px;width:44px;height:44px;border-radius:50%;border:none;background:#1c1f26;color:#e8c87a;cursor:pointer;box-shadow:0 4px 16px rgb(0 0 0/.35);display:grid;place-items:center}
#pt-panel{position:fixed;left:16px;bottom:16px;width:264px;background:#1c1f26;color:#d7dae0;border-radius:10px;box-shadow:0 8px 32px rgb(0 0 0/.45);font-size:12px;overflow:hidden}
#pt-head{display:flex;align-items:center;gap:6px;padding:8px 10px;background:#262a33;cursor:grab;user-select:none;touch-action:none;color:#9aa1ad}
#pt-head strong{flex:1;font-size:12px;letter-spacing:.04em;color:#d7dae0}
#pt-head button,#pt-famreset{border:none;background:none;color:#9aa1ad;cursor:pointer;padding:2px;display:grid;place-items:center}
#pt-head button:hover,#pt-famreset:hover{color:#fff}
#pt-presets{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px 0}
.pt-preset{flex:1 1 45%;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid #343a45;border-radius:6px;background:#262a33;color:#d7dae0;font-size:11px;cursor:pointer;padding:5px 6px;white-space:nowrap}
.pt-preset:hover{border-color:#e8c87a}
.pt-duo{display:flex}
.pt-duo i{width:12px;height:12px;border-radius:50%;border:1px solid rgb(255 255 255/.25)}
.pt-duo i+i{margin-left:-4px}
#pt-chips{display:flex;gap:4px;padding:8px 10px 6px}
.pt-chip{flex:1;border:1px solid transparent;border-radius:6px;background:none;color:#9aa1ad;font-size:10px;cursor:pointer;padding:4px 2px;display:grid;justify-items:center;gap:3px}
.pt-chip i{display:block;width:22px;height:22px;border-radius:5px;border:1px solid rgb(255 255 255/.15)}
.pt-chip.is-active{border-color:#e8c87a;color:#fff;background:#262a33}
#pt-picker{padding:2px 10px 8px}
#pt-sv{position:relative;height:150px;border-radius:6px;background-color:red;touch-action:none;cursor:crosshair;overflow:hidden}
#pt-sv-white,#pt-sv-black{position:absolute;inset:0;pointer-events:none}
#pt-sv-white{background:linear-gradient(to right,#fff,rgb(255 255 255/0))}
#pt-sv-black{background:linear-gradient(to top,#000,rgb(0 0 0/0))}
#pt-sv-cursor{position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgb(0 0 0/.4);transform:translate(-50%,-50%);pointer-events:none}
#pt-hue{position:relative;height:12px;border-radius:6px;margin-top:10px;touch-action:none;cursor:ew-resize;background:linear-gradient(to right,#f00 0%,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00 100%)}
#pt-hue-thumb{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;background:#fff;border:2px solid #fff;box-shadow:0 0 0 1px rgb(0 0 0/.4);transform:translate(-50%,-50%);pointer-events:none}
#pt-row{display:flex;align-items:center;gap:8px;margin-top:10px}
#pt-swatch{width:26px;height:26px;border-radius:6px;border:1px solid rgb(255 255 255/.15)}
#pt-hex{flex:1;background:#262a33;border:1px solid #343a45;border-radius:6px;color:#fff;font:12px ui-monospace,monospace;padding:5px 8px;text-transform:lowercase;min-width:0}
#pt-hex:focus{outline:none;border-color:#e8c87a}
#pt-ramp{display:flex;height:16px;border-radius:4px;overflow:hidden;margin-top:10px}
#pt-ramp i{flex:1}
#pt-foot{padding:6px 10px 8px;color:#6d7481;font-size:10px;border-top:1px solid #2c313b}
`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
})();
