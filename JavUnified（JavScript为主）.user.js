// ==UserScript==
// @name               JAV Unified
// @name:en            JAV Unified
// @name:zh-TW         JAV Unified 一站式增強
// @namespace          http://tampermonkey.net/
// @version            1.1.0
// @description        JavScript + JavdbEnhanced + JAV-JHS 三合一整合版（正则边界/115/存储/事件委托等逻辑修复）
// @description:en     Unified JAV enhancer based on JavScript core, merged JavdbEnhanced & JAV-JHS
// @author             Unified
// @license            GPLv3
// @icon               https://javdb.com/favicon-32x32.png
// @supportURL         https://github.com/
// @run-at             document-idle
// @match              https://javdb.com/*
// @match              https://javbus.com/*
// @match              https://*.javbus.com/*
// @match              https://*.javsee.*/*
// @match              https://*.seejav.*/*
// @include            /^https?:\/\/javdb[^.]*\.(com|xyz|net)\/.*$/
// @exclude            https://javdb.com/forum*
// @exclude            https://javdb.com/actors*
// @require            https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js
// @require            https://cdn.jsdelivr.net/npm/layer@1.0.0/dist/layer.min.js
// @require            https://cdn.jsdelivr.net/npm/jquery-toast-plugin@1.3.2/dist/jquery.toast.min.js
// @require            https://cdn.jsdelivr.net/npm/localforage@1.10.0/dist/localforage.min.js
// @resource           successIcon  https://s1.ax1x.com/2022/04/01/q5lzYn.png
// @grant              GM_addStyle
// @grant              GM_deleteValue
// @grant              GM_getResourceURL
// @grant              GM_getValue
// @grant              GM_listValues
// @grant              GM_openInTab
// @grant              GM_registerMenuCommand
// @grant              GM_setClipboard
// @grant              GM_setValue
// @grant              GM_xmlhttpRequest
// @grant              unsafeWindow
// @connect            *
// @noframes
// ==/UserScript==

/*
 * ============================================================
 * JAV Unified v1.0.0 — JavScript + JavdbEnhanced + JAV-JHS
 * 架构：以 JavScript 为骨架，合并相似功能为统一模块
 * ============================================================
 * 模块划分：
 *   Store      — 统一存储（GM_setValue + sessionStorage + localforage）
 *   Apis       — 统一网络（Promise 化 GM_xmlhttpRequest）
 *   C          — 统一常量（正则/选择器/默认配置）
 *   Utils      — 统一工具函数（debounce/parseBytes/escapeHTML/parseCode…）
 *   UI         — 统一界面（Toast/Modal/Popover/浮动菜单/设置面板）
 *   Heatmap    — 热力图、评分徽章、排序、隐藏低分
 *   Status     — 已看/想看/收藏/已下载/屏蔽 统一标记
 *   Magnet     — 站内磁力解析 + Sukebei/BTSOW/BT4G 外站聚合
 *   Video      — Jable/MissAV/123AV/Supjav/JavGuru/JavGG/JavFree/JavStore/BlogJav 检测
 *   Preview    — 悬停预览 + 大图预览浮层
 *   Pager      — 瀑布流自动翻页 + 日期分段突破60页
 *   Drive115   — 115 登录/验证码/离线（多级动态目录）
 *   Extras     — JHS 特色：Top250/FC2/新作品/演员同步/评论/黑名单/翻译/快捷键/字幕/云备份
 *   JavDB      — JavDB 站点适配
 *   JavBus     — JavBus 站点适配
 *   Verify     — 验证码辅助
 *   Core       — 总调度（路由判断 + 列表页/详情页/其他页）
 * ============================================================
 */
(function () {
'use strict';

// ---------------------------------------------------------------
// 常量
// ---------------------------------------------------------------
const C = {
  VERSION: '1.1.0',
  HOST_JAVDB:   /^(https?:\/\/)?javdb[^.]*\.(com|xyz|net)/i,
  HOST_JAVBUS:  /javbus|javsee|seejav/i,
  CODE_REGEX:   /\b([a-zA-Z]{2,6})[-_]?(\d{2,7})\b/,
  FC2_REGEX:    /\bFC2[-_]?PPV[-_]?(\d{4,8})\b/i,
  S28_REGEX:    /\b(\d{2,3})[-_](\d{2,4})\b/,
  DEFAULT_CONF: {
    enableHeatmap: true,
    heatThreshold: 0.3,
    hideLowScore:  false,
    lowScoreLimit: 3.5,
    sortBy:        'default', // default|heat|date
    enablePreview: true,
    enableMagnet:  true,
    enableVideo:   true,
    enableStatus:  true,
    enablePager:   true,
    enable115:     true,
    d115Dir:       '云下载', // 支持 ${#star}/${#series}/${#studio}
    d115Pick:      'https://115vod.com/?pickcode=',
    enableExtras:  true,
    darkAuto:      true,
    videoSites:    ['Jable','MissAV','123AV','Supjav','JavGuru','JavGG','JavFree','JavStore','BlogJav'],
    magnetSites:   ['Sukebei','BTSOW','BT4G'],
  },
  I18N: {
    cn: {
      copied:   '复制成功',
      loading:  '加载中…',
      notFound: '未找到',
      offlineOK:'已添加到 115 离线',
      needLogin:'请先登录 115',
      confirm:  '确定',
      cancel:   '取消',
      settings: 'JAV Unified 设置',
      preview:  '预览',
      magnet:   '磁力',
      video:    '视频',
      offline:  '115离线',
      subtitle: '字幕',
      searchImg:'以图搜图',
      watched:  '已看',
      wanted:   '想看',
      favorite: '收藏',
      downloaded:'已下载',
      block:    '屏蔽',
    }
  },
  TXT: null, // 运行时根据语言填充
};
C.TXT = C.I18N.cn;

// ---------------------------------------------------------------
// Store：统一存储
// ---------------------------------------------------------------
const Store = {
  CONF_KEY:     'JAVU_CONF',
  DETAIL_KEY:   '_DETAILS',
  RES_KEY:      'RESOURCE',
  STATUS_KEY:   'JAVU_STATUS',  // {code: {watched, wanted, favorite, downloaded, block}}
  VERIFY_KEY:   'VERIFY_STATUS',
  MAG_CACHE_KEY:'JAVU_MAG_CACHE',
  get(key, def) {
    try {
      let v = GM_getValue(key, undefined);
      if (v === undefined) return def;
      // GM_getValue 可能返回字符串或已解析对象；若是 JSON 字符串自动解析
      if (typeof v === 'string') {
        try { v = JSON.parse(v); } catch (e) { /* 普通字符串原值返回 */ }
      }
      return v;
    } catch (e) { return def; }
  },
  set(key, val) {
    try {
      // 统一序列化，保证复杂对象存储稳定
      GM_setValue(key, (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') ? val : JSON.stringify(val));
    } catch (e) {}
  },
  del(key)     { try { GM_deleteValue(key); } catch (e) {} },
  sGet(key, def) {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw == null) return def;
      return JSON.parse(raw);
    } catch (e) { return def; }
  },
  sSet(key, val) { try { sessionStorage.setItem(key, JSON.stringify(val)); } catch (e) {} },
  sDel(key)      { try { sessionStorage.removeItem(key); } catch (e) {} },
  // 配置
  getConf() {
    const saved = this.get(this.CONF_KEY, {});
    return Object.assign({}, C.DEFAULT_CONF, saved);
  },
  setConf(conf) { this.set(this.CONF_KEY, conf); },
  // 详情缓存
  getDetails(code)    { return this.get(code + this.DETAIL_KEY, null); },
  setDetails(code, d) { this.set(code + this.DETAIL_KEY, d); },
  // 资源缓存（磁力/视频/字幕/图片）
  getRes(code)    { return this.get(code + '_' + this.RES_KEY, null); },
  setRes(code, r) { this.set(code + '_' + this.RES_KEY, r); },
  // 状态标记
  getAllStatus()   { return this.get(this.STATUS_KEY, {}); },
  getStatus(code)  { return this.getAllStatus()[code] || {}; },
  setStatus(code, s) {
    const all = this.getAllStatus();
    all[code] = Object.assign(all[code] || {}, s);
    this.set(this.STATUS_KEY, all);
  },
  // 磁力缓存
  getMagCache(code)   { return this.sGet(this.MAG_CACHE_KEY + '_' + code, null); },
  setMagCache(code, m){ this.sSet(this.MAG_CACHE_KEY + '_' + code, m); },
};

// ---------------------------------------------------------------
// Apis：统一网络
// ---------------------------------------------------------------
const Apis = {
  request(opts) {
    return new Promise((resolve, reject) => {
      const o = Object.assign({
        method: 'GET', data: '', responseType: '', timeout: 15000,
        headers: {},
        onload(res) { resolve(res); },
        onerror(err) { reject(err); },
        ontimeout() { reject(new Error('timeout')); },
      }, opts);
      // 合并默认 headers（避免调用方 headers 把默认 UA/Referer 整个覆盖掉）
      o.headers = Object.assign(
        { 'user-agent': navigator.userAgent, 'referer': location.origin },
        o.headers || {}
      );
      // url 带相对路径自动加 origin
      if (o.url && o.url.startsWith('/')) o.url = location.origin + o.url;
      if (o.method === 'POST' && typeof o.data === 'object') {
        o.data = new URLSearchParams(o.data).toString();
        if (!o.headers['Content-Type']) o.headers['Content-Type'] = 'application/x-www-form-urlencoded';
      }
      GM_xmlhttpRequest(o);
    });
  },
  async get(url, headers) {
    const h = headers ? Object.assign({}, headers) : undefined;
    const res = await this.request({ url, headers: h });
    if (res.status >= 200 && res.status < 300) return res.responseText;
    throw new Error(`HTTP ${res.status}`);
  },
  async getDoc(url, headers) {
    const html = await this.get(url, headers);
    const dp = new DOMParser();
    return dp.parseFromString(html, 'text/html');
  },
  async getJSON(url, headers) {
    const text = await this.get(url, headers);
    try { return JSON.parse(text); } catch (e) { throw new Error('JSON parse error'); }
  },
  async post(url, data, headers) {
    const h = headers ? Object.assign({}, headers) : undefined;
    const res = await this.request({ url, method: 'POST', data, headers: h });
    if (res.status >= 200 && res.status < 300) {
      try { return typeof res.responseText === 'string' ? JSON.parse(res.responseText) : res.response; }
      catch (e) { return res.responseText; }
    }
    throw new Error(`HTTP ${res.status}`);
  },
  async blob(url, headers) {
    const res = await this.request({ url, responseType: 'blob', headers });
    return res.response;
  },
};

// ---------------------------------------------------------------
// Utils
// ---------------------------------------------------------------
const Utils = {
  escapeHTML(s) {
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  },
  debounce(fn, wait) {
    let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), wait); };
  },
  throttle(fn, wait) {
    let last = 0; return function (...a) { const n = Date.now(); if (n - last >= wait) { last = n; fn.apply(this, a); } };
  },
  parseBytes(str) {
    if (!str) return 0;
    const m = String(str).match(/([\d.]+)\s*(B|KB|MB|GB|TB)/i);
    if (!m) return 0;
    const n = parseFloat(m[1]);
    const u = m[2].toUpperCase();
    const map = { B:1, KB:1024, MB:1024**2, GB:1024**3, TB:1024**4 };
    return Math.round(n * (map[u] || 1));
  },
  formatBytes(b) {
    if (!b) return '';
    if (b < 1024) return b + 'B';
    if (b < 1048576) return (b/1024).toFixed(1) + 'KB';
    if (b < 1073741824) return (b/1048576).toFixed(1) + 'MB';
    if (b < 1099511627776) return (b/1073741824).toFixed(2) + 'GB';
    return (b/1099511627776).toFixed(2) + 'TB';
  },
  parseCode(text) {
    if (!text) return null;
    const s = String(text);
    // FC2-PPV 优先
    const fc2 = s.match(C.FC2_REGEX);
    if (fc2) return 'FC2-PPV-' + fc2[1];
    // 常规：ABC-123
    const m = s.match(C.CODE_REGEX);
    if (m) return (m[1] + '-' + m[2]).toUpperCase();
    return null;
  },
  normalizeCode(code) {
    return (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  },
  sleep(ms) { return new Promise(r => setTimeout(r, ms)); },
  copyText(text) {
    try {
      GM_setClipboard(text);
      UI.toast(C.TXT.copied);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
      UI.toast(C.TXT.copied);
    }
  },
  openTab(url, active = false) { GM_openInTab(url, { active }); },
  addCopy(selector, root = document) {
    const $ = UI._jq(); if (!$) return;
    // 命名空间事件，避免重复绑定
    $(root).off('click.javuCopy', selector).on('click.javuCopy', selector, function (e) {
      e.preventDefault(); e.stopPropagation();
      Utils.copyText($(this).attr('data-copy') || $(this).attr('href') || '');
    });
  },
  // 给 jQuery 加 fadeInImg
  imgLoaded($el, cb) {
    $el.each(function () {
      const img = this;
      if (img.complete) { cb && cb.call(img); return; }
      $(img).one('load error', () => cb && cb.call(img));
    });
  },
  fadeInImg($el) {
    $el.css('opacity', 0);
    this.imgLoaded($el, function () { $(this).animate({ opacity: 1 }, 300); });
  },
  getSmartRegex(code) {
    if (!code) return null;
    const n = this.normalizeCode(code);
    if (!n) return null;
    // 单词边界：
    //  1. 番号前不能紧跟字母数字（避免 XABC-123 匹配）；
    //  2. 番号数字结束后不能紧跟数字（避免 ABC-1234 误判为 ABC-123），但允许 -c/-C/HD/CD 等字母后缀。
    //  拆分：前缀字母部分 + 数字部分，数字后强制非数字边界
    const m = n.match(/^([A-Z]+)(\d+)$/);
    if (m) {
      const prefix = m[1].split('').join('[\\s_.-]*?');
      return new RegExp('(^|[^A-Z0-9])' + prefix + '[\\s_.-]*?' + m[2] + '(?![0-9])', 'i');
    }
    // FC2 等复杂情况：前后都用非字母数字边界
    return new RegExp('(^|[^A-Z0-9])' + n.split('').join('[\\s_.-]*?') + '([^A-Z0-9]|$)', 'i');
  },
  isStrictMatch(linkText, code) {
    const r = this.getSmartRegex(code);
    return !!(r && r.test(this.normalizeCode(linkText)));
  },
  createLimiter(concurrency = 3) {
    let running = 0, queue = [];
    return async function run(fn) {
      if (running >= concurrency) await new Promise(r => queue.push(r));
      running++;
      try { return await fn(); } finally { running--; if (queue.length) queue.shift()(); }
    };
  },
};

