// ==UserScript==
// @name         JAV Unified - 一站式增强
// @name:en      JAV Unified Enhancer
// @namespace    http://tampermonkey.net/
// @version      1.0.1
// @description  整合 Javdb增强、JavScript一站式、JAV-JHS鉴黄师的全部功能：多站状态同步、磁力聚合、视频源聚合、悬停预览、115云下载、突破60页、瀑布流、统一面板
// @description:en  Unified enhancer for JavDB/JavBus: status sync, magnet aggregation, video sources, hover preview, 115 cloud download, beyond 60 pages, waterfall, unified panel
// @author       Refactored by AI
// @license      GPLv3
// @match        https://javdb.com/*
// @match        https://javdb007.com/*
// @match        https://javdb28.com/*
// @match        https://javdb99.com/*
// @match        https://javbus*/*
// @match        https://*javbus*/*
// @match        https://*javsee*/*
// @match        https://*seejav*/*
// @include      /^https?:\/\/javdb[\w-]*\.com\/.*$/
// @include      /^https?:\/\/[\w.-]*javbus[\w.-]*\..*$/
// @include      /^https?:\/\/[\w.-]*javsee[\w.-]*\..*$/
// @include      /^https?:\/\/[\w.-]*seejav[\w.-]*\..*$/
// @exclude      /^https?:\/\/[\w.-]*javbus[\w.-]*\..*\/forum\/*/
// @connect      *
// @require      https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js
// @require      https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.js
// @require      https://cdn.jsdelivr.net/npm/md5-js@1.0.5/md5.min.js
// @resource     css-toastify https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.css
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_registerMenuCommand
// @grant        GM_getResourceText
// @grant        GM_openInTab
// @grant        GM_setClipboard
// @grant        GM_addValueChangeListener
// @grant        unsafeWindow
// @run-at       document-start
// @icon         https://javdb.com/favicon-32x32.png
// ==/UserScript==

(function () {
'use strict';

/* ============================================================
 *  JAV Unified ——  一站式增强脚本
 *  ============================================================
 *  整合三大脚本核心能力，统一面板 / UI / 存储 / 网络层
 *  - JavdbEnhanced：热力图/排序/隐藏低分/预览大图/深色模式
 *  - JavScript   ：115云下载/网盘资源/磁力重构/悬停预览/字幕/以图搜图
 *  - JAV-JHS     ：收藏/屏蔽/已下载/瀑布流/突破60页/外站磁力/快捷键
 *  ============================================================ */

/* ---------- 全局安全引用 ---------- */
const _doc  = document;
const _win  = window;
const _loc  = location;

/* ---------- 常量 ---------- */
const SCRIPT_NAME   = 'JAV-Unified';
const SCRIPT_VER    = '1.0.0';
const STORE_KEY     = 'javu_settings_v1';
const CACHE_KEY     = 'javu_cache_v1';
const STATUS_KEY    = 'javu_status_v1';     // 已看/想看/收藏/已下载/屏蔽
const MAGNET_CACHE  = 'javu_magnet_v1';     // 详情页磁力缓存
const VOLUME_KEY    = 'javu_volume_v1';

const CODE_REGEX    = /(?:[A-Z][A-Z0-9]{2,10}|HEYDOUGA|FC2|PPI|N10|22SCOOPE|MYWIFE|C0930|TOKYOHOT|S2M|S2MBD|H0930|H4610|071MX|HAVD|HUNTB|JUKF|1PON|020GVG|021GVG|1000GIRI|082PPPE|100K|GESU|KAWD|ONSD|NISE|C0930|CWM|DSAM|MIMK|GENM|SDAB|MIDV|JUQ|MIDV-|PRED-|JUFE-|SONE-|START-|CAWD-|MIDE-|SSIS-|NSFS-|DLDSS-|ALDN-|MEYD-|DASS-|ADN-|JUY-|MIMK-|ROE-|NACR-|JUL-|MIAA-|PPPE-|DASS-|MEYD-|SSNI-|MIFD-|IPX-|ABP-|SHKD-|MIDE-|RKI-|ATID-|SSIS-|JUNY-|MIFD-|BF-|PPPD-|OBA-|NKKD-|NHDTB-|HBAD-|TPPN-|WANZ-|HZGD-|NDRA-|DOCP-|EKDV-|KBI-|GVG-|VEC-|JRZD-|SPRD-|NATR-|MCSR-|AQMB-|HOMA-|TPIN-|MSFH-|JUL-|JUFE-|ADN-|DVAJ-|FHD-|IPZ-|MIDE-|MXGS-|PGD-|STAR-|VENU-|XVSR-|ONEZ-|CESD-|NPS-|GANA-|LUXU-|YOZ-|FCP-|SIRO-|MGT-|ARA-|FCM-|JUX-|HEY-|DSAM-|MOND-|NSFS-|UMSO-|KTRA-|MRSS-|YAL-|NACR-|JUTA-|NKKD-|MADV-|MDBK-|NITR-|ZEX-|FSET-|CJOD-|BTH-|NHDTB-|DASD-|DOCP-|MDB-|HZGD-|APAA-|T28-|RCT-|SVDVD-|DVDMS-|DFDM-|NHDTB-|MISM-|DANDY-|MANE-|MAD-|MIMK-|AKA-|CLUB-|HUNT-|VRTM-|NTR-|JKZK-|MUKD-|RDT-|MDTM-|SDMM-|SW-|YMDD-|CRNX-|HKHS-|DOKS-|MCSR-|DASS-|ROE-|KIRE-|NACR-|MILK-|EKDV-|PMP-|HMN-|GVH-|MMPB-|MVSD-|BANK-|NGOD-|MASM-|CSCT-|KAM-|FTN-|FOCS-|HSOD-|MIAB-|DPS-|KSBJ-|DLPN-|HUNTB-|CJOD-|DASS-|MIDV-|JUQ-|CAWD-|SONE-|START-|DLDSS-|ALDN-|PRED-|JUFE-|MIDE-|ADN-|JUY-|ROE-|MIAA-|PPPE-|NSFS-|MEYD-|SSIS-|DASS-)[-]?\d{2,6}/i;

const SITE_TYPE = (() => {
  const h = _loc.hostname;
  const p = _loc.pathname;
  if (/javdb/i.test(h))                     return 'javdb';
  if (/(?:javbus|javsee|seejav)/i.test(h))  return 'javbus';
  return 'unknown';
})();

const PAGE_TYPE = (() => {
  const p = _loc.pathname;
  if (/^\/v\/[A-Za-z0-9]+/i.test(p))            return 'detail-javdb';
  if (/^\/(uncensored\/)?[A-Za-z0-9]+[-_][A-Za-z0-9]+(\.html)?(\/)?$/i.test(p))
                                                return 'detail-javbus';
  if (/^\/?(\?|$|(search|tags|actors?|series|studios|makers|labels|directors|producers|release|censored|uncensored|rankings|vl_searchbyid|vl_newrelease|vl_newentries|vl_mostwanted|vr|new|search)(\/|$|\?))/i.test(p) ||
      /\/([a-z]+|page\/\d+)(\?|$)/i.test(p))   return 'list';
  if (/^\/(users?\/|sign_in|signup|login|password|help|privacy|terms)/i.test(p))
                                                return 'system';
  return 'other';
})();

const IS_DETAIL = PAGE_TYPE.startsWith('detail-');
const IS_LIST   = PAGE_TYPE === 'list';
const IS_JAVDB  = SITE_TYPE === 'javdb';
const IS_JAVBUS = SITE_TYPE === 'javbus';

/* ============================================================
 *  工具层 Utils
 * ============================================================ */
const U = {
  escapeHTML(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },
  html(strings, ...vals) {
    let s = strings[0];
    for (let i = 0; i < vals.length; i++) {
      s += this.escapeHTML(vals[i]) + strings[i + 1];
    }
    return s;
  },
  el(tag, attrs = {}, html = '') {
    const e = _doc.createElement(tag);
    for (const k in attrs) {
      if (k === 'style' && typeof attrs[k] === 'object') {
        Object.assign(e.style, attrs[k]);
      } else if (k.startsWith('on') && typeof attrs[k] === 'function') {
        e.addEventListener(k.slice(2), attrs[k]);
      } else if (k === 'dataset' && typeof attrs[k] === 'object') {
        Object.assign(e.dataset, attrs[k]);
      } else if (attrs[k] !== false && attrs[k] != null) {
        e.setAttribute(k, attrs[k]);
      }
    }
    if (html) e.innerHTML = html;
    return e;
  },
  $: (sel, ctx = _doc) => ctx.querySelector(sel),
  $$: (sel, ctx = _doc) => Array.from(ctx.querySelectorAll(sel)),
  debounce(fn, wait = 300) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  },
  throttle(fn, wait = 200) {
    let last = 0;
    return function (...args) {
      const now = Date.now();
      if (now - last >= wait) { last = now; fn.apply(this, args); }
    };
  },
  parseCode(str) {
    if (!str) return '';
    const m = str.match(CODE_REGEX);
    return m ? m[0].toUpperCase().replace(/-\s*/g, '-') : '';
  },
  normalizeCode(code) {
    return (code || '').toString().toUpperCase().replace(/[^A-Z0-9]/g, '');
  },
  isCodeMatch(a, b) {
    return this.normalizeCode(a) === this.normalizeCode(b) && !!a;
  },
  parseBytes(str) {
    if (!str) return 0;
    const m = String(str).match(/([\d.]+)\s*(KB|MB|GB|TB)/i);
    if (!m) return 0;
    const n = parseFloat(m[1]);
    const u = m[2].toUpperCase();
    return Math.round(n * ({KB:1024, MB:1048576, GB:1073741824, TB:1099511627776}[u] || 1));
  },
  formatBytes(b) {
    if (!b) return '';
    if (b >= 1099511627776) return (b/1099511627776).toFixed(2)+'TB';
    if (b >= 1073741824)    return (b/1073741824).toFixed(2)+'GB';
    if (b >= 1048576)       return (b/1048576).toFixed(1)+'MB';
    return (b/1024).toFixed(0)+'KB';
  },
  parsePage(url) {
    const m = url.match(/[?&]page=(\d+)/);
    return m ? parseInt(m[1], 10) : 1;
  },
  buildUrl(base, page, extra = {}) {
    const u = new URL(base, _loc.origin);
    u.searchParams.set('page', page);
    for (const k in extra) u.searchParams.set(k, extra[k]);
    return u.pathname + u.search;
  },
  unique(arr, keyFn = x => x) {
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      const k = keyFn(item);
      if (!seen.has(k)) { seen.add(k); out.push(item); }
    }
    return out;
  },
  sleep(ms) { return new Promise(r => setTimeout(r, ms)); },
  copyText(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => this._fallbackCopy(text));
    } else {
      this._fallbackCopy(text);
    }
  },
  _fallbackCopy(text) {
    const ta = _doc.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px';
    _doc.body.appendChild(ta);
    ta.select();
    try { _doc.execCommand('copy'); } catch(e){}
    _doc.body.removeChild(ta);
  },
  clamp(n, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, n)); },
  t(key) { return I18N[key] || key; },
  log(...a) { console.log(`[${SCRIPT_NAME}]`, ...a); },
  err(...a) { console.error(`[${SCRIPT_NAME}]`, ...a); },
};

/* ============================================================
 *  存储层 Store（GM + sessionStorage 双通道）
 * ============================================================ */
