// ==UserScript==
// @name         Javdb 增强脚本
// @name:zh      Javdb 增强脚本
// @name:en      Javdb Enhanced Script
// @namespace    http://tampermonkey.net/
// @version      3.6.4.2
// @icon         https://javdb.com/favicon-32x32.png
// @description  增强 Javdb 浏览体验：热力图高亮、热度排序、隐藏低分、列表页管理“已看/想看”、点击抓取并预览大图、详情页视频/磁力快捷按钮、多来源磁力聚合。
// @description:zh 增强 Javdb 浏览体验：热力图高亮、热度排序、隐藏低分、列表页管理“已看/想看”、点击抓取并预览大图、详情页视频/磁力快捷按钮、多来源磁力聚合。
// @description:en Enhances Javdb: heatmap highlighting, sort by heat, hide low-score items, list-page review management (Watched/Want), click-to-fetch preview images, magnet search from multiple sources, and detail-page quick buttons.
// @author       黄页大嫖客 (Modified by Gemini), Refined by AI
// @match        https://javdb.com/*
// @include      /^https?:\/\/javdb.*\.com\/.*$/
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      javdb.com
// @connect      javfree.me
// @connect      javstore.net
// @connect      blogjav.net
// @connect      pixhost.to
// @connect      sukebei.nyaa.si
// @connect      btsow.pics
// @connect      bt4gprx.com
// @connect      123av.com
// @connect      supjav.com
// @connect      jav.guru
// @connect      javgg.net
// @connect      *
// @license      GPLv3
// @run-at       document-start
// @downloadURL https://update.sleazyfork.org/scripts/539525/Javdb%20Enhanced%20Script.user.js
// @updateURL https://update.sleazyfork.org/scripts/539525/Javdb%20Enhanced%20Script.meta.js
// ==/UserScript==