// ---------------------------------------------------------------
// UI：统一界面（Toast / Modal / Popover / 样式 / 设置面板）
// ---------------------------------------------------------------
const UI = {
  // 取 jQuery：优先 @require 注入的脚本作用域 jQuery，其次页面 jQuery
  _jq() {
    try { if (typeof jQuery === 'function') return jQuery; } catch (e) {}
    try { if (typeof $ === 'function') return $; } catch (e) {}
    const w = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    if (w && typeof w.jQuery === 'function') return w.jQuery;
    if (w && typeof w.$ === 'function') return w.$;
    return null;
  },
  // 取 layer：同样优先脚本作用域（@require 注入的库不挂在页面 window 上）
  _layer() {
    try { if (typeof layer !== 'undefined' && layer && typeof layer.open === 'function') return layer; } catch (e) {}
    const w = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    if (w && w.layer && typeof w.layer.open === 'function') return w.layer;
    return null;
  },
  // Toast
  toast(msg, type = 'info', dur = 2000) {
    const $ = this._jq();
    try {
      if ($ && typeof $.toast === 'function') {
        $.toast({ heading: '', text: msg, icon: type, position: 'top-center', stack: 3, hideAfter: dur });
        return;
      }
    } catch (e) {}
    // 降级：自绘提示
    let wrap = document.querySelector('.javu-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'javu-toast-wrap';
      wrap.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;';
      (document.body || document.documentElement).appendChild(wrap);
    }
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'padding:10px 18px;background:rgba(40,40,40,.9);color:#fff;border-radius:6px;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,.3);opacity:0;transition:opacity .2s;';
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '1'; }, 10);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 250); }, dur);
  },
  success(msg) { this.toast(msg, 'success'); },
  error(msg)   { this.toast(msg, 'error', 3000); },
  info(msg)    { this.toast(msg, 'info'); },
  warn(msg)    { this.toast(msg, 'warning', 2500); },

  // Modal：优先脚本作用域 layer；缺失时用内置弹层（保证设置面板在任何环境可用）
  modal(opts) {
    const o = Object.assign({
      type: 1, title: '', area: ['720px','80%'],
      shadeClose: true, content: '', btn: [], end: null, yes: null
    }, opts);
    const L = this._layer();
    if (L) { try { return L.open(o); } catch (e) {} }
    return this._fallbackModal(o);
  },
  closeModal(idx) {
    const L = this._layer();
    if (L && typeof idx === 'number') { try { L.close(idx); return; } catch (e) {} }
    const back = document.querySelector('.javu-modal-back');
    if (back) back.remove();
  },
  // 内置弹层（layer 缺失时使用），结构与 layer 的 content 一致，均落在主文档
  _fallbackModal(o) {
    const back = document.createElement('div');
    back.className = 'javu-modal-back';
    back.style.cssText = 'position:fixed;inset:0;z-index:2147483644;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;';
    const box = document.createElement('div');
    box.className = 'javu-settings javu-modal-box';
    box.style.cssText = 'background:var(--javu-bg);color:var(--javu-text);border-radius:8px;width:92vw;max-width:'
      + (o.area && o.area[0] ? o.area[0] : '720px') + ';max-height:'
      + (o.area && o.area[1] ? o.area[1] : '80%') + ';display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.35);';
    const head = document.createElement('div');
    head.style.cssText = 'padding:12px 16px;font-weight:600;border-bottom:1px solid var(--javu-border);';
    head.textContent = o.title || '';
    const body = document.createElement('div');
    body.className = 'javu-modal-body';
    body.style.cssText = 'padding:8px 16px;overflow:auto;flex:1;';
    body.innerHTML = o.content || '';
    const foot = document.createElement('div');
    foot.style.cssText = 'padding:10px 16px;text-align:right;border-top:1px solid var(--javu-border);';
    const labels = (o.btn && o.btn.length) ? o.btn : [C.TXT.confirm, C.TXT.cancel];
    const okBtn = document.createElement('button');
    okBtn.className = 'javu-btn active';
    okBtn.style.marginLeft = '8px';
    okBtn.textContent = labels[0];
    okBtn.addEventListener('click', () => {
      if (typeof o.yes === 'function') o.yes(0); else this.closeModal(0);
    });
    foot.appendChild(okBtn);
    if (labels[1]) {
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'javu-btn';
      cancelBtn.style.marginLeft = '8px';
      cancelBtn.textContent = labels[1];
      cancelBtn.addEventListener('click', () => {
        if (typeof o.end === 'function') o.end();
        this.closeModal(0);
      });
      foot.appendChild(cancelBtn);
    }
    box.appendChild(head); box.appendChild(body); box.appendChild(foot);
    back.appendChild(box);
    if (o.shadeClose !== false) {
      back.addEventListener('click', e => {
        if (e.target === back) { if (typeof o.end === 'function') o.end(); this.closeModal(0); }
      });
    }
    (document.body || document.documentElement).appendChild(back);
    return 0;
  },
  confirm(msg, cb) {
    const L = this._layer();
    if (L) {
      try {
        L.confirm(msg, { title: '提示', btn: [C.TXT.confirm, C.TXT.cancel] }, idx => { this.closeModal(idx); cb && cb(); });
        return;
      } catch (e) {}
    }
    this._fallbackModal({
      title: '提示',
      content: '<div style="padding:8px 0;">' + Utils.escapeHTML(msg) + '</div>',
      btn: [C.TXT.confirm, C.TXT.cancel],
      yes: () => { this.closeModal(0); cb && cb(); },
      end: () => this.closeModal(0)
    });
  },

  // Popover（浮层，用于磁力/视频等）
  popover(anchor, html, { width = 560, cls = 'javu-pop' } = {}) {
    this.closePopover();
    const pop = document.createElement('div');
    pop.className = cls + ' javu-popover-root';
    pop.innerHTML = html;
    document.body.appendChild(pop);
    // 定位
    const r = anchor.getBoundingClientRect();
    pop.style.top  = Math.min(r.bottom + window.scrollY + 6, window.scrollY + innerHeight - 40) + 'px';
    pop.style.left = Math.max(8, Math.min(r.left + window.scrollX - 8, scrollX + innerWidth - width - 8)) + 'px';
    pop.style.width = width + 'px';
    this._pop = pop;
    setTimeout(() => document.addEventListener('click', this._popClose, true), 0);
    return pop;
  },
  _popClose(e) {
    if (!UI._pop) return;
    if (UI._pop.contains(e.target)) return;
    UI.closePopover();
  },
  closePopover() {
    if (this._pop) { this._pop.remove(); this._pop = null; }
    document.removeEventListener('click', this._popClose, true);
  },

  // 注入样式（深色模式变量化）
  injectCSS() {
    const css = `
:root {
  --javu-primary: #3b82f6;
  --javu-text: #222;
  --javu-muted:#888;
  --javu-border:#e5e7eb;
  --javu-bg:    #fff;
  --javu-bg2:   #f7f7f8;
  --javu-tag-bg:#f0f0f0;
  --javu-watched-bg:rgba(59,130,246,.12);
  --javu-wanted-bg: rgba(239,68,68,.12);
  --javu-fav-bg:    rgba(245,158,11,.12);
  --javu-done-bg:   rgba(34,197,94,.12);
  --javu-block-bg:  rgba(107,114,128,.18);
}
@media (prefers-color-scheme: dark) {
  html:not(.javu-force-light) {
    --javu-text:#eee;
    --javu-muted:#a5a5a5;
    --javu-border:#333;
    --javu-bg:   #1a1a1a;
    --javu-bg2:  #222;
    --javu-tag-bg:#2b2b2b;
  }
}
/* 站点自身开启的深色主题：独立于系统偏好，二者任一命中即套用深色配色；关闭"自动深色"时由 .javu-force-light 覆盖 */
html[data-theme="dark"]:not(.javu-force-light), html[data-theme="night"]:not(.javu-force-light),
html.dark:not(.javu-force-light), html.dark-theme:not(.javu-force-light), html.dark-mode:not(.javu-force-light),
body.dark:not(.javu-force-light), body.dark-theme:not(.javu-force-light), body.dark-mode:not(.javu-force-light) {
  --javu-text:#eee;
  --javu-muted:#a5a5a5;
  --javu-border:#333;
  --javu-bg:   #1a1a1a;
  --javu-bg2:  #222;
  --javu-tag-bg:#2b2b2b;
}
.javu-btn {
  display:inline-flex;align-items:center;justify-content:center;
  padding:4px 10px;margin:2px;border-radius:4px;
  font-size:12px;cursor:pointer;color:var(--javu-text);
  border:1px solid var(--javu-border);background:var(--javu-bg2);
  text-decoration:none;transition:.15s;
}
.javu-btn:hover { background:var(--javu-primary); color:#fff; border-color:var(--javu-primary); }
.javu-btn.active { background:var(--javu-primary); color:#fff; border-color:var(--javu-primary); }
.javu-btn.danger:hover { background:#ef4444; border-color:#ef4444; }
.javu-btn.success { background:#22c55e; color:#fff; border-color:#22c55e; }
.javu-btn.warning { background:#f59e0b; color:#fff; border-color:#f59e0b; }

/* 详情页按钮条 */
.javu-bar{display:flex;flex-wrap:wrap;gap:4px;padding:10px 0;margin:8px 0;border-top:1px dashed var(--javu-border);border-bottom:1px dashed var(--javu-border);}
.javu-bar .javu-btn{padding:5px 12px;font-size:13px;}

/* 列表卡片按钮条（卡片悬停时显现） */
.javu-item-bar{position:absolute;left:0;right:0;bottom:0;padding:4px;
  background:linear-gradient(transparent,rgba(0,0,0,.75));
  display:flex;flex-wrap:wrap;gap:3px;opacity:0;transition:.2s;pointer-events:none;}
.javu-item-bar .javu-btn{background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.25);font-size:11px;padding:2px 6px;margin:1px;pointer-events:auto;}
.box-item:hover .javu-item-bar,.item:hover .javu-item-bar,.movie-box:hover .javu-item-bar{opacity:1;}

/* 预览按钮 */
.javu-preview-btn{position:absolute;top:8px;left:8px;width:26px;height:26px;border-radius:50%;
  background:rgba(0,0,0,.6);color:#fff;display:flex;align-items:center;justify-content:center;
  font-size:14px;cursor:pointer;z-index:5;border:1px solid rgba(255,255,255,.3);}
.javu-preview-btn:hover{background:var(--javu-primary);}

/* 评分徽章 */
.javu-badge{position:absolute;top:6px;right:6px;padding:2px 7px;border-radius:10px;
  background:rgba(0,0,0,.7);color:#fff;font-size:11px;z-index:5;}
.javu-badge.hot{background:#ef4444;}
.javu-badge.warm{background:#f59e0b;}
.javu-badge.cool{background:#3b82f6;}

/* 状态角标 */
.javu-tag{position:absolute;top:6px;left:6px;padding:2px 6px;border-radius:3px;
  font-size:11px;color:#fff;z-index:5;}
.javu-tag.watched{background:#3b82f6;}
.javu-tag.wanted{background:#ef4444;}
.javu-tag.favorite{background:#f59e0b;}
.javu-tag.downloaded{background:#22c55e;}
.javu-tag.block{background:#6b7280;}

/* 热力图色调叠加 */
.javu-heat-low{box-shadow:inset 0 0 0 2px rgba(59,130,246,.35);}
.javu-heat-mid{box-shadow:inset 0 0 0 2px rgba(245,158,11,.55);}
.javu-heat-high{box-shadow:inset 0 0 0 2px rgba(239,68,68,.7);}

/* Popover */
.javu-popover-root{position:absolute;z-index:2147483600;background:var(--javu-bg);
  color:var(--javu-text);border:1px solid var(--javu-border);border-radius:6px;
  box-shadow:0 8px 24px rgba(0,0,0,.2);padding:10px;max-height:420px;overflow:auto;}
.javu-popover-root .javu-mag-item{padding:6px 4px;border-bottom:1px dashed var(--javu-border);font-size:12px;}
.javu-popover-root .javu-mag-item:last-child{border-bottom:none;}
.javu-popover-root .javu-mag-item a{color:var(--javu-primary);text-decoration:none;word-break:break-all;}
.javu-popover-root .javu-mag-item .meta{color:var(--javu-muted);font-size:11px;margin-top:2px;}
.javu-popover-root .javu-loading{color:var(--javu-muted);padding:14px;text-align:center;}

/* 排序条 */
.javu-sortbar{display:inline-flex;gap:4px;margin-left:10px;}
.javu-sortbar .javu-btn{font-size:12px;padding:2px 10px;}

/* 预览浮层 */
.javu-preview-modal{position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,.88);
  display:flex;align-items:center;justify-content:center;cursor:zoom-out;}
.javu-preview-modal img{max-width:92vw;max-height:92vh;box-shadow:0 8px 32px rgba(0,0,0,.5);}
.javu-preview-modal .pm-btn{position:absolute;top:50%;transform:translateY(-50%);
  width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.4);
  background:rgba(0,0,0,.5);color:#fff;font-size:22px;cursor:pointer;}
.javu-preview-modal .pm-btn:hover{background:rgba(0,0,0,.8);}
.javu-preview-modal .pm-prev{left:24px;}
.javu-preview-modal .pm-next{right:24px;}
.javu-preview-modal .pm-close{top:20px;right:24px;transform:none;}
.javu-preview-modal .pm-info{position:absolute;bottom:20px;left:50%;transform:translateX(-50%);color:#fff;font-size:14px;background:rgba(0,0,0,.5);padding:6px 12px;border-radius:4px;}

/* 浮动菜单 */
.javu-fab{position:fixed;right:16px;bottom:80px;z-index:2147483000;display:flex;flex-direction:column;gap:6px;}
.javu-fab .fab-btn{width:40px;height:40px;border-radius:50%;background:var(--javu-primary);color:#fff;
  display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.2);font-size:18px;border:none;}
.javu-fab .fab-btn:hover{background:#2563eb;}

/* 低分隐藏 */
.javu-hidden-low{display:none!important;}

/* 表格按钮（磁力表改造） */
#magnets a[data-copy], #magnet-table a[data-copy], tbody a[data-copy]{cursor:pointer;color:var(--javu-primary);}
#magnets .x-btn, #magnet-table .x-btn{padding:2px 8px;border-radius:3px;background:var(--javu-bg2);border:1px solid var(--javu-border);font-size:12px;cursor:pointer;margin-right:4px;}
#magnets .x-btn:hover, #magnet-table .x-btn:hover{background:var(--javu-primary);color:#fff;border-color:var(--javu-primary);}

/* 设置面板 */
.javu-settings{max-width:780px;color:var(--javu-text);}
.javu-settings h3{margin:14px 0 8px;font-size:15px;border-left:3px solid var(--javu-primary);padding-left:8px;}
.javu-settings .row{display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--javu-border);}
.javu-settings .row label{flex:1;}
.javu-settings .row .desc{color:var(--javu-muted);font-size:12px;}
.javu-settings input[type="text"], .javu-settings input[type="number"]{
  padding:4px 8px;border:1px solid var(--javu-border);border-radius:4px;background:var(--javu-bg);color:var(--javu-text);width:200px;
}
.javu-settings input[type="checkbox"]{margin-right:6px;}
.javu-settings .site-list{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;}
.javu-settings .site-tag{padding:2px 8px;border-radius:3px;background:var(--javu-tag-bg);font-size:12px;cursor:pointer;}
.javu-settings .site-tag.on{background:var(--javu-primary);color:#fff;}
`;
    GM_addStyle(css);
    this.applyTheme();
  },
  // 依据 darkAuto 开关决定是否强制浅色（深色默认跟随系统/站点主题）
  applyTheme() {
    const conf = Store.getConf();
    document.documentElement.classList.toggle('javu-force-light', conf.darkAuto === false);
  },

  // 浮动菜单
  injectFab() {
    const fab = document.createElement('div');
    fab.className = 'javu-fab';
    fab.innerHTML = `
      <button class="fab-btn" data-act="settings" title="设置">⚙</button>
      <button class="fab-btn" data-act="top"      title="回到顶部">↑</button>
    `;
    document.body.appendChild(fab);
    fab.addEventListener('click', e => {
      const btn = e.target.closest('.fab-btn'); if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'settings') this.openSettings();
      if (act === 'top')      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  },

  // 设置面板
  openSettings() {
    const conf = Store.getConf();
    const videoSiteTags = C.DEFAULT_CONF.videoSites.map(s =>
      `<span class="site-tag ${conf.videoSites.includes(s)?'on':''}" data-site="${s}">${s}</span>`).join('');
    const magSiteTags = C.DEFAULT_CONF.magnetSites.map(s =>
      `<span class="site-tag ${conf.magnetSites.includes(s)?'on':''}" data-site="${s}">${s}</span>`).join('');
    const html = `
      <div class="javu-settings">
        <h3>外观与排序</h3>
        <div class="row"><label>启用热力图<br><span class="desc">按评分给卡片加冷蓝/暖黄/热红边框</span></label>
          <input type="checkbox" data-k="enableHeatmap" ${conf.enableHeatmap?'checked':''}></div>
        <div class="row"><label>隐藏低分<br><span class="desc">评分低于阈值的卡片直接隐藏</span></label>
          <input type="checkbox" data-k="hideLowScore" ${conf.hideLowScore?'checked':''}></div>
        <div class="row"><label>低分阈值</label>
          <input type="number" step="0.1" min="0" max="5" data-k="lowScoreLimit" value="${conf.lowScoreLimit}"></div>
        <div class="row"><label>默认排序<br><span class="desc">列表页初始排序（需热力图启用）</span></label>
          <select data-k="sortBy">
            <option value="default" ${conf.sortBy==='default'?'selected':''}>站点默认</option>
            <option value="heat"    ${conf.sortBy==='heat'?'selected':''}>热度↓</option>
            <option value="date"    ${conf.sortBy==='date'?'selected':''}>日期↓</option>
          </select></div>
        <div class="row"><label>自动深色模式</label>
          <input type="checkbox" data-k="darkAuto" ${conf.darkAuto?'checked':''}></div>

        <h3>功能开关</h3>
        <div class="row"><label>悬停预览大图</label><input type="checkbox" data-k="enablePreview" ${conf.enablePreview?'checked':''}></div>
        <div class="row"><label>磁力增强（外站聚合）</label><input type="checkbox" data-k="enableMagnet" ${conf.enableMagnet?'checked':''}></div>
        <div class="row"><label>视频站检测</label><input type="checkbox" data-k="enableVideo" ${conf.enableVideo?'checked':''}></div>
        <div class="row"><label>状态标记（已看/想看/收藏）</label><input type="checkbox" data-k="enableStatus" ${conf.enableStatus?'checked':''}></div>
        <div class="row"><label>瀑布流+突破60页</label><input type="checkbox" data-k="enablePager" ${conf.enablePager?'checked':''}></div>
        <div class="row"><label>115 一键离线</label><input type="checkbox" data-k="enable115" ${conf.enable115?'checked':''}></div>
        <div class="row"><label>扩展功能（Top250/FC2/字幕/快捷键等）</label><input type="checkbox" data-k="enableExtras" ${conf.enableExtras?'checked':''}></div>

        <h3>115 离线目录</h3>
        <div class="row"><label>保存目录<br><span class="desc">支持 <code>\${#star}</code> <code>\${#series}</code> <code>\${#studio}</code> 多级组合；纯数字当 cid</span></label>
          <input type="text" data-k="d115Dir" value="${Utils.escapeHTML(conf.d115Dir)}"></div>

        <h3>视频站点</h3>
        <div class="site-list" data-type="video">${videoSiteTags}</div>
        <h3>磁力站点</h3>
        <div class="site-list" data-type="magnet">${magSiteTags}</div>

        <div style="text-align:right;margin-top:16px;">
          <button class="javu-btn" id="javu-clear-all">清除所有数据</button>
        </div>
      </div>`;
    const idx = UI.modal({
      title: C.TXT.settings, area: ['720px','80%'], content: html, btn: [C.TXT.confirm, C.TXT.cancel],
      yes: (i) => {
        const root = document.querySelector('.javu-settings');
        if (!root) { UI.closeModal(i); return; }
        const nc = Object.assign({}, conf);
        root.querySelectorAll('[data-k]').forEach(el => {
          const k = el.dataset.k;
          if (el.type === 'checkbox') nc[k] = el.checked;
          else if (el.type === 'number') nc[k] = parseFloat(el.value) || 0;
          else nc[k] = el.value;
        });
        Store.setConf(nc);
        UI.applyTheme();
        UI.closeModal(i);
        UI.success('设置已保存，刷新页面生效');
      }
    });
    // 绑定事件（layer / 内置弹层渲染有延迟，轮询等待面板出现）
    let panelTries = 0;
    const bindPanel = () => {
      const root = document.querySelector('.javu-settings');
      if (!root) { if (++panelTries < 30) setTimeout(bindPanel, 100); return; }
      root.addEventListener('click', e => {
        const t = e.target.closest('.site-tag'); if (!t) return;
        t.classList.toggle('on');
        const type = t.parentElement.dataset.type;
        const key = type === 'video' ? 'videoSites' : 'magnetSites';
        const site = t.dataset.site;
        const arr = (conf[key] || []).slice();
        const p = arr.indexOf(site);
        if (t.classList.contains('on')) { if (p < 0) arr.push(site); } else { if (p >= 0) arr.splice(p, 1); }
        conf[key] = arr;
      });
      const clearBtn = root.querySelector('#javu-clear-all');
      if (clearBtn) clearBtn.addEventListener('click', () => {
        UI.confirm('确定清除所有数据？（配置、缓存、状态标记）', () => {
          try { GM_listValues().forEach(k => GM_deleteValue(k)); } catch (e) {}
          try { sessionStorage.clear(); } catch (e) {}
          UI.success('已清除，请刷新');
        });
      });
    };
    setTimeout(bindPanel, 50);
  },

  registerMenu() {
    GM_registerMenuCommand('⚙ 打开设置', () => UI.openSettings());
    GM_registerMenuCommand('🗑 清除磁力缓存', () => {
      Object.keys(sessionStorage).forEach(k => { if (k.startsWith('JAVU_MAG_CACHE_')) sessionStorage.removeItem(k); });
      UI.success('磁力缓存已清除');
    });
    GM_registerMenuCommand('🔄 清除所有数据', () => {
      UI.confirm('清除所有数据？', () => {
        GM_listValues().forEach(k => GM_deleteValue(k));
        sessionStorage.clear();
        UI.success('已清除');
      });
    });
  },
};