const Store = {
  get settings() {
    if (!this._s) {
      try { this._s = JSON.parse(GM_getValue(STORE_KEY, '{}')) || {}; }
      catch(e) { this._s = {}; }
    }
    return this._s;
  },
  get(key, def) {
    const v = this.settings[key];
    return v === undefined ? def : v;
  },
  set(key, val) {
    this.settings[key] = val;
    GM_setValue(STORE_KEY, JSON.stringify(this.settings));
  },
  del(key) {
    delete this.settings[key];
    GM_setValue(STORE_KEY, JSON.stringify(this.settings));
  },
  /* 状态（每番号） */
  getStatus(code) {
    if (!code) return {};
    try {
      const all = JSON.parse(GM_getValue(STATUS_KEY, '{}')) || {};
      return all[U.normalizeCode(code)] || {};
    } catch(e) { return {}; }
  },
  setStatus(code, patch) {
    const key = U.normalizeCode(code);
    if (!key) return;
    const all = JSON.parse(GM_getValue(STATUS_KEY, '{}')) || {};
    all[key] = Object.assign(all[key] || {}, patch);
    GM_setValue(STATUS_KEY, JSON.stringify(all));
  },
  allStatus() {
    try { return JSON.parse(GM_getValue(STATUS_KEY, '{}')) || {}; }
    catch(e) { return {}; }
  },
  /* 缓存 */
  getCache(key) {
    try { return JSON.parse(sessionStorage.getItem(CACHE_KEY + '_' + key)) || null; }
    catch(e) { return null; }
  },
  setCache(key, val, ttl = 0) {
    try {
      const data = { v: val, t: Date.now(), exp: ttl ? Date.now() + ttl : 0 };
      sessionStorage.setItem(CACHE_KEY + '_' + key, JSON.stringify(data));
    } catch(e) {}
  },
  /* 磁力缓存 */
  getMagnet(code) {
    try {
      const c = JSON.parse(GM_getValue(MAGNET_CACHE, '{}')) || {};
      const item = c[U.normalizeCode(code)];
      if (item && (!item.exp || item.exp > Date.now())) return item.v;
      return null;
    } catch(e) { return null; }
  },
  setMagnet(code, val, ttl = 86400000) {
    try {
      const c = JSON.parse(GM_getValue(MAGNET_CACHE, '{}')) || {};
      c[U.normalizeCode(code)] = { v: val, exp: Date.now() + ttl };
      GM_setValue(MAGNET_CACHE, JSON.stringify(c));
    } catch(e) {}
  },
  /* 音量 */
  getVolume() {
    let v = parseFloat(localStorage.getItem(VOLUME_KEY));
    if (isNaN(v)) v = 0.2;
    return U.clamp(v);
  },
  setVolume(v) { localStorage.setItem(VOLUME_KEY, U.clamp(v)); },
};

/* ============================================================
 *  网络层 Net（基于 GM_xmlhttpRequest Promise 封装）
 * ============================================================ */
const Net = {
  request(opts) {
    return new Promise((resolve, reject) => {
      const o = Object.assign({
        method: 'GET',
        timeout: 15000,
        headers: { 'User-Agent': navigator.userAgent },
        responseType: 'text',
      }, opts);
      o.onload  = res => resolve(res);
      o.onerror = err => reject(err);
      o.ontimeout = () => reject(new Error('timeout'));
      GM_xmlhttpRequest(o);
    });
  },
  async get(url, opts = {}) {
    try {
      const r = await this.request(Object.assign({ url }, opts));
      if (r.status >= 400) throw new Error('HTTP ' + r.status);
      return r;
    } catch(e) {
      U.err('GET fail', url, e.message);
      throw e;
    }
  },
  async getDoc(url, opts = {}) {
    const r = await this.get(url, opts);
    const dp = new DOMParser();
    return dp.parseFromString(r.responseText, 'text/html');
  },
  async getJSON(url, opts = {}) {
    const r = await this.get(url, Object.assign({responseType:'json'}, opts));
    return typeof r.response === 'object' ? r.response : JSON.parse(r.responseText);
  },
  post(url, data, opts = {}) {
    const headers = opts.headers || {};
    let body = data;
    if (data && typeof data === 'object' && !(data instanceof FormData)) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/x-www-form-urlencoded';
      if (headers['Content-Type'].includes('json')) {
        body = JSON.stringify(data);
      } else {
        body = new URLSearchParams(data).toString();
      }
    }
    return this.request(Object.assign({ url, method:'POST', data: body, headers }, opts));
  },
};

/* ============================================================
 *  I18N（中文默认）
 * ============================================================ */
const I18N = {
  'app.name': 'JAV Unified',
  'btn.viewed': '已看',
  'btn.watched': '想看',
  'btn.fav': '收藏',
  'btn.dl': '已下载',
  'btn.block': '屏蔽',
  'btn.magnet': '磁力',
  'btn.video': '视频',
  'btn.preview': '预览',
  'btn.drive': '115离线',
  'btn.copy': '复制',
  'btn.searchSub': '字幕',
  'btn.imgSearch': '以图搜图',
  'btn.refresh': '刷新',
  'btn.settings': '设置',
  'btn.close': '关闭',
  'toast.copied': '已复制',
  'toast.addedToViewed': '已标记为已看',
  'toast.addedToWanted': '已加入想看',
  'toast.addedToFav': '已加入收藏',
  'toast.addedToDl': '已标记为已下载',
  'toast.blocked': '已屏蔽',
  'toast.removed': '已移除',
  'toast.loading': '加载中...',
  'toast.loadFail': '加载失败',
  'toast.driveOk': '已添加到离线',
  'toast.driveFail': '离线失败',
  'toast.noMagnet': '暂无磁力',
  'toast.noVideo': '暂无视频源',
  'sort.date': '按日期',
  'sort.size': '按大小',
  'sort.heat': '按热度',
  'panel.title': 'JAV Unified 设置',
  'panel.globalLauncher': '全局入口',
  'panel.preview': '预览设置',
  'panel.previewOnList': '列表页悬停预览',
  'panel.previewSource': '预览源顺序',
  'panel.magnet': '磁力设置',
  'panel.externalMagnet': '外站磁力聚合',
  'panel.hideLowScore': '隐藏低分',
  'panel.heatmap': '热力图高亮',
  'panel.darkMode': '深色模式适配',
  'panel.video': '视频设置',
  'panel.customSites': '自定义视频站',
  'panel.drive': '115离线目录',
  'panel.driveDir': '保存目录（支持 ${#star}/${#series}/${#studio}）',
  'panel.misc': '其他',
  'panel.waterfall': '瀑布流',
  'panel.beyond60': '突破 60 页',
  'panel.save': '保存',
  'panel.cancel': '取消',
  'panel.reset': '重置默认',
  'magnet.loading': '正在聚合磁力...',
  'magnet.external': '外站磁力',
  'magnet.local': '站内磁力',
  'video.loading': '正在查找视频源...',
};


/* ============================================================
 *  默认配置
 * ============================================================ */
const DEFAULT_SETTINGS = {
  /* 预览 */
  previewOnList: true,
  previewOnDetail: true,
  previewSourceOrder: ['javdb', 'javfree', 'javstore', 'blogjav', 'local'],
  previewAutoplay: false,
  previewVolume: 0.2,
  /* 磁力 */
  externalMagnet: true,
  magnetSources: ['sukebei', 'btsow', 'bt4g'],
  magnetSortBy: 'size',        // date/size
  /* 视频 */
  videoSites: ['jable', 'missav', 'supjav', 'javguru', 'javgg', '123av'],
  customVideoSites: [],
  /* 列表 */
  sortByDate: false,
  hideLowScore: false,
  lowScoreThreshold: 0,
  heatmap: true,
  highlightViewed: true,
  highlightFav: true,
  /* 翻页 */
  waterfall: false,
  beyond60: true,
  windowDays: 60,
  /* 云下载 */
  driveDir: '云下载',
  driveAutoMatch: true,
  /* UI */
  darkModeAuto: true,
  globalLauncher: true,
  buttonPosition: 'right',    // right/bottom
  /* 外站抓取 */
  imgCdn: 'auto',
  showReview: true,
};

/* ============================================================
 *  图标库（SVG，inline）
 * ============================================================ */
const ICONS = {
  eye:    '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5a5 5 0 110-10 5 5 0 010 10zm0-8a3 3 0 100 6 3 3 0 000-6z"/></svg>',
  heart:  '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  star:   '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  dl:     '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>',
  block:  '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8 0-1.85.64-3.55 1.69-4.9L16.9 18.31C15.55 19.36 13.85 20 12 20zm6.31-3.1L7.1 5.69C8.45 4.64 10.15 4 12 4c4.42 0 8 3.58 8 8 0 1.85-.64 3.55-1.69 4.9z"/></svg>',
  magnet: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 3v2c0 3.87 3.13 7 7 7s7-3.13 7-7V3h-2v2c0 2.76-2.24 5-5 5S9 7.76 9 6V3H7zm11 11.5c0 3.59-2.91 6.5-6.5 6.5S5 18.09 5 14.5v-3H3v3c0 4.69 3.81 8.5 8.5 8.5S20 19.19 20 14.5v-3h-2v3z"/></svg>',
  play:   '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pic:    '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>',
  cloud:  '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M19.35 10.04A7.49 7.49 0 0012 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 000 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>',
  copy:   '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>',
  refresh:'<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
  settings:'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94 0 .31.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>',
  close:  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  menu:   '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
  sort:   '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z"/></svg>',
};


/* ============================================================
 *  UI 层 - Toast
 * ============================================================ */
const Toast = {
  _init() {
    if (this._ready) return;
    this._ready = true;
    GM_addStyle(`
      .javu-toast{position:fixed;top:70px;right:20px;z-index:999999;padding:10px 16px;border-radius:6px;color:#fff;font-size:13px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.15);max-width:320px;word-break:break-word;opacity:0;transform:translateX(30px);transition:all .25s ease;}
      .javu-toast.show{opacity:1;transform:translateX(0);}
      .javu-toast.info{background:#4a90e2;}
      .javu-toast.success{background:#27ae60;}
      .javu-toast.warn{background:#f39c12;}
      .javu-toast.error{background:#e74c3c;}
      @media (prefers-color-scheme:dark){.javu-toast{box-shadow:0 4px 12px rgba(0,0,0,.4);}}
    `);
  },
  _show(msg, type = 'info', dur = 2500) {
    this._init();
    const el = U.el('div', {class:'javu-toast ' + type}, U.escapeHTML(msg));
    _doc.body.appendChild(el);
    requestAnimationFrame(()=> el.classList.add('show'));
    setTimeout(()=>{
      el.classList.remove('show');
      setTimeout(()=> el.remove(), 300);
    }, dur);
  },
  info: m => Toast._show(m, 'info'),
  ok:   m => Toast._show(m, 'success'),
  success: m => Toast._show(m, 'success'),
  warn: m => Toast._show(m, 'warn'),
  err:  m => Toast._show(m, 'error'),
  error:m => Toast._show(m, 'error'),
};

/* ============================================================
 *  UI 层 - Modal（遮罩弹层）
 * ============================================================ */
const Modal = {
  _current: null,
  open({title='', body='', footer='', width=600, onClose}) {
    this.close();
    const wrap = U.el('div', {class:'javu-modal-mask', onclick:e=>{
      if (e.target === wrap) this.close();
    }});
    const box = U.el('div', {class:'javu-modal-box', style:{width:width+'px', maxWidth:'92vw', maxHeight:'86vh'}});
    const hd = U.el('div', {class:'javu-modal-hd'});
    hd.appendChild(U.el('div', {class:'javu-modal-title'}, U.escapeHTML(title)));
    const xBtn = U.el('button', {class:'javu-modal-close', onclick:()=>this.close()}, ICONS.close);
    hd.appendChild(xBtn);
    box.appendChild(hd);
    const bd = U.el('div', {class:'javu-modal-bd'});
    if (typeof body === 'string') bd.innerHTML = body;
    else bd.appendChild(body);
    box.appendChild(bd);
    if (footer) {
      const ft = U.el('div', {class:'javu-modal-ft'});
      if (typeof footer === 'string') ft.innerHTML = footer;
      else ft.appendChild(footer);
      box.appendChild(ft);
    }
    wrap.appendChild(box);
    _doc.body.appendChild(wrap);
    this._current = {el: wrap, onClose};
    _doc.body.style.overflow = 'hidden';
    return {wrap, box, bd, hd, close:()=>this.close()};
  },
  close() {
    if (this._current) {
      const cb = this._current.onClose;
      this._current.el.remove();
      this._current = null;
      _doc.body.style.overflow = '';
      if (cb) cb();
    }
  },
  confirm(msg, onOk, opts={}) {
    const ft = _doc.createElement('div');
    ft.innerHTML = `<button class="javu-btn javu-btn-ghost">${U.t('btn.cancel')}</button>
      <button class="javu-btn javu-btn-danger">${opts.okText||'确定'}</button>`;
    const [cancel, ok] = ft.querySelectorAll('button');
    const m = this.open({title:opts.title||'提示', body:'<div style="padding:8px 0;color:var(--javu-text,#333);">'+U.escapeHTML(msg)+'</div>', footer:ft});
    cancel.onclick = ()=>this.close();
    ok.onclick = ()=>{ this.close(); onOk && onOk(); };
  },
};