(function () {
    'use strict';

    /* =========================================================================
     * 1. 常量与基础配置 (Constants & Config)
     * ========================================================================= */
    const CONFIG = {
        DEBUG_MODE: false,
        SETTINGS_KEY: 'JavdbEnhanced_Settings',
        SESSION_CACHE_KEY: 'jdbe_previewCache',
        MAX_CACHE_SIZE: 500,
        ITEM_SELECTOR: '.movie-list .item, .is-user-page .column.is-one-quarter',
        PREVIEW_FETCH_RETRY: 3,
        PREVIEW_CACHE_TTL: 1000 * 60 * 60 * 24 * 14,
        VIDEO_STATUS_TTL: 1000 * 60 * 60 * 24 * 3,
        DEFAULT_NAVBAR_HEIGHT: 58
    };

    const DEFAULT_SETTINGS = {
        highlight: true, sort: true, hideLowScore: false, status: true, enablePreview: true, previewWidth: 50,
        autoOpenPreview: true, hideOnMouseLeave: true, heatmapMin: 3.75, heatmapMax: 4.75, heatmapCurveFactor: 0.5,
        ratedByThreshold: 200, fetchDelay: 300, customVideoSites: [], previewThirdPartyConsent: false,
        disableShortcuts: false, previewSourceOrder: ['javfree', 'javstore', 'blogjav', 'local']
    };

    const State = {
        settings: { ...DEFAULT_SETTINGS },
        authenticityToken: null,
        javdbBaseUrl: window.location.origin,
        isDetailPage: false,
        detailCode: null,
        detailVideoId: null,
        isLoggedIn: false,
        isWantWatchPage: false,
        hoveredItem: null
    };

    /* =========================================================================
     * 2. 工具库 (Utils)
     * ========================================================================= */
    const Utils = {
        parser: new DOMParser(),
        regexCache: new Map(),
        globalRegexCache: new Map(),

        log: (action, ...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log(`%c[${action}]`, 'color: #fff; background: #3298dc; padding: 2px 4px; border-radius: 2px;', ...args);
            }
        },

        escapeHTML: (str) => {
            if (!str) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        },

        debounce: (func, wait) => {
            let timeout;
            return function (...args) {
                clearTimeout(timeout);
                timeout = setTimeout(() => func.apply(this, args), wait);
            };
        },

        preventScrollBleed: (element) => {
            if (!element) return;
            element.addEventListener('wheel', (e) => {
                const isAtTop = element.scrollTop === 0;
                const isAtBottom = Math.abs(element.scrollHeight - element.scrollTop - element.clientHeight) <= 1;
                if ((e.deltaY < 0 && isAtTop) || (e.deltaY > 0 && isAtBottom)) {
                    e.preventDefault();
                }
                e.stopPropagation();
            }, { passive: false });
        },

        getSmartRegex: (code) => {
            if (!code) return null;
            if (Utils.regexCache.has(code)) {
                const re = Utils.regexCache.get(code);
                Utils.regexCache.delete(code);
                Utils.regexCache.set(code, re);
                return re;
            }
            const reStr = `(?<![:/@])\\b(?:[A-Za-z]{1,10}(?:[-_][A-Za-z]{1,5})?[-_]?\\d{3,8}|\\d{6}[-_]\\d{3})(?:[-_]\\d{1,4})?[A-Za-z]?\\b`;
            const re = new RegExp(reStr, 'i');
            Utils.regexCache.set(code, re);
            if (Utils.regexCache.size > 500) {
                Utils.regexCache.delete(Utils.regexCache.keys().next().value);
            }
            return re;
        },

        getGlobalSmartRegex: (code) => {
            if (!code) return null;
            if (Utils.globalRegexCache.has(code)) {
                const re = Utils.globalRegexCache.get(code);
                Utils.globalRegexCache.delete(code);
                Utils.globalRegexCache.set(code, re);
                return re;
            }
            const baseRe = Utils.getSmartRegex(code);
            const globalRe = new RegExp(baseRe.source, 'gi');
            Utils.globalRegexCache.set(code, globalRe);
            if (Utils.globalRegexCache.size > 500) {
                Utils.globalRegexCache.delete(Utils.globalRegexCache.keys().next().value);
            }
            return globalRe;
        },

        isStrictMatch: (targetCode, testString) => {
            if (!testString) return false;
            const globalRe = Utils.getGlobalSmartRegex(targetCode);
            globalRe.lastIndex = 0;
            const matches = testString.match(globalRe);
            if (!matches) return false;

            const cleanTarget = Utils.normalizeCode(targetCode).replace(/[-_]/g, '');
            for (let i = 0; i < matches.length; i++) {
                if (Utils.normalizeCode(matches[i]).replace(/[-_]/g, '') === cleanTarget) {
                    return true;
                }
            }
            return false;
        },

        smartExtractVideoLink: (doc, code, currentUrl) => {
            if (!code || !doc) return null;

            const cleanTarget = Utils.normalizeCode(code).replace(/[-_]/g, '');
            const globalRe = Utils.getGlobalSmartRegex(code);

            const fastMatch = (text) => {
                if (!text) return false;
                globalRe.lastIndex = 0;
                const matches = text.match(globalRe);
                if (!matches) return false;
                for (let i = 0; i < matches.length; i++) {
                    if (Utils.normalizeCode(matches[i]).replace(/[-_]/g, '') === cleanTarget) {
                        return true;
                    }
                }
                return false;
            };

            const anchors = doc.querySelectorAll('a');
            const total = anchors.length;

            for (let i = 0; i < total; i++) {
                const a = anchors[i];
                const href = a.getAttribute('href');

                if (!href || href.startsWith('javascript:') || href.match(/search|\?q=|&q=|\?s=|&s=|tag=|category=|actor=|maker=|page=/i)) {
                    continue;
                }

                if (fastMatch(a.textContent)) return Utils.getSafeUrl(href, currentUrl);
                if (fastMatch(a.getAttribute('title'))) return Utils.getSafeUrl(href, currentUrl);

                const img = a.querySelector('img');
                if (img && fastMatch(img.getAttribute('alt'))) return Utils.getSafeUrl(href, currentUrl);
            }

            return null;
        },

        normalizeCode: (raw) => {
            if (!raw) return '';
            return raw.trim().toUpperCase().replace(/\s+/g, '-').replace(/^FC2[-\s]PPV[-\s_](\d+)$/i, (_, num) => `FC2-PPV-${num}`);
        },

        getSafeUrl: (targetUrl, base = window.location.origin) => {
            if (!targetUrl) return '';
            try {
                if (targetUrl.startsWith('http')) return targetUrl;
                if (targetUrl.startsWith('//')) return 'https:' + targetUrl;
                if (targetUrl.startsWith('/')) {
                    const baseObj = new URL(base);
                    return baseObj.origin + targetUrl;
                }
                return new URL(targetUrl, base).href;
            } catch (e) {
                Utils.log('URL_PARSE_ERROR', e);
                return targetUrl;
            }
        },

        createLimiter: (max) => {
            let active = 0;
            const queue = [];
            const runNext = () => {
                if (active >= max || queue.length === 0) return;
                active++;
                const job = queue.shift();
                Promise.resolve().then(job.fn).then(job.resolve).catch(job.reject).finally(() => { active--; runNext(); });
            };
            return {
                run(fn) {
                    return new Promise((resolve, reject) => {
                        queue.push({ fn, resolve, reject });
                        runNext();
                    });
                }
            };
        },

        getAnchorFromItem: (item) => item?.querySelector('a.box, .box a'),
        getVideoIdFromItem: (item) => Utils.getAnchorFromItem(item)?.href.split('/').pop()
    };

    /* =========================================================================
     * 3. 多语言支持 (I18N)
     * ========================================================================= */
    const I18N_DICT = {
        zh: {
            settings: '设置', highlightFeature: '启用高亮功能', sortFeature: '启用排序功能',
            hideFeature: '启用隐藏低分影片', hideFeatureDesc: '(隐藏排序分低于 C_MIN 的影片)',
            statusFeature: '启用状态标记功能', previewFeature: '启用预览图显示功能',
            previewWidth: '预览图宽度 (vw)', previewWidthDesc: '预览图显示宽度，基于窗口宽度的百分比 (vw)',
            autoOpenPreview: '加载完成后自动打开预览', toggleSidebar: '收起/显示侧边栏',
            managePreviewOrder: '管理预览图站点优先级', siteJavfree: 'Javfree 抓取', siteJavstore: 'Javstore 抓取', siteBlogjav: 'Blogjav 备用', siteLocal: 'Javdb 本地剧照',
            previewPrivacyNote: '（将向第三方 javstore.net 发送番号以抓取预览图）',
            previewConsentTitle: '第三方请求提示', previewConsentBody: '启用“预览图”后，脚本会将影片番号发送至第三方网站（javstore.net）以抓取预览。是否同意？',
            previewConsentAgree: '同意并继续', previewConsentCancel: '取消', hideOnMouseLeave: '移开鼠标隐藏状态图标',
            fetchDelay: '悬停延迟 (毫秒)', fetchDelayDesc: '鼠标悬停多久后才触发状态获取',
            heatmapMin: '热力图最低分 (C)', heatmapMax: '热力图最高分 (C_MAX)', heatmapCurveFactor: '热力图曲线因子 (<1 拉伸低分, >1 拉伸高分)',
            ratedByThreshold: '基准人数 (m)', reset: '重置热力图', resetDone: '已重置为默认值', settingsApplied: '设置已应用', sort: '排序',
            unmarked: '暂未标记', want: '想看', watched: '已看', modify: '修改', delete: '删除', confirmDelete: '确认删除标记？',
            confirm: '确认', cancel: '取消', apply: '应用', preview: '查看预览图', noPreview: '无可用预览图', loadingPreview: '正在获取预览图...',
            errorNeedLogin: '需要登录后才能标记状态', errorNetworkBusy: '网络繁忙，请稍后重试', errorCsrf: '无法获取安全令牌，请刷新页面后重试',
            previewConsentRequired: '需同意第三方请求后才能抓取预览', previewClickToFetch: '点击以抓取预览', errorPreview: '获取失败 (可重试)',
            previewFailed: '获取失败',
            tooltipHeatmapMin: "热力图的起始分 (0%)。\n低分和少评分的影片会趋向此值。\n也是隐藏低分的阈值。",
            tooltipHeatmapMax: "热力图的最高分 (100%)。\n达到此值的影片会显示为最热的红色。\n仅影响颜色，不影响排序。",
            tooltipRatedBy: "系统的“自信度”，代表“虚拟评分人数”。\n值越高，系统越“保守”，需要更多真实评分才能摆脱基准分。",
            tooltipHeatmapCurve: "调整颜色渐变曲线。\n<1: 拉开中低分(蓝/绿)的差异。\n>1: 拉开高分(黄/红)的差异。\n=1: 线性过渡。",
            clearPreviewCache: '清除预览图缓存', cacheCleared: '预览图缓存已清除', clearAllCache: '清除所有缓存', allcacheCleared: '已清除所有缓存',
            previewLauncher: '查看所有预览', previewLauncherUnseen: '有未查看的预览', prevImage: '上一张', nextImage: '下一张', close: '关闭', reloadImage: '重新加载',
            getMagnet: '获取磁力链接', magnetCopied: '🧲 磁力链接已复制', errorFetchingMagnets: '获取磁力链接时出错', noMagnetFound: '未找到相关磁力链',
            detecting: '检测中...', detectionComplete: '检测完成', manageCustomSites: '管理自定义站点', siteName: '站点名称', siteUrl: '网址URL (支持 {{code}})',
            add: '添加', enable: '启用', onlineVideo: '在线视频', coreSites: '核心站点', sukebeiNotFound: 'Sukebei 未找到，点击手动搜索 ↗',
            sukebeiDupExcluded: '已排除 {count} 条 Sukebei 重复项', searchOnBTSOW: '在 BTSOW 搜索 ↗', searchOnBT4G: '在 BT4G 搜索 ↗',
            goToSukebei: '跳转至 Sukebei 搜索 ↗', goToPreviewSearch: '跳转预览图搜索页', refetchImage: '重新获取图片',
            invalidInput: '输入无效', fetching: '获取中...', sukebeiFailed: '请求失败，可手动搜索',
            disableShortcutsFeature: '禁用快捷键功能',
            shortcutsHint: '快捷键 (悬停时): W-想看 | E-已看 | V-视频 | M-磁力'
        },
        en: {
            settings: 'Settings', highlightFeature: 'Enable Highlight', sortFeature: 'Enable Sort',
            hideFeature: 'Hide Low Score', hideFeatureDesc: '(Hide items below C_MIN)',
            statusFeature: 'Enable Status', previewFeature: 'Enable Preview',
            previewWidth: 'Preview Width (vw)', previewWidthDesc: '% of viewport width',
            autoOpenPreview: 'Auto Open Preview', toggleSidebar: 'Toggle Sidebar',
            managePreviewOrder: 'Manage Preview Site Priority', siteJavfree: 'Javfree Fetch', siteJavstore: 'Javstore Fetch', siteBlogjav: 'Blogjav Fallback', siteLocal: 'Javdb Local Gallery',
            previewPrivacyNote: '(Sends code to javstore.net)',
            previewConsentTitle: 'Third-party Request', previewConsentBody: 'Send video code to javstore.net? Do you consent?',
            previewConsentAgree: 'Agree', previewConsentCancel: 'Cancel', hideOnMouseLeave: 'Hide status on leave',
            fetchDelay: 'Hover delay (ms)', fetchDelayDesc: 'Hover time before fetch',
            heatmapMin: 'Heatmap Min (C)', heatmapMax: 'Heatmap Max (C_MAX)', heatmapCurveFactor: 'Heatmap Curve',
            ratedByThreshold: 'Rated-By Threshold (m)', reset: 'Reset', resetDone: 'Reset done', settingsApplied: 'Applied', sort: 'Sort',
            unmarked: 'Unmarked', want: 'Want', watched: 'Watched', modify: 'Modify', delete: 'Delete', confirmDelete: 'Confirm Delete?',
            confirm: 'Confirm', cancel: 'Cancel', apply: 'Apply', preview: 'Preview', noPreview: 'No Preview', loadingPreview: 'Loading...',
            errorNeedLogin: 'Login required', errorNetworkBusy: 'Network busy', errorCsrf: 'Security token failed',
            previewConsentRequired: 'Consent required', previewClickToFetch: 'Click to fetch', errorPreview: 'Fetch failed',
            previewFailed: 'Failed', tooltipHeatmapMin: "Starting score (0%) for heatmap.\nLow-score/low-rated items tend toward this.\nAlso the hiding threshold.",
            tooltipHeatmapMax: "Max score (100%) for heatmap.\nItems reaching this appear bright red.\nAffects color only.",
            tooltipRatedBy: "System confidence (virtual rating count).\nHigher = more conservative.",
            tooltipHeatmapCurve: "Color gradient curve.\n<1: stretches low scores.\n>1: stretches high scores.",
            clearPreviewCache: 'Clear Preview Cache', cacheCleared: 'Cache cleared', clearAllCache: 'Clear All Cache', allcacheCleared: 'All cache cleared',
            previewLauncher: 'View All', previewLauncherUnseen: 'New previews', prevImage: 'Prev', nextImage: 'Next', close: 'Close', reloadImage: 'Reload',
            getMagnet: 'Magnet', magnetCopied: 'Copied', errorFetchingMagnets: 'Error fetching', noMagnetFound: 'Not found',
            detecting: 'Detecting...', detectionComplete: 'Complete', manageCustomSites: 'Manage Sites', siteName: 'Name', siteUrl: 'URL ({{code}})',
            add: 'Add', enable: 'Enable', onlineVideo: 'Video', coreSites: 'Core Sites', sukebeiNotFound: 'Sukebei not found ↗',
            sukebeiDupExcluded: 'Excluded {count} dups', searchOnBTSOW: 'Search BTSOW ↗', searchOnBT4G: 'Search BT4G ↗',
            goToSukebei: 'Sukebei Search ↗', goToPreviewSearch: 'Search Preview', refetchImage: 'Refetch',
            invalidInput: 'Invalid Input', fetching: 'Fetching...', sukebeiFailed: 'Request failed, search manually',
            disableShortcutsFeature: 'Disable Shortcuts',
            shortcutsHint: 'Shortcuts (Hover): W-Want | E-Watched | V-Video | M-Magnet'
        }
    };

    const determineLang = () => {
        const docLang = document.body?.dataset?.lang;
        if (docLang === 'zh' || docLang === 'en') return docLang;
        return (navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    };
    const lang = determineLang();
    const T = (key) => I18N_DICT[lang]?.[key] ?? I18N_DICT['zh'][key];

    /* =========================================================================
     * 4. 图标与模板库 (Icons & Templates)
     * ========================================================================= */
    const Icons = {
        plus: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`,
        eye: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5C21.27 7.61 17 4.5 12 4.5zm0 10c-2.48 0-4.5-2.02-4.5-4.5S9.52 5.5 12 5.5s4.5 2.02 4.5 4.5-2.02 4.5-4.5 4.5zm0-7C10.62 7.5 9.5 8.62 9.5 10s1.12 2.5 2.5 2.5 2.5-1.12 2.5-2.5S13.38 7.5 12 7.5z"/></svg>`,
        heart: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
        preview: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`,
        brokenImage: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M21 5v6.59l-2.29-2.3c-.39-.39-1.03-.39-1.42 0L14 12.59L10.71 9.3a.996.996 0 0 0-1.41 0L6 12.59L3 9.58V5c0-1.1.9-2 2-2h14c1.1 0 2 .9 2 2m-3 6.42l3 3.01V19c0 1.1-.9 2-2 2H5c-1.1 0-2-.9-2-2v-6.58l2.29 2.29c.39.39 1.02.39 1.41 0l3.3-3.3l3.29 3.29c.39.39 1.02.39 1.41 0z"/></svg>`,
        prev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>`,
        next: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`,
        toggleLeft: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.59 18L13.17 19.41 6.77 13l6.4-6.41L14.59 8 9.58 13zM20 3h-2v18h2V3z"/></svg>`,
        video: `<svg viewBox="0 0 32 32" fill="none"><path fill="#6B438B" d="M27.21 30.02H9.46c-.92 0-2.67-.75-2.67-1.67V16.74l11.093-1.91l11.007 1.91v11.61c-.01.92-.75 1.67-1.68 1.67"/><path fill="#A4AEEB" d="M11.96 10.02L9.708 9.002L8.25 7.01l4.527-1.198l3.65.074l2.013-1.572l4.51-1.194l2.615 1.092L26.66 6.12l-4.52 1.2h-3.732l-1.927 1.5zm12.57 6.72l2.461-1.986l.35-1.874h-4.683l-3.812 1.349l-2.033-1.349H12.14l-2.527 1.874l-.283 1.986h4.72l3.842-1.14l1.956 1.14z"/><path fill="#635994" d="m26.66 6.12l-3.71-3L27.16 2l.99 3.73zM7.75 11.14L6.225 9.762L6.77 7.41l1.48-.4l3.71 3.01zm10.7-6.83l-5.69 1.51l3.7 3.01l5.7-1.51zm10.43 12.43v-3.86h-1.54l-2.81 3.86zm-16.74-3.86l-2.81 3.86H6.79v-3.86zm10.55 0H16.8l-2.81 3.86h5.89z"/><path fill="#321B41" d="m6.77 7.41l.98 3.73l-2.76.73L4 8.14l1.49-.39zm1.02 5.47v15.47c0 .92.75 1.67 1.67 1.67H6.6c-.92 0-1.67-.75-1.67-1.67V12.88z"/></svg>`,
        magnet: `<svg viewBox="0 0 32 32" fill="none"><path fill="#D3D3D3" d="M11 23v6.06c0 .52-.42.94-.94.94H3.94c-.52 0-.94-.42-.94-.94V23l4.028-2.152zm18 0v6.06c0 .52-.42.94-.94.94h-6.12c-.52 0-.94-.42-.94-.94V23l3.99-2.152z"/><path fill="#F8312F" d="M11 23v-7.94c0-2.75 2.2-5.04 4.95-5.06c2.78-.03 5.05 2.23 5.05 5v8h8v-8c0-7.18-5.82-13-13-13S3 7.82 3 15v8z"/></svg>`
    };

    const Tpl = {
        statusButtons: `
        <div class="cover-status-buttons">
            <div class="cover-ui-wrapper">
                <div class="csb-outer-container">
                    <div class="csb-status-container">
                        <div class="state state-unmarked">
                            <div class="status-main-icon" title="${T('unmarked')}">${Icons.plus}</div>
                            <div class="action-buttons-wrapper">
                                <div class="action-buttons">
                                    <button class="button btn-set-wanted">${T('want')}</button>
                                    <button class="button btn-set-watched js-set-watched">${T('watched')}</button>
                                </div>
                            </div>
                        </div>
                        <div class="state state-watched">
                            <div class="status-main-icon" title="${T('watched')}">${Icons.eye}
                                <div class="star-arc-container">${'<span>★</span>'.repeat(5)}</div>
                            </div>
                            <div class="action-buttons-wrapper">
                                <div class="action-buttons">
                                    <button class="button btn-modify">${T('modify')}</button>
                                    <button class="button btn-delete js-delete">${T('delete')}</button>
                                </div>
                            </div>
                        </div>
                        <div class="state state-wanted">
                            <div class="status-main-icon" title="${T('want')}">${Icons.heart}</div>
                            <div class="action-buttons-wrapper">
                                <div class="action-buttons">
                                    <button class="button btn-set-watched js-set-watched">${T('watched')}</button>
                                    <button class="button btn-delete js-delete">${T('delete')}</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>`,
        previewIcon: `<button type="button" class="csb-preview-icon-container" title="${T('previewClickToFetch')}" aria-label="${T('preview')}">${Icons.preview}</button>`,
        ratingHtml: (id, pfx) => `
            <div class="rating-stars">
                ${[5, 4, 3, 2, 1].map(i => `<input type="radio" id="${pfx}${i}-${id}" name="${pfx}-${id}" value="${i}"><label for="${pfx}${i}-${id}">★</label>`).join('')}
            </div>`
    };

    /* =========================================================================
     * 5. 网络请求层 (Net)
     * ========================================================================= */
    const Net = {
        limiters: {
            status: Utils.createLimiter(3),
            preview: Utils.createLimiter(2),
            external: Utils.createLimiter(3)
        },
        async request(options) {
            const isSameOrigin = options.url.startsWith('/') || options.url.includes(window.location.host);
            if (isSameOrigin) {
                const fetchOpts = {
                    method: options.method || 'GET',
                    headers: { 'X-Requested-With': 'XMLHttpRequest', ...(options.headers || {}) }
                };
                if (fetchOpts.headers['Referer']) delete fetchOpts.headers['Referer'];
                if (options.data && options.method && options.method.toUpperCase() !== 'GET') {
                    fetchOpts.body = options.data;
                }
                const response = await fetch(options.url, fetchOpts);
                const text = await response.text();
                return { status: response.status, statusText: response.statusText, responseText: text, finalUrl: response.url };
            } else {
                return new Promise((resolve, reject) => {
                    const headers = options.headers || { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
                    GM_xmlhttpRequest({
                        ...options,
                        timeout: options.timeout || 10000,
                        headers,
                        onload: resolve,
                        onerror: reject,
                        onabort: reject,
                        ontimeout: reject
                    });
                });
            }
        },
        async requestWithRetry(options, retries = CONFIG.PREVIEW_FETCH_RETRY, delay = 500) {
            try {
                return await this.request(options);
            } catch (e) {
                if (retries > 0) {
                    await new Promise(r => setTimeout(r, delay));
                    return this.requestWithRetry(options, retries - 1, delay * 2);
                }
                throw e;
            }
        }
    };

    /* =========================================================================
     * 6. 缓存层与通信总线 (CacheSys & BroadcastChannel)
     * ========================================================================= */
    const CacheSys = (() => {
        let memoryCache = new Map();
        let videoIdIndex = new Map();
        const syncChannel = new BroadcastChannel('jdbe_cache_sync');

        window.addEventListener('beforeunload', () => {
            syncChannel.close();
        });

        syncChannel.onmessage = (e) => {
            if (e.data.type === 'update') {
                applyPatch(e.data.code, e.data.patch, false);
            } else if (e.data.type === 'request_sync') {
                syncChannel.postMessage({ type: 'full_sync', state: Array.from(memoryCache.entries()) });
            } else if (e.data.type === 'full_sync') {
                e.data.state.forEach(([code, entry]) => {
                    if (!memoryCache.has(code) || memoryCache.get(code).updatedAt < entry.updatedAt) {
                        memoryCache.set(code, entry);
                        if (entry.videoId) videoIdIndex.set(entry.videoId, code);
                    }
                });
                syncToStorage();
            }
        };

        const syncToStorage = Utils.debounce(() => {
            try {
                if (memoryCache.size > CONFIG.MAX_CACHE_SIZE) {
                    const keysToDelete = Array.from(memoryCache.keys()).slice(0, memoryCache.size - CONFIG.MAX_CACHE_SIZE);
                    keysToDelete.forEach(k => {
                        const e = memoryCache.get(k);
                        if (e?.videoId) videoIdIndex.delete(e.videoId);
                        memoryCache.delete(k);
                    });
                }
                sessionStorage.setItem(CONFIG.SESSION_CACHE_KEY, JSON.stringify(Array.from(memoryCache.entries())));
            } catch (e) {
                Utils.log('CACHE_SYNC_ERROR', e);
                clearAll();
            }
        }, 2000);

        function clearAll() {
            memoryCache.clear();
            videoIdIndex.clear();
            sessionStorage.setItem(CONFIG.SESSION_CACHE_KEY, '[]');
        }

        function getEntry(code) {
            if (!memoryCache.has(code)) {
                memoryCache.set(code, {
                    code, videoId: null, preview: {}, userStatus: {},
                    magnets: { list: [] }, videoStatuses: {}, updatedAt: Date.now()
                });
            }
            return memoryCache.get(code);
        }

        function applyPatch(code, patch, broadcast = true) {
            let e = getEntry(code);
            if (patch.videoId && patch.videoId !== e.videoId) {
                if (e.videoId) videoIdIndex.delete(e.videoId);
                e.videoId = patch.videoId;
                videoIdIndex.set(patch.videoId, code);
            }
            if (patch.preview) {
                e.preview = { ...e.preview, ...patch.preview };
                e.previewUpdatedAt = Date.now();
            }
            if (patch.userStatus) {
                e.userStatus = { ...e.userStatus, ...patch.userStatus };
            }
            if (patch.magnets) {
                e.magnets = { ...e.magnets, ...patch.magnets };
                e.magnetUpdatedAt = Date.now();
            }
            if (patch.videoStatuses) {
                e.videoStatuses = Object.keys(patch.videoStatuses).length === 0 ? {} : { ...e.videoStatuses, ...patch.videoStatuses };
                e.videoStatusesUpdatedAt = Date.now();
            }
            e.updatedAt = Date.now();
            syncToStorage();

            if (broadcast) {
                syncChannel.postMessage({ type: 'update', code, patch });
            }
        }

        return {
            load: () => {
                try {
                    const parsed = JSON.parse(sessionStorage.getItem(CONFIG.SESSION_CACHE_KEY) || '[]');
                    if (!Array.isArray(parsed)) return clearAll();
                    const now = Date.now();
                    parsed.forEach(([code, entry]) => {
                        if (!code || !entry) return;
                        if (entry.previewUpdatedAt && (now - entry.previewUpdatedAt) > CONFIG.PREVIEW_CACHE_TTL) entry.preview = {};
                        if (entry.magnetUpdatedAt && (now - entry.magnetUpdatedAt) > CONFIG.PREVIEW_CACHE_TTL) entry.magnets = { list: [] };
                        if (entry.videoStatusesUpdatedAt && (now - entry.videoStatusesUpdatedAt) > CONFIG.VIDEO_STATUS_TTL) entry.videoStatuses = {};
                        memoryCache.set(code, entry);
                        if (entry.videoId) videoIdIndex.set(entry.videoId, code);
                    });
                } catch (e) {
                    Utils.log('CACHE_LOAD_ERROR', e);
                    clearAll();
                }
                syncChannel.postMessage({ type: 'request_sync' });
            },
            get: getEntry,
            getByVideoId: (vid) => videoIdIndex.has(vid) ? memoryCache.get(videoIdIndex.get(vid)) : null,
            getAll: () => Array.from(memoryCache.values()),
            update: (code, patch) => applyPatch(code, patch, true),
            clearAll,
            clearType: (type) => {
                memoryCache.forEach(e => {
                    if (type === 'preview') e.preview = {};
                    if (type === 'userStatus') e.userStatus = {};
                    if (type === 'magnets') e.magnets = { list: [] };
                });
                syncToStorage();
            }
        };
    })();

    /* =========================================================================
     * 7. UI 组件库 (UI Components)
     * ========================================================================= */
    const UI = {
        toast(message, timeout = 2000) {
            document.querySelector('.jdbe-toast')?.remove();
            const div = document.createElement('div');
            div.className = 'jdbe-toast';
            div.textContent = message;
            document.body.appendChild(div);
            setTimeout(() => div.remove(), timeout);
        },
        Modal: {
            createBasic(className = 'jdbe-modal') {
                const m = document.createElement('div');
                m.className = className;
                m.setAttribute('aria-modal', 'true');
                return m;
            },
            createCover(item, className, innerHTML) {
                const cover = item.querySelector('.cover');
                if (!cover || cover.querySelector(`.${className}`)) return null;
                item.dataset.modalOpen = 'true';
                cover.querySelector('img')?.classList.add('cover-img-blurred');

                const modal = document.createElement('div');
                modal.className = `${className} cover-modal-base`;
                modal.innerHTML = innerHTML;

                modal.addEventListener('click', e => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (e.target.tagName === 'LABEL') {
                        const inputId = e.target.getAttribute('for');
                        const input = modal.querySelector('#' + inputId);
                        if (input) {
                            input.checked = true;
                            input.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    }
                });
                modal.addEventListener('pointerdown', e => e.stopPropagation());

                cover.appendChild(modal);
                return {
                    modal,
                    close: () => {
                        delete item.dataset.modalOpen;
                        cover.querySelector('img')?.classList.remove('cover-img-blurred');
                        if (!item.matches(':hover') && State.settings.hideOnMouseLeave) {
                            const btnCont = item.querySelector('.cover-status-buttons');
                            if (btnCont) btnCont.style.pointerEvents = 'none';
                        }
                        modal.remove();
                    }
                };
            },
            createGlobal(title, bodyHtml, extraClass = '') {
                const m = this.createBasic();
                m.style.zIndex = '11000';
                m.innerHTML = `
                    <div class="jdbe-modal-content ${extraClass}">
                        <button class="jdbe-modal-close">&times;</button>
                        <h3 style="margin-top:0;">${title}</h3>
                        <div class="jdbe-modal-body">${bodyHtml}</div>
                    </div>`;
                document.body.appendChild(m);
                const close = () => m.remove();
                m.querySelector('.jdbe-modal-close').addEventListener('click', close);
                m.addEventListener('pointerdown', e => { if (e.target === m) close(); });
                return { modal: m, content: m.querySelector('.jdbe-modal-body'), close };
            },
            async askConsent(triggerEl) {
                return new Promise(resolve => {
                    const html = `
                        <p>${T('previewConsentBody')}</p>
                        <p style="color:var(--popover-text);opacity:0.7;font-size:12px;margin:8px 0 16px;">Domains: javstore.net</p>
                        <div style="display:flex;gap:8px;justify-content:flex-end;">
                            <button class="button btn-cancel">${T('previewConsentCancel')}</button>
                            <button class="button btn-agree" style="background:#3273dc;color:#fff;border:none;padding:6px 10px;border-radius:4px;">${T('previewConsentAgree')}</button>
                        </div>`;
                    const { content, close } = this.createGlobal(T('previewConsentTitle'), html);
                    content.querySelector('.btn-agree').addEventListener('click', () => { close(); triggerEl?.focus(); resolve(true); });
                    content.querySelector('.btn-cancel').addEventListener('click', () => { close(); triggerEl?.focus(); resolve(false); });
                });
            }
        },
        Popover: {
            toggle(popoverId, siblingIds = []) {
                const existing = document.getElementById(popoverId);
                if (existing) { existing.remove(); return false; }
                siblingIds.forEach(id => document.getElementById(id)?.remove());
                return true;
            },
            mount(container, popover, triggerBtn = null) {
                container.appendChild(popover);
                requestAnimationFrame(() => {
                    if (popover.isConnected) popover.classList.add('is-active');
                    this.adjustPosition(popover);
                });

                popover.addEventListener('click', e => {
                    e.stopPropagation();
                    if (!e.target.closest('a')) e.preventDefault();
                });

                popover._jdbeLocked = true;
                let isHovering = false;
                let closeTimer;

                const checkClose = () => {
                    const currentlyHovering = (triggerBtn && triggerBtn.matches(':hover')) || popover.matches(':hover') || isHovering;
                    if (!popover._jdbeLocked && !currentlyHovering && popover.isConnected) {
                        closeTimer = setTimeout(() => {
                            popover.classList.remove('is-active');
                            setTimeout(() => popover.remove(), 200);
                        }, 400);
                    }
                };

                popover.unlock = () => {
                    popover._jdbeLocked = false;
                    if (triggerBtn) checkClose();
                };

                setTimeout(() => { if (popover.isConnected && popover._jdbeLocked) popover.unlock(); }, 5000);

                if (triggerBtn) {
                    const enter = () => { isHovering = true; clearTimeout(closeTimer); };
                    const leave = () => { isHovering = false; checkClose(); };
                    popover.addEventListener('pointerenter', enter);
                    popover.addEventListener('pointerleave', leave);
                    triggerBtn.addEventListener('pointerenter', enter);
                    triggerBtn.addEventListener('pointerleave', leave);
                } else {
                    popover.addEventListener('pointerenter', () => { clearTimeout(closeTimer); });
                }
            },
            adjustPosition(popover) {
                const vh = window.innerHeight, minGap = 5;
                popover.style.transition = 'none';
                popover.style.transform = 'translateY(-50%) scale(1)';
                popover.offsetHeight;

                const maxAllowed = vh - minGap * 2;
                const scrollable = popover.querySelector('.magnet-list, .video-list');
                if (scrollable) scrollable.style.maxHeight = `${maxAllowed}px`;

                const rect = popover.getBoundingClientRect();
                if (rect.bottom > vh - minGap) {
                    popover.style.transform = `translateY(calc(-50% - ${rect.bottom - vh + minGap}px)) scale(1)`;
                } else if (rect.top < minGap) {
                    popover.style.transform = `translateY(calc(-50% + ${minGap - rect.top}px)) scale(1)`;
                }

                if (rect.left < minGap) {
                    popover.style.left = '100%';
                    popover.style.right = 'auto';
                    popover.style.marginLeft = '8px';
                    popover.style.transformOrigin = 'left center';
                }
                requestAnimationFrame(() => popover.style.transition = '');
            }
        },
        applyPreviewIconState(icon, status) {
            icon.classList.remove('has-preview', 'fetch-failed', 'fetch-error', 'is-loading');
            const cfg = {
                success: { c: 'has-preview', s: Icons.preview, t: T('preview') },
                'no-data': { c: 'fetch-failed', s: Icons.brokenImage, t: T('noPreview') },
                error: { c: 'fetch-error', s: Icons.brokenImage, t: T('errorPreview') },
                loading: { c: 'is-loading', s: Icons.preview, t: T('loadingPreview') },
            }[status] || { c: '', s: Icons.preview, t: T('previewClickToFetch') };

            if (cfg.c) icon.classList.add(cfg.c);
            icon.innerHTML = cfg.s;
            icon.title = cfg.t;
        },
        updateGlobalLauncher(status = 'success', notify = false) {
            const container = document.getElementById('global-preview-launcher-container');
            if (!container || !State.settings.enablePreview) return;

            const entries = CacheSys.getAll()
                .filter(e => e.preview?.status)
                .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

            if (State.isDetailPage) {
                container.style.display = 'block';
            } else if (entries.length === 0 && status !== 'loading') {
                container.style.display = 'none';
                return;
            } else {
                container.style.display = 'block';
            }

            const btn = container.querySelector('.button');
            if (status === 'loading') {
                container.classList.remove('is-unseen', 'is-error');
                container.classList.add('is-loading');
                btn.style.backgroundColor = '';
                btn.style.color = '';
                btn.innerHTML = Icons.preview;
                btn.querySelector('svg').style.animation = 'jdbe-flip 1.5s ease-in-out infinite';
                return;
            }

            container.classList.remove('is-loading');
            btn.innerHTML = Icons.preview;
            const svg = btn.querySelector('svg');
            if (svg) svg.style.animation = 'none';

            const hasUnseen = entries.some(e => e.preview?.status === 'success' && !e.preview?.viewed);
            container.classList.toggle('is-unseen', hasUnseen);
            container.querySelector('a').title = hasUnseen ? T('previewLauncherUnseen') : T('previewLauncher');
            btn.style.backgroundColor = '';
            btn.style.color = '';

            if (notify) {
                btn.style.animation = 'none';
                btn.offsetHeight;
                if (status === 'error' && !hasUnseen) {
                    container.classList.add('is-error');
                    btn.style.animation = 'jdbe-notify-pulse-error 0.8s ease-out';
                    clearTimeout(this._errTimer);
                    this._errTimer = setTimeout(() => container.classList.remove('is-error'), 1200);
                } else {
                    container.classList.remove('is-error');
                    btn.style.animation = 'jdbe-notify-pulse 0.6s ease-out';
                }
            } else {
                container.classList.remove('is-error');
            }
        }
    };

    /* =========================================================================
     * 8. 业务核心层 (Business Logic: Status, Preview, Magnet, Video)
     * ========================================================================= */
    const JavDB = {
        async ensureCsrf(item) {
            if (State.authenticityToken) return State.authenticityToken;
            const meta = document.querySelector('meta[name="csrf-token"]');
            if (meta) {
                State.authenticityToken = meta.content;
                return meta.content;
            }
            try {
                const url = Utils.getSafeUrl(item?.querySelector('a.box, .box a')?.href || window.location.href);
                const res = await Net.limiters.status.run(() => Net.request({ method: "GET", url }));
                if (res.status >= 200 && res.status < 300) {
                    State.authenticityToken = Utils.parser.parseFromString(res.responseText, "text/html").querySelector('meta[name="csrf-token"]')?.content;
                }
            } catch (e) {
                Utils.log('CSRF_FETCH_ERROR', e);
            }
            return State.authenticityToken;
        },
        parseDocStatus(doc) {
            let status = 'unmarked', reviewId = '', rating = 0;
            if (doc.querySelector('.review-title .tag.is-success.is-light')) {
                status = 'watched';
                const chk = doc.querySelector('input[name="video_review[score]"][checked], .rating-star input:checked');
                if (chk) rating = parseInt(chk.value, 10) || 0;
            } else if (doc.querySelector('.review-title .tag.is-info.is-light')) {
                status = 'wanted';
            }
            const delLink = doc.querySelector('a[data-method="delete"][href*="/reviews/"]');
            if (delLink) reviewId = delLink.href.match(/\/reviews\/(\d+)/)?.[1] || '';
            const magnets = MagnetSys.parseFromDOM(doc.querySelector('#magnets-content'));
            return { status, reviewId, rating, magnets };
        },
        async updateReviewStatus(action, videoId, item = null, rating = null) {
            if (item && item.dataset.apiBusy === 'true') return;
            if (!State.isLoggedIn) return UI.toast(T('errorNeedLogin'));

            const token = await this.ensureCsrf(item);
            if (!token) return UI.toast(T('errorCsrf'));

            if (item) item.dataset.apiBusy = 'true';
            let reviewId = item ? item.dataset.reviewId : CacheSys.getByVideoId(videoId)?.userStatus?.reviewId || '';
            let urlPath = '', body = `authenticity_token=${encodeURIComponent(token)}`;

            if (action === 'watched' && rating != null) {
                urlPath = reviewId ? `/v/${videoId}/reviews/${reviewId}` : `/v/${videoId}/reviews`;
                body += `&video_review[status]=watched&video_review[score]=${rating}&video_review[content]=` + (reviewId ? '&_method=patch' : '');
            } else if (action === 'wanted') {
                urlPath = `/v/${videoId}/reviews/want_to_watch`;
            } else if (action === 'delete' && reviewId) {
                urlPath = `/v/${videoId}/reviews/${reviewId}`;
                body += `&_method=delete`;
            } else {
                if (item) delete item.dataset.apiBusy;
                return;
            }

            try {
                const targetUrl = urlPath.startsWith('http') ? urlPath : (State.javdbBaseUrl + urlPath);
                const res = await Net.limiters.status.run(() => Net.request({
                    method: 'POST',
                    url: targetUrl,
                    headers: { "Content-Type": "application/x-www-form-urlencoded" },
                    data: body
                }));
                if (res.status >= 300) throw new Error(`HTTP ${res.status}`);

                let parsed = null;
                if (item) {
                    parsed = await this.fetchItemData(item, true);
                } else {
                    const e = CacheSys.getByVideoId(videoId);
                    if (e?.preview?.url) {
                        const docRes = await Net.limiters.status.run(() => Net.request({ method: "GET", url: e.preview.url }));
                        if (docRes.status === 200) {
                            parsed = this.parseDocStatus(Utils.parser.parseFromString(docRes.responseText, "text/html"));
                        }
                    }
                }

                if (parsed) {
                    CacheSys.update(Utils.normalizeCode(item?.querySelector('.video-title strong')?.textContent), { videoId, userStatus: parsed });
                    this.applyStatusToUI(item, parsed);
                    this.updateModalBtnStatus(document.getElementById('pm-btn-status'), parsed);
                }
            } catch (e) {
                Utils.log('UPDATE_STATUS_ERROR', e);
                UI.toast(e.status === 422 ? T('errorCsrf') : T('errorNetworkBusy'));
                if (e.status === 422) State.authenticityToken = null;
            } finally {
                if (item) delete item.dataset.apiBusy;
            }
        },
        async fetchItemData(item, force = false) {
            if ((item.dataset.statusChecked && !force) || item.dataset.statusFetching) return null;
            const anchor = item.querySelector('a.box, .box a');
            if (!anchor) return null;

            item.dataset.statusFetching = 'true';
            const videoId = anchor.href.split('/').pop();
            const code = item.dataset.code || Utils.normalizeCode(item.querySelector('.video-title strong')?.textContent);
            let parsed = null;

            if (State.settings.status && State.isLoggedIn) {
                const cached = CacheSys.getByVideoId(videoId)?.userStatus;
                if (!cached?.status || force) {
                    try {
                        const res = await Net.limiters.status.run(() => Net.request({ method: "GET", url: anchor.href }));
                        if (res.status === 200) {
                            parsed = this.parseDocStatus(Utils.parser.parseFromString(res.responseText, "text/html"));
                            CacheSys.update(code, { videoId, userStatus: parsed });
                        }
                    } catch (e) {
                        Utils.log('FETCH_ITEM_ERROR', e);
                    }
                } else {
                    parsed = cached;
                }
                this.applyStatusToUI(item, parsed);
            }
            item.dataset.statusChecked = 'true';
            delete item.dataset.statusFetching;
            return parsed;
        },
        applyStatusToUI(item, parsed) {
            if (!item || !parsed) return;
            const c = item.querySelector('.csb-status-container');
            if (c) {
                c.className = `csb-status-container show-${parsed.status || 'unmarked'}`;
                item.dataset.reviewId = parsed.reviewId || '';
                c.querySelectorAll('.star-arc-container span').forEach((s, i) => {
                    s.classList.toggle('is-filled', parsed.status === 'watched' && i < (parsed.rating || 0));
                });
            }
        },
        updateModalBtnStatus(btn, st) {
            if (!btn) return;
            const status = st?.status || 'unmarked';
            const rating = parseInt(st?.rating || 0, 10);
            btn.dataset.status = status;
            btn.className = `pm-btn is-${status}`;
            if (status === 'watched') {
                btn.innerHTML = `${Icons.eye}<div class="star-arc-container">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= rating ? 'is-filled' : ''}">★</span>`).join('')}</div>`;
            } else if (status === 'wanted') {
                btn.innerHTML = Icons.heart;
            } else {
                btn.innerHTML = Icons.plus;
            }
        },
        showRatingModal(item, videoId, inlineBtn = null) {
            if (inlineBtn) {
                if (document.getElementById('pm-rating-popover')) {
                    document.getElementById('pm-rating-popover').remove();
                    return;
                }
                const popover = document.createElement('div');
                popover.id = 'pm-rating-popover';
                popover.style.top = `${inlineBtn.offsetTop + inlineBtn.offsetHeight / 2}px`;
                popover.innerHTML = `
                    <div class="rating-content">
                        ${Tpl.ratingHtml(videoId, 'pm-star')}
                        <button class="btn-cancel-rating">${T('cancel')}</button>
                    </div>`;
                UI.Popover.mount(document.getElementById('pm-controls'), popover, inlineBtn);
                if (popover.unlock) popover.unlock();
                popover.querySelectorAll('input').forEach(r => r.addEventListener('change', e => {
                    popover.remove();
                    this.updateReviewStatus('watched', videoId, item, e.target.value);
                }));
                popover.querySelector('.btn-cancel-rating').addEventListener('click', () => popover.remove());
            } else {
                const { modal, close } = UI.Modal.createCover(item, 'rating-modal-container', `
                    ${Tpl.ratingHtml(videoId, 'rt')}
                    <button class="btn-cancel-rating">${T('cancel')}</button>
                `) || {};
                if (!modal) return;
                modal.querySelectorAll('input').forEach(r => r.addEventListener('change', e => {
                    this.updateReviewStatus('watched', videoId, item, e.target.value);
                    close();
                }));
                modal.querySelector('.btn-cancel-rating').addEventListener('click', close);
            }
        }
    };

    const PreviewSys = {
        async fetch(code, force = false) {
            if (!State.settings.previewThirdPartyConsent) return { status: 'consent-required' };
            code = Utils.normalizeCode(code);
            const cached = CacheSys.get(code)?.preview;
            if (!force && cached?.status === 'success' && cached?.img) return cached;

            const engines = {
                javfree: async () => {
                    const res = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: `https://javfree.me/search/${encodeURIComponent(code)}` }));
                    if (res.status !== 200) return null;
                    const doc = Utils.parser.parseFromString(res.responseText, "text/html");
                    const link = doc.querySelector('.entry-title>a')?.getAttribute('href');
                    if (!link) return null;
                    const dRes = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: link.startsWith('/') ? 'https://javfree.me' + link : link }));
                    const dDoc = Utils.parser.parseFromString(dRes.responseText, "text/html");
                    const imgNode = dDoc.querySelectorAll('p>img')[1] || dDoc.querySelectorAll('p>img')[0];
                    return imgNode?.getAttribute('src')?.replace(/^http:/, 'https:') || null;
                },
                javstore: async () => {
                    const res = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: `https://javstore.net/search?q=${encodeURIComponent(code)}` }));
                    if (res.status !== 200) return null;
                    const doc = Utils.parser.parseFromString(res.responseText, "text/html");
                    const normalizeCode = (s) => { if (!s) return ''; return String(s) .trim() .toUpperCase() .replace(/[\s\-_]/g, '');};
                    const normInput = normalizeCode(code);

                    const candidates = Array.from(doc.querySelectorAll("div.grid > a, a.group, article h2 a"));
                    let link = null;
                    for (const a of candidates) {
                        // 优先从结果卡片里的 <h3> 文本提取番号标题
                        const h3Text = a.querySelector('h3')?.textContent || a.textContent || a.querySelector('img')?.alt || '';
                        const normH3 = normalizeCode(h3Text);
                        if (!normH3) continue;
                        if (normH3.includes(normInput)) { link = a.getAttribute('href'); break; }
                    }
                    if (!link) return null;
                    const dRes = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: link.startsWith('/') ? 'https://javstore.net' + link : link }));
                    const dDoc = Utils.parser.parseFromString(dRes.responseText, "text/html");
                    const url = dDoc.querySelector(".prose a[href*='_s.jpg'], .entry-content a[href*='_s.jpg']")?.href || Array.from(dDoc.querySelectorAll("a[href*='.jpg']")).find(a => !/p[ls]\.jpg/.test(a.href))?.href;
                    return url?.replace(/^http:/, 'https:') || null;
                },
                blogjav: async () => {
                    const bRes = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: `https://blogjav.net/?s=${encodeURIComponent(code)}` }));
                    const bDoc = Utils.parser.parseFromString(bRes.responseText, "text/html");
                    const fallbackUrl = Array.from(bDoc.querySelectorAll('article')).find(a => a.textContent.includes('View More Info'))?.querySelector('.entry-title a')?.href;
                    if (!fallbackUrl) return null;
                    const dRes = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: fallbackUrl }));
                    const img = Array.from(Utils.parser.parseFromString(dRes.responseText, "text/html").querySelectorAll('.entry-content img')).find(i => parseInt(i.width) > 0 && parseInt(i.width) < parseInt(i.height))?.src;
                    return img ? img.replace(/t(\d+)\.pixhost\.to\/thumbs/, 'img$1.pixhost.to/images').replace(/^http:/, 'https:') : null;
                },
                local: async () => {
                    let detailUrl = '';
                    const cachedEntry = CacheSys.get(code);
                    if (cachedEntry && cachedEntry.videoId) detailUrl = `/v/${cachedEntry.videoId}`;
                    else {
                        const sRes = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: `/search?q=${encodeURIComponent(code)}&f=all` }));
                        const sDoc = Utils.parser.parseFromString(sRes.responseText, "text/html");
                        const firstItem = sDoc.querySelector('.movie-list .item a.box');
                        if (firstItem) detailUrl = firstItem.getAttribute('href');
                    }
                    if (!detailUrl) return null;
                    const dRes = await Net.limiters.preview.run(() => Net.requestWithRetry({ method: "GET", url: Utils.getSafeUrl(detailUrl, State.javdbBaseUrl) }));
                    const dDoc = Utils.parser.parseFromString(dRes.responseText, "text/html");
                    const gallery = [];
                    dDoc.querySelectorAll('.preview-images .tile-item').forEach(a => {
                        const href = a.getAttribute('href');
                        if (href) gallery.push(Utils.getSafeUrl(href, State.javdbBaseUrl));
                    });
                    if (gallery.length === 0) {
                        const mainCover = dDoc.querySelector('.video-meta-panel .video-cover img');
                        if (mainCover) gallery.push(Utils.getSafeUrl(mainCover.getAttribute('src'), State.javdbBaseUrl));
                    }
                    return gallery.length > 0 ? { img: gallery[0], gallery } : null;
                }
            };

            const order = State.settings.previewSourceOrder || ['javfree', 'javstore', 'blogjav', 'local'];
            for (const key of order) {
                if (!engines[key]) continue;
                try {
                    const res = await engines[key]();
                    if (res) {
                        const result = typeof res === 'string' ? { status: 'success', img: res } : { status: 'success', ...res };
                        CacheSys.update(code, { preview: result });
                        return result;
                    }
                } catch (e) {
                    Utils.log(`PREVIEW_${key.toUpperCase()}_ERROR`, e);
                }
            }

            CacheSys.update(code, { preview: { status: 'no-data' } });
            return { status: 'no-data' };
        },
        triggerItem: async (item, icon) => {
            if (!State.settings.enablePreview || icon.classList.contains('is-loading')) return;
            const code = item.dataset.code || Utils.normalizeCode(item.querySelector('.video-title strong')?.textContent);

            if (icon.classList.contains('has-preview')) {
                ModalView.open(code);
                return;
            }

            if (icon.classList.contains('fetch-failed')) {
                window.open(`https://javstore.net/search?q=${encodeURIComponent(code)}`, '_blank');
                return;
            }

            if (!State.settings.previewThirdPartyConsent) {
                if (await UI.Modal.askConsent(icon)) {
                    State.settings.previewThirdPartyConsent = true;
                    GM_setValue(CONFIG.SETTINGS_KEY, State.settings);
                } else {
                    return;
                }
            }

            UI.applyPreviewIconState(icon, 'loading');
            UI.updateGlobalLauncher('loading');

            try {
                const res = await PreviewSys.fetch(code);
                if (res.status === 'success') {
                    UI.applyPreviewIconState(icon, 'success');
                    UI.updateGlobalLauncher('success');
                    const img = new Image();
                    img.src = res.img;
                    img.onload = () => { if (State.settings.autoOpenPreview) ModalView.open(code); };
                } else {
                    UI.applyPreviewIconState(icon, res.status);
                    UI.updateGlobalLauncher('error');
                }
            } catch (e) {
                Utils.log('PREVIEW_TRIGGER_ERROR', e);
                UI.applyPreviewIconState(icon, 'error');
                UI.updateGlobalLauncher('error');
            }
        }
    };

    const MagnetSys = {
        parseFromDOM(container) {
            return Array.from(container?.querySelectorAll('.item') || []).map(i => {
                const a = i.querySelector('.magnet-name a');
                if (!a?.href.startsWith('magnet:')) return null;
                const name = a.querySelector('.name')?.textContent.trim() || 'Unknown';
                const size = a.querySelector('.meta')?.textContent.match(/([\d.]+\s*[KMGT]B)/i)?.[1] || '0';
                return {
                    name, link: a.href, size,
                    date: i.querySelector('.date .time')?.textContent.trim() || '',
                    site: 'Javdb',
                    isZh: /[\u4e00-\u9fa5]|ch|中字|字幕/i.test(name),
                    bytes: this.toBytes(size)
                };
            }).filter(Boolean);
        },
        toBytes(sizeStr) {
            const n = parseFloat(sizeStr.replace(/,/g, '')) || 0;
            if (/T/i.test(sizeStr)) return n * 1e12;
            if (/G/i.test(sizeStr)) return n * 1e9;
            if (/M/i.test(sizeStr)) return n * 1e6;
            if (/K/i.test(sizeStr)) return n * 1e3;
            return n;
        },
        async fetchExternal(code) {
            const configs = [
                {
                    site: "Nyaa",
                    host: "https://sukebei.nyaa.si/",
                    s: `?f=0&c=0_0&q=${encodeURIComponent(code)}`,
                    sel: "table.torrent-list tbody tr",
                    f: {
                        n: e => e.querySelector("td:nth-child(2) a[href^='/view/']")?.textContent,
                        l: e => e.querySelector("td:nth-child(3) a[href^='magnet:']")?.href,
                        s: e => e.querySelector("td:nth-child(4)")?.textContent,
                        d: e => e.querySelector("td:nth-child(5)")?.textContent?.split(" ")[0]
                    }
                }
            ];

            let all = [], empty = true, failed = false;
            for (const c of configs) {
                try {
                    const res = await Net.limiters.external.run(() => Net.requestWithRetry({ method: "GET", url: c.host + c.s }));
                    if (res.status === 200) {
                        empty = false;
                        Array.from(Utils.parser.parseFromString(res.responseText, "text/html").querySelectorAll(c.sel)).forEach(el => {
                            const name = (c.f.n(el) || '').trim();
                            const link = c.f.l(el);
                            const size = (c.f.s(el) || '0').trim();
                            if (link && Utils.getSmartRegex(code).test(name)) {
                                all.push({
                                    name, link, size, date: c.f.d(el), site: c.site,
                                    isZh: /[\u4e00-\u9fa5]|ch|中字|字幕/i.test(name),
                                    bytes: this.toBytes(size)
                                });
                            }
                        });
                    } else {
                        failed = true;
                    }
                } catch (e) {
                    Utils.log('EXTERNAL_MAGNET_ERROR', e);
                    failed = true;
                }
            }
            return {
                data: all.sort((a, b) => (a.isZh === b.isZh ? b.bytes - a.bytes : (a.isZh ? -1 : 1))),
                empty, failed
            };
        },
        async showPopover(container, code, opts) {
            if (!UI.Popover.toggle(opts.pid, [opts.vidId])) return;

            const popover = document.createElement('div');
            popover.id = opts.pid;
            popover.className = 'detail-popover pm-popover';
            if (opts.style) Object.assign(popover.style, opts.style);

            const e = CacheSys.get(code);
            if (e?.magnets?.sukebeiChecked) {
                this.render(popover, code, e.magnets);
                UI.Popover.mount(container, popover, opts.btn);
                if (popover.unlock) popover.unlock();
                return;
            }

            popover.innerHTML = `
                <div class="magnet-list">
                    <div class="vid-item is-loading" style="justify-content:center;background:transparent;">
                        ${T('detecting')}
                    </div>
                </div>`;
            UI.Popover.mount(container, popover, opts.btn);

            try {
                let localMags = [];
                if (State.isDetailPage && State.detailCode === code) {
                    localMags = this.parseFromDOM(document.querySelector('#magnets-content'));
                } else if (e?.preview?.url) {
                    const r = await Net.request({ url: e.preview.url });
                    localMags = this.parseFromDOM(Utils.parser.parseFromString(r.responseText, 'text/html'));
                }

                const { data, empty, failed } = await this.fetchExternal(code);
                const seen = new Set(), merged = [];
                let dups = 0;

                [...localMags, ...data].forEach(m => {
                    const h = m.link.match(/btih:([a-z0-9]+)/i)?.[1]?.toLowerCase() || m.link;
                    if (!seen.has(h)) {
                        seen.add(h);
                        merged.push(m);
                    } else if (m.site !== 'Javdb') {
                        dups++;
                    }
                });

                CacheSys.update(code, {
                    magnets: { list: merged, sukebeiChecked: true, sukebeiEmpty: empty, duplicateCount: dups, sukebeiFailed: failed }
                });

                if (popover.isConnected && popover.classList.contains('is-active')) {
                    this.render(popover, code, CacheSys.get(code).magnets);
                }
            } catch (err) {
                Utils.log('SHOW_POPOVER_ERROR', err);
                if (popover.isConnected) popover.innerHTML = `<div class="popover-error">${T('errorFetchingMagnets')}</div>`;
            } finally {
                if (popover.isConnected) {
                    UI.Popover.adjustPosition(popover);
                    Utils.preventScrollBleed(popover.querySelector('.magnet-list'));
                }
                if (popover.unlock) popover.unlock();
            }
        },
        render(popover, code, magData) {
            let html = magData.duplicateCount > 0 ? `<div class="popover-notice">${T('sukebeiDupExcluded').replace('{count}', magData.duplicateCount)}</div>` : '';
            if (magData.sukebeiFailed) html += `<div class="popover-notice">${T('sukebeiFailed')}</div>`;

            if (!magData.list?.length) {
                html += `
                    <div class="mag-empty">
                        <div class="mag-empty-text">${magData.sukebeiFailed ? T('errorFetchingMagnets') : T('noMagnetFound')}</div>
                        <a href="https://sukebei.nyaa.si/?f=0&c=0_0&q=${code}" target="_blank" class="mag-goto-btn">${T('goToSukebei')}</a>
                    </div>`;
            } else {
                html += magData.list.map(m => `
                    <div class="mag-item" data-link="${m.link}">
                        <div class="mag-row">
                            <span class="mag-source-tag source-${Utils.escapeHTML(m.site?.toLowerCase())}">${Utils.escapeHTML(m.site)}</span>
                            ${m.isZh ? '<span class="mag-tag-zh">中</span>' : ''}
                            <span class="mag-title">${Utils.escapeHTML(m.name)}</span>
                        </div>
                        <div class="mag-meta">
                            <span class="mag-size">${Utils.escapeHTML(m.size)}</span>
                            <span class="mag-date">${Utils.escapeHTML(m.date)}</span>
                        </div>
                    </div>`).join('');
                if (magData.sukebeiEmpty && !magData.sukebeiFailed) {
                    html += `<div class="vid-divider"></div><a href="https://sukebei.nyaa.si/?f=0&c=0_0&q=${code}" target="_blank" class="mag-item popover-action is-sukebei">${T('sukebeiNotFound')}</a>`;
                }
            }

            popover.innerHTML = `
                <div class="magnet-list">
                    ${html}
                    <div class="vid-divider"></div>
                    <div class="mag-item popover-action is-btsow" data-action="btsow">${T('searchOnBTSOW')}</div>
                    <div class="mag-item popover-action is-bt4g" data-action="bt4g">${T('searchOnBT4G')}</div>
                </div>`;

            popover.querySelectorAll('.mag-item[data-link]').forEach(el => {
                el.onclick = e => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigator.clipboard.writeText(el.dataset.link).then(() => UI.toast(T('magnetCopied')));
                };
            });
            popover.querySelector('[data-action="btsow"]')?.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); window.open(`https://btsow.pics/search/${code}`); });
            popover.querySelector('[data-action="bt4g"]')?.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); window.open(`https://bt4gprx.com/search?q=${code}`); });
        }
    };

    const VideoSys = {
        SITES: [
            { name: 'Jable', type: 'exact', url: 'https://jable.tv/videos/{{code}}/' },
            { name: 'MissAV', type: 'exact', url: 'https://missav.live/{{code}}/' },
            {
                name: '123AV', type: 'search', url: 'https://123av.com/cn/search?keyword={{code}}',
                check: (doc, code, currentUrl) => {
                    const a = doc.querySelector('.card__title .card__link');
                    if (!a) return null;
                    if (!Utils.isStrictMatch(code, a.textContent || '')) return null;
                    return Utils.getSafeUrl(a.getAttribute('href'), 'https://123av.com');
                }
            },
            {
                name: 'Supjav', type: 'search', url: 'https://supjav.com/zh/?s={{code}}',
                check: (doc, code, currentUrl) => {
                    const a = doc.querySelector('.post a.img[title]');
                    if (!a) return null;
                    if (!Utils.isStrictMatch(code, a.getAttribute('title') || '')) return null;
                    return Utils.getSafeUrl(a.getAttribute('href'), 'https://supjav.com/');
                }
            },
            {
                name: 'JavGuru', type: 'search', url: 'https://jav.guru/?s={{code}}',
                check: (doc, code, currentUrl) => {
                    const anchors = doc.querySelectorAll('.imgg a');
                    for (let i = 0; i < anchors.length; i++) {
                        const a = anchors[i];
                        const text = (a.textContent || '').trim();
                        const title = (a.getAttribute('title') || '').trim();
                        const imgAlt = (a.querySelector('img')?.getAttribute('alt') || '').trim();
                        if (Utils.isStrictMatch(code, text) || Utils.isStrictMatch(code, title) || Utils.isStrictMatch(code, imgAlt)) {
                            const href = a.getAttribute('href');
                            if (href) return Utils.getSafeUrl(href, 'https://jav.guru/');
                        }
                    }
                    return null;
                }
            },
            {
                name: 'JavGG',
                type: 'search',
                url: 'https://javgg.net/?s={{code}}',
                check: (doc, code, currentUrl) => {
                    const anchors = doc.querySelectorAll('.result-item a');
                    for (let i = 0; i < anchors.length; i++) {
                        const a = anchors[i];
                        const text = (a.textContent || '').trim();
                        const title = (a.getAttribute('title') || '').trim();
                        const imgAlt = (a.querySelector('img')?.getAttribute('alt') || '').trim();
                        if (Utils.isStrictMatch(code, text) || Utils.isStrictMatch(code, title) || Utils.isStrictMatch(code, imgAlt)) {
                            const href = a.getAttribute('href');
                            if (href) return Utils.getSafeUrl(href, 'https://javgg.net/');
                        }
                    }
                    return null;
                }
            }
        ],
        getEffectiveSites() {
            const sites = this.SITES.map(s => ({ ...s, cacheKey: `vid_${s.name}`, isCustom: false }));
            const customSites = (State.settings.customVideoSites || []).filter(s => s.enabled !== false);
            customSites.forEach(s => {
                const isSearch = s.url.match(/search|\?|keyword|q=|query=/i);
                sites.push({
                    name: s.name,
                    isCustom: true,
                    type: isSearch ? 'search' : 'exact',
                    url: s.url,
                    cacheKey: `vid_c_${s.name}`,
                    check: (doc, code, currentUrl) => {
                        return Utils.smartExtractVideoLink(doc, code, currentUrl);
                    }
                });
            });
            return sites;
        },
        showPopover(container, code, opts) {
            if (!UI.Popover.toggle(opts.pid, [opts.mid])) return;
            const popover = document.createElement('div');
            popover.id = opts.pid;
            popover.className = 'detail-popover pm-popover';
            if (opts.style) Object.assign(popover.style, opts.style);
            const render = () => {
                const vs = CacheSys.get(code)?.videoStatuses || {};
                const effectiveSites = this.getEffectiveSites();

                effectiveSites.forEach(s => {
                    if (typeof vs[s.cacheKey] === 'string') {
                        vs[s.cacheKey] = { s: vs[s.cacheKey], u: s.url.replace('{{code}}', code) };
                    }
                });

                const allDone = effectiveSites.every(s => vs[s.cacheKey] && vs[s.cacheKey].s !== 'checking');
                let h = `
                    <div class="video-list">
                        <div class="popover-notice btn-refresh-video ${allDone ? 'is-success' : ''}" style="cursor:pointer">
                            ${T('onlineVideo')} (${allDone ? T('detectionComplete') : T('detecting')})
                        </div>`;
                h += effectiveSites.filter(s => !s.isCustom).map(s => {
                    const c = vs[s.cacheKey] || { s: 'checking', u: s.url.replace('{{code}}', code) };
                    return `
                        <a href="${c.u}" target="_blank" class="vid-item">
                            <div class="vid-status-dot ${c.s}" id="${opts.dpfx}-${s.cacheKey}"></div>
                            <span>${Utils.escapeHTML(s.name)}</span>
                        </a>`;
                }).join('');
                const cSites = effectiveSites.filter(s => s.isCustom);
                if (cSites.length) {
                    h += `<div class="vid-divider"></div>` + cSites.map(s => {
                        const c = vs[s.cacheKey] || { s: 'checking', u: s.url.replace('{{code}}', code) };
                        return `
                        <a href="${c.u}" target="_blank" class="vid-item">
                            <div class="vid-status-dot ${c.s}" id="${opts.dpfx}-${s.cacheKey}"></div>
                            <span>${Utils.escapeHTML(s.name)}</span>
                        </a>`;
                    }).join('');
                }
                h += `</div>`;
                popover.innerHTML = h;

                popover.querySelector('.btn-refresh-video')?.addEventListener('click', e => {
                    e.preventDefault();
                    e.stopPropagation();
                    const resetPatch = {};
                    effectiveSites.forEach(s => resetPatch[s.cacheKey] = { s: 'checking', u: s.url.replace('{{code}}', code) });
                    CacheSys.update(code, { videoStatuses: resetPatch });
                    render();
                    this.detect(code, popover, opts.dpfx);
                });
            };

            render();
            UI.Popover.mount(container, popover, opts.btn);
            Utils.preventScrollBleed(popover.querySelector('.video-list'));
            this.detect(code, popover, opts.dpfx);
        },
        detect(code, popover, pfx) {
            const e = CacheSys.get(code);
            let pending = 0;
            const effectiveSites = this.getEffectiveSites();

            effectiveSites.forEach(s => {
                const cacheKey = s.cacheKey;
                const cachedVal = e.videoStatuses?.[cacheKey];
                if (cachedVal && (typeof cachedVal === 'string' ? cachedVal : cachedVal.s) !== 'checking') return;

                pending++;
                const dot = popover.querySelector(`#${pfx}-${s.cacheKey}`);
                if (dot) dot.className = 'vid-status-dot checking';

                const searchUrl = s.url.replace('{{code}}', code);

                Net.limiters.external.run(() => Net.requestWithRetry({ method: "GET", url: searchUrl, timeout: 8000 }, 1, 1000))
                    .then(r => {
                        let nextStatus = 'fail';
                        let nextUrl = searchUrl;
                        const isBlocked = r.status === 403 || r.status === 503 || (r.responseText.includes('cloudflare') && r.responseText.includes('Just a moment'));

                        if (isBlocked) {
                            nextStatus = 'fail';
                        } else if (r.status === 404) {
                            nextStatus = 'empty';
                        } else if (r.status < 300) {
                            if (s.type === 'exact') {
                                const doc = Utils.parser.parseFromString(r.responseText, "text/html");
                                const pageText = doc.body?.textContent?.toLowerCase() || '';

                                if (pageText.includes('not found') || pageText.includes('404 page') || pageText.includes('视频不存在')) {
                                    nextStatus = 'empty';
                                } else if (!Utils.getSmartRegex(code).test(r.responseText)) {
                                    nextStatus = 'empty';
                                } else {
                                    nextStatus = 'success';
                                }
                            } else if (s.type === 'search') {
                                const doc = Utils.parser.parseFromString(r.responseText, "text/html");
                                const matchedUrl = s.check(doc, code, searchUrl);
                                if (matchedUrl) {
                                    nextStatus = 'success';
                                    nextUrl = matchedUrl;
                                } else {
                                    nextStatus = 'empty';
                                }
                            }
                        }
                        CacheSys.update(code, { videoStatuses: { [cacheKey]: { s: nextStatus, u: nextUrl } } });
                    })
                    .catch(() => CacheSys.update(code, { videoStatuses: { [cacheKey]: { s: 'fail', u: searchUrl } } }))
                    .finally(() => {
                        pending--;
                        if (!popover.isConnected) return;

                        const finalData = CacheSys.get(code)?.videoStatuses?.[cacheKey];
                        if (finalData) {
                            const currentDot = popover.querySelector(`#${pfx}-${s.cacheKey}`);
                            if (currentDot) {
                                currentDot.className = `vid-status-dot ${finalData.s}`;
                                const anchor = currentDot.closest('a.vid-item');
                                if (anchor && finalData.u) anchor.href = finalData.u;
                            }
                        }

                        const vs = CacheSys.get(code)?.videoStatuses || {};
                        const allDone = effectiveSites.every(site => vs[site.cacheKey] && vs[site.cacheKey].s !== 'checking');
                        if (allDone) {
                            const header = popover.querySelector('.btn-refresh-video');
                            if (header) {
                                header.textContent = `${T('onlineVideo')} (${T('detectionComplete')})`;
                                header.classList.add('is-success');
                            }
                            if (popover.unlock) popover.unlock();
                        }
                    });
            });

            if (pending === 0 && popover.unlock) {
                popover.unlock();
            }
        }
    };

    /* =========================================================================
     * 9. 预览大图模态框视图 (Preview Modal View)
     * ========================================================================= */
    const ModalView = {
        open(codeToActivate) {
            if (document.getElementById('preview-modal')) return;
            const entries = CacheSys.getAll()
                .filter(e => e.preview?.status)
                .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
            let idx = entries.findIndex(e => e.code === codeToActivate);
            if (idx === -1) return;

            const m = document.createElement('div');
            m.id = 'preview-modal';
            m.className = 'jdbe-modal-v2';
            m.setAttribute('aria-modal', 'true');

            m.innerHTML = `
                <div class="pm-backdrop"></div>
                <div id="pm-sidebar">
                    <div id="pm-sidebar-list">
                        ${entries.map((e, i) => `
                            <div class="thumbnail ${e.preview.viewed ? '' : 'is-unseen'}" data-idx="${i}">
                                ${e.preview.status === 'success' ? `<img src="${e.preview.img}">` : `<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--pm-thumb-bg);color:var(--pm-text)">${Icons.brokenImage}</div>`}
                            </div>
                        `).join('')}
                    </div>
                </div>
                <button id="pm-btn-toggle" class="pm-btn" title="${T('toggleSidebar')}">${Icons.toggleLeft}</button>
                <div id="pm-meta-overlay"></div>
                <div id="pm-main-view">
                    <div id="pm-content" style="flex-direction: column;">
                        <img id="pm-main-image" />
                        <div id="pm-image-error-overlay" style="display:none">
                            ${Icons.brokenImage}
                            <span>${T('previewFailed')}</span>
                            <button id="pm-btn-reload">${T('reloadImage')}</button>
                        </div>
                    </div>
                </div>
                <div id="pm-gallery-strip" style="display:none;"></div>
                <div id="pm-controls">
                    <button id="pm-btn-status" class="pm-btn"></button>
                    <button id="pm-btn-prev" class="pm-btn">${Icons.prev}</button>
                    <button id="pm-btn-next" class="pm-btn">${Icons.next}</button>
                    <button id="pm-btn-video" class="pm-btn">${Icons.video}</button>
                    <button id="pm-btn-magnet" class="pm-btn">${Icons.magnet}</button>
                </div>`;

            document.body.appendChild(m);
            document.body.classList.add('jdbe-modal-open');
            ['detail-video-launcher', 'detail-magnet-launcher'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });

            const dom = {
                list: m.querySelector('#pm-sidebar-list'), view: m.querySelector('#pm-main-view'), img: m.querySelector('#pm-main-image'), err: m.querySelector('#pm-image-error-overlay'),
                btnR: m.querySelector('#pm-btn-reload'), btnS: m.querySelector('#pm-btn-status'), btnP: m.querySelector('#pm-btn-prev'), btnN: m.querySelector('#pm-btn-next'),
                btnM: m.querySelector('#pm-btn-magnet'), btnV: m.querySelector('#pm-btn-video'), meta: m.querySelector('#pm-meta-overlay'), tog: m.querySelector('#pm-btn-toggle')
            };
            const strip = m.querySelector('#pm-gallery-strip');

            Utils.preventScrollBleed(dom.list);

            if (State.isDetailPage) {
                m.classList.add('pm-simple-mode');
                m.querySelector('#pm-sidebar').style.display = 'none';
                dom.tog.style.display = 'none';
                dom.meta.style.display = 'none';
                [dom.btnS, dom.btnP, dom.btnN].forEach(el => el.style.display = 'none');
                dom.view.style.marginLeft = '0';
            }

            const update = () => {
                document.querySelectorAll('[id$="-popover"]').forEach(p => p.remove());
                const e = entries[idx];
                if (!e) return;

                if (!e.preview.viewed) {
                    e.preview.viewed = true;
                    CacheSys.update(e.code, { preview: { viewed: true } });
                    UI.updateGlobalLauncher();
                    dom.list.querySelector(`.thumbnail[data-idx="${idx}"]`)?.classList.remove('is-unseen');
                }

                dom.view.scrollTop = 0; dom.view.scrollLeft = 0;
                dom.err.style.display = 'none'; dom.img.style.opacity = '0';
                dom.img.style.display = 'none';
                strip.innerHTML = '';

                if (e.preview.status !== 'success') {
                    dom.err.style.display = 'flex';
                    dom.err.querySelector('span').textContent = e.preview.status === 'no-data' ? T('noPreview') : T('previewFailed');
                    dom.btnR.textContent = e.preview.status === 'no-data' ? T('goToPreviewSearch') : T('refetchImage');
                    strip.style.display = 'none';
                } else {
                    dom.img.src = e.preview.img;
                    dom.img.onload = () => dom.img.style.opacity = 1;
                    dom.img.onerror = () => { dom.img.style.opacity = 0; dom.err.style.display = 'flex'; };

                    if (e.preview.gallery && e.preview.gallery.length > 1) {
                        strip.style.display = 'flex';
                        let isFirst = true;

                        e.preview.gallery.forEach((url) => {
                            const th = document.createElement('img');
                            th.className = 'pm-gallery-thumb' + (isFirst ? ' is-active' : '');
                            th.src = url;
                            th.onclick = (ev) => {
                                ev.stopPropagation();
                                dom.img.style.display = 'block';
                                dom.img.src = url;
                                strip.querySelectorAll('.pm-gallery-thumb').forEach(t => t.classList.remove('is-active'));
                                th.classList.add('is-active');
                            };
                            strip.appendChild(th);

                            if (isFirst) {
                                dom.img.style.display = 'block';
                                dom.img.src = url;
                            }
                            isFirst = false;
                        });
                    } else {
                        strip.style.display = 'none';
                        dom.img.style.display = 'block';
                        dom.img.src = e.preview.img;
                    }
                }

                const itemOnPage = document.querySelector(`.item[data-code="${e.code}"]`);

                if (!State.isDetailPage) {
                    dom.list.querySelector('.is-active')?.classList.remove('is-active');
                    const act = dom.list.querySelector(`.thumbnail[data-idx="${idx}"]`);
                    act?.classList.add('is-active');
                    act?.scrollIntoView({ block: 'nearest' });
                    dom.btnP.disabled = idx === 0;
                    dom.btnN.disabled = idx === entries.length - 1;

                    const displayTitle = itemOnPage ? itemOnPage.querySelector('.video-title')?.textContent.trim() : (e.preview.title || e.code);
                    const vid = e.videoId || (itemOnPage ? Utils.getVideoIdFromItem(itemOnPage) : null);
                    const targetUrl = e.preview.url || (vid ? `${State.javdbBaseUrl}/v/${vid}` : `${State.javdbBaseUrl}/v/${e.code}`);

                    dom.meta.innerHTML = `<div class="pm-meta-title" style="cursor:pointer;text-decoration:underline;pointer-events:auto;">${Utils.escapeHTML(displayTitle)}</div>`;
                    dom.meta.querySelector('.pm-meta-title').onclick = ev => { ev.stopPropagation(); window.open(targetUrl); };
                }
                JavDB.updateModalBtnStatus(dom.btnS, e.userStatus);
                if (!e.userStatus?.status && itemOnPage) {
                    JavDB.fetchItemData(itemOnPage).then(st => { if (st && idx === entries.indexOf(e)) JavDB.updateModalBtnStatus(dom.btnS, st); });
                }

                dom.btnM.onclick = ev => {
                    ev.stopPropagation();
                    MagnetSys.showPopover(document.getElementById('pm-controls'), e.code, { pid: 'pm-mag-pop', vidId: 'pm-vid-pop', style: { position: 'absolute', right: '45px', top: `${dom.btnM.offsetTop + dom.btnM.offsetHeight / 2}px` }, btn: dom.btnM });
                };
                dom.btnV.onclick = ev => {
                    ev.stopPropagation();
                    VideoSys.showPopover(document.getElementById('pm-controls'), e.code, { pid: 'pm-vid-pop', mid: 'pm-mag-pop', dpfx: 'pm-dot', style: { position: 'absolute', right: '45px', top: `${dom.btnV.offsetTop + dom.btnV.offsetHeight / 2}px`, zIndex: '10000' }, btn: dom.btnV });
                };
            };

            dom.list.querySelectorAll('.thumbnail').forEach(t => t.onclick = ev => { ev.stopPropagation(); idx = parseInt(t.dataset.idx); update(); });
            dom.btnP.onclick = ev => { ev.stopPropagation(); if (idx > 0) { idx--; update(); } };
            dom.btnN.onclick = ev => { ev.stopPropagation(); if (idx < entries.length - 1) { idx++; update(); } };
            dom.btnR.onclick = async ev => {
                ev.stopPropagation(); const e = entries[idx];
                if (e.preview.status === 'no-data') return window.open(`https://javstore.net/search?q=${e.code}`);
                dom.err.style.display = 'none'; dom.img.style.opacity = 0.3; dom.btnR.disabled = true; dom.btnR.textContent = T('loadingPreview');
                try {
                    const r = await PreviewSys.fetch(e.code, true);
                    if (r.status === 'success') { e.preview = r; update(); }
                    else dom.err.style.display = 'flex';
                } catch (err) {
                    Utils.log('PREVIEW_RELOAD_ERROR', err);
                    dom.err.style.display = 'flex';
                }
                finally { dom.btnR.disabled = false; dom.btnR.textContent = T('reloadImage'); dom.img.style.opacity = 1; }
            };

            dom.btnS.onclick = ev => {
                ev.stopPropagation();
                if (UI.Popover.toggle('pm-status-popover')) {
                    const pop = document.createElement('div'); pop.id = 'pm-status-popover'; pop.style.top = `${dom.btnS.offsetTop + dom.btnS.offsetHeight / 2}px`;
                    const s = dom.btnS.dataset.status || 'unmarked';

                    pop.innerHTML = `
                        <div class="action-buttons">
                            ${s === 'unmarked'
                                ? `<button class="button btn-set-wanted" data-act="wanted">${T('want')}</button><button class="button btn-set-watched" data-act="watched">${T('watched')}</button>`
                                : (s === 'wanted'
                                    ? `<button class="button btn-set-watched" data-act="watched">${T('watched')}</button><button class="button btn-delete" data-act="delete">${T('delete')}</button>`
                                    : `<button class="button btn-modify" data-act="modify">${T('modify')}</button><button class="button btn-delete" data-act="delete">${T('delete')}</button>`)}
                        </div>`;

                    UI.Popover.mount(document.getElementById('pm-controls'), pop, dom.btnS);
                    if (pop.unlock) pop.unlock();

                    pop.onclick = e => {
                        const act = e.target.dataset.act; if (!act) return;
                        pop.remove();
                        const item = document.querySelector(`.item[data-code="${entries[idx].code}"]`);
                        const vid = entries[idx].videoId || Utils.getVideoIdFromItem(item);

                        if (act === 'watched' || act === 'modify') {
                            JavDB.showRatingModal(item, vid, dom.btnS);
                        } else if (act === 'delete') {
                            const h = `
                                <p>${T('confirmDelete')}</p>
                                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:10px;">
                                    <button class="button is-danger" id="del-btn">${T('confirm')}</button>
                                    <button class="button" id="c-btn">${T('cancel')}</button>
                                </div>`;
                            const { content, close } = UI.Modal.createGlobal(T('delete'), h, 'confirm-delete-modal-global');
                            content.querySelector('#del-btn').onclick = () => { JavDB.updateReviewStatus('delete', vid, item); close(); };
                            content.querySelector('#c-btn').onclick = close;
                        } else {
                            JavDB.updateReviewStatus(act, vid, item);
                        }
                    };
                }
            };

            const close = () => {
                m.classList.add('is-closing');
                document.body.classList.remove('jdbe-modal-open');
                setTimeout(() => m.remove(), 300);
                window.removeEventListener('keydown', keyHnd);
                ['detail-video-launcher', 'detail-magnet-launcher'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = ''; });
                UI.updateGlobalLauncher();
            };

            m.addEventListener('pointerdown', ev => {
                if (!ev.target.closest('#pm-controls, [id$="-popover"], #pm-gallery-strip')) {
                    if (ev.target === m || ev.target.classList.contains('pm-backdrop') || ev.target === dom.view || ev.target.id === 'pm-content') close();
                }
            });

            dom.tog.onclick = ev => {
                ev.stopPropagation();
                const d = m.querySelector('#pm-sidebar');
                d.classList.toggle('is-collapsed');
                dom.tog.style.left = d.classList.contains('is-collapsed') ? '0' : 'var(--pm-thumb-list-width)';
                dom.tog.style.transform = d.classList.contains('is-collapsed') ? 'translateY(-50%) translateX(10px) scaleX(-1)' : 'translateY(-50%) translateX(10px)';
            };

            const keyHnd = ev => {
                if (ev.key === 'Escape') close();
                else if ((ev.key === 'ArrowLeft' || ev.key === 'a') && idx > 0) { idx--; update(); }
                else if ((ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === ' ') && idx < entries.length - 1) { idx++; update(); }
            };

            window.addEventListener('keydown', keyHnd);
            update();
        }
    };

    /* =========================================================================
     * 10. 设置面板与功能调度 (Settings & Main Core)
     * ========================================================================= */
    const SettingsCore = {
        openModal() {
            if (document.getElementById('jdbe-settings-modal')) { document.getElementById('jdbe-settings-modal').style.display = 'flex'; return; }
            let tmp = { ...State.settings };

            const html = `
                <div class="jdbe-modal-body" style="text-align:left;"></div>
                <div class="jdbe-modal-footer">
                    <button id="btn-reset" class="button is-small">${T('reset')}</button>
                    <div style="display:flex;gap:8px;">
                        <button id="btn-apply" class="button is-small">${T('apply')}</button>
                        <button id="btn-cancel" class="button is-small">${T('cancel')}</button>
                        <button id="btn-confirm" class="button is-small is-success">${T('confirm')}</button>
                    </div>
                </div>`;
            const { modal, content, close } = UI.Modal.createGlobal(T('settings'), html);
            modal.id = 'jdbe-settings-modal';
            const body = content.querySelector('.jdbe-modal-body');

            const controls = [
                { k: 'highlight', l: T('highlightFeature'), t: 'checkbox' },
                { k: 'sort', l: T('sortFeature'), dep: 'highlight', t: 'checkbox' },
                { k: 'hideLowScore', l: T('hideFeature'), dep: 'highlight', t: 'checkbox', tip: 'hideFeatureDesc' },
                { k: 'heatmapMin', l: T('heatmapMin'), dep: 'highlight', t: 'number', step: 0.05, ind: true, tip: 'tooltipHeatmapMin' },
                { k: 'heatmapMax', l: T('heatmapMax'), dep: 'highlight', t: 'number', step: 0.05, ind: true, tip: 'tooltipHeatmapMax' },
                { k: 'heatmapCurveFactor', l: T('heatmapCurveFactor'), dep: 'highlight', t: 'number', step: 0.1, ind: true, tip: 'tooltipHeatmapCurve' },
                { k: 'ratedByThreshold', l: T('ratedByThreshold'), dep: 'highlight', t: 'number', step: 10, ind: true, tip: 'tooltipRatedBy' },
                { k: 'status', l: T('statusFeature'), t: 'checkbox' },
                { k: 'fetchDelay', l: T('fetchDelay'), dep: 'status', t: 'number', step: 50, ind: true, tip: 'fetchDelayDesc' },
                { k: 'hideOnMouseLeave', l: T('hideOnMouseLeave'), dep: 'status', t: 'checkbox', ind: true },
                { k: 'enablePreview', l: T('previewFeature'), t: 'checkbox' },
                { k: 'previewWidth', l: T('previewWidth'), dep: 'enablePreview', t: 'number', step: 1, ind: true, tip: 'previewWidthDesc' },
                { k: 'autoOpenPreview', l: T('autoOpenPreview'), dep: 'enablePreview', t: 'checkbox', ind: true },
                { k: 'previewSourceOrder', l: T('managePreviewOrder'), dep: 'enablePreview', t: 'orderBtn' },
                { k: 'customVideoSites', l: T('manageCustomSites'), t: 'btn' },
                { k: 'disableShortcuts', l: T('disableShortcutsFeature'), t: 'checkbox' }
            ];

            controls.forEach(c => {
                const w = document.createElement('div');
                w.className = 'jdbe-setting-row';
                w.style.cssText = `display:flex;align-items:center;margin:8px 0;gap:8px;${c.ind ? 'padding-left:20px;' : ''}`;

                if (c.t === 'btn' || c.t === 'orderBtn') {
                    w.innerHTML = `<button class="button is-small is-info is-outlined" style="width:100%" id="set-btn-${c.k}">${c.l}</button>`;
                    if (c.t === 'btn') w.querySelector('button').onclick = this.openCustomSitesModal.bind(this, tmp);
                    if (c.t === 'orderBtn') w.querySelector('button').onclick = this.openPreviewOrderModal.bind(this, tmp);
                } else {
                    const warnIcon = c.k === 'enablePreview' ? `<i class="jdbe-help-icon" style="background:#ffdd57;color:#000" title="${T('previewPrivacyNote')}">!</i>` : '';
                    const helpIcon = c.tip ? `<i class="jdbe-help-icon" title="${T(c.tip)}">?</i>` : '';
                    const labelContent = `<span style="display:flex;align-items:center;gap:4px;">${c.l}${warnIcon}${helpIcon}</span>`;
                    const inputContent = `<input type="${c.t}" id="set-${c.k}" ${c.t === 'number' ? `step="${c.step}" style="width:70px;text-align:right;"` : `style="cursor:pointer;"`}>`;

                    w.innerHTML = `<label style="flex:1;display:flex;align-items:center;justify-content:space-between;cursor:pointer;width:100%;">${labelContent}${inputContent}</label>`;
                }
                body.appendChild(w);
            });

            const syncUI = () => controls.forEach(c => {
                if (c.t === 'btn' || c.t === 'orderBtn') return;
                const i = document.getElementById(`set-${c.k}`);
                if (c.t === 'checkbox') i.checked = !!tmp[c.k]; else i.value = tmp[c.k];
                if (c.dep) i.closest('.jdbe-setting-row').style.display = tmp[c.dep] ? 'flex' : 'none';
            });

            body.addEventListener('change', async ev => {
                const id = ev.target.id.replace('set-', ''), c = controls.find(x => x.k === id);
                if (!c) return;
                if (id === 'enablePreview' && ev.target.checked && !tmp.previewThirdPartyConsent) {
                    if (await UI.Modal.askConsent(ev.target)) {
                        tmp.previewThirdPartyConsent = true;
                    } else {
                        ev.target.checked = false;
                        return;
                    }
                }
                tmp[id] = c.t === 'checkbox' ? ev.target.checked : (parseFloat(ev.target.value) || DEFAULT_SETTINGS[id]);
                if (id === 'highlight' && !tmp.highlight) { tmp.sort = false; tmp.hideLowScore = false; }
                syncUI();
            });

            const apply = () => {
                const rep = ['heatmapMin', 'heatmapMax', 'heatmapCurveFactor', 'ratedByThreshold', 'hideLowScore', 'previewSourceOrder'].some(k => JSON.stringify(State.settings[k]) !== JSON.stringify(tmp[k]));
                State.settings = { ...tmp };
                GM_setValue(CONFIG.SETTINGS_KEY, State.settings);
                Core.updateVisibility();
                document.documentElement.style.setProperty('--pm-default-img-width', `${State.settings.previewWidth}vw`);
                if (rep) {
                    document.querySelectorAll(CONFIG.ITEM_SELECTOR).forEach(i => {
                        i.dataset.highlightProcessed = 'false';
                        Core.processItem(i);
                    });
                }
            };

            content.querySelector('#btn-reset').onclick = () => { ['heatmapMin', 'heatmapMax', 'heatmapCurveFactor', 'ratedByThreshold'].forEach(k => tmp[k] = DEFAULT_SETTINGS[k]); syncUI(); UI.toast(T('resetDone')); };
            content.querySelector('#btn-apply').onclick = () => { apply(); UI.toast(T('settingsApplied')); };
            content.querySelector('#btn-confirm').onclick = () => { apply(); close(); };
            content.querySelector('#btn-cancel').onclick = close;
            syncUI();

            const footer = content.querySelector('.jdbe-modal-footer');
            const style = document.createElement('style');
            style.textContent = `.jdbe-modal-footer::before { content: "${T('shortcutsHint')}"; position: absolute; top: -20px; left: 0; font-size: 11px; color: #888; pointer-events: none; }`;
            footer.appendChild(style);
        },
        openCustomSitesModal(tmp) {
            const h = `
                <div id="c-sites-list" class="jdbe-custom-sites-container"></div>
                <div style="margin-top:10px;display:flex;gap:5px">
                    <input id="c-name" placeholder="${T('siteName')}" style="width:100px;padding:4px">
                    <input id="c-url" placeholder="${T('siteUrl')}" style="flex:1;padding:4px">
                    <button class="button is-small is-success" id="c-add">${T('add')}</button>
                </div>
                <div style="margin-top:15px;text-align:right">
                    <button class="button is-small" id="c-close">${T('close')}</button>
                </div>`;
            const { modal, content, close } = UI.Modal.createGlobal(T('manageCustomSites'), h);
            modal.style.zIndex = '11005';

            const render = () => {
                const l = content.querySelector('#c-sites-list');
                l.innerHTML = '';
                (tmp.customVideoSites || []).forEach((s, i) => {
                    const row = document.createElement('div');
                    row.className = 'jdbe-custom-site-row';
                    row.style.cssText = `${s.enabled === false ? 'opacity:0.5' : ''}`;
                    row.innerHTML = `
                        <div style="flex:1;min-width:0">
                            <div style="font-weight:bold;font-size:12px">${Utils.escapeHTML(s.name)}</div>
                            <div style="font-size:10px;color:#888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${Utils.escapeHTML(s.url)}</div>
                        </div>
                        <div style="display:flex;align-items:center;gap:4px;">
                            <button class="button is-small is-light jjs-btn-sort btn-up" title="上移" ${i === 0 ? 'disabled' : ''}>↑</button>
                            <button class="button is-small is-light jjs-btn-sort btn-down" title="下移" ${i === (tmp.customVideoSites || []).length - 1 ? 'disabled' : ''}>↓</button>
                            <input type="checkbox" ${s.enabled !== false ? 'checked' : ''} title="${T('enable')}">
                            <button class="button is-small is-danger is-outlined btn-del" style="padding:0 5px;height:20px;">X</button>
                        </div>`;

                    row.querySelector('.btn-up').onclick = () => {
                        if (i > 0) {
                            [tmp.customVideoSites[i - 1], tmp.customVideoSites[i]] = [tmp.customVideoSites[i], tmp.customVideoSites[i - 1]];
                            render();
                        }
                    };
                    row.querySelector('.btn-down').onclick = () => {
                        if (i < tmp.customVideoSites.length - 1) {
                            [tmp.customVideoSites[i], tmp.customVideoSites[i + 1]] = [tmp.customVideoSites[i + 1], tmp.customVideoSites[i]];
                            render();
                        }
                    };
                    row.querySelector('input').onchange = e => { tmp.customVideoSites[i].enabled = e.target.checked; render(); };
                    row.querySelector('.btn-del').onclick = () => { tmp.customVideoSites.splice(i, 1); render(); };
                    l.appendChild(row);
                });
            };
            content.querySelector('#c-add').onclick = () => {
                const n = content.querySelector('#c-name').value.trim(), u = content.querySelector('#c-url').value.trim();
                if (!n || !u.includes('{{code}}')) return UI.toast(T('invalidInput'));
                if (!tmp.customVideoSites) tmp.customVideoSites = [];
                tmp.customVideoSites.push({ name: n, url: u, enabled: true });
                content.querySelector('#c-name').value = ''; content.querySelector('#c-url').value = ''; render();
            };
            content.querySelector('#c-close').onclick = close;
            render();
        },
        openPreviewOrderModal(tmp) {
            const h = `<div id="p-order-list" style="margin-bottom:10px;"></div>
                       <div style="text-align:right"><button class="button is-small" id="p-order-close">${T('close')}</button></div>`;
            const { modal, content, close } = UI.Modal.createGlobal(T('managePreviewOrder'), h);
            modal.style.zIndex = '11005';
            const render = () => {
                const l = content.querySelector('#p-order-list');
                l.innerHTML = '';
                const currentOrder = tmp.previewSourceOrder || ['javfree', 'javstore', 'blogjav', 'local'];
                currentOrder.forEach((key, i) => {
                    const row = document.createElement('div');
                    row.className = 'jdbe-order-item';
                    row.innerHTML = `<span>${T('site' + key.charAt(0).toUpperCase() + key.slice(1))}</span>
                        <div style="display:flex;gap:4px;">
                            <button class="button is-small is-light btn-up" ${i === 0 ? 'disabled' : ''}>↑</button>
                            <button class="button is-small is-light btn-down" ${i === currentOrder.length - 1 ? 'disabled' : ''}>↓</button>
                        </div>`;
                    row.querySelector('.btn-up').onclick = () => {
                        if (i > 0) {
                            [currentOrder[i - 1], currentOrder[i]] = [currentOrder[i], currentOrder[i - 1]];
                            tmp.previewSourceOrder = currentOrder; render();
                        }
                    };
                    row.querySelector('.btn-down').onclick = () => {
                        if (i < currentOrder.length - 1) {
                            [currentOrder[i], currentOrder[i + 1]] = [currentOrder[i + 1], currentOrder[i]];
                            tmp.previewSourceOrder = currentOrder; render();
                        }
                    };
                    l.appendChild(row);
                });
            };
            content.querySelector('#p-order-close').onclick = close;
            render();
        }
    };

    /* =========================================================================
     * 9.5 主题探测 (Theme: 深色/浅色运行时判定)
     * ========================================================================= */
    const Theme = {
        _mql: window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null,
        _lastDark: null,
        _mo: null,
        _observerStarted: false,

        // 读取元素实际背景色的亮度，作为站点主题判断依据
        _readBackgroundDark() {
            const targets = [document.body, document.documentElement];
            for (const el of targets) {
                if (!el) continue;
                let bg;
                try { bg = getComputedStyle(el).backgroundColor; } catch (e) { bg = null; }
                if (!bg) continue;
                const m = bg.match(/rgba?\(([^)]+)\)/);
                if (!m) continue;
                const parts = m[1].split(',').map(s => parseFloat(s));
                const alpha = parts.length > 3 ? parts[3] : 1;
                if (!alpha) continue; // 完全透明，继续向上查找
                const [r, g, b] = parts;
                const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
                return luminance < 0.5;
            }
            return null;
        },

        // 综合站点标记、背景色调、系统偏好判定是否处于深色主题
        isDark() {
            const html = document.documentElement;
            const body = document.body;
            const cls = `${html.className} ${body ? body.className : ''}`;
            if (/(^|\s)(dark|dark-mode|dark-theme|night|night-mode|theme-dark)(\s|$)/.test(cls)) return true;
            if (/(^|\s)(light|light-mode|light-theme|theme-light)(\s|$)/.test(cls)) return false;

            const attr = html.getAttribute('data-theme') || html.getAttribute('data-color-mode') ||
                (body && (body.getAttribute('data-theme') || body.getAttribute('data-color-mode')));
            if (attr) return /dark|night/i.test(attr);

            const byBg = this._readBackgroundDark();
            if (byBg !== null) return byBg;

            return !!(this._mql && this._mql.matches);
        },

        // 把判定结果映射为 html 上的 jdbe-dark / jdbe-light 标记
        apply() {
            const dark = this.isDark();
            if (dark === this._lastDark) return;
            this._lastDark = dark;
            document.documentElement.classList.toggle('jdbe-dark', dark);
            document.documentElement.classList.toggle('jdbe-light', !dark);
        },

        init() {
            this.apply();

            if (this._mql) {
                const onChange = () => { this._lastDark = null; this.apply(); };
                if (this._mql.addEventListener) this._mql.addEventListener('change', onChange);
                else if (this._mql.addListener) this._mql.addListener(onChange);
            }

            // 站点手动切换主题（改 class / data-theme / 内联样式）时同步
            if (!this._observerStarted) {
                this._observerStarted = true;
                const watch = el => {
                    if (!el) return;
                    this._mo = this._mo || new MutationObserver(Utils.debounce(() => { this._lastDark = null; this.apply(); }, 100));
                    this._mo.observe(el, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-color-mode', 'style'] });
                };
                watch(document.documentElement);
                if (document.body) watch(document.body);
                else document.addEventListener('DOMContentLoaded', () => watch(document.body), { once: true });
            }

            // 背景色可能异步渲染，追加几次校准
            [300, 1000, 2500].forEach(t => setTimeout(() => { this._lastDark = null; this.apply(); }, t));
        }
    };

    const Core = {
        injectStyles() {
            const cssStyles = `
                /* --- General Resets & Variables --- */
                :root {
                    color-scheme: light;
                    --bg-light: rgba(255, 255, 255, 0.95);
                    --bg-dark: rgba(30, 30, 30, 0.95);
                    --text-light: #333;
                    --text-dark: #eee;
                    --border-light: 1px solid rgba(0, 0, 0, 0.1);
                    --border-dark: 1px solid rgba(255, 255, 255, 0.1);
                    --icon-bg-light: #f5f5f5;
                    --icon-bg-dark: #3a3a3a;
                    --icon-color-light: #666;
                    --icon-color-dark: #ccc;

                    --popover-bg: var(--bg-light);
                    --popover-text: var(--text-light);
                    --popover-border: var(--border-light);
                    --color-unmarked: var(--icon-bg-light);
                    --color-unmarked-icon: var(--icon-color-light);
                    --color-preview-no: var(--icon-bg-light);
                    --color-preview-no-icon: var(--icon-color-light);

                    --color-watched: #3273dc; --color-watched-hover: #4a89e8;
                    --color-wanted: #e83e8c; --color-wanted-hover: #f06fab;
                    --color-delete: #ff3860; --color-delete-hover: #ff5c7c;
                    --color-modify: #ffc107; --color-modify-hover: #ffce3a;
                    --color-star: #bbb; --color-star-filled: #ffc107;
                    --color-preview-has: #48c78e;
                    --color-preview-failed: #dbdbdb; --color-preview-failed-icon: #7a7a7a;

                    --pm-thumb-list-width: 15vw;
                    --pm-thumb-list-height: 100%;
                    --pm-default-img-width: ${State.settings.previewWidth}vw;
                    --pm-z-backdrop: 9990; --pm-z-ui: 9992;
                    --z-popover: 10000; --z-toggle: 9995; --z-launcher: 9998; --z-launcher-secondary: 9997; --z-toast: 20000; --z-modal: 10000;
                    --popover-blur: blur(10px);
                    --popover-shadow: 0 4px 20px rgba(0, 0, 0, 0.6);

                    --pm-backdrop: rgba(255, 255, 255, 0.85);
                    --pm-sidebar-bg: rgba(245, 245, 245, 0.95);
                    --pm-text: #333;
                    --pm-thumb-bg: #eee;
                    --pm-btn-bg: #fff;
                    --notice-warn-bg: #fff3cd; --notice-warn-fg: #856404; --notice-warn-border: #ffc107;
                    --notice-ok-bg: #d4edda; --notice-ok-fg: #155724; --notice-ok-border: #c3e6cb;
                    --item-divider: rgba(128, 128, 128, 0.18);
                }

                /* 深色主题：由脚本运行时探测结果（html.jdbe-dark）驱动，同时兼容站点自身的深色标记 */
                html.jdbe-dark,
                html[data-theme="dark"], html[data-theme="night"], html[data-color-mode="dark"],
                html.dark, html.dark-theme, html.dark-mode, html.night, html.night-mode,
                body.dark, body.dark-theme, body.dark-mode, body.night, body.night-mode {
                    color-scheme: dark;
                    --popover-bg: var(--bg-dark);
                    --popover-text: var(--text-dark);
                    --popover-border: var(--border-dark);
                    --color-unmarked: var(--icon-bg-dark);
                    --color-unmarked-icon: var(--icon-color-dark);
                    --color-preview-no: var(--icon-bg-dark);
                    --color-preview-no-icon: var(--icon-color-dark);
                    --color-preview-failed: #3a3a3a;
                    --color-preview-failed-icon: #9a9a9a;
                    --color-star: #666;
                    --pm-backdrop: rgba(0, 0, 0, 0.85);
                    --pm-sidebar-bg: rgba(10, 10, 10, 0.9);
                    --pm-text: #fff;
                    --pm-thumb-bg: #000;
                    --pm-btn-bg: rgba(30, 30, 30, 0.7);
                    --notice-warn-bg: rgba(255, 193, 7, 0.16); --notice-warn-fg: #ffce3a; --notice-warn-border: rgba(255, 193, 7, 0.45);
                    --notice-ok-bg: rgba(72, 199, 142, 0.16); --notice-ok-fg: #6ee7b7; --notice-ok-border: rgba(72, 199, 142, 0.45);
                    --item-divider: rgba(255, 255, 255, 0.08);
                }

                /* 脚本标记缺失时回退到系统偏好；一旦判定为浅色则不生效 */
                @media (prefers-color-scheme: dark) {
                    :root:not(.jdbe-light) {
                        color-scheme: dark;
                        --popover-bg: var(--bg-dark);
                        --popover-text: var(--text-dark);
                        --popover-border: var(--border-dark);
                        --color-unmarked: var(--icon-bg-dark);
                        --color-unmarked-icon: var(--icon-color-dark);
                        --color-preview-no: var(--icon-bg-dark);
                        --color-preview-no-icon: var(--icon-color-dark);
                        --color-preview-failed: #3a3a3a;
                        --color-preview-failed-icon: #9a9a9a;
                        --color-star: #666;
                        --pm-backdrop: rgba(0, 0, 0, 0.85);
                        --pm-sidebar-bg: rgba(10, 10, 10, 0.9);
                        --pm-text: #fff;
                        --pm-thumb-bg: #000;
                        --pm-btn-bg: rgba(30, 30, 30, 0.7);
                        --notice-warn-bg: rgba(255, 193, 7, 0.16); --notice-warn-fg: #ffce3a; --notice-warn-border: rgba(255, 193, 7, 0.45);
                        --notice-ok-bg: rgba(72, 199, 142, 0.16); --notice-ok-fg: #6ee7b7; --notice-ok-border: rgba(72, 199, 142, 0.45);
                        --item-divider: rgba(255, 255, 255, 0.08);
                    }
                }

                /* --- Animations --- */
                @keyframes jdbe-spin { 100% { transform: rotate(360deg); } }
                @keyframes jdbe-flip { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
                @keyframes jdbe-shake {
                    10%, 90% { transform: translate3d(-1px, 0, 0); }
                    20%, 80% { transform: translate3d(2px, 0, 0); }
                    30%, 50%, 70% { transform: translate3d(-3px, 0, 0); }
                    40%, 60% { transform: translate3d(3px, 0, 0); }
                }
                @keyframes jdbe-notify-pulse {
                    0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(72, 199, 142, 0.7); }
                    70% { transform: scale(1.2); box-shadow: 0 0 0 10px rgba(72, 199, 142, 0); }
                    100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(72, 199, 142, 0); }
                }
                @keyframes jdbe-notify-pulse-error {
                    0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 56, 96, 0.7); }
                    70% { transform: scale(1.2); box-shadow: 0 0 0 10px rgba(255, 56, 96, 0); }
                    100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 56, 96, 0); }
                }
                @keyframes jdbe-modal-fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes jdbe-modal-fade-out { from { opacity: 1; } to { opacity: 0; } }
                @keyframes jdbe-pulse { 0% { transform: scale(1); } 50% { transform: scale(1.2); } 100% { transform: scale(1); } }
                @media (prefers-reduced-motion: reduce) {
                    *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
                }

                /* --- Preview Order Component --- */
                .jdbe-order-item { display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; background: rgba(128,128,128,0.05); border: var(--popover-border); border-radius: 4px; margin-bottom: 4px; }

                /* --- Item List Overlays --- */
                body.jdbe-modal-open { overflow: hidden !important; }
                body.jdbe-modal-open #global-preview-launcher-container,
                body.jdbe-modal-open #sort-by-heat-btn-container { display: none !important; }
                .item .cover { position: relative; overflow: visible; }
                .item .cover img.cover-img-blurred { filter: blur(0.25rem) brightness(0.8); transition: filter 0.3s ease; }
                .cover-status-buttons { position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 6; pointer-events: none; }
                .cover-ui-wrapper { position: relative; width: 100%; height: 100%; }
                .csb-outer-container { position: absolute; top: 0.5rem; left: 0.5rem; opacity: 0; visibility: hidden; transition: opacity 0.25s ease, visibility 0.25s ease; z-index: 7; }
                .item:hover .csb-outer-container, .item.status-ui-persist .csb-outer-container { opacity: 1; visibility: visible; }
                .csb-status-container { position: relative; }
                .item.api-error .csb-status-container { animation: jdbe-shake 0.5s ease-in-out; }
                .item[data-api-busy="true"] .csb-status-container { pointer-events: none; opacity: 0.5; cursor: wait; }

                .status-main-icon { position: relative; width: 2.25rem; height: 2.25rem; border-radius: 50%; display: flex; justify-content: center; align-items: center; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.3); transition: all 0.3s ease-in-out; flex-shrink: 0; z-index: 10; font-size: 1rem; line-height: 1; }
                .status-main-icon svg { width: 1.25rem; height: 1.25rem; }
                .csb-status-container.show-unmarked .status-main-icon { background-color: var(--color-unmarked); color: var(--color-unmarked-icon); }
                .csb-status-container.show-watched .status-main-icon { background-color: var(--color-watched); color: white; }
                .csb-status-container.show-wanted .status-main-icon { background-color: var(--color-wanted); color: white; }

                .action-buttons-wrapper { position: absolute; left: 0.5rem; top: 50%; transform: translateY(-50%); display: flex; align-items: center; max-width: 0; opacity: 0; visibility: hidden; pointer-events: none; transition: max-width 0.2s ease, opacity 0.2s ease, visibility 0s 0.2s; overflow: hidden; }
                .action-buttons { display: flex; align-items: center; background-color: var(--popover-bg); backdrop-filter: var(--popover-blur); padding: 0.4rem 0.6rem 0.4rem 2rem; border-radius: 2rem; white-space: nowrap; box-shadow: var(--popover-shadow); border: var(--popover-border); }
                .csb-status-container:hover .action-buttons-wrapper { opacity: 1; visibility: visible; max-width: 300px; pointer-events: auto; transition: max-width 0.3s ease, opacity 0.3s ease; }
                .csb-status-container:hover .status-main-icon { box-shadow: 0 4px 12px rgba(0,0,0,0.4); }

                .action-buttons .button { padding: 0.25rem 0.625rem; font-size: 0.8rem; border: none; border-radius: 0.25rem; background: rgba(128,128,128,0.15) !important; color: var(--popover-text) !important; cursor: pointer; margin: 0 0.25rem; transition: all 0.2s ease; }
                .action-buttons .button:hover { transform: translateY(-1px); }
                .action-buttons .button:active { transform: translateY(0); filter: brightness(0.9); }
                .action-buttons .btn-set-wanted:hover { background-color: var(--color-wanted) !important; color: #fff !important; }
                .action-buttons .btn-set-watched:hover { background-color: var(--color-watched) !important; color: #fff !important; }
                .action-buttons .btn-modify:hover { background-color: var(--color-modify) !important; color: #fff !important; }
                .action-buttons .btn-delete:hover { background-color: var(--color-delete) !important; color: #fff !important; }

                .star-arc-container { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 11; }
                .star-arc-container span { position: absolute; top: 50%; left: 50%; font-size: 0.7rem; color: var(--color-star); text-shadow: 0 0 2px black; transform-origin: center; }
                .star-arc-container span.is-filled { color: var(--color-star-filled); }
                .star-arc-container span:nth-child(1) { transform: translate(-50%, -50%) rotate(-60deg) translateY(-12px) rotate(60deg); }
                .star-arc-container span:nth-child(2) { transform: translate(-50%, -50%) rotate(-30deg) translateY(-12px) rotate(30deg); }
                .star-arc-container span:nth-child(3) { transform: translate(-50%, -50%) rotate(0deg) translateY(-12px) rotate(0deg); }
                .star-arc-container span:nth-child(4) { transform: translate(-50%, -50%) rotate(30deg) translateY(-12px) rotate(-30deg); }
                .star-arc-container span:nth-child(5) { transform: translate(-50%, -50%) rotate(60deg) translateY(-12px) rotate(-60deg); }

                .csb-preview-icon-container { position: absolute; top: 0.5rem; right: 0.5rem; z-index: 7; flex-shrink: 0; width: 2.25rem; height: 2.25rem; border-radius: 50%; display: flex; justify-content: center; align-items: center; color: var(--color-preview-no-icon); background-color: var(--color-preview-no); box-shadow: 0 2px 8px rgba(0,0,0,0.3); transition: opacity 0.15s ease-in-out, background-color 0.3s ease, color 0.3s ease; opacity: 0.55; outline: none; cursor: pointer; border: none; padding: 0; margin: 0; font-family: inherit; font-size: inherit; }
                .csb-preview-icon-container svg { width: 1.25rem; height: 1.25rem; }
                .csb-preview-icon-container:hover, .csb-preview-icon-container:focus-visible, .csb-preview-icon-container:active { opacity: 1; }
                .csb-preview-icon-container.is-loading svg { animation: jdbe-flip 1.5s ease-in-out infinite; }
                .csb-preview-icon-container.has-preview { background-color: var(--color-preview-has); color: white; }
                .csb-preview-icon-container.fetch-failed { background-color: var(--color-preview-failed); color: var(--color-preview-failed-icon); cursor: pointer; }
                .csb-preview-icon-container.fetch-error { background-color: var(--color-delete); color: white; cursor: pointer; }
                .state { display: none; }
                .csb-status-container.show-unmarked .state-unmarked, .csb-status-container.show-watched .state-watched, .csb-status-container.show-wanted .state-wanted { display: contents; }

                /* --- Popovers & Modals --- */
                .cover-modal-base { display: flex; justify-content: center; align-items: center; position: absolute; z-index: 10; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); backdrop-filter: blur(2px); flex-direction: column; gap: 0.625rem; pointer-events: auto; }
                .cover-modal-base .btn-cancel-rating,
                .cover-modal-base .button.is-light {
                    color: #fff !important;
                    background: rgba(255, 255, 255, 0.2) !important;
                }
                .cover-modal-base .btn-cancel-rating:hover,
                .cover-modal-base .button.is-light:hover {
                    background: rgba(255, 255, 255, 0.3) !important;
                }
                .detail-popover { position: absolute; right: 100%; top: 50%; margin-right: 8px; z-index: var(--z-popover); opacity: 0; transform: translateY(-50%) scale(0.95); transform-origin: right center; transition: opacity 0.2s, transform 0.2s; pointer-events: none; }
                .detail-popover.is-active { opacity: 1; transform: translateY(-50%) scale(1); pointer-events: auto; }
                #pm-status-popover, #pm-magnet-popover, #pm-video-popover, #pm-rating-popover { position: absolute; right: 45px; transform: translateY(-50%); z-index: var(--z-popover); }
                #pm-status-popover .action-buttons { padding: 0.4rem 1.5rem 0.4rem 0.6rem !important; max-width: 0; opacity: 0; overflow: hidden; transition: max-width 0.3s ease, opacity 0.2s ease; }
                #pm-status-popover.is-active .action-buttons { max-width: 300px; opacity: 1; pointer-events: auto; }

                .video-list, .magnet-list { background-color: var(--popover-bg); backdrop-filter: var(--popover-blur); border-radius: 8px; box-shadow: var(--popover-shadow); border: var(--popover-border); max-height: calc(100vh - 40px); overflow-y: auto; overscroll-behavior: contain; }
                .magnet-list { display: flex; flex-direction: column; min-width: 320px; max-width: 480px; width: auto; padding: 0; overflow-x: hidden; }
                .video-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; width: 280px; padding: 5px; }

                .popover-notice { text-align: center; padding: 6px 10px; font-size: 12px; border-bottom: 1px solid var(--notice-warn-border); background: var(--notice-warn-bg); color: var(--notice-warn-fg); grid-column: 1 / -1; }
                .popover-notice.is-success { background: var(--notice-ok-bg); color: var(--notice-ok-fg); border-bottom-color: var(--notice-ok-border); }
                .popover-error { padding: 15px; text-align: center; color: #f14668; grid-column: 1 / -1; }
                .mag-empty-text { margin-bottom: 10px; }
                .mag-goto-btn { display: inline-block; background: #ff79b0; color: #fff; padding: 8px 16px; border-radius: 4px; text-decoration: none; font-weight: bold; }
                .mag-goto-btn:hover { background: #e0609a; }
                .popover-action { text-align: center; font-weight: bold; cursor: pointer; justify-content: center; text-decoration: none; }
                .popover-action.is-sukebei { color: #ff79b0; }
                .popover-action.is-btsow { color: #3298dc; }
                .popover-action.is-bt4g { color: #9254de; }

                #pm-video-popover .video-list, #pm-magnet-popover .magnet-list { opacity: 0; transform: scale(0.95); transform-origin: right center; transition: opacity 0.2s, transform 0.2s; pointer-events: none; }
                #pm-video-popover.is-active .video-list, #pm-magnet-popover.is-active .magnet-list { opacity: 1; transform: scale(1); pointer-events: auto; }
                .detail-popover .video-list, .detail-popover .magnet-list { pointer-events: auto; }

                .rating-content { background-color: var(--popover-bg); backdrop-filter: var(--popover-blur); border-radius: 8px; box-shadow: var(--popover-shadow); border: var(--popover-border); padding: 8px 12px; opacity: 0; transform: scale(0.95) translateX(10px); transform-origin: right center; transition: opacity 0.2s, transform 0.2s; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 6px; }
                #pm-rating-popover.is-active .rating-content, .detail-popover.is-active .rating-content { opacity: 1; transform: scale(1) translateX(0); pointer-events: auto; }
                .rating-modal-container .rating-content { opacity: 1; transform: none; pointer-events: auto; }

                .rating-stars { display: flex; flex-direction: row-reverse; justify-content: center; gap: 2px; }
                .rating-stars label { font-size: 1.5rem; color: var(--color-star); cursor: pointer; transition: color 0.15s; margin: 0 2px !important; padding: 0 !important; line-height: 1; width: auto !important; flex: none !important; display: inline-block !important; }
                .rating-stars label:hover, .rating-stars label:hover ~ label { color: var(--color-star-filled); }
                .rating-stars input[type="radio"] { display: none; }
                .rating-stars input[type="radio"]:checked ~ label { color: var(--color-star-filled); }

                .btn-cancel-rating, .confirm-delete-modal .button.is-light { background: rgba(128,128,128,0.15) !important; color: var(--popover-text) !important; padding: 0.25rem 0.5rem; font-size: 0.7rem; border-radius: 0.25rem; border: none; cursor: pointer; margin-top: 0.3125rem; transition: all 0.2s ease; }
                .btn-cancel-rating:hover, .confirm-delete-modal .button.is-light:hover { background: rgba(128,128,128,0.3) !important; transform: translateY(-1px); }

                .confirm-delete-modal p { color: white; font-weight: bold; text-shadow: 0 0 3px rgba(0,0,0,0.5); }
                .confirm-delete-modal .buttons { display: flex; gap: 0.625rem; }
                .confirm-delete-modal-global p { color: var(--popover-text); font-weight: bold; }
                .confirm-delete-modal .is-danger { background-color: #ff3860; color: white; border: none; }

                /* --- Settings Modal --- */
                .jdbe-modal { position: fixed; z-index: var(--z-modal); top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); backdrop-filter: blur(5px); display: flex; justify-content: center; align-items: center; animation: jdbe-modal-fade-in 0.2s ease; }
                .jdbe-modal-content { background: var(--popover-bg); color: var(--popover-text); padding: 1.25rem; border-radius: 0.5rem; box-shadow: 0 0.3125rem 1rem rgba(0,0,0,0.3); position: relative; max-width: 480px; width: 90%; display: flex; flex-direction: column; border: var(--popover-border); }
                .jdbe-modal-close { position: absolute; top: 0.5rem; right: 0.5rem; font-size: 1.5rem; border: none; background: transparent; cursor: pointer; color: var(--popover-text); }
                .jdbe-modal-body .jdbe-setting-row { display: flex; align-items: center; margin: 4px 0; gap: 8px; }
                .jdbe-custom-sites-container { border: var(--popover-border); padding: 0; border-radius: 4px; background: transparent; max-height: 200px; overflow-y: auto; text-align: left; display: flex; flex-direction: column; gap: 0; }
                .jdbe-custom-site-row { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-bottom: var(--popover-border); background: transparent; gap: 8px; }
                .jdbe-custom-site-row:last-child { border-bottom: none; }
                .jjs-btn-sort { padding: 0 4px; height: 20px; font-size: 11px; cursor: pointer; background: var(--popover-bg); color: var(--popover-text); border: var(--popover-border); border-radius: 3px; }
                .jjs-btn-sort:disabled { opacity: 0.3; cursor: not-allowed; }
                .jdbe-modal-body label { flex: 1; display: flex; align-items: center; user-select: none; min-width: 150px; }
                .jdbe-modal-body input[type="checkbox"] { margin-right: 8px; }
                .jdbe-modal-body input[type="number"], #c-name, #c-url { width: 70px; padding: 4px; border: var(--popover-border); border-radius: 4px; background: var(--popover-bg); color: var(--popover-text); }
                #c-name, #c-url { width: 100px; }
                .jdbe-modal-body .jdbe-setting-row.is-indented { padding-left: 20px; }
                .jdbe-modal-body .jdbe-setting-desc { font-size: 11px; color: #888; margin-left: 8px; }
                .jdbe-modal-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 1.25rem; border-top: var(--popover-border); padding-top: 0.75rem; position: relative; }
                .jdbe-modal-footer .jdbe-action-buttons { display: flex; gap: 8px; }
                .jdbe-modal-footer .jdbe-action-buttons .button { border-radius: 4px; }
                .jdbe-help-icon { display: inline-flex; justify-content: center; align-items: center; width: 14px; height: 14px; border-radius: 50%; background-color: #aaa; color: white; font-size: 10px; font-weight: bold; margin-left: 6px; cursor: help; user-select: none; font-style: normal; }
                .jdbe-help-icon.is-warning { background-color: #ffdd57; color: rgba(0,0,0,0.8); }

                /* --- Main Page Enhancements --- */
                body.jdbe-highlight-disabled .item a.box, body.jdbe-highlight-disabled .item div.box { background-color: transparent !important; }
                body.jdbe-status-disabled .cover-status-buttons { display: none !important; }
                body.jdbe-preview-disabled .csb-preview-icon-container, body.jdbe-preview-disabled #global-preview-launcher-container { display: none !important; }
                body.jdbe-preview-disabled + #sort-by-heat-btn-container { bottom: 1.7rem; }
                body.jdbe-hide-low-score-enabled .item[data-jdbe-hide="true"] { display: none !important; }

                .jdbe-toast { position: fixed; left: 50%; transform: translateX(-50%); bottom: 2rem; background: rgba(0,0,0,0.85); color: #fff; padding: 0.5rem 0.75rem; border-radius: 0.5rem; z-index: var(--z-toast); font-size: 0.85rem; box-shadow: 0 4px 12px rgba(0,0,0,0.35); animation: jdbe-modal-fade-in 0.2s; }
                .jdbe-privacy-note { display:inline-block; margin-left: 8px; color:#999; font-size: 12px; }

                .vid-item, .mag-item { padding: 8px 12px; border-bottom: 1px solid var(--item-divider); color: var(--popover-text); text-decoration: none !important; display: flex; align-items: center; gap: 8px; transition: background 0.2s; font-size: 13px; cursor: pointer; text-align: left; }
                .vid-item:last-child, .mag-item:last-child { border-bottom: none; }
                .vid-item:hover, .mag-item:hover { background: rgba(128,128,128,0.2); color: var(--popover-text); }
                .vid-item.is-loading { opacity: 0.6; pointer-events: none; }
                .vid-item.is-loading::after { content: ""; width: 12px; height: 12px; border: 2px solid #ccc; border-top-color: transparent; border-radius: 50%; animation: jdbe-spin 1s linear infinite; margin-left: auto; }
                .vid-status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
                .vid-status-dot.success { background: #48c78e; box-shadow: 0 0 5px #48c78e; }
                .vid-status-dot.fail { background: #ff3860; }
                .vid-status-dot.checking { background: #ffc107; animation: jdbe-pulse 1s infinite; }
                .vid-status-dot.empty { background: transparent; border: 2px solid #888; box-sizing: border-box; }
                .vid-divider { height: 1px; background: rgba(128,128,128,0.3); margin: 4px 0; grid-column: 1 / -1; }
                .vid-section-title { font-size: 10px; color: #888; padding: 4px 12px; text-transform: uppercase; letter-spacing: 1px; grid-column: 1 / -1; }

                .mag-row { display: flex; align-items: center; justify-content: flex-start; gap: 5px; overflow: hidden; width: 100%; }
                .mag-meta { display: flex; justify-content: flex-start; gap: 15px; font-size: 11px; }
                .mag-size { color: #48c78e; font-weight: bold; white-space: nowrap; }
                .mag-date { color: #888; white-space: nowrap; }
                .mag-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--popover-text); flex: 1; min-width: 0; max-width: 250px; }
                .mag-tag-zh { background: #fa6699; color: white; padding: 1px 3px; border-radius: 2px; font-size: 10px; margin-right: 4px; vertical-align: middle; flex-shrink: 0; }
                .mag-empty { padding: 15px; text-align: center; color: #888; }
                .mag-source-tag { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 10px; font-weight: bold; color: #fff; vertical-align: middle; text-transform: uppercase; flex-shrink: 0; }
                .source-nyaa { background-color: #48c78e; }
                .source-btsow { background-color: #3298dc; }
                .source-bt4g { background-color: #9254de; }
                .source-javdb { background-color: #ffc107; color: #333 !important; }

                /* --- Global Launchers --- */
                #global-preview-launcher-container { position: fixed; bottom: 1.7rem; right: 0; z-index: var(--z-launcher); transition: transform 0.3s ease; }
                #global-preview-launcher-container .button { width: 2.45rem; height: 1.7rem; font-size: 0.8rem; background-color: var(--color-preview-failed); color: var(--color-preview-failed-icon); border: none; padding: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background-color 0.3s ease; }
                #global-preview-launcher-container.is-unseen .button { background-color: var(--color-preview-has); color: white; }
                #global-preview-launcher-container.is-unseen .button:hover { background-color: #3ec480; }
                #global-preview-launcher-container.is-loading .button { background-color: var(--color-unmarked); color: var(--color-unmarked-icon); }
                #global-preview-launcher-container.is-error .button { background-color: var(--color-delete); color: white; }
                #global-preview-launcher-container .button svg { width: 1rem; height: 1rem; }

                #sort-by-heat-btn-container { position: fixed; bottom: 1.7rem; right: 0; z-index: var(--z-launcher-secondary); }
                #sort-by-heat-btn-container + #global-preview-launcher-container { bottom: calc(1.7rem + 1.7rem + 4px); }
                #sort-by-heat-btn-container .button { width: 2.45rem; height: 1.7rem; font-size: 0.8rem; background-color: #fa6699; color: white; border: none; padding: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; }

                .detail-launcher-btn { position: fixed; right: 0; z-index: var(--z-launcher); transition: transform 0.3s ease; }
                .detail-launcher-btn .button { width: 2.45rem; height: 1.7rem; font-size: 0.8rem; border: none; padding: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background-color 0.3s ease; }
                .detail-launcher-btn .button svg { width: 1rem; height: 1rem; }
                #detail-video-launcher { bottom: calc(1.7rem + 1.7rem + 4px + 1.7rem + 4px); }
                #detail-video-launcher .button { background-color: #9254de; color: white; }
                #detail-video-launcher .button:hover { background-color: #7c3aed; }
                #detail-magnet-launcher { bottom: calc(1.7rem + 1.7rem + 4px); }
                #detail-magnet-launcher .button { background-color: #f59e0b; color: white; }
                #detail-magnet-launcher .button:hover { background-color: #d97706; }

                /* --- Preview Modal (pm) Components --- */
                .jdbe-modal-v2 { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 9990; }
                .pm-backdrop { position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--pm-backdrop); backdrop-filter: blur(2px); z-index: var(--pm-z-backdrop); cursor: zoom-out; transition: background 0.3s; }
                #pm-sidebar { position: absolute; top: 0; left: 0; width: var(--pm-thumb-list-width); height: var(--pm-thumb-list-height); background: var(--pm-sidebar-bg); backdrop-filter: blur(5px); z-index: 9994; transition: transform 0.3s ease, background 0.3s; border-right: var(--popover-border); box-shadow: 2px 0 10px rgba(0,0,0,0.1); }
                #pm-sidebar.is-collapsed { transform: translateX(-100%); pointer-events: none; }
                #pm-main-view.is-sidebar-collapsed { padding-left: 0; }
                #pm-sidebar-list { width: 100%; height: 100%; overflow-y: auto; overflow-x: hidden; padding: 10px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; overscroll-behavior: contain; }
                #pm-sidebar-list .thumbnail { flex: 0 0 auto; width: 100%; aspect-ratio: 16/9; background: var(--pm-thumb-bg); cursor: pointer; border: 2px solid transparent; border-radius: 4px; overflow: hidden; position: relative; height: auto !important; align-self: flex-start; transition: background 0.3s; }
                #pm-sidebar-list .thumbnail.is-active { border-color: #00bfff; box-shadow: 0 0 8px rgba(0, 191, 255, 0.6); }
                #pm-sidebar-list .thumbnail.is-unseen::after { content: ''; position: absolute; top: 4px; right: 4px; width: 8px; height: 8px; background: #ff3860; border-radius: 50%; box-shadow: 0 0 4px rgba(0,0,0,0.5); pointer-events: none; }
                #pm-sidebar-list .thumbnail img { width: 100%; height: 100%; object-fit: cover; opacity: 0.7; transition: opacity 0.2s; display: block; }
                #pm-sidebar-list .thumbnail:hover img, #pm-sidebar-list .thumbnail.is-active img { opacity: 1; }

                #pm-main-view { position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow-y: auto; overflow-x: hidden; padding: 0; box-sizing: border-box; z-index: 9991; overscroll-behavior: contain; }
                #pm-main-image { width: var(--pm-default-img-width); height: auto; max-width: none; max-height: none; object-fit: contain; box-shadow: 0 8px 30px rgba(0,0,0,0.5); border-radius: 4px; cursor: default; }
                #pm-content { position: relative; width: 100%; min-height: calc(100% + 20px); display: flex; justify-content: center; align-items: center; padding: 50px 0; box-sizing: border-box; }

                #pm-image-error-overlay { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--pm-text); z-index: 1; }
                #pm-image-error-overlay svg { width: 48px; height: 48px; }
                #pm-image-error-overlay button { background: var(--pm-sidebar-bg); color: var(--pm-text); border: var(--popover-border); padding: 8px 12px; border-radius: 4px; cursor: pointer; transition: all 0.2s ease; }
                #pm-image-error-overlay button:hover { filter: brightness(0.9); }

                #pm-meta-overlay { position: absolute; top: 0; left: 0; width: 100%; padding: 15px; padding-left: calc(var(--pm-thumb-list-width) + 20px); background: linear-gradient(to bottom, var(--pm-sidebar-bg), transparent); color: var(--pm-text); opacity: 1; transition: opacity 0.3s, padding-left 0.3s ease; pointer-events: none; z-index: 9993; }
                .pm-simple-mode #pm-meta-overlay, .jdbe-modal-v2.sidebar-collapsed #pm-meta-overlay { padding-left: 20px; }

                /* --- Gallery Strip --- */
                #pm-gallery-strip { display: flex; gap: 10px; overflow-x: auto; padding: 12px; width: max-content; max-width: 90vw; justify-content: flex-start; scrollbar-width: none; position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); background: rgba(0, 0, 0, 0.6); border-radius: 12px; backdrop-filter: blur(10px); z-index: 9999; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 10px 30px rgba(0,0,0,0.5); pointer-events: auto; }
                #pm-gallery-strip::-webkit-scrollbar { display: none; }
                .pm-gallery-thumb { height: 60px; border-radius: 6px; cursor: pointer; opacity: 0.5; transition: all 0.2s; border: 2px solid transparent; flex-shrink: 0; object-fit: cover; max-width: 100px; }
                .pm-gallery-thumb:hover, .pm-gallery-thumb.is-active { opacity: 1; border-color: #3298dc; transform: scale(1.05); }

                .pm-meta-title { font-size: 1.1em; font-weight: bold; margin-bottom: 4px; text-shadow: 1px 1px 2px rgba(0,0,0,0.2); pointer-events: auto; }
                .pm-meta-info { font-size: 0.9em; display: flex; gap: 15px; opacity: 0.9; text-shadow: 1px 1px 2px rgba(0,0,0,0.2); }
                .pm-meta-code { text-decoration: underline; cursor: pointer; pointer-events: auto; }
                .pm-meta-code:hover { color: #3298dc; }

                #pm-controls { position: fixed; top: 50%; right: 15px; transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px; z-index: var(--pm-z-ui); transition: bottom 0.3s ease, right 0.3s ease, top 0.3s ease, transform 0.3s ease; }
                .pm-btn { width: 40px; height: 40px; border-radius: 50%; background: var(--pm-btn-bg); color: var(--pm-text); border: var(--popover-border); cursor: pointer; display: flex; justify-content: center; align-items: center; box-shadow: 0 2px 5px rgba(0,0,0,0.2); transition: all 0.2s ease; }
                .pm-btn:hover { filter: brightness(0.9); transform: scale(1.1); }
                .pm-btn:disabled { opacity: 0.3; cursor: not-allowed; transform: none; background: var(--pm-sidebar-bg); }
                .pm-btn svg { width: 24px; height: 24px; }
                #pm-btn-video svg, #pm-btn-magnet svg { width: 20px; height: 20px; }
                #pm-btn-close { position: fixed; top: 10px; right: 15px; z-index: var(--pm-z-ui); font-size: 24px; width: 40px; height: 40px; }
                #pm-btn-toggle { position: fixed; z-index: var(--z-toggle); left: var(--pm-thumb-list-width); top: 50%; transform: translateY(-50%) translateX(10px); transition: transform 0.3s ease, left 0.3s ease, top 0.3s ease; }
                #pm-sidebar.is-collapsed + #pm-btn-toggle { left: 0; transform: translateY(-50%) translateX(10px); }
                #pm-btn-status { border: none; background-color: var(--color-unmarked) !important; color: var(--color-unmarked-icon) !important; position: relative; overflow: hidden; }
                #pm-btn-status:hover { transform: scale(1.1); box-shadow: 0 4px 12px rgba(0,0,0,0.4); }
                #pm-btn-status.is-watched { background-color: var(--color-watched) !important; color: white !important; }
                #pm-btn-status.is-wanted { background-color: var(--color-wanted) !important; color: white !important; }
            `;
            GM_addStyle(cssStyles);
        },
        init() {
            State.settings = { ...DEFAULT_SETTINGS, ...GM_getValue(CONFIG.SETTINGS_KEY, {}) };
            State.isDetailPage = /\/v\/[^/]+$/.test(window.location.pathname);
            State.isWantWatchPage = window.location.pathname.startsWith('/users/want_watch_videos');
            State.isLoggedIn = !!document.querySelector('a[href="/logout"]');

            if (State.isDetailPage) {
                const detailSelector = '.video-meta-panel .movie-panel-info .panel-block.first-block .value';
                State.detailCode = Utils.normalizeCode(document.querySelector(detailSelector)?.textContent);
                State.detailVideoId = window.location.pathname.match(/\/v\/([^/]+)$/)?.[1] || null;
            }

            CacheSys.load();
            this.injectStyles();
            Theme.init();
            document.documentElement.style.setProperty('--pm-default-img-width', `${State.settings.previewWidth}vw`);

            GM_registerMenuCommand(T('settings'), () => SettingsCore.openModal());
            GM_registerMenuCommand(T('clearPreviewCache'), () => {
                CacheSys.clearType('preview');
                UI.toast(T('cacheCleared'));
                document.querySelectorAll('.csb-preview-icon-container').forEach(i => UI.applyPreviewIconState(i, 'unmarked'));
            });
            GM_registerMenuCommand(T('clearAllCache'), () => {
                CacheSys.clearAll();
                UI.toast(T('allcacheCleared'));
                location.reload();
            });

            this.createSortBtn();
            this.createGlobalLauncherDOM();
            this.updateVisibility();

            const pendingTargets = new Set();
            const processPending = Utils.debounce(() => {
                if (pendingTargets.size > 0) {
                    pendingTargets.forEach(t => {
                        t.dataset.highlightProcessed = 'false';
                        this.processItem(t);
                    });
                    pendingTargets.clear();
                    this.createSortBtn();
                    UI.updateGlobalLauncher();
                }
            }, 150);

            new MutationObserver(muts => {
                muts.forEach(m => {
                    m.addedNodes.forEach(n => {
                        if (n.nodeType !== 1) return;
                        if (n.matches?.(CONFIG.ITEM_SELECTOR)) pendingTargets.add(n);
                        const found = n.querySelectorAll?.(CONFIG.ITEM_SELECTOR);
                        if(found && found.length) found.forEach(t => pendingTargets.add(t));
                    });
                });
                processPending();
            }).observe(document.body, { childList: true, subtree: true });

            document.querySelectorAll(CONFIG.ITEM_SELECTOR).forEach(i => this.processItem(i));
            this.bindGlobalEvents();

            if (State.isDetailPage) {
                const rSec = document.querySelector('.review-title');
                if (rSec) {
                    new MutationObserver(() => {
                        const parsed = JavDB.parseDocStatus(document);
                        const vid = State.detailVideoId;
                        const code = State.detailCode;
                        if (vid && parsed) CacheSys.update(code, { videoId: vid, userStatus: parsed });
                    }).observe(rSec, { childList: true, subtree: true, characterData: true });
                }
            }
        },
        createGlobalLauncherDOM() {
            if (document.getElementById('global-preview-launcher-container')) return;
            const c = document.createElement('div');
            c.id = 'global-preview-launcher-container';
            c.style.display = 'none';
            c.innerHTML = `<a class="button" title="${T('previewLauncher')}">${Icons.preview}</a>`;
            c.onclick = ev => {
                ev.preventDefault();
                if (State.isDetailPage) {
                    const code = State.detailCode;
                    if (!code) return UI.toast(T('noPreview'));
                    if (CacheSys.get(code)?.preview?.status) return ModalView.open(code);

                    UI.toast(T('fetching'));
                    UI.updateGlobalLauncher('loading');
                    PreviewSys.fetch(code).then(r => {
                        if (r.status === 'success') ModalView.open(code);
                        else UI.toast(T('noPreview'));
                        UI.updateGlobalLauncher(r.status);
                    });
                    return;
                }

                const ents = CacheSys.getAll()
                    .filter(e => e.preview?.status)
                    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

                if (!ents.length) return UI.toast(T('noPreview'));
                ModalView.open((ents.find(e => !e.preview.viewed) || ents[0]).code);
            };

            const sBtn = document.getElementById('sort-by-heat-btn-container');
            if (sBtn) {
                sBtn.after(c);
            } else {
                document.body.appendChild(c);
            }
            UI.updateGlobalLauncher();

            if (State.isDetailPage) {
                const code = State.detailCode;
                if (!code) return;

                const vBtn = document.createElement('div');
                vBtn.id = 'detail-video-launcher';
                vBtn.className = 'detail-launcher-btn';
                vBtn.innerHTML = `<a class="button" style="background:#9254de;color:#fff">${Icons.video}</a>`;
                vBtn.onclick = e => {
                    if (e.target.closest('.detail-popover')) return;
                    e.preventDefault();
                    e.stopPropagation();
                    VideoSys.showPopover(vBtn, code, { pid: 'detail-vid-pop', mid: 'detail-mag-pop', dpfx: 'detail-dot', btn: vBtn.querySelector('.button') });
                };

                const mBtn = document.createElement('div');
                mBtn.id = 'detail-magnet-launcher';
                mBtn.className = 'detail-launcher-btn';
                mBtn.innerHTML = `<a class="button" style="background:#f59e0b;color:#fff">${Icons.magnet}</a>`;
                mBtn.onclick = e => {
                    if (e.target.closest('.detail-popover')) return;
                    e.preventDefault();
                    e.stopPropagation();
                    MagnetSys.showPopover(mBtn, code, { pid: 'detail-mag-pop', vidId: 'detail-vid-pop', btn: mBtn.querySelector('.button') });
                };
                c.before(mBtn);
                c.before(vBtn);
            }
        },
        createSortBtn() {
            if (document.getElementById('sort-by-heat-btn-container') || !document.querySelector(CONFIG.ITEM_SELECTOR)) return;
            const c = document.createElement('div');
            c.id = 'sort-by-heat-btn-container';
            c.innerHTML = `<a class="button" style="background:#fa6699;color:#fff">${T('sort')}</a>`;
            c.onclick = e => {
                e.preventDefault();
                const cns = document.querySelectorAll('.movie-list, .is-user-page .columns.is-multiline');
                if (!cns.length) return;
                const items = Array.from(document.querySelectorAll(CONFIG.ITEM_SELECTOR)).sort((a, b) => {
                    if (State.isWantWatchPage) {
                        const magA = a.dataset.hasMagnet === 'true' ? 1 : 0;
                        const magB = b.dataset.hasMagnet === 'true' ? 1 : 0;
                        if (magA !== magB) return magB - magA;
                    }
                    return parseFloat(b.dataset.heat || 0) - parseFloat(a.dataset.heat || 0);
                });
                items.forEach(i => cns[0].appendChild(i));
                window.scrollTo({
                    top: cns[0].getBoundingClientRect().top + window.scrollY - (document.querySelector('.navbar.is-fixed-top')?.offsetHeight || CONFIG.DEFAULT_NAVBAR_HEIGHT),
                    behavior: 'smooth'
                });
            };
            document.body.appendChild(c);
            this.updateVisibility();
        },
        updateVisibility() {
            document.body.classList.toggle('jdbe-highlight-disabled', !State.settings.highlight);
            document.body.classList.toggle('jdbe-status-disabled', !State.settings.status);
            document.body.classList.toggle('jdbe-preview-disabled', !State.settings.enablePreview);
            document.body.classList.toggle('jdbe-hide-low-score-enabled', State.settings.hideLowScore);

            const sb = document.getElementById('sort-by-heat-btn-container');
            if (sb) {
                sb.style.display = (State.settings.sort && State.settings.highlight && document.querySelector(CONFIG.ITEM_SELECTOR)) ? 'block' : 'none';
            }
            UI.updateGlobalLauncher();
        },
        processItem(item) {
            const code = item.dataset.code || Utils.normalizeCode(item.querySelector('.video-title strong')?.textContent);
            if (code && !item.dataset.code) item.dataset.code = code;

            if (State.settings.highlight && item.dataset.highlightProcessed !== 'true') {
                item.dataset.highlightProcessed = 'true';
                const el = item.querySelector('a.box, div.box');
                const scoreEl = item.querySelector('.score .value');
                let weight = 0;
                delete item.dataset.heatColor;

                if (scoreEl) {
                    const m_txt = (scoreEl.textContent || '').match(/([\d.]+)\s*\/\s*5[^\d]*?(\d+)|([\d.]+)[^\d]+(\d+)|评分[:：]\s*([\d.]+)[^\d]+(\d+)/);
                    if (m_txt) {
                        const score = parseFloat(m_txt[1] || m_txt[3] || m_txt[5]);
                        const rb = parseInt(m_txt[2] || m_txt[4] || m_txt[6], 10);
                        const min = State.settings.heatmapMin;
                        const thr = State.settings.ratedByThreshold;

                        weight = (rb * score + thr * min) / (rb + thr);
                        if (score >= min) {
                            let heat = Math.pow(Math.max(0, Math.min(1, (weight - min) / (State.settings.heatmapMax - min))), State.settings.heatmapCurveFactor);
                            const r = heat > 0.5 ? Math.round(255 * ((heat - 0.5) * 2)) : 0;
                            const g = heat < 0.5 ? Math.round(255 * (heat * 2)) : Math.round(255 * (1 - (heat - 0.5) * 2));
                            const b = heat < 0.5 ? Math.round(255 * (1 - (heat * 2))) : 0;
                            item.dataset.heatColor = `rgba(${r},${g},${b},0.5)`;
                        }
                    }
                }
                item.dataset.heat = String(weight);
                if (el) el.style.backgroundColor = item.dataset.heatColor || '';
            }
            if (State.settings.highlight) {
                item.dataset.jdbeHide = (parseFloat(item.dataset.heat || 0) > 0 && parseFloat(item.dataset.heat || 0) < State.settings.heatmapMin) ? 'true' : 'false';
            }

            if (!item.dataset.magnetChecked) {
                item.dataset.magnetChecked = 'true';
                let hasMag = false;
                const tags = item.querySelectorAll('.tag');
                for (let i = 0; i < tags.length; i++) {
                    if (tags[i].textContent.includes('磁')) {
                        hasMag = true;
                        break;
                    }
                }
                item.dataset.hasMagnet = hasMag ? 'true' : 'false';
            }

            const cover = item.querySelector('.cover');
            if (cover && State.settings.enablePreview && !item.dataset.previewUiProcessed) {
                item.dataset.previewUiProcessed = 'true';
                if (!cover.querySelector('.csb-preview-icon-container')) {
                    cover.insertAdjacentHTML('beforeend', Tpl.previewIcon);
                }
                const ic = cover.querySelector('.csb-preview-icon-container');
                const e = CacheSys.get(code)?.preview;
                if (e?.status) UI.applyPreviewIconState(ic, e.status);
            }

            const anchor = Utils.getAnchorFromItem(item);
            if (State.settings.status && anchor && cover && !item.dataset.statusUiProcessed) {
                item.dataset.statusUiProcessed = 'true';
                if (!cover.querySelector('.cover-status-buttons')) {
                    cover.insertAdjacentHTML('beforeend', Tpl.statusButtons);
                }
                const vid = anchor.href.split('/').pop();
                if (State.isWantWatchPage) {
                    const del = item.querySelector('.meta-buttons a[data-method="delete"][href*="/reviews/"]');
                    const revId = del ? del.href.match(/\/reviews\/(\d+)/)?.[1] : '';
                    if (vid) {
                        CacheSys.update(code, { videoId: vid, userStatus: { status: 'wanted', rating: 0, reviewId: revId } });
                        JavDB.applyStatusToUI(item, CacheSys.get(code).userStatus);
                    }
                } else if (CacheSys.get(code)?.userStatus?.status) {
                    JavDB.applyStatusToUI(item, CacheSys.get(code).userStatus);
                    if (CacheSys.get(code).userStatus.status !== 'unmarked') {
                        item.classList.add('status-ui-persist');
                        item.querySelector('.cover-status-buttons').style.pointerEvents = 'auto';
                    }
                }
            }

            if (State.isWantWatchPage && !item.querySelector('.inline-video-launcher-btn')) {
                const tags = item.querySelector('.tags.has-addons');
                if (tags && tags.children.length > 0) {
                    const btn = document.createElement('div');
                    btn.className = 'tag inline-video-launcher-btn';
                    btn.style.cssText = 'background:#9254de;color:#fff;cursor:pointer;margin-left:6.4px;padding:0;width:32px;border:none;position:relative';
                    btn.innerHTML = Icons.video;
                    btn.querySelector('svg').style.width = '14px';
                    btn.querySelector('svg').style.height = '14px';
                    btn.onclick = ev => {
                        if (ev.target.closest('.detail-popover')) return;
                        ev.preventDefault();
                        ev.stopPropagation();
                        VideoSys.showPopover(btn, code, {
                            pid: `in-vid-${code}`,
                            mid: `in-mag-${code}`,
                            dpfx: 'in-dot',
                            style: { position: 'absolute', right: '100%', top: '50%', transform: 'translateY(-50%)', zIndex: '10000', marginRight: '8px' },
                            btn: btn
                        });
                    };
                    tags.appendChild(btn);
                }
            }
        },
        bindGlobalEvents() {
            const body = document.body;
            let hoverTmr;

            body.addEventListener('pointerover', e => {
                const i = e.target.closest?.(CONFIG.ITEM_SELECTOR);
                if (!i || (e.relatedTarget && i.contains(e.relatedTarget))) return;
                State.hoveredItem = i;
                clearTimeout(hoverTmr);
                hoverTmr = setTimeout(() => {
                    if (i.dataset.modalOpen === 'true') return;
                    const o = i.querySelector('.cover-status-buttons');
                    if (o) o.style.pointerEvents = 'auto';
                    if (!State.settings.hideOnMouseLeave) i.classList.add('status-ui-persist');
                    if (!i.dataset.statusChecked) JavDB.fetchItemData(i);
                }, State.settings.fetchDelay);
            });

            body.addEventListener('pointerout', e => {
                const i = e.target.closest?.(CONFIG.ITEM_SELECTOR);
                if (!i || (e.relatedTarget && i.contains(e.relatedTarget))) return;
                if (State.hoveredItem === i) State.hoveredItem = null;
                clearTimeout(hoverTmr);
                if (State.settings.hideOnMouseLeave && i.dataset.modalOpen !== 'true') {
                    const o = i.querySelector('.cover-status-buttons');
                    if (o) o.style.pointerEvents = 'none';
                    i.classList.remove('status-ui-persist');
                }
            });

            document.addEventListener('pointerdown', e => {
                document.querySelectorAll('.detail-popover.is-active, [id$="-popover"].is-active').forEach(p => {
                    if (p.parentElement && !p.parentElement.contains(e.target)) {
                        p.classList.remove('is-active');
                        setTimeout(() => p.remove(), 200);
                    }
                });
            }, true);

            body.addEventListener('click', e => {
                const i = e.target.closest?.(CONFIG.ITEM_SELECTOR);
                if (!i) return;
                const ic = e.target.closest('.csb-preview-icon-container');
                const btnWan = e.target.closest('.btn-set-wanted');
                const btnWat = e.target.closest('.js-set-watched, .btn-modify');
                const btnDel = e.target.closest('.js-delete');

                if (!ic && !btnWan && !btnWat && !btnDel) return;

                e.preventDefault();
                e.stopPropagation();

                if (ic) {
                    PreviewSys.triggerItem(i, ic);
                } else {
                    const vid = Utils.getVideoIdFromItem(i);
                    if (!vid) return;
                    if (btnWan) {
                        JavDB.updateReviewStatus('wanted', vid, i);
                    } else if (btnWat) {
                        JavDB.showRatingModal(i, vid);
                    } else if (btnDel) {
                        const h = `
                            <p>${T('confirmDelete')}</p>
                            <div class="buttons">
                                <button class="button is-danger" id="d-btn">${T('confirm')}</button>
                                <button class="button is-light" id="c-btn">${T('cancel')}</button>
                            </div>`;
                        const { modal, close } = UI.Modal.createCover(i, 'confirm-delete-modal', h) || {};
                        if (modal) {
                            modal.querySelector('#d-btn').onclick = () => { JavDB.updateReviewStatus('delete', vid, i); close(); };
                            modal.querySelector('#c-btn').onclick = close;
                        }
                    }
                }
            }, true);

            body.addEventListener('keydown', e => {
                const ic = e.target.closest?.('.csb-preview-icon-container');
                if (!ic || (e.key !== 'Enter' && e.key !== ' ')) return;
                e.preventDefault();
                e.stopPropagation();
                const i = ic.closest(CONFIG.ITEM_SELECTOR);
                if (i) PreviewSys.triggerItem(i, ic);
            }, true);

            document.addEventListener('keydown', e => {
                if (State.settings.disableShortcuts) return;
                if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable) return;

                if (State.hoveredItem) {
                    const i = State.hoveredItem;
                    const vid = Utils.getVideoIdFromItem(i);
                    const code = i.dataset.code;
                    if (!vid || !code || i.dataset.modalOpen === 'true') return;

                    const key = e.key.toLowerCase();
                    const cover = i.querySelector('.cover');

                    if (key === 'w') {
                        e.preventDefault();
                        JavDB.updateReviewStatus('wanted', vid, i);
                    } else if (key === 'e') {
                        e.preventDefault();
                        JavDB.showRatingModal(i, vid);
                    } else if (key === 'v') {
                        e.preventDefault();
                        if (document.getElementById(`sc-vid-${code}`)) return;
                        VideoSys.showPopover(cover || i, code, { pid: `sc-vid-${code}`, mid: `sc-mag-${code}`, dpfx: 'sc-dot', style: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 11000 }, btn: null });
                    } else if (key === 'm') {
                        e.preventDefault();
                        if (document.getElementById(`sc-mag-${code}`)) return;
                        MagnetSys.showPopover(cover || i, code, { pid: `sc-mag-${code}`, vidId: `sc-vid-${code}`, style: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 11000 }, btn: null });
                    }
                }
            });
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => Core.init());
    } else {
        Core.init();
    }

})();