// ---------------------------------------------------------------
// Heatmap：热力图 + 评分徽章 + 排序 + 隐藏低分
// ---------------------------------------------------------------
const Heatmap = {
  // 从卡片里提取评分
  extractScore(card) {
    // JavDB: .score .value 或 data-score
    const sA = card.querySelector('.score, .value .score, [data-score]');
    if (sA) {
      const v = parseFloat(sA.dataset.score || sA.textContent);
      if (!isNaN(v)) return v;
    }
    // 通用：找形如 "4.5分"/"4.5"/"★4.5" 的数字
    const txt = card.textContent || '';
    const m = txt.match(/(\d\.\d)\s*(分|stars?|★)?/);
    if (m) return parseFloat(m[1]);
    return null;
  },
  // 给卡片打热力标
  paintCard(card, score, conf) {
    if (!conf.enableHeatmap || score == null) return;
    card.classList.remove('javu-heat-low','javu-heat-mid','javu-heat-high');
    if (score >= 4.5) card.classList.add('javu-heat-high');
    else if (score >= 3.8) card.classList.add('javu-heat-mid');
    else card.classList.add('javu-heat-low');
    // 徽章
    let badge = card.querySelector('.javu-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'javu-badge';
      card.appendChild(badge);
    }
    badge.textContent = '★' + score.toFixed(1);
    badge.classList.remove('hot','warm','cool');
    if (score >= 4.5) badge.classList.add('hot');
    else if (score >= 3.8) badge.classList.add('warm');
    else badge.classList.add('cool');
    // 隐藏低分
    if (conf.hideLowScore && score < conf.lowScoreLimit) card.classList.add('javu-hidden-low');
    else card.classList.remove('javu-hidden-low');
  },
  // 给列表排序条
  injectSortbar(listRoot, onSort) {
    if (!listRoot || listRoot.querySelector('.javu-sortbar')) return;
    const conf = Store.getConf();
    const bar = document.createElement('span');
    bar.className = 'javu-sortbar';
    bar.innerHTML = `
      <button class="javu-btn ${conf.sortBy==='default'?'active':''}" data-sort="default">默认</button>
      <button class="javu-btn ${conf.sortBy==='heat'?'active':''}"    data-sort="heat">热度↓</button>
      <button class="javu-btn ${conf.sortBy==='date'?'active':''}"    data-sort="date">日期↓</button>`;
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-sort]'); if (!b) return;
      bar.querySelectorAll('[data-sort]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      onSort && onSort(b.dataset.sort);
    });
    // 注入到列表标题/分页栏附近；找不到时回退到列表容器或 body
    // 注意：window 级 document 不能直接插入元素，必须落到具体 Element 上
    const target = document.querySelector('.main-header .title, .pagination, .movie-list-title, h2, .section-title');
    if (target && target.appendChild) { target.appendChild(bar); return bar; }
    const lr = (listRoot && listRoot.nodeType === 1) ? listRoot
             : (document.querySelector('.movie-list, #waterfall, .container, .movies') || document.body);
    if (lr && typeof lr.prepend === 'function') lr.prepend(bar);
    return bar;
  },
  sortCards($cards, sortBy, conf) {
    if (sortBy === 'default') return;
    const arr = $cards.toArray();
    arr.sort((a, b) => {
      if (sortBy === 'heat') {
        const sa = this.extractScore(a) || -1, sb = this.extractScore(b) || -1;
        return sb - sa;
      }
      if (sortBy === 'date') {
        const da = a.querySelector('.meta .date, .date, time');
        const db = b.querySelector('.meta .date, .date, time');
        const ta = da ? (da.dataset.time || da.textContent || '').trim() : '';
        const tb = db ? (db.dataset.time || db.textContent || '').trim() : '';
        return tb.localeCompare(ta);
      }
      return 0;
    });
    const $p = $cards.parent();
    arr.forEach(el => $p.append(el));
  },
};