/* ============================================================
 *  UI 层 - Popover（小浮层，磁力/视频按钮点击后弹出）
 * ============================================================ */
const Popover = {
  _current: null,
  show(anchor, content, opts={}) {
    this.hide();
    const pop = U.el('div', {class:'javu-pop'});
    if (opts.width) pop.style.width = opts.width + 'px';
    if (typeof content === 'string') pop.innerHTML = content;
    else pop.appendChild(content);
    _doc.body.appendChild(pop);
    const rect = anchor.getBoundingClientRect();
    pop.style.visibility = 'hidden';
    pop.style.display = 'block';
    requestAnimationFrame(()=>{
      const pw = pop.offsetWidth, ph = pop.offsetHeight;
      let top = rect.bottom + window.scrollY + 6;
      let left = rect.left + window.scrollX + rect.width/2 - pw/2;
      if (left + pw > window.innerWidth - 10) left = window.innerWidth - pw - 10;
      if (left < 10) left = 10;
      if (rect.bottom + ph + 10 > window.innerHeight && rect.top > ph+10) {
        top = rect.top + window.scrollY - ph - 6;
        pop.classList.add('javu-pop-up');
      }
      pop.style.top = top+'px';
      pop.style.left = left+'px';
      pop.style.visibility = 'visible';
      pop.classList.add('show');
    });
    this._current = {el: pop, anchor};
    const outside = e=>{
      if (!pop.contains(e.target) && !anchor.contains(e.target)) {
        this.hide();
        _doc.removeEventListener('mousedown', outside, true);
        window.removeEventListener('scroll', outside, true);
      }
    };
    setTimeout(()=>{
      _doc.addEventListener('mousedown', outside, true);
      window.addEventListener('scroll', U.debounce(outside, 100), true);
    }, 0);
    return pop;
  },
  hide() {
    if (this._current) {
      this._current.el.remove();
      this._current = null;
    }
  },
};

/* ============================================================
 *  UI 层 - FloatingMenu（右侧浮动按钮）
 * ============================================================ */
const FloatingMenu = {
  _mounted: false,
  mount() {
    if (this._mounted) return;
    this._mounted = true;
    const root = U.el('div', {class:'javu-fmenu', id:'javu-fmenu'});
    const items = [
      {key:'settings', icon:ICONS.settings, title:U.t('btn.settings'),
        onclick:()=> SettingsPanel.open()},
      {key:'sort',     icon:ICONS.sort,    title:U.t('sort.date'),
        onclick:()=> ListPage.cycleSort()},
      {key:'refresh',  icon:ICONS.refresh, title:U.t('btn.refresh'),
        onclick:()=> location.reload()},
      {key:'top',      icon:'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>', title:'回到顶部',
        onclick:()=> window.scrollTo({top:0, behavior:'smooth'})},
    ];
    items.forEach(it=>{
      const b = U.el('button', {class:'javu-fmenu-btn', title:it.title, dataset:{key:it.key}, onclick:it.onclick});
      b.innerHTML = it.icon;
      root.appendChild(b);
    });
    _doc.body.appendChild(root);
  },
  updateSortBtn(mode) {
    const btn = U.$('#javu-fmenu .javu-fmenu-btn[data-key="sort"]');
    if (btn) btn.title = mode==='date'?U.t('sort.date'):mode==='size'?U.t('sort.size'):U.t('sort.heat');
  },
};


/* ============================================================
 *  CSS 样式（含深色模式）
 * ============================================================ */
function injectCSS() {
  const css = `
:root{
  --javu-primary:#2f80ed;
  --javu-primary-dark:#1e6fd1;
  --javu-success:#27ae60;
  --javu-warn:#f39c12;
  --javu-danger:#e74c3c;
  --javu-viewed:#7f8c8d;
  --javu-wanted:#e67e22;
  --javu-fav:#e91e63;
  --javu-dl:#27ae60;
  --javu-block:#95a5a6;
  --javu-bg:#fff;
  --javu-text:#333;
  --javu-text-2:#555;
  --javu-muted:#888;
  --javu-border:#e0e0e0;
  --javu-sep:#f0f0f0;
  --javu-pop-bg:#fff;
  --javu-pop-shadow:0 6px 24px rgba(0,0,0,.12);
  --javu-btn-bg:#f5f5f5;
  --javu-btn-text:#333;
  --javu-hover-bg:rgba(47,128,237,.08);
  --javu-preview-bg:#1a1a1a;
  --javu-notice-bg:#fff8e1;
  --javu-notice-text:#8a6d00;
  --javu-notice-ok-bg:#e8f5e9;
  --javu-notice-ok-text:#2e7d32;
}
@media (prefers-color-scheme:dark){
:root, html[data-theme="dark"], html.dark-theme, html.dark, html.dark-mode, body.dark-theme, body.dark, body.dark-mode{
  --javu-bg:#1a1a1d;
  --javu-text:#e0e0e0;
  --javu-text-2:#c5c5c5;
  --javu-muted:#a5a5a5;
  --javu-border:#3a3a3f;
  --javu-sep:#2a2a2f;
  --javu-pop-bg:#232327;
  --javu-pop-shadow:0 6px 24px rgba(0,0,0,.5);
  --javu-btn-bg:#2e2e33;
  --javu-btn-text:#e0e0e0;
  --javu-hover-bg:rgba(47,128,237,.2);
  --javu-preview-bg:#0a0a0a;
  --javu-notice-bg:#4a3800;
  --javu-notice-text:#f0d070;
  --javu-notice-ok-bg:#1b3d20;
  --javu-notice-ok-text:#81c784;
}
}

/* 按钮基础 */
.javu-btn{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border:1px solid var(--javu-border);background:var(--javu-btn-bg);color:var(--javu-btn-text);border-radius:4px;font-size:12px;cursor:pointer;line-height:1.4;transition:all .15s ease;user-select:none;text-decoration:none;}
.javu-btn:hover{background:var(--javu-hover-bg);border-color:var(--javu-primary);color:var(--javu-primary);}
.javu-btn.active{background:var(--javu-primary);border-color:var(--javu-primary);color:#fff;}
.javu-btn.active.javu-btn-viewed{background:var(--javu-viewed);border-color:var(--javu-viewed);}
.javu-btn.active.javu-btn-wanted{background:var(--javu-wanted);border-color:var(--javu-wanted);}
.javu-btn.active.javu-btn-fav{background:var(--javu-fav);border-color:var(--javu-fav);}
.javu-btn.active.javu-btn-dl{background:var(--javu-dl);border-color:var(--javu-dl);}
.javu-btn.active.javu-btn-block{background:var(--javu-block);border-color:var(--javu-block);}
.javu-btn-primary{background:var(--javu-primary);border-color:var(--javu-primary);color:#fff;}
.javu-btn-primary:hover{background:var(--javu-primary-dark);color:#fff;}
.javu-btn-danger{background:var(--javu-danger);border-color:var(--javu-danger);color:#fff;}
.javu-btn-danger:hover{opacity:.85;color:#fff;}
.javu-btn-ghost{background:transparent;border:1px solid var(--javu-border);color:var(--javu-text);}
.javu-btn-ghost:hover{border-color:var(--javu-primary);color:var(--javu-primary);background:var(--javu-hover-bg);}
.javu-btn svg{flex-shrink:0;}

/* Modal */
.javu-modal-mask{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99998;display:flex;align-items:center;justify-content:center;animation:javu-fade .2s ease;}
@keyframes javu-fade{from{opacity:0}to{opacity:1}}
.javu-modal-box{background:var(--javu-pop-bg);color:var(--javu-text);border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.3);display:flex;flex-direction:column;overflow:hidden;animation:javu-pop .2s ease;}
@keyframes javu-pop{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}
.javu-modal-hd{padding:14px 18px;border-bottom:1px solid var(--javu-border);display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;}
.javu-modal-close{background:transparent;border:none;cursor:pointer;color:var(--javu-muted);padding:4px;border-radius:4px;display:flex;}
.javu-modal-close:hover{background:var(--javu-hover-bg);color:var(--javu-text);}
.javu-modal-bd{padding:16px 18px;overflow-y:auto;flex:1;}
.javu-modal-ft{padding:12px 18px;border-top:1px solid var(--javu-border);display:flex;gap:8px;justify-content:flex-end;}

/* Popover */
.javu-pop{position:absolute;z-index:99997;background:var(--javu-pop-bg);color:var(--javu-text);border-radius:8px;box-shadow:var(--javu-pop-shadow);border:1px solid var(--javu-border);min-width:280px;max-width:420px;max-height:480px;overflow-y:auto;font-size:13px;opacity:0;transform:translateY(-4px);transition:opacity .15s,transform .15s;}
.javu-pop.show{opacity:1;transform:translateY(0);}
.javu-pop-up{transform:translateY(4px);}
.javu-pop-up.show{transform:translateY(0);}
.javu-pop-hd{padding:8px 12px;border-bottom:1px solid var(--javu-border);font-weight:600;font-size:13px;display:flex;justify-content:space-between;align-items:center;}
.javu-pop-section{padding:8px 0;}
.javu-pop-section + .javu-pop-section{border-top:1px solid var(--javu-sep);}
.javu-pop-title{padding:4px 12px;font-size:11px;color:var(--javu-muted);text-transform:uppercase;letter-spacing:.5px;}
.javu-pop-item{display:flex;align-items:center;gap:8px;padding:7px 12px;cursor:pointer;text-decoration:none;color:var(--javu-text);transition:background .1s;}
.javu-pop-item:hover{background:var(--javu-hover-bg);}
.javu-pop-item .size{margin-left:auto;color:var(--javu-muted);font-size:12px;}
.javu-pop-item .tag{font-size:10px;padding:1px 6px;border-radius:3px;background:var(--javu-sep);color:var(--javu-muted);}
.javu-pop-item .tag.hd{background:#27ae60;color:#fff;}
.javu-pop-item .tag.uc{background:#e67e22;color:#fff;}
.javu-pop-empty{padding:20px;text-align:center;color:var(--javu-muted);}
.javu-pop-notice{margin:8px 12px;padding:8px 10px;border-radius:4px;background:var(--javu-notice-bg);color:var(--javu-notice-text);font-size:12px;}
.javu-pop-notice.ok{background:var(--javu-notice-ok-bg);color:var(--javu-notice-ok-text);}

/* 列表页卡片上的操作按钮条 */
.javu-item-bar{position:absolute;left:0;right:0;bottom:0;padding:4px 6px;display:flex;gap:3px;flex-wrap:wrap;background:linear-gradient(to top,rgba(0,0,0,.75),transparent);z-index:5;}
.javu-item-bar.top{top:0;bottom:auto;background:linear-gradient(to bottom,rgba(0,0,0,.75),transparent);}
.javu-item-bar .javu-btn{background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.2);color:#fff;padding:2px 5px;font-size:11px;}
.javu-item-bar .javu-btn:hover{background:rgba(255,255,255,.3);border-color:#fff;color:#fff;}
.javu-item-bar .javu-btn.active{background:var(--javu-primary);border-color:var(--javu-primary);color:#fff;}
.javu-item-bar .javu-btn.active.javu-btn-viewed{background:var(--javu-viewed);border-color:var(--javu-viewed);}
.javu-item-bar .javu-btn.active.javu-btn-wanted{background:var(--javu-wanted);border-color:var(--javu-wanted);}
.javu-item-bar .javu-btn.active.javu-btn-fav{background:var(--javu-fav);border-color:var(--javu-fav);}
.javu-item-bar .javu-btn.active.javu-btn-dl{background:var(--javu-dl);border-color:var(--javu-dl);}
.javu-item-bar .javu-btn.active.javu-btn-block{background:var(--javu-block);border-color:var(--javu-block);}
/* 卡片已屏蔽 */
.javu-blocked{opacity:.25;filter:grayscale(1);pointer-events:none;}
/* 热力图 */
.javu-heat-1{box-shadow:inset 0 0 0 2px rgba(255,255,0,.4);}
.javu-heat-2{box-shadow:inset 0 0 0 3px rgba(255,140,0,.5);}
.javu-heat-3{box-shadow:inset 0 0 0 4px rgba(255,0,0,.6);}
.javu-score-badge{position:absolute;top:4px;right:4px;background:rgba(0,0,0,.7);color:#fff;font-size:11px;padding:2px 6px;border-radius:3px;z-index:6;}
.javu-hidden-low{display:none !important;}

/* 详情页按钮组 */
.javu-detail-bar{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;padding:10px;background:var(--javu-sep);border-radius:6px;align-items:center;}
.javu-detail-bar .javu-label{font-size:13px;color:var(--javu-muted);margin-right:4px;}

/* 浮动菜单 */
.javu-fmenu{position:fixed;right:16px;bottom:80px;z-index:99990;display:flex;flex-direction:column;gap:6px;}
.javu-fmenu-btn{width:40px;height:40px;border-radius:50%;background:var(--javu-primary);color:#fff;border:none;cursor:pointer;box-shadow:0 3px 10px rgba(47,128,237,.4);display:flex;align-items:center;justify-content:center;transition:all .2s;}
.javu-fmenu-btn:hover{background:var(--javu-primary-dark);transform:scale(1.08);}

/* 预览浮层（大图/视频） */
.javu-preview{position:fixed;z-index:99995;background:#000;border-radius:4px;box-shadow:0 12px 40px rgba(0,0,0,.6);overflow:hidden;display:none;}
.javu-preview.show{display:block;}
.javu-preview img, .javu-preview video{display:block;max-width:540px;max-height:600px;}
.javu-preview-ctrl{position:absolute;top:6px;right:6px;display:flex;gap:4px;}
.javu-preview-ctrl button{background:rgba(0,0,0,.6);border:none;color:#fff;border-radius:4px;width:26px;height:26px;cursor:pointer;display:flex;align-items:center;justify-content:center;}
.javu-preview-ctrl button:hover{background:rgba(0,0,0,.85);}
.javu-preview-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#aaa;font-size:13px;background:#1a1a1a;}
.javu-preview-fail{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#888;font-size:12px;background:#2a2a2a;flex-direction:column;gap:8px;}

/* 全局启动按钮（JavdbEnhanced 风格） */
.javu-global-launcher{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:99991;display:flex;flex-direction:column;gap:2px;}
.javu-global-launcher button{background:rgba(47,128,237,.9);color:#fff;border:none;width:34px;height:34px;border-radius:0 6px 6px 0;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s;}
.javu-global-launcher button:hover{width:42px;background:var(--javu-primary);}

/* 设置面板 */
.javu-settings{display:flex;min-height:400px;}
.javu-settings-nav{width:160px;border-right:1px solid var(--javu-border);padding:8px 0;flex-shrink:0;}
.javu-settings-nav button{display:block;width:100%;text-align:left;padding:9px 14px;background:transparent;border:none;color:var(--javu-text-2);cursor:pointer;font-size:13px;border-left:3px solid transparent;}
.javu-settings-nav button:hover{background:var(--javu-hover-bg);}
.javu-settings-nav button.active{background:var(--javu-hover-bg);border-left-color:var(--javu-primary);color:var(--javu-primary);font-weight:500;}
.javu-settings-body{flex:1;padding:4px 18px;max-height:60vh;overflow-y:auto;}
.javu-settings-section{display:none;}
.javu-settings-section.active{display:block;}
.javu-setting-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--javu-sep);gap:12px;}
.javu-setting-row:last-child{border-bottom:none;}
.javu-setting-label{flex:1;font-size:13px;color:var(--javu-text);}
.javu-setting-desc{font-size:11px;color:var(--javu-muted);margin-top:3px;}
.javu-setting-ctrl{flex-shrink:0;}
.javu-setting-ctrl input[type="text"], .javu-setting-ctrl input[type="number"]{padding:6px 10px;border:1px solid var(--javu-border);border-radius:4px;background:var(--javu-bg);color:var(--javu-text);font-size:13px;width:200px;}
.javu-setting-ctrl input[type="checkbox"]{width:16px;height:16px;cursor:pointer;}
.javu-setting-ctrl select{padding:6px 8px;border:1px solid var(--javu-border);border-radius:4px;background:var(--javu-bg);color:var(--javu-text);font-size:13px;}
.javu-sites-list{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}
.javu-site-chip{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;background:var(--javu-sep);border-radius:12px;font-size:12px;color:var(--javu-text-2);}
.javu-site-chip button{background:none;border:none;color:var(--javu-muted);cursor:pointer;padding:0;font-size:14px;line-height:1;}
.javu-site-chip button:hover{color:var(--javu-danger);}
`;
  GM_addStyle(css);
  // Toastify 样式
  try {
    const tCss = GM_getResourceText('css-toastify');
    if (tCss) GM_addStyle(tCss);
  } catch(e){}
}