// ---------------------------------------------------------------
// Status：已看/想看/收藏/已下载/屏蔽 统一标记
// ---------------------------------------------------------------
const Status = {
  TYPES: [
    { key: 'watched',    label: C.TXT.watched,    cls: 'watched' },
    { key: 'wanted',     label: C.TXT.wanted,     cls: 'wanted' },
    { key: 'favorite',   label: C.TXT.favorite,   cls: 'favorite' },
    { key: 'downloaded', label: C.TXT.downloaded, cls: 'downloaded' },
    { key: 'block',      label: C.TXT.block,      cls: 'block' },
  ],
  renderItemTags(card, code) {
    if (!code) return;
    const s = Store.getStatus(code);
    // 先清旧
    card.querySelectorAll('.javu-tag').forEach(n => n.remove());
    this.TYPES.forEach(t => {
      if (s[t.key]) {
        const tag = document.createElement('span');
        tag.className = 'javu-tag ' + t.cls;
        tag.textContent = t.label;
        card.appendChild(tag);
      }
    });
    // 屏蔽隐藏
    if (s.block) card.classList.add('javu-hidden-low');
    else card.classList.remove('javu-hidden-low');
  },
  // 列表卡片按钮条
  renderItemBar(card, code) {
    if (!code) return;
    card.querySelectorAll('.javu-item-bar').forEach(n => n.remove());
    const conf = Store.getConf();
    const s = Store.getStatus(code);
    const bar = document.createElement('div');
    bar.className = 'javu-item-bar';
    let html = '';
    this.TYPES.forEach(t => {
      html += `<button class="javu-btn ${s[t.key]?'active':''} ${t.cls==='block'?'danger':''}" data-st="${t.key}">${t.label}</button>`;
    });
    if (conf.enableMagnet !== false) html += `<button class="javu-btn" data-act="mag">${C.TXT.magnet}</button>`;
    if (conf.enableVideo  !== false) html += `<button class="javu-btn" data-act="vid">${C.TXT.video}</button>`;
    if (conf.enable115    !== false) html += `<button class="javu-btn" data-act="off">${C.TXT.offline}</button>`;
    bar.innerHTML = html;
    // 事件委托：避免重渲染后事件丢失
    bar.onclick = (e) => {
      e.stopPropagation();
      const b = e.target.closest('.javu-btn'); if (!b) return;
      if (b.dataset.st) this.toggle(code, b.dataset.st);
      else if (b.dataset.act === 'mag')  Magnet.popout(b, code);
      else if (b.dataset.act === 'vid')  Video.popout(b, code);
      else if (b.dataset.act === 'off')  Drive115.offlineCode(code, b);
      else return; // 仅状态类按钮重绘
      this.renderItemTags(card, code);
      this.renderItemBar(card, code);
    };
    card.appendChild(bar);
  },
  // 详情页按钮条（状态部分）：只重建状态按钮容器，不影响同栏的磁力/视频等其他按钮
  renderDetailBar(container, code) {
    if (!code) return document.createElement('span');
    const wrap = document.createElement('span');
    wrap.className = 'javu-status-wrap';
    wrap.style.cssText = 'display:inline-flex;gap:4px;flex-wrap:wrap;align-items:center;';
    const rebuild = () => {
      const cur = Store.getStatus(code);
      wrap.innerHTML = '';
      this.TYPES.forEach(t => {
        const b = document.createElement('button');
        b.className = 'javu-btn x-btn' + (cur[t.key] ? ' active' : '') + (t.cls === 'block' ? ' danger' : '');
        b.textContent = (cur[t.key] ? '✓ ' : '') + t.label;
        b.addEventListener('click', () => { this.toggle(code, t.key); rebuild(); });
        wrap.appendChild(b);
      });
    };
    rebuild();
    return wrap;
  },
  toggle(code, key) {
    const s = Store.getStatus(code);
    s[key] = !s[key];
    Store.setStatus(code, s);
  },
};

// ---------------------------------------------------------------
// Magnet：站内解析 + 外站聚合（统一入口）
// ---------------------------------------------------------------
const Magnet = {
  // 从详情页 DOM 解析磁力（统一函数）
  parseFromDOM(doc) {
    const list = [];
    const seen = new Set();
    // JavDB: #magnets .magnet-items .item
    doc.querySelectorAll('#magnets .item, #magnets-content .item, #magnets tr').forEach(tr => {
      const a = tr.querySelector('a[href^="magnet:"]');
      if (!a) return;
      const href = a.getAttribute('href');
      const name = a.textContent.trim();
      const meta = tr.querySelectorAll('span, .meta, td');
      let size = '', peers = 0;
      meta.forEach(m => {
        const t = m.textContent.trim();
        if (/GB|MB/i.test(t)) size = t;
        const pm = t.match(/(\d+)\s*个?种子|(\d+)\s*peer/i);
        if (pm) peers = parseInt(pm[1]||pm[2]);
      });
      const hash = (href.match(/btih:([a-fA-F0-9]{40})/)||[])[1];
      const key = hash || href;
      if (!seen.has(key)) { seen.add(key); list.push({ name, href, size, peers, sizeBytes: Utils.parseBytes(size), source: 'JavDB' }); }
    });
    // JavBus: #magnet-table tr
    doc.querySelectorAll('#magnet-table tr, a[href^="magnet:"]').forEach(a => {
      if (a.tagName !== 'A') a = a.querySelector('a[href^="magnet:"]');
      if (!a) return;
      const href = a.getAttribute('href'); if (!href) return;
      const tr = a.closest('tr');
      const name = a.textContent.trim();
      const tds = tr ? tr.querySelectorAll('td') : [];
      let size = '', peers = 0;
      tds.forEach(td => {
        const t = td.textContent.trim();
        if (/GB|MB/i.test(t)) size = t;
        const pm = t.match(/(\d+)\s*(个种子|peer)?/i);
        if (pm && !/GB|MB/i.test(t)) peers = parseInt(pm[1]);
      });
      const hash = (href.match(/btih:([a-fA-F0-9]{40})/)||[])[1];
      const key = hash || href;
      if (!seen.has(key)) { seen.add(key); list.push({ name, href, size, peers, sizeBytes: Utils.parseBytes(size), source: 'JavBus' }); }
    });
    return list;
  },
  // 外站搜索（统一并发）
  async fetchExternal(code, sites) {
    const limiter = Utils.createLimiter(3);
    const tasks = [];
    if (sites.includes('Sukebei')) tasks.push(limiter(() => this._sukebei(code)));
    if (sites.includes('BTSOW'))  tasks.push(limiter(() => this._btsow(code)));
    if (sites.includes('BT4G'))   tasks.push(limiter(() => this._bt4g(code)));
    const results = await Promise.allSettled(tasks);
    const all = [];
    results.forEach(r => { if (r.status === 'fulfilled') all.push(...r.value); });
    return all;
  },
  async _sukebei(code) {
    try {
      const doc = await Apis.getDoc(`https://sukebei.nyaa.si/?f=0&c=0_0&q=${encodeURIComponent(code)}`);
      return [...doc.querySelectorAll('tr')].slice(1).map(tr => {
        const a = tr.querySelector('a[href^="magnet:"]'); if (!a) return null;
        const tds = tr.querySelectorAll('td');
        const size = tds[3] ? tds[3].textContent.trim() : '';
        const seed = tds[5] ? parseInt(tds[5].textContent.trim()) : 0;
        return { name: a.getAttribute('title') || a.textContent.trim(), href: a.href, size, peers: seed,
                 sizeBytes: Utils.parseBytes(size), source: 'Sukebei' };
      }).filter(Boolean);
    } catch (e) { return []; }
  },
  async _btsow(code) {
    try {
      const doc = await Apis.getDoc(`https://btsow.pics/search/${encodeURIComponent(code)}`);
      return [...doc.querySelectorAll('.row a[href^="/magnet/"], .data-list a[href^="magnet:"]')].slice(0,15).map(a => ({
        name: a.textContent.trim(), href: a.href.startsWith('magnet:')?a.href:'',
        size: '', peers: 0, sizeBytes: 0, source: 'BTSOW'
      })).filter(x => x.href);
    } catch (e) { return []; }
  },
  async _bt4g(code) {
    try {
      const doc = await Apis.getDoc(`https://bt4gprx.com/search?q=${encodeURIComponent(code)}`);
      return [...doc.querySelectorAll('.list-group-item a[href^="magnet:"]')].slice(0,15).map(a => {
        const sizeEl = a.parentElement.querySelector('.badge, .size');
        return { name: a.textContent.trim(), href: a.href,
                 size: sizeEl?sizeEl.textContent.trim():'', peers: 0,
                 sizeBytes: Utils.parseBytes(sizeEl?sizeEl.textContent:''), source: 'BT4G' };
      });
    } catch (e) { return []; }
  },
  // 渲染磁力 HTML
  renderHTML(list, code) {
    if (!list.length) return `<div class="javu-loading">${C.TXT.notFound}</div>`;
    // 去重按 hash/name 前缀
    const seen = new Set(); const unique = [];
    list.forEach(m => {
      const hm = String(m.href || '').match(/btih:([a-fA-F0-9]{40})/i);
      const key = hm ? hm[1].toLowerCase() : String(m.name || '').slice(0, 30).toLowerCase();
      if (seen.has(key)) return; seen.add(key); unique.push(m);
    });
    unique.sort((a,b) => (b.peers - a.peers) || (b.sizeBytes - a.sizeBytes));
    return unique.map(m => `
      <div class="javu-mag-item">
        <a href="javascript:;" data-copy="${Utils.escapeHTML(m.href)}">🧲 ${Utils.escapeHTML(m.name)}</a>
        <div class="meta">
          ${m.size?Utils.escapeHTML(m.size)+' · ':''}
          ${m.peers?m.peers+' peers · ':''}
          ${Utils.escapeHTML(m.source)}
          <button class="javu-btn" data-copy="${Utils.escapeHTML(m.href)}" style="float:right;padding:0 6px;">复制</button>
        </div>
      </div>`).join('');
  },
  // 列表/详情页点击弹出
  async popout(anchor, code) {
    const cached = Store.getMagCache(code);
    const pop = UI.popover(anchor, `<div class="javu-loading">${C.TXT.loading}</div>`);
    try {
      let list = cached ? cached.slice() : [];
      if (!list.length && (C.HOST_JAVDB.test(location.host) || C.HOST_JAVBUS.test(location.host))) {
        // 先进详情页拿站内磁力
        try {
          const href = Core.getDetailUrl(code);
          if (href) {
            const doc = await Apis.getDoc(href);
            list = Magnet.parseFromDOM(doc);
          }
        } catch (e) {}
      }
      const conf = Store.getConf();
      const ext = await Magnet.fetchExternal(code, conf.magnetSites);
      list = list.concat(ext);
      Store.setMagCache(code, list);
      pop.innerHTML = Magnet.renderHTML(list, code);
      Utils.addCopy('[data-copy]', pop);
    } catch (e) {
      pop.innerHTML = `<div class="javu-loading">${C.TXT.notFound}</div>`;
    }
  },
};