/* ============================================================
 *  设置面板
 * ============================================================ */
const SettingsPanel = {
  open() {
    this._tmp = {};                                                   // 修复：渲染各分区前必须先初始化，否则 _renderVideo 里 _tmp 赋值抛 TypeError
    const s = Object.assign({}, DEFAULT_SETTINGS, Store.settings);    // 修复：合并默认值，首次打开也能显示真实生效的配置
    const nav = _doc.createElement('div');
    nav.className = 'javu-settings-nav';
    const sections = [
      {id:'preview',  label:U.t('panel.preview')},
      {id:'magnet',   label:U.t('panel.magnet')},
      {id:'video',    label:U.t('panel.video')},
      {id:'list',     label:'列表页'},
      {id:'page',     label:'翻页'},
      {id:'drive',    label:U.t('panel.drive')},
      {id:'ui',       label:'外观'},
      {id:'misc',     label:U.t('panel.misc')},
    ];
    sections.forEach((sec, i)=>{
      const b = U.el('button', {class: i===0?'active':'', dataset:{sec:sec.id}, onclick:(e)=>this._switch(e.target, sec.id)}, sec.label);
      nav.appendChild(b);
    });

    const body = U.el('div', {class:'javu-settings-body'});
    body.appendChild(this._renderPreview(s));
    body.appendChild(this._renderMagnet(s));
    body.appendChild(this._renderVideo(s));
    body.appendChild(this._renderList(s));
    body.appendChild(this._renderPage(s));
    body.appendChild(this._renderDrive(s));
    body.appendChild(this._renderUI(s));
    body.appendChild(this._renderMisc(s));

    const root = U.el('div', {class:'javu-settings'});
    root.appendChild(nav);
    root.appendChild(body);

    const ft = _doc.createElement('div');
    ft.innerHTML = `
      <button class="javu-btn javu-btn-ghost" data-act="reset">${U.t('panel.reset')}</button>
      <button class="javu-btn javu-btn-ghost" data-act="cancel">${U.t('panel.cancel')}</button>
      <button class="javu-btn javu-btn-primary" data-act="save">${U.t('panel.save')}</button>`;

    const m = Modal.open({title:U.t('panel.title'), body:root, footer:ft, width:720});
    ft.querySelector('[data-act="cancel"]').onclick = ()=> Modal.close();
    ft.querySelector('[data-act="save"]').onclick   = ()=>{ this._save(m); Modal.close(); Toast.ok('设置已保存'); location.reload(); };
    ft.querySelector('[data-act="reset"]').onclick  = ()=>{ Modal.confirm('确定重置为默认设置？', ()=>{ GM_deleteValue(STORE_KEY); Modal.close(); Toast.ok('已重置'); location.reload(); }); };
  },
  _switch(btn, id) {
    btn.parentElement.querySelectorAll('button').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const body = btn.closest('.javu-settings').querySelector('.javu-settings-body');
    body.querySelectorAll('.javu-settings-section').forEach(sec=>{
      sec.classList.toggle('active', sec.dataset.id === id);
    });
  },
  _section(id, title, active=false) {
    const sec = U.el('div', {class:'javu-settings-section'+(active?' active':''), dataset:{id}});
    sec.appendChild(U.el('h3', {style:'margin:12px 0 8px;font-size:14px;color:var(--javu-text);'}, title));
    return sec;
  },
  _row(label, desc, ctrl) {
    const row = U.el('div', {class:'javu-setting-row'});
    const lab = U.el('div', {class:'javu-setting-label'});
    lab.appendChild(U.el('div', {}, label));
    if (desc) lab.appendChild(U.el('div', {class:'javu-setting-desc'}, desc));
    row.appendChild(lab);
    const c = U.el('div', {class:'javu-setting-ctrl'});
    c.appendChild(ctrl);
    row.appendChild(c);
    return row;
  },
  _checkbox(key, checked, label, desc) {
    const input = U.el('input', {type:'checkbox', id:'javu-cfg-'+key, checked:!!checked, dataset:{key}});
    input.addEventListener('change', e=>{ this._tmp[key] = e.target.checked; });
    const ctrlWrap = U.el('label', {for:'javu-cfg-'+key, style:'display:flex;align-items:center;cursor:pointer;'});
    ctrlWrap.appendChild(input);
    return this._row(label, desc, ctrlWrap);
  },
  _input(key, val, label, desc, type='text') {
    const input = U.el('input', {type, value:val, dataset:{key}, id:'javu-cfg-'+key});
    input.addEventListener('change', e=>{ this._tmp[key] = e.target.value; });
    return this._row(label, desc, input);
  },
  _select(key, val, opts, label, desc) {
    const sel = U.el('select', {dataset:{key}, id:'javu-cfg-'+key});
    opts.forEach(o=>{
      const op = U.el('option', {value:o.v}, o.l);
      if (o.v === val) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener('change', e=>{ this._tmp[key] = e.target.value; });
    return this._row(label, desc, sel);
  },
  _renderPreview(s) {
    const sec = this._section('preview', U.t('panel.preview'), true);
    sec.appendChild(this._checkbox('previewOnList',   s.previewOnList,   U.t('panel.previewOnList'), '鼠标悬停在列表卡片时弹出预览图/视频'));
    sec.appendChild(this._checkbox('previewOnDetail', s.previewOnDetail, '详情页预览', '详情页封面悬停时弹出预览'));
    sec.appendChild(this._checkbox('previewAutoplay', s.previewAutoplay, '视频自动播放', '悬停预览时自动播放视频'));
    return sec;
  },
  _renderMagnet(s) {
    const sec = this._section('magnet', U.t('panel.magnet'));
    sec.appendChild(this._checkbox('externalMagnet', s.externalMagnet, U.t('panel.externalMagnet'), '聚合 Sukebei/BTSOW/BT4G 等外站磁力'));
    sec.appendChild(this._select('magnetSortBy', s.magnetSortBy, [
      {v:'size', l:U.t('sort.size')}, {v:'date', l:U.t('sort.date')},
    ], '磁力默认排序', '点击磁力按钮时的默认排序方式'));
    return sec;
  },
  _renderVideo(s) {
    const sec = this._section('video', U.t('panel.video'));
    const allSites = [
      {v:'jable', l:'Jable'}, {v:'missav', l:'MissAV'}, {v:'supjav', l:'Supjav'},
      {v:'javguru', l:'JavGuru'}, {v:'javgg', l:'JavGG'}, {v:'123av', l:'123AV'},
      {v:'javfree', l:'JavFree'}, {v:'javstore', l:'JavStore'}, {v:'blogjav', l:'BlogJav'},
    ];
    const chipsWrap = U.el('div', {class:'javu-sites-list'});
    const active = new Set(Array.isArray(s.videoSites) ? s.videoSites : []);
    const selWrap = U.el('div');
    const sel = U.el('select');
    // 修复：标签与可选项下拉同源重建，移除站点后能立即回到下拉里重新添加
    const refresh = ()=>{
      chipsWrap.textContent = '';
      allSites.forEach(site=>{
        if (active.has(site.v)) {
          const chip = U.el('span', {class:'javu-site-chip'});
          chip.appendChild(_doc.createTextNode(site.l));
          const del = U.el('button', {title:'移除', onclick:()=>{ active.delete(site.v); refresh(); }}, '×');
          chip.appendChild(del);
          chipsWrap.appendChild(chip);
        }
      });
      sel.textContent = '';
      sel.appendChild(U.el('option',{value:''},'-- 添加站点 --'));
      allSites.forEach(site=>{
        if (!active.has(site.v)) sel.appendChild(U.el('option',{value:site.v}, site.l));
      });
    };
    refresh();
    sel.addEventListener('change', ()=>{
      if (sel.value) { active.add(sel.value); refresh(); }
    });
    selWrap.appendChild(sel);
    selWrap.appendChild(chipsWrap);
    sec.appendChild(this._row('视频站点', '选择要检测的视频源站点，顺序代表优先级', selWrap));
    this._tmp._videoSites = active;
    return sec;
  },
  _renderList(s) {
    const sec = this._section('list', '列表页增强');
    sec.appendChild(this._checkbox('sortByDate',       s.sortByDate,       '列表按日期倒序', '自动将列表按发布日期重新排序'));
    sec.appendChild(this._checkbox('hideLowScore',     s.hideLowScore,     U.t('panel.hideLowScore'), '自动隐藏无评分或低评分视频'));
    sec.appendChild(this._input('lowScoreThreshold', s.lowScoreThreshold || 0, '低评分阈值', '低于此评分的视频将被隐藏（0~5）', 'number'));
    sec.appendChild(this._checkbox('heatmap',          s.heatmap,          U.t('panel.heatmap'), '根据访问量/评分高亮热门视频'));
    sec.appendChild(this._checkbox('highlightViewed',  s.highlightViewed,  '已看标记高亮', '列表页对已看视频添加半透明覆盖'));
    return sec;
  },
  _renderPage(s) {
    const sec = this._section('page', '翻页');
    sec.appendChild(this._checkbox('waterfall', s.waterfall, U.t('panel.waterfall'), '滚动到底部自动加载下一页'));
    sec.appendChild(this._checkbox('beyond60',  s.beyond60,  U.t('panel.beyond60'), '按日期分段抓取突破 60 页限制（JavDB）'));
    sec.appendChild(this._input('windowDays', s.windowDays||60, '时间窗口(天)', '突破60页时每个分段的天数（建议 30~90）', 'number'));
    return sec;
  },
  _renderDrive(s) {
    const sec = this._section('drive', '115 云离线');
    sec.appendChild(this._input('driveDir', s.driveDir, U.t('panel.driveDir'), '支持 ${#star} 演员 / ${#series} 系列 / ${#studio} 厂商 动态目录', 'text'));
    sec.appendChild(this._checkbox('driveAutoMatch', s.driveAutoMatch, '自动匹配目录', '找不到目录时自动创建'));
    return sec;
  },
  _renderUI(s) {
    const sec = this._section('ui', '外观');
    sec.appendChild(this._checkbox('darkModeAuto', s.darkModeAuto, U.t('panel.darkMode'), '自动跟随系统/站点深色模式'));
    sec.appendChild(this._checkbox('globalLauncher', s.globalLauncher, U.t('panel.globalLauncher'), '左侧全局入口按钮'));
    sec.appendChild(this._select('buttonPosition', s.buttonPosition, [
      {v:'right', l:'右下'}, {v:'bottom', l:'底部'},
    ], '浮动菜单位置', ''));
    return sec;
  },
  _renderMisc(s) {
    const sec = this._section('misc', U.t('panel.misc'));
    sec.appendChild(this._checkbox('showReview', s.showReview, '显示短评', '详情页显示短评'));
    sec.appendChild(this._select('imgCdn', s.imgCdn, [
      {v:'auto', l:'自动'}, {v:'pixhost', l:'PixHost'}, {v:'original', l:'原图'},
    ], '图片CDN', '封面图加载失败时自动切换'));
    const clearCache = U.el('button', {class:'javu-btn javu-btn-ghost', onclick:()=>{
      Object.keys(sessionStorage).forEach(k=>{ if(k.startsWith(CACHE_KEY)) sessionStorage.removeItem(k); });
      GM_deleteValue(MAGNET_CACHE);
      Toast.ok('缓存已清除');
    }}, '清除缓存');
    sec.appendChild(this._row('缓存', '清除预览/磁力/列表缓存', clearCache));
    return sec;
  },
  _save(m) {
    const patch = {};
    if (this._tmp._videoSites) {
      patch.videoSites = [...this._tmp._videoSites];
    }
    for (const k in this._tmp) {
      if (k.startsWith('_')) continue;
      patch[k] = this._tmp[k];
    }
    for (const k in patch) Store.set(k, patch[k]);
  },
};


/* ============================================================
 *  站点适配层 Site（统一抽取番号/标题/封面/磁力表/DOM 结构）
 * ============================================================ */
const Site = {
  /* 获取当前页所有列表卡片 */
  getListItems() {
    if (IS_JAVDB) {
      return U.$$('.movie-list .item, .grid-item, .movie-item, .columns .item').filter(it => {
        const a = it.querySelector('a');
        return a && /\/v\/[A-Za-z0-9]+/i.test(a.getAttribute('href')||'');
      });
    }
    if (IS_JAVBUS) {
      return U.$$('#waterfall .item, .movie-box, .item').filter(it => {
        const a = it.querySelector('a');
        return a && /\/[A-Za-z0-9]+[-_][A-Za-z0-9]+(\.html)?/i.test(a.getAttribute('href')||'');
      });
    }
    return [];
  },
  /* 从列表卡片提取元信息 */
  parseItem(item) {
    const a = item.querySelector('a');
    if (!a) return null;
    const href = a.getAttribute('href') || '';
    let code = '', title='', cover='', score=0, date='';
    if (IS_JAVDB) {
      const titleEl = item.querySelector('.video-title, .title strong, strong');
      if (titleEl) title = titleEl.textContent.trim();
      code = U.parseCode(title);
      const img = item.querySelector('img');
      if (img) cover = img.dataset.src || img.src || '';
      const scoreEl = item.querySelector('.value, .score, .imdb-score');
      if (scoreEl) score = parseFloat(scoreEl.textContent) || 0;
      const dateEl = item.querySelector('.meta, .date');
      if (dateEl) date = dateEl.textContent.trim();
      const m = href.match(/\/v\/([A-Za-z0-9]+)/i);
      const vid = m ? m[1] : '';
      return {code, title, cover, score, date, href, vid, site:'javdb'};
    }
    if (IS_JAVBUS) {
      const dateEls = item.querySelectorAll('date');
      dateEls.forEach(d => { const t = d.textContent.trim(); if (/^\d{4}-\d{2}-\d{2}/.test(t)) date = t; });
      const img = item.querySelector('img');
      if (img) {
        cover = img.dataset.src || img.src || '';
        title = img.title || '';
      }
      code = U.parseCode(title) || U.parseCode(href);
      return {code, title:title||code, cover, score:0, date, href, vid:code, site:'javbus'};
    }
    return null;
  },
  /* 详情页信息 */
  parseDetail() {
    if (IS_JAVDB) {
      const title = (U.$('h2.title, .video-title')||{}).textContent?.trim() || _doc.title;
      const code = U.parseCode(title);
      const coverEl = U.$('.column-video-cover img, .video-cover img, .cover-container img');
      const cover = coverEl ? (coverEl.src || coverEl.dataset.src || '') : '';
      const info = {};
      U.$$('.movie-panel-info .panel-block, .video-meta-panel .panel-block').forEach(block=>{
        const k = (block.querySelector('strong')||{}).textContent?.replace(/[:：]/g,'').trim();
        const v = block.querySelector('.value');
        if (k && v) info[k] = v.textContent.trim();
      });
      return {code, title, cover, info, site:'javdb'};
    }
    if (IS_JAVBUS) {
      const title = (U.$('h3')||{}).textContent?.trim() || _doc.title;
      let code = U.parseCode(title);
      if (!code) {
        const codeEl = U.$("span[style*='CC0000'], span[style*='cc0000'], .header span");
        if (codeEl) code = U.parseCode(codeEl.textContent);
      }
      if (!code) code = U.parseCode(_loc.pathname);
      const coverEl = U.$('.bigImage img, .screencap img, a.bigImage img');
      const cover = coverEl ? (coverEl.src || '') : '';
      return {code, title, cover, info:{}, site:'javbus'};
    }
    return null;
  },
  /* 磁力表 */
  getMagnetTable() {
    if (IS_JAVDB)  return U.$('#magnets-content, .magnet-links');
    if (IS_JAVBUS) return U.$('#magnet-table, #magnets');
    return null;
  },
};

/* ============================================================
 *  状态模块 Status（已看/想看/收藏/已下载/屏蔽）
 * ============================================================ */
const Status = {
  FLAGS: [
    {key:'viewed', icon:ICONS.eye,   label:U.t('btn.viewed'), cls:'javu-btn-viewed'},
    {key:'wanted', icon:ICONS.heart, label:U.t('btn.watched'),cls:'javu-btn-wanted'},
    {key:'fav',    icon:ICONS.star,  label:U.t('btn.fav'),    cls:'javu-btn-fav'},
    {key:'dl',     icon:ICONS.dl,    label:U.t('btn.dl'),     cls:'javu-btn-dl'},
    {key:'block',  icon:ICONS.block, label:U.t('btn.block'),  cls:'javu-btn-block'},
  ],
  is(code, flag) {
    const s = Store.getStatus(code);
    return !!s[flag];
  },
  set(code, flag, val) {
    Store.setStatus(code, {[flag]:!!val});
    this._refreshUI(code, flag);
  },
  toggle(code, flag) {
    const cur = this.is(code, flag);
    this.set(code, flag, !cur);
    return !cur;
  },
  _refreshUI(code, flag) {
    U.$$(`.javu-btn[data-code="${code}"][data-flag="${flag}"]`).forEach(b=>{
      b.classList.toggle('active', this.is(code, flag));
    });
    U.$$(`.javu-item[data-code="${code}"]`).forEach(item=>{
      if (flag==='viewed' && Cfg.highlightViewed) item.style.opacity = this.is(code,'viewed') ? '.55' : '';
      if (flag==='block')  item.classList.toggle('javu-blocked', this.is(code,'block'));
    });
  },
  makeBtn(code, flag) {
    const def = this.FLAGS.find(f=>f.key===flag);
    if (!def) return null;
    const b = U.el('button', {
      class:'javu-btn '+def.cls+(this.is(code, flag)?' active':''),
      title:def.label, 'data-code':code, 'data-flag':flag,
      onclick:(e)=>{
        e.preventDefault(); e.stopPropagation();
        const on = this.toggle(code, flag);
        Toast.info(on ? `已标记为${def.label}` : U.t('toast.removed'));
      },
    }, def.icon);
    return b;
  },
};


/* ============================================================
 *  磁力聚合 Magnet
 * ============================================================ */
const Magnet = {
  /* 从详情页DOM提取站内磁力 */
  parseFromDOM(tbody) {
    const out = [];
    if (!tbody) return out;
    const rows = tbody.querySelectorAll('tr, .item, .magnet-item');
    rows.forEach(r=>{
      const a = r.querySelector('a[href^="magnet:"]');
      if (!a) return;
      const url = a.href;
      const hash = (url.match(/btih:([A-Fa-f0-9]+)/)||[])[1]||'';
      const name = (a.textContent||'').trim() || (a.title||'');
      let size='', hd=false, uc=false, date='';
      r.querySelectorAll('td, .meta, span').forEach(td=>{
        const t = td.textContent.trim();
        if (/^[\d.]+\s*[KMGT]?B$/i.test(t)) size = t;
        if (/HD|高清|高畫質/i.test(t)) hd = true;
        if (/无码|uncensored|無碼/i.test(t)) uc = true;
        if (/\d{4}-\d{2}-\d{2}/.test(t) && !date) date = t.match(/\d{4}-\d{2}-\d{2}/)[0];
      });
      const tags = [];
      if (hd) tags.push({label:'HD', cls:'hd'});
      if (uc) tags.push({label:'无码', cls:'uc'});
      out.push({url, name, hash, size, sizeBytes:U.parseBytes(size), tags, date, source:'local'});
    });
    return out;
  },
  /* 外站：Sukebei */
  async _fetchSukebei(code) {
    const out = [];
    try {
      const url = `https://sukebei.nyaa.si/?f=0&c=0_0&q=${encodeURIComponent(code)}`;
      const doc = await Net.getDoc(url, {timeout:10000});
      doc.querySelectorAll('tr.default, tr.success').forEach(tr=>{
        const a = tr.querySelector('a[href^="magnet:"]');
        if (!a) return;
        const tds = tr.querySelectorAll('td');
        const size = tds[3] ? tds[3].textContent.trim() : '';
        const date = tds[4] ? tds[4].textContent.trim().slice(0,10) : '';
        const nameA = tr.querySelectorAll('a')[1];
        out.push({url:a.href, name:nameA?nameA.title||nameA.textContent:'', hash:(a.href.match(/btih:([A-Fa-f0-9]+)/)||[])[1]||'', size, sizeBytes:U.parseBytes(size), tags:[], date, source:'sukebei'});
      });
    } catch(e) {}
    return out;
  },
  /* 外站：BTSOW */
  async _fetchBtsow(code) {
    const out = [];
    try {
      const url = `https://btsow.pics/search/${encodeURIComponent(code)}`;
      const doc = await Net.getDoc(url, {timeout:10000});
      doc.querySelectorAll('.row, .result-list .item').forEach(row=>{
        const a = row.querySelector('a[href^="/hash/"]');
        const magnetA = row.querySelector('a[href^="magnet:"]');
        if (magnetA) {
          const size = (row.textContent.match(/([\d.]+\s*[KMGT]B)/i)||[])[1]||'';
          out.push({url:magnetA.href, name:a?a.textContent.trim():'', hash:(magnetA.href.match(/btih:([A-Fa-f0-9]+)/)||[])[1]||'', size, sizeBytes:U.parseBytes(size), tags:[], date:'', source:'btsow'});
        }
      });
    } catch(e) {}
    return out;
  },
  /* 外站：BT4G */
  async _fetchBt4g(code) {
    const out = [];
    try {
      const url = `https://bt4gprx.com/search?q=${encodeURIComponent(code)}`;
      const doc = await Net.getDoc(url, {timeout:10000});
      doc.querySelectorAll('.result-item, .list-group-item').forEach(row=>{
        const a = row.querySelector('a[href^="magnet:"]');
        if (!a) return;
        const size = (row.textContent.match(/([\d.]+\s*[KMGT]B)/i)||[])[1]||'';
        const nameA = row.querySelector('a[href*="/description/"]');
        out.push({url:a.href, name:nameA?nameA.textContent.trim():'', hash:(a.href.match(/btih:([A-Fa-f0-9]+)/)||[])[1]||'', size, sizeBytes:U.parseBytes(size), tags:[], date:'', source:'bt4g'});
      });
    } catch(e) {}
    return out;
  },
  async fetchAll(code, localMagnets) {
    const cache = Store.getMagnet(code);
    if (cache) return cache;
    const all = [...(localMagnets||[])];
    if (Cfg.externalMagnet) {
      const jobs = [];
      if (Cfg.magnetSources.includes('sukebei')) jobs.push(this._fetchSukebei(code));
      if (Cfg.magnetSources.includes('btsow'))   jobs.push(this._fetchBtsow(code));
      if (Cfg.magnetSources.includes('bt4g'))    jobs.push(this._fetchBt4g(code));
      const results = await Promise.allSettled(jobs);
      results.forEach(r=>{ if (r.status==='fulfilled') all.push(...r.value); });
    }
    // 去重（按 hash/url）
    const seen = new Set();
    const unique = [];
    all.forEach(m=>{
      const key = m.hash || m.url;
      if (key && !seen.has(key)) { seen.add(key); unique.push(m); }
    });
    // 排序
    unique.sort((a,b)=>{
      if (Cfg.magnetSortBy==='size') return (b.sizeBytes||0) - (a.sizeBytes||0);
      return (b.date||'').localeCompare(a.date||'');
    });
    Store.setMagnet(code, unique);
    return unique;
  },
  showPopover(anchor, code, localMagnets) {
    const pop = Popover.show(anchor, '<div class="javu-pop-hd"><span>'+U.t('magnet.loading')+'</span></div>', {width:400});
    this.fetchAll(code, localMagnets).then(list=>{
      if (!list.length) {
        pop.innerHTML = `<div class="javu-pop-empty">${U.t('toast.noMagnet')}</div>`;
        return;
      }
      const frag = _doc.createDocumentFragment();
      const hd = U.el('div', {class:'javu-pop-hd'});
      hd.innerHTML = `<span>${ICONS.magnet} 磁力（${list.length}）</span>
        <div><button class="javu-btn" data-act="sort">${Cfg.magnetSortBy==='size'?U.t('sort.size'):U.t('sort.date')}</button></div>`;
      frag.appendChild(hd);
      const body = U.el('div');
      list.forEach(m=>{
        const item = U.el('a', {class:'javu-pop-item', href:m.url, onclick:e=>{
          if (!e.target.closest('.copy-btn')) return;
          e.preventDefault();
        }});
        const tagsHtml = m.tags.map(t=>`<span class="tag ${t.cls}">${t.label}</span>`).join('');
        item.innerHTML = `
          ${ICONS.magnet}
          <div style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${U.escapeHTML(m.name||code)}${tagsHtml?' '+tagsHtml:''}</div>
          <span class="size">${U.escapeHTML(m.size)}</span>
          <button class="javu-btn copy-btn" data-copy="${U.escapeHTML(m.url)}">${ICONS.copy}</button>`;
        item.querySelector('.copy-btn').addEventListener('click', e=>{
          e.stopPropagation(); e.preventDefault();
          U.copyText(m.url); Toast.ok(U.t('toast.copied'));
        });
        body.appendChild(item);
      });
      frag.appendChild(body);
      pop.innerHTML = '';
      pop.appendChild(frag);
      hd.querySelector('[data-act="sort"]').addEventListener('click', ()=>{
        Cfg.magnetSortBy = Cfg.magnetSortBy==='size'?'date':'size';
        Store.set('magnetSortBy', Cfg.magnetSortBy);
        Store.setMagnet(code, null, -1); // 清缓存
        this.showPopover(anchor, code, localMagnets);
      });
    }).catch(e=>{
      U.err('magnet fetch fail', e);
      pop.innerHTML = `<div class="javu-pop-empty">${U.t('toast.loadFail')}</div>`;
    });
  },
};


/* ============================================================
 *  视频源聚合 Video（Jable/MissAV/Supjav/...）
 * ============================================================ */
const Video = {
  SITES: {
    jable:  {name:'Jable',   url:c=>`https://jable.tv/videos/${c.toLowerCase()}/`},
    missav: {name:'MissAV',  url:c=>`https://missav.live/${c.toLowerCase()}`},
    '123av':{name:'123AV',   url:c=>`https://123av.com/cn/search?keyword=${encodeURIComponent(c)}`},
    supjav: {name:'Supjav',  url:c=>`https://supjav.com/zh/?s=${encodeURIComponent(c)}`},
    javguru:{name:'JavGuru', url:c=>`https://jav.guru/?s=${encodeURIComponent(c)}`},
    javgg:  {name:'JavGG',   url:c=>`https://javgg.net/?s=${encodeURIComponent(c)}`},
    javfree:{name:'JavFree', url:c=>`https://javfree.me/search/${encodeURIComponent(c)}`},
    javstore:{name:'JavStore',url:c=>`https://javstore.net/search?q=${encodeURIComponent(c)}`},
    blogjav:{name:'BlogJav', url:c=>`https://blogjav.net/?s=${encodeURIComponent(c)}`},
  },
  getEnabledSites() {
    const sites = [...Cfg.videoSites, ...Cfg.customVideoSites];
    return sites.map(s=> typeof s === 'string' ? {key:s, ...(this.SITES[s]||{name:s, url:c=>s+'/'+c})} : s);
  },
  async checkOne(site, code) {
    try {
      const url = site.url(code);
      const r = await Net.request({url, method:'HEAD', timeout:8000});
      return {site:site.name, url, ok:r.status < 400};
    } catch(e) {
      // HEAD 失败时用 GET 再试一次（某些站点不支持 HEAD）
      try {
        const url = site.url(code);
        const r = await Net.request({url, method:'GET', timeout:8000, headers:{Range:'bytes=0-0'}});
        return {site:site.name, url, ok:r.status < 400};
      } catch(e2) {
        return {site:site.name, url:site.url(code), ok:false};
      }
    }
  },
  async findSources(code) {
    const cache = Store.getCache('video_'+code);
    if (cache && cache.v) return cache.v;
    const sites = this.getEnabledSites();
    const results = await Promise.allSettled(sites.map(s=>this.checkOne(s, code)));
    const out = results.filter(r=>r.status==='fulfilled' && r.value.ok).map(r=>r.value);
    Store.setCache('video_'+code, out, 3600000);
    return out;
  },
  showPopover(anchor, code) {
    const pop = Popover.show(anchor, '<div class="javu-pop-hd"><span>'+U.t('video.loading')+'</span></div>', {width:320});
    this.findSources(code).then(list=>{
      if (!list.length) { pop.innerHTML = `<div class="javu-pop-empty">${U.t('toast.noVideo')}</div>`; return; }
      pop.innerHTML = '';
      const hd = U.el('div',{class:'javu-pop-hd'});
      hd.innerHTML = `<span>${ICONS.play} 视频源（${list.length}）</span>`;
      pop.appendChild(hd);
      list.forEach(s=>{
        const a = U.el('a', {class:'javu-pop-item', href:s.url, target:'_blank', rel:'noopener'});
        a.innerHTML = `${ICONS.play}<span>${U.escapeHTML(s.site)}</span><span class="size">↗</span>`;
        pop.appendChild(a);
      });
    }).catch(e=>{
      pop.innerHTML = `<div class="javu-pop-empty">${U.t('toast.loadFail')}</div>`;
    });
  },
};

/* ============================================================
 *  预览模块 Preview（悬停大图+视频）
 * ============================================================ */
const Preview = {
  _el: null,
  _videoEl: null,
  _imgEl: null,
  _failEl: null,
  _loading: false,
  init() {
    if (this._el) return;
    const p = U.el('div',{class:'javu-preview',id:'javu-preview'});
    const ctrl = U.el('div',{class:'javu-preview-ctrl'});
    const close = U.el('button',{title:U.t('btn.close'),onclick:()=>this.hide()}, ICONS.close);
    ctrl.appendChild(close);
    p.appendChild(ctrl);
    this._imgEl = U.el('img',{alt:''});
    this._videoEl = U.el('video',{preload:'metadata',controls:false,muted:true});
    this._videoEl.volume = Store.getVolume();
    p.appendChild(this._imgEl);
    p.appendChild(this._videoEl);
    this._failEl = U.el('div',{class:'javu-preview-fail'});
    this._failEl.style.display = 'none';
    p.appendChild(this._failEl);
    _doc.body.appendChild(p);
    this._el = p;
  },
  _setFail(msg) {
    if (!this._failEl) return;
    this._failEl.textContent = msg || '';
    this._failEl.style.display = msg ? 'flex' : 'none';
  },
  show(anchor, {img, video}={}) {
    this.init();
    if (img || video) this._setFail('');   // 修复：有内容时收起占位提示
    const rect = anchor.getBoundingClientRect();
    const p = this._el;
    p.classList.add('show');
    this._imgEl.style.display = img ? 'block' : 'none';
    this._videoEl.style.display = video ? 'block' : 'none';
    if (img) {
      this._imgEl.src = img;
      this._imgEl.onload = ()=> this._position(rect);
    }
    if (video) {
      this._videoEl.src = video;
      if (Cfg.previewAutoplay) {
        this._videoEl.volume = Store.getVolume();
        this._videoEl.play().catch(()=>{});
      }
    }
    this._position(rect);
  },
  _position(rect) {
    const p = this._el;
    const pw = p.offsetWidth||320, ph = p.offsetHeight||240;
    let top = rect.top + window.scrollY;
    let left = rect.right + window.scrollX + 10;
    if (left + pw > window.innerWidth + window.scrollX - 10) {
      left = rect.left + window.scrollX - pw - 10;
    }
    if (top + ph > window.innerHeight + window.scrollY - 10) {
      top = window.innerHeight + window.scrollY - ph - 10;
    }
    p.style.top = Math.max(window.scrollY+10, top)+'px';
    p.style.left = Math.max(10, left)+'px';
  },
  hide() {
    if (this._el) {
      this._el.classList.remove('show');
      this._videoEl.pause();
      this._videoEl.src = '';
      this._imgEl.src = '';
    }
  },
  async fetchAndShow(anchor, code) {
    this.init();
    this.show(anchor, {});
    // 简化版：使用详情页封面大图
    try {
      const cache = Store.getCache('p_'+code);
      let img = cache?.v?.img;
      if (!img) {
        // 从卡片或详情页找大图
        const item = anchor.closest('.javu-item, .item, .grid-item, .movie-box');
        if (item) {
          const im = item.querySelector('img');
          if (im) img = im.src || im.dataset.src;
          // 替换小图为大图（JavBus thumbs -> imgs, JavDB/thumbs -> cover）
          if (img) {
            img = img.replace(/\/thumbs?\//i, '/cover/').replace(/\.(jpg|jpeg|png|webp)(\?|$)/i, '.jpg$2');
          }
        }
        if (img) Store.setCache('p_'+code, {img}, 86400000);
      }
      if (img) { this.show(anchor, {img}); this._setFail(''); }
      else this._setFail('暂无预览');
    } catch(e) {
      this._setFail('预览加载失败');
    }
  },
};


/* ============================================================
 *  115云离线模块 Drive115
 * ============================================================ */
const Drive115 = {
  UID: '',
  CID: '0',
  _verifyTimer: null,
  /* 修复：改用 115 真实签名接口（同时拿到登录态与 sign），原先的 gt=guide 接口取不到 UID */
  async getSign() {
    try {
      const j = await Net.getJSON('https://115.com/?ct=offline&ac=space&_=' + Date.now(), {
        withCredentials: true, timeout: 10000,
      });
      if (j && j.state) {
        if (j.user_id) this.UID = String(j.user_id);
        return { sign: j.sign, time: j.time };
      }
      return null;
    } catch(e) { return null; }
  },
  async init() { return !!(await this.getSign()); },
  /* 列出某目录下的文件/文件夹 */
  async _listDir(cid) {
    try {
      const j = await Net.getJSON('https://webapi.115.com/files?aid=1&cid=' + encodeURIComponent(cid) +
        '&o=user_ptime&asc=0&offset=0&show_dir=1&limit=200&type=0', { withCredentials: true, timeout: 10000 });
      if (!j || !j.state) return null;
      return Array.isArray(j.data) ? j.data : [];
    } catch(e) { return null; }
  },
  /* 在 pid 下查找同名目录，找不到则创建（优先目录，其次同名文件） */
  async _findOrCreateDir(pid, name) {
    if (!name) return '';
    const items = await this._listDir(pid);
    if (items) {
      const hit = items.find(n => n.n === name && (n.isdir === 1 || n.ty === 0 || n.sha === ''))
               || items.find(n => n.n === name);
      if (hit && (hit.cid || hit.fid)) return String(hit.cid || hit.fid);
    }
    try {
      const r = await Net.post('https://webapi.115.com/files/add', { pid, cname: name },
        { withCredentials: true, timeout: 10000 });
      const j = typeof r.response === 'object' ? r.response : JSON.parse(r.responseText || '{}');
      if (j && j.state) return String(j.cid || j.fid || '');
    } catch(e) {}
    return '';
  },
  /* 动态目录解析：支持 ${#star} / ${#series} / ${#studio} 及任意 ${#key}，可多级组合 */
  async resolveDir(template, info) {
    if (!template || template === '根目录') return '0';
    const src = info || {};
    const dir = String(template).replace(/\$\{\s*#?([\w]+)\s*\}/g, (m, k) => {
      let v = src[k];
      if (Array.isArray(v)) v = v[0];
      return (v == null || v === '') ? '未分类' : String(v).replace(/[\/\\]/g, '_');
    });
    if (/^\d+$/.test(dir.trim())) return dir.trim();
    const parts = dir.split('/').map(x => x.trim()).filter(Boolean);
    let cid = '0';
    for (const name of parts) {
      cid = await this._findOrCreateDir(cid, name);
      if (!cid) return '0';
    }
    return String(cid || '0');
  },
  async offLine(magnetUrl, code, info={}) {
    const sign = await this.getSign();
    if (!sign) {
      Toast.warn('请先在浏览器登录 115.com');
      _win.open('https://115.com/', '_blank');
      return;
    }
    let cid = '0';
    try { cid = await this.resolveDir(Cfg.driveDir || '云下载', info || {}); } catch(e) { cid = '0'; }
    try {
      const r = await Net.post('https://115.com/web/lixian/?ct=lixian&ac=add_task_url', {
        url: magnetUrl,
        wp_path_id: String(cid || '0'),
        sign: String(sign.sign),
        time: String(sign.time),
      }, { withCredentials: true, timeout: 15000 });
      let j;
      try { j = typeof r.response === 'object' ? r.response : JSON.parse(r.responseText); }
      catch(e) { j = {}; }
      if (j && (j.state || j.errcode === 0 || j.errcode === 10008)) {
        Toast.ok(U.t('toast.driveOk'));
      } else {
        Toast.warn((j && (j.error_msg || j.error)) || U.t('toast.driveFail'));
      }
    } catch(e) {
      Toast.err(U.t('toast.driveFail'));
    }
  },
  /* 一键离线：挑体积最大的一条磁力 */
  async offLinePick(code, magnetList, info) {
    const list = Array.isArray(magnetList) ? magnetList.slice() : [];
    if (!list.length) { Toast.warn(U.t('toast.noMagnet')); return; }
    const m = list.sort((a,b)=>(b.sizeBytes||0)-(a.sizeBytes||0))[0];
    await this.offLine(m.url, code, info);
  },
};


/* ============================================================
 *  翻页：瀑布流 + 突破60页（JavDB 日期分段抓取）
 * ============================================================ */
const Pager = {
  _buffer: [],
  _lastDate: null,
  _state: 'idle',
  _currentPage: 1,
  _maxPage: 60,
  init() {
    if (!IS_LIST || !IS_JAVDB) return;
    this._currentPage = U.parsePage(_loc.href);
    // 检测当前列表最大页码
    const lastPage = U.$$('.pagination a, .pagination .page a, nav.pagination a').map(a=>{
      const m = (a.href||'').match(/page=(\d+)/);
      return m ? parseInt(m[1]) : 0;
    }).reduce((a,b)=>Math.max(a,b),0);
    this._maxPage = lastPage || 60;
    // c11 分类是 30 页
    if (/\/c11/i.test(_loc.pathname) && this._maxPage > 30) this._maxPage = 30;
    if (Cfg.waterfall) this._bindScroll();
  },
  _bindScroll() {
    let loading = false;
    window.addEventListener('scroll', U.throttle(async()=>{
      if (loading) return;
      const nearBottom = window.innerHeight + window.scrollY >= _doc.body.offsetHeight - 400;
      if (!nearBottom) return;
      loading = true;
      try {
        if (this._currentPage < this._maxPage) {
          await this._loadNormal(this._currentPage+1);
        } else if (Cfg.beyond60) {
          await this._loadBeyond();
        }
      } catch(e) { U.err('page load fail', e); }
      loading = false;
    }, 300));
  },
  async _loadNormal(page) {
    const url = U.buildUrl(_loc.pathname + _loc.search, page);
    const doc = await Net.getDoc(url);
    const items = Array.from(doc.querySelectorAll('.movie-list .item, .grid-item'));
    if (!items.length) return;
    this._appendItems(items);
    this._currentPage = page;
  },
  async _loadBeyond() {
    if (this._state !== 'idle') return;
    this._state = 'loading';
    if (!this._lastDate) {
      // 从最后一页获取锚点日期
      const lastUrl = U.buildUrl(_loc.pathname+_loc.search, this._maxPage);
      const doc = await Net.getDoc(lastUrl);
      const items = Array.from(doc.querySelectorAll('.movie-list .item, .grid-item'));
      if (!items.length) { this._state='done'; return; }
      const lastItem = items[items.length-1];
      const dateEl = lastItem.querySelector('.meta, .date');
      const dateText = dateEl ? dateEl.textContent.match(/\d{4}-\d{2}-\d{2}/) : null;
      if (!dateText) { this._state='done'; return; }
      this._lastDate = dateText[0];
      // 初始窗口
      this._windowStart = this._subDays(this._lastDate, Cfg.windowDays||60);
      this._windowEnd   = this._lastDate;
      this._winPage = 1;
    }
    let attempts = 0;
    while (attempts < 3 && this._windowStart > '2000-01-01') {
      attempts++;
      const url = _loc.pathname + _loc.search + (/\?/.test(_loc.search)?'&':'?') +
                  `date_from=${this._windowStart}&date_to=${this._windowEnd}&page=${this._winPage}`;
      const doc = await Net.getDoc(url);
      const items = Array.from(doc.querySelectorAll('.movie-list .item, .grid-item'));
      if (items.length) {
        this._appendItems(items);
        this._winPage++;
        // 判断是否到该窗口最后一页
        if (this._winPage > this._maxPage || items.length < 40) {
          this._windowEnd = this._subDays(this._windowStart, 1);
          this._windowStart = this._subDays(this._windowEnd, Cfg.windowDays||60);
          this._winPage = 1;
        }
        this._state='idle';
        return;
      } else {
        // 空页：缩小窗口
        this._windowStart = this._addDays(this._windowStart, Math.floor((Cfg.windowDays||60)/2));
        if (this._windowStart >= this._windowEnd) {
          this._windowEnd = this._subDays(this._windowStart, 1);
          this._windowStart = this._subDays(this._windowEnd, Math.min(7, Cfg.windowDays||60));
        }
        this._winPage = 1;
      }
    }
    this._state = 'done';
  },
  _appendItems(htmlItems) {
    const container = U.$('.movie-list, .grid-container, .movie-list .columns') ||
                      U.$('.movie-list');
    if (!container) return;
    htmlItems.forEach(it=>{
      const clone = it.cloneNode(true);
      container.appendChild(clone);
      ListPage.processItem(clone);
    });
  },
  _subDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate()-days);
    return d.toISOString().slice(0,10);
  },
  _addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate()+days);
    return d.toISOString().slice(0,10);
  },
};