// ---------------------------------------------------------------
// Video：外站视频检测（9 站统一）
// ---------------------------------------------------------------
const Video = {
  SITES: {
    Jable:    { url: c => `https://jable.tv/videos/${c.toLowerCase()}/` },
    MissAV:   { url: c => `https://missav.live/${c.toLowerCase()}` },
    '123AV':  { url: c => `https://123av.com/cn/search?keyword=${c}` },
    Supjav:   { url: c => `https://supjav.com/zh/?s=${c}` },
    JavGuru:  { url: c => `https://jav.guru/?s=${c}` },
    JavGG:    { url: c => `https://javgg.net/?s=${c}` },
    JavFree:  { url: c => `https://javfree.me/search/${c}` },
    JavStore: { url: c => `https://javstore.net/search?q=${c}` },
    BlogJav:  { url: c => `https://blogjav.net/?s=${c}` },
  },
  async detect(code, enabledSites) {
    const limiter = Utils.createLimiter(4);
    const tasks = Object.entries(this.SITES)
      .filter(([name]) => enabledSites.includes(name))
      .map(([name, s]) => limiter(async () => {
        try {
          const url = s.url(code);
          const res = await Apis.request({ url, method: 'HEAD' });
          if (res.status === 200) return { name, url };
          // 回退 GET 检测（部分站点不支持 HEAD）
          if (res.status === 405 || res.status === 403) {
            const g = await Apis.request({ url, method: 'GET', headers: { Range: 'bytes=0-0' } });
            if (g.status < 400) return { name, url };
          }
          return null;
        } catch (e) { return null; }
      }));
    const rs = await Promise.allSettled(tasks);
    return rs.filter(r => r.status === 'fulfilled' && r.value).map(r => r.value);
  },
  renderHTML(list) {
    if (!list.length) return `<div class="javu-loading">${C.TXT.notFound}</div>`;
    return `<div style="display:flex;flex-wrap:wrap;gap:4px;padding:6px;">` +
      list.map(s => `<a class="javu-btn" href="${Utils.escapeHTML(s.url)}" target="_blank" rel="noopener">▶ ${Utils.escapeHTML(s.name)}</a>`).join('') +
      `</div>`;
  },
  async popout(anchor, code) {
    const pop = UI.popover(anchor, `<div class="javu-loading">${C.TXT.loading}</div>`, { width: 420 });
    const conf = Store.getConf();
    try {
      const list = await this.detect(code, conf.videoSites);
      pop.innerHTML = this.renderHTML(list);
    } catch (e) { pop.innerHTML = `<div class="javu-loading">${C.TXT.notFound}</div>`; }
  },
};

// ---------------------------------------------------------------
// Preview：悬停预览大图（JavdbEnhanced 风格）
// ---------------------------------------------------------------
const Preview = {
  _modal: null,
  _imgs: [],
  _cur: 0,
  addButton(card, detailHref) {
    if (!detailHref) return;
    if (card.querySelector('.javu-preview-btn')) return;
    const btn = document.createElement('span');
    btn.className = 'javu-preview-btn';
    btn.textContent = '🔍';
    btn.title = C.TXT.preview;
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      await this.open(detailHref);
    });
    card.appendChild(btn);
  },
  async open(detailHref) {
    UI.toast(C.TXT.loading);
    try {
      const cache = Store.sGet('JAVU_PREVIEW_' + detailHref);
      let imgs = cache;
      if (!imgs) {
        const doc = await Apis.getDoc(detailHref);
        imgs = [];
        // JavDB preview-thumbs
        doc.querySelectorAll('.preview-thumbs img, .preview-images img, .video-preview img, .tile-images img').forEach(i => {
          let src = i.getAttribute('data-src') || i.getAttribute('src') || '';
          // pixhost 缩略图转大图
          src = src.replace(/t(\d+)\.pixhost\.to\/thumbs\//, 'img$1.pixhost.to/images/');
          if (src) imgs.push(src);
        });
        // JavBus: a[data-fancybox]
        doc.querySelectorAll('a[data-fancybox="gallery"], .sample-box img, .screencap img').forEach(i => {
          let src = i.getAttribute('href') || i.getAttribute('src') || '';
          if (src) imgs.push(src);
        });
        imgs = [...new Set(imgs)];
        if (imgs.length) Store.sSet('JAVU_PREVIEW_' + detailHref, imgs);
      }
      if (!imgs.length) { UI.warn('未找到预览图'); return; }
      this._imgs = imgs; this._cur = 0;
      this._show();
    } catch (e) { UI.error('预览加载失败'); }
  },
  _show() {
    this._close();
    const m = document.createElement('div');
    m.className = 'javu-preview-modal';
    m.innerHTML = `
      <img src="${Utils.escapeHTML(this._imgs[this._cur])}">
      <button class="pm-btn pm-prev">‹</button>
      <button class="pm-btn pm-next">›</button>
      <button class="pm-btn pm-close">×</button>
      <div class="pm-info">${this._cur+1} / ${this._imgs.length}</div>`;
    document.body.appendChild(m);
    this._modal = m;
    m.addEventListener('click', e => {
      if (e.target.classList.contains('pm-close') || e.target === m) this._close();
      else if (e.target.classList.contains('pm-prev')) this._nav(-1);
      else if (e.target.classList.contains('pm-next')) this._nav(1);
      else if (e.target.tagName === 'IMG') {
        // 点图片本身也下一张
        this._nav(1);
      }
    });
    const keyHandler = e => {
      if (!this._modal) { document.removeEventListener('keydown', keyHandler); return; }
      if (e.key === 'Escape') this._close();
      if (e.key === 'ArrowLeft') this._nav(-1);
      if (e.key === 'ArrowRight') this._nav(1);
    };
    document.addEventListener('keydown', keyHandler);
  },
  _nav(d) {
    this._cur = (this._cur + d + this._imgs.length) % this._imgs.length;
    const img = this._modal.querySelector('img');
    img.src = this._imgs[this._cur];
    this._modal.querySelector('.pm-info').textContent = `${this._cur+1} / ${this._imgs.length}`;
  },
  _close() {
    if (this._modal) { this._modal.remove(); this._modal = null; }
  },
};

// ---------------------------------------------------------------
// Drive115：115 离线（多级动态目录）
// ---------------------------------------------------------------
const Drive115 = {
  CID: 'UV2BOX',  // 云下载根 cid（可被动态目录替换）
  user: null,
  // 解析目录模板
  async resolveDir(template, meta) {
    if (!template) return this.CID;
    if (/^\d+$/.test(template.trim())) return template.trim();
    // 多级分段
    const parts = template.split('/').filter(Boolean);
    let parentCid = this.CID;
    for (const part of parts) {
      const resolved = await this._resolvePart(part, meta, parentCid);
      if (resolved == null) return this.CID;
      parentCid = resolved;
    }
    return parentCid;
  },
  async _resolvePart(part, meta, parentCid) {
    // 替换 ${#xxx}
    const name = part.replace(/\$\{#(\w+)\}/g, (_, k) => {
      const v = meta[k] || '';
      return typeof v === 'string' ? v : (Array.isArray(v) ? v[0] : '');
    }).trim();
    if (!name) return null;
    // 纯数字直接 cid
    if (/^\d+$/.test(name)) return name;
    return this._driveCidSingle(name, parentCid);
  },
  async _driveCidSingle(name, parentCid) {
    try {
      const res = await Apis.getJSON(`https://webapi.115.com/files?aid=1&cid=${parentCid}&o=user_ptime&asc=0&offset=0&limit=100&show_dir=1`);
      if (res && res.state) {
        const arr = res.data || [];
        // 优先目录
        const dir = arr.find(f => f.n === name && f.isdir === 1);
        if (dir) return dir.cid || dir.fid;
        const file = arr.find(f => f.n === name);
        if (file && file.isdir === 1) return file.cid || file.fid;
        // 不存在则创建
        const cr = await Apis.post('https://webapi.115.com/files/add', { pid: parentCid, cname: name });
        if (cr && cr.state) return cr.cid;
      }
    } catch (e) {}
    return null;
  },
  async getUser() {
    if (this.user) return this.user;
    try {
      const res = await Apis.getJSON('https://webapi.115.com/offline?ct=offline&ac=space');
      if (res && res.state && res.user_id) { this.user = res.user_id; return this.user; }
    } catch (e) {}
    return null;
  },
  async offlineCode(code, anchor) {
    if (Store.getConf().enable115 === false) return;
    const uid = await this.getUser();
    if (!uid) { UI.error(C.TXT.needLogin); return; }
    // 找一个可用的磁力链接
    let magnet = null;
    const cached = Store.getMagCache(code);
    if (cached && cached.length) magnet = cached[0].href;
    if (!magnet) {
      UI.info('正在获取磁力链接…');
      try {
        const href = Core.getDetailUrl(code);
        if (href) {
          const doc = await Apis.getDoc(href);
          const list = Magnet.parseFromDOM(doc);
          if (list.length) magnet = list[0].href;
        }
      } catch (e) {}
    }
    if (!magnet) { UI.error('没有可用磁力'); return; }
    // 解析目录
    const meta = await Core.getMetaByCode(code);
    const conf = Store.getConf();
    const cid = await this.resolveDir(conf.d115Dir, meta);
    // 取 sign/time（统一使用 webapi 域名，且与 getSpace 同接口）
    try {
      const signRes = await Apis.getJSON('https://webapi.115.com/offline?ct=offline&ac=space');
      if (!signRes || !signRes.sign) throw new Error('获取签名失败（可能未登录 115）');
      const sign = signRes.sign, time = signRes.time;
      const body = 'url=' + encodeURIComponent(magnet) + '&wp_path_id=' + encodeURIComponent(cid)
                 + '&sign=' + encodeURIComponent(sign) + '&time=' + encodeURIComponent(time)
                 + '&uid=' + encodeURIComponent(uid);
      const res = await Apis.post('https://webapi.115.com/lixian/?ct=lixian&ac=add_task_urls', body, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      if (res && (res.state === 1 || res.errcode === 0)) UI.success(C.TXT.offlineOK);
      else UI.error((res && (res.error_msg || res.msg)) || '离线失败');
    } catch (e) { UI.error('离线失败: ' + e.message); }
  },
  // 详情页当前番号直接离线
  async offlineCurrent() {
    const info = Core.getCurrentPageInfo();
    if (info.code) return this.offlineCode(info.code);
  },
};

// ---------------------------------------------------------------
// Pager：瀑布流 + 突破60页（日期分段）
// ---------------------------------------------------------------
const Pager = {
  state: { buf: [], page: 1, targetPage: 1, baseUrl: '', maxPage: 60, anchorPage: null, segStart: null, loading: false, done: false },
  init() {
    const conf = Store.getConf();
    if (!conf.enablePager) return;
    if (!Core.isListPage()) return;
    this.reset();
    // 判断 maxPage（c11 有码为 30）
    this.state.maxPage = location.href.includes('/c11') ? 30 : 60;
    this._bindScroll();
    // 先把当前页第一页内容放进 buffer
    this._initFromDOM();
  },
  reset() {
    this.state = { buf: [], page: 1, targetPage: 1, baseUrl: location.pathname + location.search, maxPage: 60, anchorPage: null, segStart: null, loading: false, done: false };
  },
  _initFromDOM() {
    const cards = this._cards();
    this.state.buf = cards ? cards.toArray().map(c => c.outerHTML) : [];
  },
  _cards() { const $ = Core.jq(); return $ ? $('.movie-list .item, .box-item, .item') : null; },
  _listRoot() { return document.querySelector('.movie-list, .container .movies, .waterfall, #waterfall'); },
  _bindScroll() {
    const onScroll = Utils.throttle(() => {
      if (this.state.loading || this.state.done) return;
      const scrollBottom = window.scrollY + innerHeight;
      const docBottom = document.documentElement.scrollHeight - 400;
      if (scrollBottom >= docBottom) this.next();
    }, 300);
    window.addEventListener('scroll', onScroll);
  },
  async next() {
    this.state.loading = true;
    try {
      this.state.page++;
      const mp = this.state.maxPage;
      if (this.state.page <= mp) {
        // 常规翻页
        const html = await this._fetchPage(this.state.page);
        if (html) {
          this._appendHTML(html);
          return;
        }
      } else {
        // 突破60页：进入日期分段
        if (!this.state.anchorPage) {
          await this._initAnchor();
        }
        if (this.state.segStart == null) { this.state.done = true; return; }
        // 在 buffer 里取一段
        while (this.state.buf.length < this.state.page * 40 && !this.state.done) {
          const ok = await this._fetchSeg();
          if (!ok) { this.state.done = true; break; }
        }
        const slice = this.state.buf.slice((this.state.page-1)*40, this.state.page*40);
        if (slice.length) {
          const html = slice.join('');
          this._appendHTMLString(html);
          return;
        } else { this.state.done = true; }
      }
    } finally { this.state.loading = false; }
  },
  async _fetchPage(p) {
    try {
      const url = new URL(this.state.baseUrl, location.origin);
      url.searchParams.set('page', p);
      const doc = await Apis.getDoc(url.toString());
      const items = doc.querySelectorAll('.movie-list .item, .box-item, .item');
      if (!items.length) return null;
      return [...items].map(i => i.outerHTML).join('');
    } catch (e) { return null; }
  },
  async _initAnchor() {
    // 取第 maxPage 页，取最后一张卡片的日期作为断点
    const url = new URL(this.state.baseUrl, location.origin);
    url.searchParams.set('page', this.state.maxPage);
    try {
      const doc = await Apis.getDoc(url.toString());
      const items = doc.querySelectorAll('.movie-list .item, .box-item, .item');
      const last = items[items.length-1];
      if (!last) return;
      const dateEl = last.querySelector('.meta .date, .date, time');
      const dateStr = dateEl ? (dateEl.textContent || '').trim() : '';
      let anchor;
      try { anchor = new Date(dateStr); } catch (e) {}
      if (!anchor || isNaN(anchor)) anchor = new Date();
      this.state.anchorPage = anchor;
      this.state.segStart = new Date(anchor.getTime() - 86400000);
      // 把最后一页的卡片也补进 buffer
      const all = [...items].map(i => i.outerHTML);
      this.state.buf = this.state.buf.concat(all);
    } catch (e) {}
  },
  async _fetchSeg() {
    if (!this.state.segStart) return false;
    const end = this.state.segStart;
    const start = new Date(end.getTime() - 60 * 86400000);
    const fmt = d => d.toISOString().slice(0,10);
    let segCards = [];
    for (let p = 1; p <= this.state.maxPage; p++) {
      const url = new URL(this.state.baseUrl, location.origin);
      url.searchParams.set('page', p);
      url.searchParams.set('date_from', fmt(start));
      url.searchParams.set('date_to',   fmt(end));
      try {
        const doc = await Apis.getDoc(url.toString());
        const items = doc.querySelectorAll('.movie-list .item, .box-item, .item');
        if (!items.length) break;
        items.forEach(i => segCards.push(i.outerHTML));
        // 不足一页说明到底
        if (items.length < 40) break;
      } catch (e) { break; }
    }
    this.state.segStart = start;
    // 去重（根据链接 href）
    const seenHrefs = new Set();
    const root = this._listRoot();
    if (root) root.querySelectorAll('a').forEach(a => { if (a.href) seenHrefs.add(a.href); });
    const newOnes = segCards.filter(html => {
      const m = html.match(/href="([^"]+)"/);
      if (!m) return true;
      if (seenHrefs.has(m[1])) return false;
      seenHrefs.add(m[1]); return true;
    });
    this.state.buf = this.state.buf.concat(newOnes);
    // 日期窗口收敛：如果这个窗口没拿到足够，下次缩为 30/14/7 天
    if (newOnes.length < 40 && end.getTime() - start.getTime() > 7*86400000) {
      this.state.segStart = new Date(end.getTime() - (end.getTime() - start.getTime())/2);
    }
    // 最早一年前停止
    if (start < new Date(Date.now() - 365*86400000)) return false;
    return newOnes.length > 0;
  },
  _appendHTML(html) {
    const root = this._listRoot(); if (!root) return;
    const temp = document.createElement('div');
    temp.innerHTML = html;
    [...temp.children].forEach(el => { root.appendChild(el); });
    const $ = Core.jq();
    if ($) Core.processCards($(temp.children));
  },
  _appendHTMLString(html) { this._appendHTML(html); },
};

// ---------------------------------------------------------------
// Extras：JHS 特色功能（Top250/FC2/字幕/以图搜图/翻译/快捷键/黑名单/新作品）
// ---------------------------------------------------------------
const Extras = {
  init() {
    if (!Store.getConf().enableExtras) return;
    this._bindHotkeys();
    this._subtitleSearch();
    this._imageSearch();
  },
  _bindHotkeys() {
    document.addEventListener('keydown', e => {
      // 输入框内不触发
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape') { UI.closePopover(); Preview._close(); }
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) { e.preventDefault(); UI.openSettings(); }
      if (e.key === 't' || e.key === 'T') window.scrollTo({ top:0, behavior:'smooth' });
      if (e.key === 'b' || e.key === 'B') window.scrollTo({ top: document.body.scrollHeight, behavior:'smooth' });
    });
  },
  _subtitleSearch() {
    // 字幕搜索按钮在详情页由 Detail 模块注入
  },
  _imageSearch() {
    // 以图搜图按钮在详情页由 Detail 模块注入
  },
  searchSubtitle(code) {
    Utils.openTab(`https://www.subtitlecat.com/index.php?search=${code}`);
  },
  searchByImage(coverUrl) {
    if (!coverUrl) return;
    Utils.openTab(`https://www.google.com/searchbyimage?image_url=${encodeURIComponent(coverUrl)}&safe=off`);
  },
  // JavdbEnhanced 的"评论/相关清单/新作品提醒"等留接口，未来扩展
};