/* ============================================================
 *  列表页处理
 * ============================================================ */
const ListPage = {
  _sortMode: 'default',
  init() {
    if (!IS_LIST) return;
    // 按日期排序
    if (Cfg.sortByDate) this.sortBy('date');
    // 隐藏低分
    if (Cfg.hideLowScore) this.hideLowScore();
    // 处理所有卡片
    Site.getListItems().forEach(it=>this.processItem(it));
    // 初始化翻页
    Pager.init();
    // 挂载浮动菜单
    FloatingMenu.mount();
    // 挂载全局入口
    if (Cfg.globalLauncher) this._mountGlobalLauncher();
    // 监听 AJAX/SPA 变化
    this._observeMutations();
  },
  _mountGlobalLauncher() {
    if (U.$('#javu-global')) return;
    const root = U.el('div',{class:'javu-global-launcher',id:'javu-global'});
    const settings = U.el('button',{title:U.t('btn.settings'),onclick:()=>SettingsPanel.open()}, ICONS.settings);
    const top = U.el('button',{title:'顶部',onclick:()=>window.scrollTo({top:0,behavior:'smooth'})},
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>');
    root.appendChild(settings);
    root.appendChild(top);
    _doc.body.appendChild(root);
  },
  processItem(item) {
    if (item.dataset.javuDone) return;
    item.dataset.javuDone = '1';
    const info = Site.parseItem(item);
    if (!info || !info.code) return;
    item.classList.add('javu-item');
    item.dataset.code = info.code;
    item.style.position = item.style.position || 'relative';
    // 屏蔽的直接隐藏
    if (Status.is(info.code, 'block')) item.classList.add('javu-blocked');
    // 已看半透明
    if (Cfg.highlightViewed && Status.is(info.code, 'viewed')) item.style.opacity = '.55';
    // 评分徽章
    if (info.score) {
      const badge = U.el('span',{class:'javu-score-badge'}, '★'+info.score.toFixed(1));
      item.appendChild(badge);
    }
    // 热力图
    if (Cfg.heatmap && info.score) {
      if (info.score >= 4.5) item.classList.add('javu-heat-3');
      else if (info.score >= 4.0) item.classList.add('javu-heat-2');
      else if (info.score >= 3.5) item.classList.add('javu-heat-1');
    }
    // 按钮条
    const bar = U.el('div',{class:'javu-item-bar'});
    bar.appendChild(Status.makeBtn(info.code, 'viewed'));
    bar.appendChild(Status.makeBtn(info.code, 'wanted'));
    bar.appendChild(Status.makeBtn(info.code, 'fav'));
    bar.appendChild(Status.makeBtn(info.code, 'dl'));
    bar.appendChild(Status.makeBtn(info.code, 'block'));
    const magnetBtn = U.el('button',{class:'javu-btn',title:U.t('btn.magnet'),onclick:e=>{
      e.preventDefault();e.stopPropagation();
      Magnet.showPopover(e.currentTarget, info.code);
    }}, ICONS.magnet);
    bar.appendChild(magnetBtn);
    const videoBtn = U.el('button',{class:'javu-btn',title:U.t('btn.video'),onclick:e=>{
      e.preventDefault();e.stopPropagation();
      Video.showPopover(e.currentTarget, info.code);
    }}, ICONS.play);
    bar.appendChild(videoBtn);
    const previewBtn = U.el('button',{class:'javu-btn',title:U.t('btn.preview'),onclick:e=>{
      e.preventDefault();e.stopPropagation();
      Preview.fetchAndShow(e.currentTarget, info.code);
    }}, ICONS.pic);
    if (Cfg.previewOnList) bar.appendChild(previewBtn);
    // 115 离线按钮（直接最大磁力）
    const driveBtn = U.el('button',{class:'javu-btn',title:U.t('btn.drive'),onclick:async e=>{
      e.preventDefault();e.stopPropagation();
      const mags = await Magnet.fetchAll(info.code);
      await Drive115.offLinePick(info.code, mags, {});
    }}, ICONS.cloud);
    bar.appendChild(driveBtn);
    item.appendChild(bar);
    // 悬停预览
    if (Cfg.previewOnList) {
      item.addEventListener('mouseenter', U.debounce(e=>{
        if (!e.target.closest('.javu-item')) return;
        Preview.fetchAndShow(item, info.code);
      }, 500));
      item.addEventListener('mouseleave', ()=> Preview.hide());
    }
  },
  hideLowScore() {
    const th = parseFloat(Cfg.lowScoreThreshold) || 0;
    Site.getListItems().forEach(it=>{
      const info = Site.parseItem(it);
      if (!info) return;
      const s = info.score;
      if (th>0 && s < th) it.classList.add('javu-hidden-low');
    });
  },
  sortBy(mode) {
    this._sortMode = mode;
    FloatingMenu.updateSortBtn(mode);
    const list = U.$('.movie-list, .grid-container, #waterfall');
    if (!list) return;
    const items = Array.from(Site.getListItems());
    items.sort((a,b)=>{
      const ia = Site.parseItem(a), ib = Site.parseItem(b);
      if (!ia||!ib) return 0;
      if (mode==='date') return (ib.date||'').localeCompare(ia.date||'');
      if (mode==='score') return (ib.score||0)-(ia.score||0);
      return 0;
    });
    items.forEach(it=>list.appendChild(it));
  },
  cycleSort() {
    const modes = ['default','date','score'];
    const next = modes[(modes.indexOf(this._sortMode)+1) % modes.length];
    this.sortBy(next);
    Toast.info('排序：'+(next==='default'?'默认':next==='date'?U.t('sort.date'):U.t('sort.heat')));
  },
  _observeMutations() {
    const mo = new MutationObserver(U.debounce(()=>{
      Site.getListItems().forEach(it=>this.processItem(it));
    }, 300));
    mo.observe(_doc.body, {childList:true, subtree:true});
  },
};


/* ============================================================
 *  详情页处理
 * ============================================================ */
const DetailPage = {
  _info: null,
  init() {
    if (!IS_DETAIL) return;
    try {
      this._info = Site.parseDetail();
    } catch(e) { U.err('parse detail fail', e); return; }
    if (!this._info || !this._info.code) return;
    // 挂载浮动菜单
    FloatingMenu.mount();
    // 注入按钮条
    this._injectBar();
    // 重构磁力表
    this._enhanceMagnetTable();
    // 监听磁力表异步加载（JavBus）
    this._waitMagnetTable();
  },
  _injectBar() {
    if (U.$('#javu-detail-bar')) return;
    const info = this._info;
    const bar = U.el('div',{class:'javu-detail-bar',id:'javu-detail-bar'});
    bar.appendChild(U.el('span',{class:'javu-label'}, 'JAV Unified:'));
    bar.appendChild(Status.makeBtn(info.code, 'viewed'));
    bar.appendChild(Status.makeBtn(info.code, 'wanted'));
    bar.appendChild(Status.makeBtn(info.code, 'fav'));
    bar.appendChild(Status.makeBtn(info.code, 'dl'));
    bar.appendChild(Status.makeBtn(info.code, 'block'));
    const sep = ()=> U.el('span',{style:{width:'1px',height:'18px',background:'var(--javu-border)',margin:'0 4px'}});
    bar.appendChild(sep());
    // 磁力
    const magnetBtn = U.el('button',{class:'javu-btn',onclick:e=>{
      const tb = Site.getMagnetTable();
      const local = Magnet.parseFromDOM(tb);
      Magnet.showPopover(e.currentTarget, info.code, local);
    }}, ICONS.magnet);
    magnetBtn.append(' '+U.t('btn.magnet'));
    bar.appendChild(magnetBtn);
    // 视频
    const videoBtn = U.el('button',{class:'javu-btn',onclick:e=>{
      Video.showPopover(e.currentTarget, info.code);
    }}, ICONS.play);
    videoBtn.append(' '+U.t('btn.video'));
    bar.appendChild(videoBtn);
    // 115离线
    const driveBtn = U.el('button',{class:'javu-btn javu-btn-primary',onclick:async()=>{
      Toast.info(U.t('toast.loading'));
      const tb = Site.getMagnetTable();
      const local = Magnet.parseFromDOM(tb);
      const mags = await Magnet.fetchAll(info.code, local);
      await Drive115.offLinePick(info.code, mags, info.info||{});
    }}, ICONS.cloud);
    driveBtn.append(' '+U.t('btn.drive'));
    bar.appendChild(driveBtn);
    // 字幕搜索
    const subBtn = U.el('a',{class:'javu-btn',href:`https://subtitlecat.com/search?s=${encodeURIComponent(info.code)}`,target:'_blank',rel:'noopener'},
      ICONS.search);
    subBtn.append(' '+U.t('btn.searchSub'));
    bar.appendChild(subBtn);
    // 以图搜图
    if (info.cover) {
      const imgBtn = U.el('a',{class:'javu-btn',href:`https://www.google.com/searchbyimage?image_url=${encodeURIComponent(info.cover)}`,target:'_blank',rel:'noopener'},
        ICONS.pic);
      imgBtn.append(' '+U.t('btn.imgSearch'));
      bar.appendChild(imgBtn);
    }
    // 插入位置
    const insertPoint = U.$('.video-meta-panel, .movie-panel-info, .info, #video_id, .container .row.movie, .movie') || U.$('h3, h2.title');
    if (insertPoint) {
      insertPoint.parentElement.insertBefore(bar, insertPoint.nextSibling);
    } else {
      (U.$('.container, main, .section')||_doc.body).prepend(bar);
    }
  },
  _waitMagnetTable() {
    // JavBus 的磁力表是异步加载的
    if (IS_JAVBUS) {
      let tries = 0;
      const check = ()=>{
        tries++;
        const tb = Site.getMagnetTable();
        if (tb && tb.querySelectorAll('tr').length>0) {
          this._enhanceMagnetTable();
          return;
        }
        if (tries < 20) setTimeout(check, 500);
      };
      setTimeout(check, 500);
    }
  },
  _enhanceMagnetTable() {
    const tb = Site.getMagnetTable();
    if (!tb) return;
    if (tb.dataset.javuDone) return;
    tb.dataset.javuDone = '1';
    // 给每个磁力链接加复制按钮
    tb.querySelectorAll('a[href^="magnet:"]').forEach(a=>{
      if (a.nextElementSibling?.classList?.contains('javu-copy-btn')) return;
      const cp = U.el('button',{class:'javu-btn javu-copy-btn',style:'margin-left:6px;',title:U.t('btn.copy'),onclick:e=>{
        e.preventDefault();e.stopPropagation();
        U.copyText(a.href); Toast.ok(U.t('toast.copied'));
      }}, ICONS.copy);
      a.after(cp);
    });
    // 添加全选复制按钮到表头
    const head = tb.querySelector('thead') || tb.parentElement.querySelector('.title, .x-title');
    if (head && !head.querySelector('.javu-copy-all')) {
      const allBtn = U.el('button',{class:'javu-btn javu-copy-all',onclick:()=>{
        const urls = Array.from(tb.querySelectorAll('a[href^="magnet:"]')).map(a=>a.href);
        U.copyText(urls.join('\n'));
        Toast.ok(`已复制 ${urls.length} 条磁力`);
      }}, ICONS.copy);
      allBtn.append(' 复制全部');
      if (head.tagName === 'THEAD') {
        const th = U.el('th'); th.appendChild(allBtn);
        head.querySelector('tr').appendChild(th);
      } else {
        head.appendChild(allBtn);
      }
    }
  },
};

/* ============================================================
 *  统一配置入口（惰性读取）
 * ============================================================ */
const Cfg = new Proxy({}, {
  get(t, k) {
    return Store.get(k, DEFAULT_SETTINGS[k]);
  },
  set(t, k, v) {
    Store.set(k, v);
    return true;
  },
});

/* ============================================================
 *  启动入口 Core
 * ============================================================ */
const Core = {
  async boot() {
    if (SITE_TYPE === 'unknown') return;
    if (PAGE_TYPE === 'system') return;
    injectCSS();
    // 注册油猴菜单
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('JAV Unified · '+U.t('btn.settings'), ()=> SettingsPanel.open());
      GM_registerMenuCommand('清除磁力缓存', ()=>{
        GM_deleteValue(MAGNET_CACHE); Toast.ok('磁力缓存已清除');
      });
      GM_registerMenuCommand('清除所有数据', ()=>{
        Modal.confirm('确定清除所有设置和状态数据？此操作不可撤销。', ()=>{
          GM_deleteValue(STORE_KEY);
          GM_deleteValue(STATUS_KEY);
          GM_deleteValue(MAGNET_CACHE);
          Toast.ok('已清除，页面即将刷新');
          setTimeout(()=>location.reload(), 1000);
        });
      });
    }
    // 等 DOM 就绪
    if (_doc.readyState === 'loading') {
      _doc.addEventListener('DOMContentLoaded', ()=>this._run());
    } else {
      this._run();
    }
  },
  _run() {
    try {
      if (IS_LIST) {
        ListPage.init();
      } else if (IS_DETAIL) {
        DetailPage.init();
      }
      U.log('v'+SCRIPT_VER+' loaded on', SITE_TYPE, PAGE_TYPE);
    } catch(e) {
      U.err('init error', e);
    }
  },
};

Core.boot();
})();