// ---------------------------------------------------------------
// JavDB 站点适配
// ---------------------------------------------------------------
const JavDB = {
  is() { return C.HOST_JAVDB.test(location.host); },
  isDetail() { return /^\/v\//.test(location.pathname); },
  isList() {
    const p = location.pathname;
    if (this.isDetail()) return false;
    return p === '/' || p.startsWith('/videos') || p.startsWith('/tags') || p.startsWith('/actors')
        || p.startsWith('/series') || p.startsWith('/studios') || p.startsWith('/makers')
        || p.startsWith('/search') || p.startsWith('/c') || /^\/[a-z]+\//.test(p);
  },
  getCodeFromCard(card) {
    // JavDB 卡片番号在标题里，优先精确标题，再兜底整卡文本
    const title = card.querySelector('.video-title, .title')?.textContent || '';
    let code = Utils.parseCode(title);
    if (code) return code;
    return Utils.parseCode(card.textContent || '');
  },
  getDetailHrefFromCard(card) {
    const a = card.querySelector('a[href*="/v/"]'); if (!a) return null;
    return new URL(a.getAttribute('href'), location.origin).toString();
  },
  getCodeFromDetail() {
    const title = document.querySelector('h2.title, .video-title')?.textContent || document.title;
    return Utils.parseCode(title);
  },
  getDetailUrlByCode(code) {
    // 无法直接构造，走搜索
    return `${location.origin}/search?f=all&q=${code}`;
  },
  async getMeta(code) {
    const meta = { star: [], series: '', studio: '' };
    try {
      const doc = await Apis.getDoc(this.getDetailUrlByCode(code));
      // 从搜索结果第一个匹配项取详情链接
      const first = [...doc.querySelectorAll('.movie-list .item a, .item a')]
        .find(a => Utils.isStrictMatch(a.textContent, code));
      let detailDoc = doc;
      if (first) {
        const durl = new URL(first.getAttribute('href'), location.origin).toString();
        detailDoc = await Apis.getDoc(durl);
      }
      // 解析信息
      detailDoc.querySelectorAll('.panel-block, .movie-panel-info .panel-block').forEach(p => {
        const k = (p.querySelector('strong')?.textContent || '').trim();
        const v = p.querySelector('.value')?.textContent || '';
        if (/演員|演员|Actor/.test(k)) {
          meta.star = [...p.querySelectorAll('.value a')].map(a => a.textContent.trim()).filter(Boolean);
        }
        if (/系列|Series/.test(k)) meta.series = v.trim();
        if (/片商|發行|Studio|Maker/.test(k)) meta.studio = v.trim();
      });
    } catch (e) {}
    return meta;
  },
};

// ---------------------------------------------------------------
// JavBus 站点适配
// ---------------------------------------------------------------
const JavBus = {
  is() { return C.HOST_JAVBUS.test(location.host); },
  isDetail() { return /^\/(uncensored\/)?[a-z0-9]+[-_a-z0-9]*(\.html)?(\/)?$/i.test(location.pathname)
              && !/\/(genre|actress|studio|label|series|page|search|uncensored|censored)($|\/)/.test(location.pathname); },
  isList() {
    if (this.isDetail()) return false;
    return true; // 除详情页外的所有页都视为列表
  },
  getCodeFromCard(card) {
    // JavBus 番号通常在封面图 title 或 .photo-info 的 span 里，a[title] 不作为首选
    const img  = card.querySelector('.photo-frame img, a.movie-box img, img');
    const span = card.querySelector('.photo-info span');
    const a    = card.querySelector('a.movie-box, a');
    const cands = [
      img  && img.getAttribute('title'),
      span && span.textContent,
      a    && a.getAttribute('title'),
      a    && a.textContent,
      card.textContent,
    ];
    for (const t of cands) {
      const c = Utils.parseCode(t);
      if (c) return c;
    }
    return null;
  },
  getDetailHrefFromCard(card) {
    const a = card.querySelector('a.movie-box, a[href*=".html"]'); if (!a) return null;
    return new URL(a.getAttribute('href'), location.origin).toString();
  },
  getCodeFromDetail() {
    // 优先红色番号
    const redEl = document.querySelector('span[style*="CC0000"], span[style*="cc0000"], .header-title span');
    if (redEl) {
      const c = Utils.parseCode(redEl.textContent); if (c) return c;
    }
    const title = document.querySelector('h3')?.textContent || document.title;
    return Utils.parseCode(title);
  },
  getDetailUrlByCode(code) {
    return `${location.origin}/${code}`;
  },
  async getMeta(code) {
    const meta = { star: [], series: '', studio: '' };
    try {
      const doc = await Apis.getDoc(this.getDetailUrlByCode(code));
      doc.querySelectorAll('.info p').forEach(p => {
        const txt = p.textContent;
        if (/演員|演员|Actor/.test(txt)) {
          meta.star = [...p.querySelectorAll('a')].map(a => a.textContent.trim()).filter(Boolean);
        }
        if (/系列|Series/.test(txt)) {
          meta.series = (p.querySelector('a')?.textContent || '').trim();
        }
        if (/發行|发行|Studio|Maker|製作/.test(txt)) {
          meta.studio = (p.querySelector('a')?.textContent || '').trim();
        }
      });
    } catch (e) {}
    return meta;
  },
};

// ---------------------------------------------------------------
// Core：总调度
// ---------------------------------------------------------------
const Core = {
  isJavDB: false, isJavBus: false,
  site: null,  // JavDB 或 JavBus
  init() {
    this.isJavDB = JavDB.is();
    this.isJavBus = JavBus.is();
    if (!this.isJavDB && !this.isJavBus) return;
    this.site = this.isJavDB ? JavDB : JavBus;
    UI.injectCSS();
    UI.injectFab();
    UI.registerMenu();
    Extras.init();
    this._start();
  },
  _start() {
    const run = () => {
      if (this.site.isDetail && this.site.isDetail()) this.processDetail();
      else if (this.site.isList && this.site.isList())  this.processList();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
    // 监听翻页/导航（JavDB 是 SPA）
    const urlChanged = () => {
      UI.closePopover();
      setTimeout(run, 500);
    };
    let lastUrl = location.href;
    setInterval(() => { if (location.href !== lastUrl) { lastUrl = location.href; urlChanged(); } }, 600);
  },
  isListPage() { return this.site && this.site.isList && this.site.isList(); },
  isDetailPage() { return this.site && this.site.isDetail && this.site.isDetail(); },
  // 统一 jQuery 取用（优先脚本作用域 @require 的 jQuery，回退页面 jQuery），不再直接依赖页面 jQuery
  jq() {
    try { if (typeof jQuery === 'function') return jQuery; } catch (e) {}
    try { if (typeof $ === 'function') return $; } catch (e) {}
    const w = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    if (w && typeof w.jQuery === 'function') return w.jQuery;
    if (w && typeof w.$ === 'function') return w.$;
    return null;
  },
  // 列表容器元素（供排序条等挂载；必须是 Element，不能是 document）
  listRootEl() {
    return document.querySelector('.movie-list, #waterfall, .container .movies, .movies, .container');
  },
  // 从卡片提取番号
  codeFromCard(card) { return this.site.getCodeFromCard(card); },
  hrefFromCard(card) { return this.site.getDetailHrefFromCard(card); },
  getCurrentPageInfo() {
    if (this.isDetailPage()) {
      return { code: this.site.getCodeFromDetail(), href: location.href };
    }
    return { code: null };
  },
  getDetailUrl(code) {
    return this.site.getDetailUrlByCode(code);
  },
  async getMetaByCode(code) {
    return await this.site.getMeta(code);
  },
  // 处理所有卡片（列表页 + 瀑布流追加）
  processCards($cards) {
    const conf = Store.getConf();
    $cards.each((_, card) => {
      const code = this.codeFromCard(card); if (!code) return;
      const href = this.hrefFromCard(card);
      // 相对定位容器
      card.style.position = card.style.position || 'relative';
      // 热力图
      if (conf.enableHeatmap) {
        const score = Heatmap.extractScore(card);
        Heatmap.paintCard(card, score, conf);
      } else {
        card.classList.remove('javu-heat-low','javu-heat-mid','javu-heat-high','javu-hidden-low');
        card.querySelectorAll('.javu-badge').forEach(n=>n.remove());
      }
      // 状态标记
      if (conf.enableStatus) {
        Status.renderItemTags(card, code);
        Status.renderItemBar(card, code);
      } else {
        card.querySelectorAll('.javu-tag,.javu-item-bar').forEach(n=>n.remove());
      }
      // 预览按钮
      if (conf.enablePreview) Preview.addButton(card, href);
      else card.querySelectorAll('.javu-preview-btn').forEach(n=>n.remove());
    });
  },
  processList(retry = 0) {
    const conf = Store.getConf();
    const $ = this.jq();
    if (!$) return;
    const $cards = $('.movie-list .item, .box-item, .item');
    if (!$cards.length) {
      // 列表可能由前端异步渲染，有限次重试，避免无限轮询
      if (retry < 20) setTimeout(() => this.processList(retry + 1), 500);
      return;
    }
    this.processCards($cards);
    // 注入排序条
    if (conf.enableHeatmap) {
      Heatmap.injectSortbar(this.listRootEl(), sortBy => {
        Heatmap.sortCards($cards, sortBy, conf);
      });
      if (conf.sortBy !== 'default') Heatmap.sortCards($cards, conf.sortBy, conf);
    }
    // 瀑布流
    if (conf.enablePager) Pager.init();
    // 磁力表复制功能（通用）
    Utils.addCopy('a[data-copy]');
  },
  processDetail() {
    const conf = Store.getConf();
    const code = this.site.getCodeFromDetail();
    if (!code) return;
    const cover = document.querySelector('.column-video-cover img, .bigImage img, .cover-container img, .movie .screencap img');
    const coverUrl = cover?.src || cover?.getAttribute('data-src') || '';
    // 注入按钮条
    let bar = document.querySelector('.javu-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'javu-bar';
      // 选择插入点；锚点缺失时回退到 body 末尾
      const anchor = document.querySelector('.video-meta-panel, .movie-panel-info, .movie .info, h3, .first-block');
      if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(bar, anchor.nextSibling);
      else (document.body || document.documentElement).appendChild(bar);
    }
    bar.innerHTML = '';
    // 状态按钮
    if (conf.enableStatus) {
      const statusWrap = Status.renderDetailBar(bar, code);
      bar.appendChild(statusWrap);
    }
    // 磁力按钮
    if (conf.enableMagnet !== false) {
      const magBtn = document.createElement('button');
      magBtn.className = 'javu-btn x-btn'; magBtn.textContent = '🧲 ' + C.TXT.magnet;
      magBtn.addEventListener('click', () => Magnet.popout(magBtn, code));
      bar.appendChild(magBtn);
    }
    // 视频按钮
    if (conf.enableVideo !== false) {
      const vidBtn = document.createElement('button');
      vidBtn.className = 'javu-btn x-btn'; vidBtn.textContent = '▶ ' + C.TXT.video;
      vidBtn.addEventListener('click', () => Video.popout(vidBtn, code));
      bar.appendChild(vidBtn);
    }
    // 115 离线
    if (conf.enable115) {
      const offBtn = document.createElement('button');
      offBtn.className = 'javu-btn x-btn warning'; offBtn.textContent = '☁ ' + C.TXT.offline;
      offBtn.addEventListener('click', () => Drive115.offlineCode(code, offBtn));
      bar.appendChild(offBtn);
    }
    // 字幕
    const subBtn = document.createElement('button');
    subBtn.className = 'javu-btn x-btn'; subBtn.textContent = '💬 ' + C.TXT.subtitle;
    subBtn.addEventListener('click', () => Extras.searchSubtitle(code));
    bar.appendChild(subBtn);
    // 以图搜图
    if (coverUrl) {
      const imgBtn = document.createElement('button');
      imgBtn.className = 'javu-btn x-btn'; imgBtn.textContent = '🖼 ' + C.TXT.searchImg;
      imgBtn.addEventListener('click', () => Extras.searchByImage(coverUrl));
      bar.appendChild(imgBtn);
    }
    // 预览按钮（详情页预览整个画廊）
    if (conf.enablePreview) {
      const pvBtn = document.createElement('button');
      pvBtn.className = 'javu-btn x-btn'; pvBtn.textContent = '🔍 ' + C.TXT.preview;
      pvBtn.addEventListener('click', () => Preview.open(location.href));
      bar.appendChild(pvBtn);
    }
    // 绑定磁力表复制 & 115 "一键离线"按钮（若表格里已有的话）
    Utils.addCopy('#magnets a[href^="magnet:"], #magnet-table a[href^="magnet:"]');
    this._enhanceMagnetTable(code);
  },
  _enhanceMagnetTable(code) {
    // 给磁力表每行添加"115离线"小按钮
    const rows = document.querySelectorAll('#magnets tr, #magnets-content .item, #magnet-table tr');
    rows.forEach(tr => {
      if (tr.dataset.javuBound) return;
      tr.dataset.javuBound = '1';
      const a = tr.querySelector('a[href^="magnet:"]'); if (!a) return;
      const btn = document.createElement('button');
      btn.className = 'x-btn'; btn.textContent = '115'; btn.style.marginLeft = '6px';
      btn.addEventListener('click', async e => {
        e.preventDefault(); e.stopPropagation();
        const conf = Store.getConf(); if (!conf.enable115) return;
        try {
          const uid = await Drive115.getUser();
          if (!uid) { UI.error(C.TXT.needLogin); return; }
          const meta = await Core.getMetaByCode(code);
          const cid = await Drive115.resolveDir(conf.d115Dir, Object.assign({code}, meta));
          const sr = await Apis.getJSON('https://webapi.115.com/offline?ct=offline&ac=space');
          if (!sr || !sr.sign) throw new Error('获取签名失败');
          const body = 'url=' + encodeURIComponent(a.href) + '&wp_path_id=' + encodeURIComponent(cid)
                     + '&sign=' + encodeURIComponent(sr.sign) + '&time=' + encodeURIComponent(sr.time)
                     + '&uid=' + encodeURIComponent(uid);
          const res = await Apis.post('https://webapi.115.com/lixian/?ct=lixian&ac=add_task_urls', body, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
          });
          if (res && (res.state===1||res.errcode===0)) UI.success(C.TXT.offlineOK);
          else UI.error((res && (res.error_msg || res.msg)) || '离线失败');
        } catch (err) { UI.error('离线失败: ' + err.message); }
      });
      const cell = tr.querySelector('td, .name, .meta') || tr;
      cell.appendChild(btn);
    });
  },
};

// ---------------------------------------------------------------
// Verify：JavBus 验证码辅助（沿用 JavScript 原逻辑简化版）
// ---------------------------------------------------------------
const Verify = {
  init() {
    if (!JavBus.is()) return;
    if (!document.querySelector('.wait-prompt, .verify-form')) return;
    // 验证码辅助：尝试识别图片或提示用户
    UI.warn('JavBus 触发验证码，请手动完成验证');
  },
};

// ---------------------------------------------------------------
// 入口
// ---------------------------------------------------------------
function boot() {
  try {
    Core.init();
    Verify.init();
    Utils.addCopy('a[data-copy]');
  } catch (e) {
    console.error('[JAV Unified] 初始化失败', e);
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else setTimeout(boot, 300);

})();
