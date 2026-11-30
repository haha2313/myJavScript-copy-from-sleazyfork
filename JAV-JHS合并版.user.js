// ==UserScript==
// @name         JAV-JHS
// @namespace    JAV-JHS
// @version      3.3.6.031
// @author       JAV-JHS & blc
// @description  Jav-鉴黄师(JAV-JHS v3.3.6.031) 为主 + JavScript(blc v4.6.2) 合并：收藏、屏蔽、标记已下载; 屏蔽标签/演员、同步收藏演员、新作品检测; 免VIP热播、Top250、Fc2ppv、所有评论、相关清单; 云盘备份、以图识图、字幕搜索; 番号快捷跳转(#jump#)、镜像自适应、预览视频抓取、多站磁力、MGS/JavLibrary 评分、标题翻译、115 离线下载。JavDb|JavBus 及全站兼容
// @license      MIT
// @icon         https://javdb.com/favicon-32x32.png
// @match        https://javdb.com/*
// @match        https://www.javbus.com/*
// @include      https://javdb*.com/*
// @include      https://*javbus*/*
// @include      https://*javsee*/*
// @include      https://*seejav*/*
// @include      https://javtrailers.com/*
// @include      https://subtitlecat.com/*
// @include      *
// @exclude      https://*javbus*/forum/*
// @exclude      https://*javbus*/*actresses
// @exclude      https://*javsee*/forum/*
// @exclude      https://*javsee*/*actresses
// @exclude      https://*seejav*/forum/*
// @exclude      https://*seejav*/*actresses
// @require      https://update.greasyfork.org/scripts/515994/1478507/gh_2215_make_GM_xhr_more_parallel_again.js
// @require      https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js
// @require      https://cdn.jsdelivr.net/npm/tabulator-tables@6.3.1/dist/js/tabulator.min.js
// @require      https://cdn.jsdelivr.net/npm/layui-layer@1.0.9/dist/layer.min.js
// @require      https://cdn.jsdelivr.net/npm/blueimp-md5@2.19.0/js/md5.min.js
// @require      https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.js
// @require      https://cdn.jsdelivr.net/npm/localforage@1.10.0/dist/localforage.min.js
// @require      https://cdn.jsdelivr.net/npm/viewerjs@1.11.1/dist/viewer.min.js
// @require      https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js
// @connect      xunlei.com
// @connect      geilijiasu.com
// @connect      ja.wikipedia.org
// @connect      beta.magnet.pics
// @connect      jdforrepam.com
// @connect      cc3001.dmm.co.jp
// @connect      cc3001.dmm.com
// @connect      www.dmm.co.jp
// @connect      www.dmm.com
// @connect      api.dmm.com
// @connect      special.dmm.co.jp
// @connect      adult.contents.fc2.com
// @connect      fc2ppvdb.com
// @connect      123av.com
// @connect      u3c3.com
// @connect      u9a9.com
// @connect      btsow.lol
// @connect      sukebei.nyaa.si
// @connect      javstore.net
// @connect      javbest.net
// @connect      missav.live
// @connect      jable.tv
// @connect      www.av.gl
// @connect      jav.rs
// @connect      javtrailers.com
// @connect      javdb.com
// @connect      javbus.com
// @connect      supjav.com
// @connect      115.com
// @connect      127.0.0.1
// @connect      *
// @grant        unsafeWindow
// @grant        GM_removeValueChangeListener
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_getResourceURL
// @grant        GM_xmlhttpRequest
// @grant        GM_notification
// @grant        GM_setClipboard
// @grant        GM_deleteValue
// @grant        GM_addElement
// @grant        GM_listValues
// @grant        GM_openInTab
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_info
// @resource     success https://s1.ax1x.com/2022/04/01/q5l2LD.png
// @resource     info https://s1.ax1x.com/2022/04/01/q5lyz6.png
// @resource     warn https://s1.ax1x.com/2022/04/01/q5lgsO.png
// @resource     error https://s1.ax1x.com/2022/04/01/q5lcQK.png
// @run-at       document-idle
// ==/UserScript==


/* ==========================================================================================
 *  模块 A（附加）：JavScript (blc) v4.6.2
 *  原始 IIFE 原样保留，未做任何改动 / 未包裹 / 未延迟。
 * ========================================================================================== */

(function () {
  const NUM_REGEX = /\d+\.?\d*/g;
  const ZH_REGEX = /中文|字幕|中字|(-|_)c(?!d)/i;
  const CODE_REGEX = /^[a-z0-9]+(-|\w)+/i;
  const VR_REGEX = /(?<![a-z])VR(?![a-z-])/i;
  const FC2_REGEX = /^FC2-/i;

  const REP = "%s";
  const DOC = document;
  const VOID = "javascript:void(0)";
  const PICK_RUL = "https://v.anxia.com/?pickcode=";
  const FILE_RUL = `https://115.com/?cid=${REP}&offset=0&mode=wangpan`;
  const TAB_NAME = { img: "大图", video: "预览", player: "视频" };

  const addListener = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, ...args) {
      if (type !== "XContentLoaded") return addListener.call(this, type, ...args);
      document.readyState !== "loading" ? args[0]() : addListener.call(this, "DOMContentLoaded", ...args);
  };

  // capture
  const captureJump = () => {
      const { hash } = location;
      if (!hash?.includes("#jump#")) return;

      const code = hash.split("#").at(-1);
      if (!CODE_REGEX.test(code)) return;

      DOC.addEventListener(
          "XContentLoaded",
          () => {
              const capture = captureQuery(code)?.href;
              if (capture) location.replace(capture);
          },
          { once: true }
      );
  };
  const captureQuery = (code, { body } = DOC) => {
      const nodeList = Array.from(body.querySelectorAll(":any-link"));
      const { length } = nodeList;
      if (!length) return;

      const { regex } = codeParse(code);
      code = code.toUpperCase();

      const res = [];
      for (let i = 0; i < length; i++) {
          const { href = "", textContent = "", innerHTML = "" } = nodeList[i];

          if (!href || /^#|javascript/i.test(href)) continue;
          const str = [textContent, innerHTML]
              .map(item => item?.trim() ?? "")
              .filter(Boolean)
              .join("&")
              .toUpperCase();
          if (!str || !regex.test(str)) continue;

          if (!str.includes(code)) {
              res.push({ href, zh: false });
              continue;
          }

          if (ZH_REGEX.test(textContent)) return { href, zh: true };
          res.unshift({ href, zh: false });

          if (nodeList.some(item => item.href === href && ZH_REGEX.test(item.textContent))) return { href, zh: true };
      }
      if (res.length) return res[0];
  };
  const codeParse = code => {
      const _ = FC2_REGEX.test(code) ? "|_" : "";
      code = code.split("-").map((item, index) => (index ? item.replace(/^0/, "") : item));

      return {
          prefix: code[0],
          regex: new RegExp(`(?<![a-z])${code.join(`\\s?(0|-${_}){0,4}\\s?`)}(?!\\d)`, "i"),
      };
  };
  captureJump();

  // match
  // —— 正则放宽：覆盖目前已知的 JavDB / JavBus 主站及绝大多数镜像
  //    JavDB: javdb.com / javdb01.com ~ javdb99.com / j4db.com / javdb3.com / javdb.xxx / javdb.one / javdb.click 等
  //    JavBus: javbus.com / javsee / javcdn / javfan / javdmm / busjav / seejav / dmmsee / fanbus / javbus.cloud / javbee / jbus 等
  const JAVDB_REGEX = /(^|\.)(javdb\d*|j4db|javdbxxx|javdbone|jdbone|javdbclick|javdbclick)\.[a-z]{2,}(:\d+)?$/i;
  const JAVBUS_REGEX = /(^|\.)(javbus|javsee|javcdn|javfan|javdmm|busjav|seejav|dmmsee|fanbus|javbee|jbus|javbuss|javdir|javlib|busfan|seejav|javseek|jav007)\.[a-z]{2,}(:\d+)?$|^jav(bus|see|cdn|fan|dmm|bee)?\.[a-z]{2,}(:\d+)?$/i;
  // —— 兜底：若页面中存在这两个站特有的DOM结构特征，也判定为匹配（用于非标准域名/IP/本地反代）
  const detectDomainByDOM = () => {
      if (document.querySelector('.movie-panel-info, .video-meta-panel, a[href*="/v/"], #video-search, [href*="javdb"]')) return "JavDB";
      if (document.querySelector('.movie-box, a[href*="/?v="], .avatar-box, #waterfall, .info, [href*="javbus"]')) return "JavBus";
      return null;
  };
  const MatchDomains = [
      { domain: "JavDB", regex: JAVDB_REGEX },
      { domain: "JavBus", regex: JAVBUS_REGEX },
      { domain: "Drive115", regex: /captchaapi\.115\.com/ },
  ];
  let Domain = MatchDomains.find(item => item.regex.test(location.host))?.domain;
  if (!Domain) Domain = detectDomainByDOM();
  if (!Domain) {
      // 不匹配时不静默退出，输出一条日志便于排查
      console.debug(`[JavScript] 当前域名 ${location.host} 不在匹配列表，若为 JavDB/JavBus 镜像请反馈`);
      return;
  }
  console.log(`[JavScript] 已匹配站点: ${Domain} (host=${location.host})`);

  // request
  const request = (url, data, method = "GET", options = {}) => {
      method = method ? method.toUpperCase().trim() : "GET";
      if (!url || !["GET", "HEAD", "POST"].includes(method)) return;

      if (Object.prototype.toString.call(data) === "[object Object]") {
          data = Object.keys(data)
              .map(key => `${key}=${encodeURIComponent(data[key])}`)
              .join("&");
      }
      const { responseType, headers = {} } = options;
      if (method === "GET") {
          options.responseType = responseType ?? "document";
          if (data) {
              let joiner = "?";
              if (url.includes(joiner)) joiner = /\?|&$/.test(url) ? "" : "&";
              url = `${url}${joiner}${data}`;
          }
      }
      if (method === "HEAD") {
          options.responseType = responseType ?? "";
          if (data) {
              let joiner = "?";
              if (url.includes(joiner)) joiner = /\?|&$/.test(url) ? "" : "&";
              url = `${url}${joiner}${data}`;
          }
      }
      if (method === "POST") {
          options.responseType = responseType ?? "json";
          options.headers = { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", ...headers };
      }
      return new Promise(resolve => {
          GM_xmlhttpRequest({
              url,
              data,
              method,
              timeout: 30000,
              onload: ({ status, response, finalUrl }) => {
                  // 2xx 和 3xx 都视为成功（HEAD请求常返回301/302重定向）
                  if (status >= 400) response = false;
                  if (response && ["", "text"].includes(options.responseType)) {
                      if (typeof response === "string") {
                          if (/<\/?[a-z][\s\S]*>/i.test(response)) {
                              try {
                                  response = new DOMParser().parseFromString(response, "text/html");
                              } catch (e) {
                                  response = false;
                              }
                          } else if (/^\{.*\}$/.test(response.trim())) {
                              try {
                                  response = JSON.parse(response);
                              } catch (e) {
                                  // keep as text
                              }
                          }
                      }
                  }
                  // HEAD请求只检查状态码是否成功
                  if (method === "HEAD") {
                      resolve(status >= 200 && status < 400 ? (finalUrl || true) : false);
                      return;
                  }
                  resolve(response ?? true);
              },
              ontimeout: () => resolve(false),
              onerror: () => resolve(false),
              ...options,
          });
      });
  };
  // utils
  const notify = ({ text = "点击跳转115", type = "error", clickUrl = "https://115.com/", setTab, ...details }) => {
      GM_notification({
          text: text || GM_info.script.name,
          image: GM_getResourceURL(type),
          highlight: false,
          silent: true,
          timeout: 5000,
          onclick: () => openInTab(clickUrl),
          ...details,
      });
      if (setTab) setTabBar({ type, title: details.title });
  };
  const addPrefetch = arr => {
      arr = arr.filter(Boolean);
      if (!arr.length) return;

      DOC.head.insertAdjacentHTML("beforeend", arr.map(item => `<link rel="prefetch" href="${item}">`).join(""));
  };
  const setTabBar = ({ type = GM_info.script.icon, title }) => {
      if (title) DOC.title = title;
      type = type.includes("http") ? type : GM_getResourceURL(type);

      let icons = DOC.querySelectorAll("link[rel*='icon']");
      if (!icons?.length) icons = [DOC.create("link", { type: "image/x-icon", rel: "shortcut icon" })];

      icons.forEach(node => {
          node.href = type;
          DOC.getElementsByTagName("head")[0].append(node);
      });
  };
  const openInTab = (url, active = true, options = {}) => {
      if (url) return GM_openInTab(url, { active: !!active, setParent: true, ...options });
  };
  const imgLoaded = img => img.classList.add("x-in");
  const fadeInImg = node => {
      const img = node.querySelector("img");
      if (!img) return;

      img.title = "";
      if (img.complete && img.naturalHeight !== 0) return imgLoaded(img);
      img.onload = () => imgLoaded(img);
  };
  const addCopy = (selectors, attrs = {}) => {
      const node = typeof selectors === "string" ? DOC.querySelector(selectors) : selectors;
      const _attrs = { "data-copy": node.textContent, class: "x-ml", href: VOID };
      const target = DOC.create("a", { ..._attrs, ...attrs }, "复制");
      target.addEventListener("click", e => handleCopy(e, "成功"));
      node.append(target);
  };
  const handleCopy = (e, tip = "复制成功", copy) => {
      const { target } = e;
      copy = copy ? copy : target?.dataset?.copy?.trim() ?? "";
      if (!copy) return;

      e.preventDefault();
      e.stopPropagation();
      GM_setClipboard(copy);

      const { textContent = "" } = target;
      target.textContent = tip || "复制成功";
      const timer = setTimeout(() => {
          clearTimeout(timer);
          target.textContent = textContent;
      }, 300);
  };
  const getDate = (timestamp, joiner = "-") => {
      const date = timestamp ? new Date(timestamp) : new Date();
      const Y = date.getFullYear();
      const M = `${date.getMonth() + 1}`.padStart(2, "0");
      const D = `${date.getDate()}`.padStart(2, "0");
      return `${Y}${joiner}${M}${joiner}${D}`;
  };
  const transToBytes = (sizeStr = "") => {
      const sizeNum = sizeStr?.match(NUM_REGEX)?.[0] ?? 0;
      if (sizeNum <= 0) return 0;

      const matchList = [
          { unit: /byte/gi, transform: size => size },
          { unit: /kb/gi, transform: size => size * 1000 },
          { unit: /mb/gi, transform: size => size * 1000 ** 2 },
          { unit: /gb/gi, transform: size => size * 1000 ** 3 },
          { unit: /kib/gi, transform: size => size * 1024 },
          { unit: /mib/gi, transform: size => size * 1024 ** 2 },
          { unit: /gib/gi, transform: size => size * 1024 ** 3 },
      ];

      return (
          matchList
              .find(({ unit }) => unit.test(sizeStr))
              ?.transform(sizeNum)
              ?.toFixed(2) ?? 0
      );
  };
  DOC.create = (tag, attrs = {}, child) => {
      const node = DOC.createElement(tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      if (child) node.append(child);
      return node;
  };
  const createVideo = (sources, attrs = {}) => {
      if (typeof sources === "string") sources = [{ src: sources, type: "video/mp4" }];
      const video = DOC.create("video", attrs);
      video.controls = true;
      video.currentTime = 3;
      video.volume = localStorage.getItem("volume") ?? 0;
      video.preload = "none";
      video.append(...sources.map(item => DOC.create("source", item)));

      let timer = null;
      video.addEventListener("volumechange", ({ target }) => {
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => localStorage.setItem("volume", target.volume), 1000);
      });
      video.addEventListener("keyup", ({ code, target }) => {
          if (code === "Enter") {
              target.requestFullscreen();
              target.play();
          }
          if (code === "KeyM") target.muted = !target.muted;
      });
      return video;
  };
  const paramParse = (param, filter, separator = "#") => {
      return unique(param.split(separator).filter(item => filter.includes(item)));
  };
  const unique = (arr, key) => {
      if (!key) return Array.from(new Set(arr));
      return unique(arr.map(e => e[key].toLowerCase())).map(e => arr.find(x => x[key].toLowerCase() === e));
  };
  // —— 目录名清洗：115 网盘目录名不允许包含 \ / : * ? " < > | 及控制字符，
  //    动态参数（尤其系列名常含 "/"）直接用会创建失败，这里统一替换为空格并去除首尾空白/点号
  const sanitizeDirName = (name) => {
      if (typeof name !== "string") return "";
      return name
          .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
          .replace(/\s+/g, " ")
          .replace(/^[.\s]+|[.\s]+$/g, "")
          .slice(0, 80)
          .replace(/^[.\s]+|[.\s]+$/g, "");
  };
  const verify = () => {
      const h = 667;
      const w = 375;
      const t = (window.screen.availHeight - h) / 2;
      const l = (window.screen.availWidth - w) / 2;

      window.open(
          `https://captchaapi.115.com/?ac=security_code&type=web&cb=Close911_${new Date().getTime()}`,
          "验证账号",
          `height=${h},width=${w},top=${t},left=${l},toolbar=no,menubar=no,scrollbars=no,resizable=no,location=no,status=no`
      );
  };
  const delay = (s = 1) => {
      return new Promise(r => {
          setTimeout(r, s * 1000);
      });
  };

  class Store {
      static init() {
          const date = getDate();
          const cdKey = "CD";

          if (GM_getValue(cdKey, "") !== date) {
              GM_setValue(cdKey, date);
              GM_setValue("DETAILS", {});
              GM_setValue("RESOURCE", {});
              GM_setValue("VERIFY_STATUS", "");
          }

          const expired = getDate(new Date() - 1000 * 60 * 60 * 24 * 30);
          if ((localStorage.getItem(cdKey) ?? expired) > expired) return;
          localStorage.clear();
          localStorage.setItem(cdKey, date);
      }
      static getDetail(key) {
          const localDetail = {
              img: localStorage.getItem(`${key}_img`) ?? undefined,
              video: localStorage.getItem(`${key}_video`) ?? undefined,
          };

          const details = GM_getValue("DETAILS", {});
          return { ...localDetail, ...(details[key] ?? {}) };
      }
      static upDetail(key, val) {
          const details = GM_getValue("DETAILS", {});
          details[key] = { ...(details[key] ?? {}), ...val };
          GM_setValue("DETAILS", details);

          if (FC2_REGEX.test(key)) return;
          val = JSON.stringify(val, ["img", "video"]);
          if (val === "{}") return;
          for (const [_key, _val] of Object.entries(JSON.parse(val))) {
              localStorage.setItem(`${key}_${_key}`, _val);
          }
      }
      static getResource(key) {
          const resource = GM_getValue("RESOURCE", {});
          return resource[key];
      }
      static upResource(key, val) {
          const resource = GM_getValue("RESOURCE", {});
          resource[key] = val;
          GM_setValue("RESOURCE", resource);
      }
      static getVerifyStatus() {
          return GM_getValue("VERIFY_STATUS", "");
      }
      static setVerifyStatus(val) {
          GM_setValue("VERIFY_STATUS", val);
      }
  }
  class Apis {
      static async fetchBlogJav(code) {
          if (FC2_REGEX.test(code)) code = code.replace("-PPV-", " PPV ");
          const re = { img: "" };

          const requests = [
              {
                  url: `https://blogjav.net/?s=${code}`,
                  selectors: "#main .entry-title a",
              },
              {
                  url: `https://duckduckgo.com/?q=${code} site:blogjav.net`,
                  selectors: "#links h2 a",
              },
              {
                  url: `https://www.google.com/search?q=${code} site:blogjav.net`,
                  selectors: "#rso .g .yuRUbf > a",
              },
          ];
          let list = await Promise.allSettled(requests.map(item => request(item.url)));

          const { regex } = codeParse(code);
          code = code.toUpperCase();
          let url = "";
          for (let index = 0, { length } = requests; index < length; index++) {
              const { status, value } = list[index];
              if (status !== "fulfilled" || !value) continue;

              const href = Array.from(value?.querySelectorAll(requests[index].selectors) ?? []).find(item => {
                  const str = item.textContent.toUpperCase();
                  return regex.test(str) && str.includes(code);
              })?.href;
              if (!href) continue;

              url = href;
              break;
          }
          if (!url) return re;

          list = await Promise.allSettled([
              request(url),
              request(`http://webcache.googleusercontent.com/search?q=cache:${url}`),
          ]);
          url = "";
          for (let index = 0, { length } = list; index < length; index++) {
              const { status, value } = list[index];
              if (status !== "fulfilled" || !value) continue;

              let img = value.querySelector("#main .entry-content a img");
              if (!img) continue;

              img = img.getAttribute("data-src") ?? img.getAttribute("data-lazy-src");
              if (!img) continue;

              url = img.replace("//t", "//img").replace("thumbs", "images");
              break;
          }
          re.img = url;
          return re;
      }
      static async fetchJavStore(code) {
          if (FC2_REGEX.test(code)) code = code.replace("-PPV-", "PPV ");
          const re = { img: "" };

          let res = await request(`https://javstore.net/search/${code}.html`);
          if (!res) return re;

          res = res.querySelectorAll("#content_news li > a");
          if (!res.length) return re;

          const { regex } = codeParse(code);
          code = code.toUpperCase();
          res = Array.from(res).find(item => {
              const str = item.title.toUpperCase();
              return str.includes(code) && regex.test(str) && item.querySelector("img").src.startsWith("https");
          })?.href;
          if (!res) return re;

          res = await request(res);
          if (!res) return re;

          const img = res.querySelector(".news > a")?.href;
          if (img && /\.(jpg|png)$/i.test(img)) re.img = img;
          return re;
      }
      static async fetchVideoByGuess({ code, isVR, cid }) {
          const re = { video: "" };
          if (!code && !cid) return re;

          const HOST = `https://cc3001.dmm.co.jp/${isVR ? "vrsample" : "litevideo/freepv"}/`;
          const SUFFIX = isVR ? "vrlite" : "_dmb_w";
          const list = [];

          const parseUrl = (prefix, num = "") => {
              return `${HOST}${prefix[0]}/${prefix.substring(0, 3)}/${prefix}${num}/${prefix}${num}${SUFFIX}.mp4`;
          };

          if (code) {
              const [prefix, num = ""] = code.toLowerCase().split(/-|_/);
              const matchList = [
                  { prefix: ["fera", "fuga", "jrze", "mesu"], add: "h_086" },
                  { prefix: ["spz", "udak", "ofku"], add: "h_254" },
                  { prefix: ["abp", "ppt", "abw"], add: "118" },
                  { prefix: ["mds", "scpx"], add: "84" },
                  { prefix: ["shind"], add: "h_1560" },
                  { prefix: ["pydvr"], add: "h_1321" },
                  { prefix: ["meko"], add: "h_1160" },
                  { prefix: ["fgan"], add: "h_1440" },
                  { prefix: ["spro"], add: "h_1594" },
                  { prefix: ["hzgb"], add: "h_1100" },
                  { prefix: ["stcv"], add: "h_1616" },
                  { prefix: ["skmj"], add: "h_1324" },
                  { prefix: ["haru"], add: "h_687" },
                  { prefix: ["fone"], add: "h_491" },
                  { prefix: ["fsvr"], add: "h_955" },
                  { prefix: ["jukf"], add: "h_227" },
                  { prefix: ["rebd"], add: "h_346" },
                  { prefix: ["ktra"], add: "h_094" },
                  { prefix: ["supa"], add: "h_244" },
                  { prefix: ["zex"], add: "h_720" },
                  { prefix: ["pym"], add: "h_283" },
                  { prefix: ["hz"], add: "h_113" },
                  { prefix: ["dtvr"], add: "24" },
                  { prefix: ["umd"], add: "125" },
                  { prefix: ["gvg"], add: "13" },
                  { prefix: ["t28"], add: "55" },
                  { prefix: ["lol"], add: "12" },
                  { prefix: ["dv"], add: "53" },
              ];
              const add = matchList.find(item => item.prefix.includes(prefix))?.add ?? "1";
              list.push(parseUrl(prefix, num));
              list.push(parseUrl(`${add}${prefix}`, num));
              if (num) {
                  list.push(parseUrl(prefix, `00${num}`));
                  list.push(parseUrl(`${add}${prefix}`, `00${num}`));
              }
          }
          if (cid) {
              list.push(parseUrl(cid));
              list.push(parseUrl(cid.replace("00", "")));
          }

          const res = await Promise.allSettled(unique(list).map(item => request(item, {}, "HEAD")));
          for (let index = 0, { length } = res; index < length; index++) {
              const { status, value } = res[index];
              if (status !== "fulfilled" || !value) continue;

              re.video = list[index];
              break;
          }
          return re;
      }
      static async fetchVideoByStudio({ code, studio }) {
          const re = { video: "" };
          if (!studio) return re;

          code = code.toLowerCase();
          const matchList = [
              {
                  name: "東京熱",
                  match: `https://my.cdn.tokyo-hot.com/media/samples/${REP}.mp4`,
              },
              {
                  name: "カリビアンコム",
                  match: `https://smovie.caribbeancom.com/sample/movies/${REP}/720p.mp4`,
              },
              {
                  name: "一本道",
                  match: `https://smovie.1pondo.tv/sample/movies/${REP}/1080p.mp4`,
              },
              {
                  name: "HEYZO",
                  trans: code => code.replace(/HEYZO-/gi, ""),
                  match: `https://sample.heyzo.com/contents/3000/${REP}/heyzo_hd_${REP}_sample.mp4`,
              },
              {
                  name: "天然むすめ",
                  match: `https://smovie.10musume.com/sample/movies/${REP}/720p.mp4`,
              },
              {
                  name: "パコパコママ",
                  match: `https://fms.pacopacomama.com/hls/sample/pacopacomama.com/${REP}/720p.mp4`,
              },
          ];
          let res = matchList.find(({ name }) => name === studio);
          if (!res) return re;

          res = res.match.replaceAll(REP, res.trans ? res.trans(code) : code);
          if (await request(res, {}, "HEAD")) re.video = res;
          return re;
      }
      // fetch video by guess for list
      static async fetchVBGFL(code) {
          const re = { video: "" };

          code = code.replace(/HEYZO-/gi, "").toLowerCase();
          const list = [
              `https://my.cdn.tokyo-hot.com/media/samples/${code}.mp4`,
              `https://smovie.caribbeancom.com/sample/movies/${code}/720p.mp4`,
              `https://smovie.1pondo.tv/sample/movies/${code}/1080p.mp4`,
              `https://sample.heyzo.com/contents/3000/${code}/heyzo_hd_${code}_sample.mp4`,
              `https://smovie.10musume.com/sample/movies/${code}/720p.mp4`,
              `https://fms.pacopacomama.com/hls/sample/pacopacomama.com/${code}/720p.mp4`,
          ];

          const res = await Promise.allSettled(list.map(item => request(item, {}, "HEAD")));
          for (let index = 0, { length } = res; index < length; index++) {
              const { status, value } = res[index];
              if (status !== "fulfilled" || !value) continue;

              re.video = list[index];
              break;
          }
          return re;
      }
      // fetch video by local
      static async fetchVBL({ node, isVR }) {
          const re = { video: "" };

          let res = await request(node.href);
          if (!res) return re;

          if (Domain === "JavBus") {
              let cid = res.querySelector("#sample-waterfall a.sample-box")?.href;
              cid = cid?.includes("pics.dmm.co.jp") ? cid.split("/").at(-2) : "";
              if (!cid) return re;

              res = await this.fetchVideoByGuess({ cid, isVR });
              if (res.video) re.video = res.video;
          }
          if (Domain === "JavDB") {
              res = res.querySelector("#preview-video source")?.getAttribute("src") ?? "";
              if (res && (await request(res, {}, "HEAD"))) re.video = res;
          }

          return re;
      }
      static async fetchJavSpyl(code) {
          const re = { video: "" };
          // javspyl.tk 域名已失效（DNS无法解析），直接返回空结果，避免超时等待
          return re;
      }
      static async fetchAVPreview(code) {
          const re = { video: "" };

          let res = await request(`https://avpreview.com/zh/search?keywords=${code}`, {}, "GET", {
              headers: {
                  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                  "Referer": "https://avpreview.com/zh",
                  "Accept-Language": "zh-CN,zh;q=0.9",
              },
          });
          if (!res) return re;

          res = Array.from(res.querySelectorAll(".container .videobox"))
              .find(item => code === item.querySelector("h2 strong")?.textContent)
              ?.querySelector("a")
              ?.getAttribute("href");
          if (!res) return re;

          res = await request(
              "https://avpreview.com/API/v1.0/index.php",
              {
                  system: "videos",
                  action: "detail",
                  contentid: res.split("/").at(-1),
                  sitecode: "avpreview",
                  ip: "",
                  token: "",
              },
              "GET",
              {
                  responseType: "json",
                  headers: {
                      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                      "Referer": "https://avpreview.com/zh",
                      "Accept-Language": "zh-CN,zh;q=0.9",
                  },
              }
          );
          if (!res) return re;

          res = res?.videos?.trailer?.replace("/hlsvideo/", "/litevideo/")?.replace("/playlist.m3u8", "");
          if (!res) return re;

          const contentId = res.split("/").at(-1);
          res = [
              `${res}/${contentId}_dmb_w.mp4`,
              `${res}/${contentId}_mhb_w.mp4`,
              `${res}/${contentId}_dm_w.mp4`,
              `${res}/${contentId}_sm_w.mp4`,
          ];
          const list = await Promise.allSettled(res.map(item => request(item, {}, "HEAD")));
          for (let index = 0, { length } = list; index < length; index++) {
              const { status, value } = list[index];
              if (status !== "fulfilled" || !value) continue;

              re.video = res[index];
              break;
          }
          return re;
      }
      static async fetchFC2(code) {
          code = code.split("-").at(-1);

          const HOST = "https://adult.xiaojiadianmovie.be/";
          const re = { video: "" };

          let res = await request(`${HOST}article/${code}/`);
          if (!res) return re;

          res = res.head
              .querySelector("script:last-child")
              .innerHTML?.match(/(?<=ae', ').*?(?=')/)
              ?.at(0);
          if (!res) return re;

          res = await request(`${HOST}api/v2/videos/${code}/sample`, {}, "GET", {
              responseType: "json",
              headers: { "X-FC2-Contents-Access-Token": res },
          });
          if (res?.path && (await request(res.path, {}, "HEAD"))) re.video = res.path;
          return re;
      }
      static async fetchNetflav(code) {
          const HOST = "https://netflav.com";
          const re = { player: [] };

          let res = await request(`${HOST}/search?type=title&keyword=${code}`);
          if (!res) return re;

          res = res.querySelectorAll(".grid_root .grid_cell");
          if (!res.length) return re;

          const { regex } = codeParse(code);
          code = code.toUpperCase();
          res = Array.from(res)
              .find(item => {
                  const str = item.querySelector(".grid_title").textContent.toUpperCase();
                  return str.includes(code) && regex.test(str);
              })
              ?.querySelector("a")
              ?.getAttribute("href");
          if (!res) return re;

          res = await request(`${HOST}${res}`);
          if (!res) return re;

          res = res.querySelector("#__NEXT_DATA__")?.textContent;
          if (!res) return re;

          res = JSON.parse(res)?.props?.initialState?.video?.data?.srcs;
          if (!res?.length) return re;

          const matchList = [
              {
                  regex: /\/\/(mm9842\.com|www\.avple\.video|asianclub\.tv)/,
                  parse: async url => {
                      const [protocol, href] = url.split("//");
                      const [host, ...pathname] = href.split("/");

                      const res = await request(
                          `${protocol}//${host}/api/source/${pathname.pop()}`,
                          { r: "", d: host },
                          "POST"
                      );

                      if (!res?.success) return [];
                      return (res?.data ?? []).map(({ file, label = "320p", type }) => {
                          return { src: file, title: label, type: `video/${type}` };
                      });
                  },
              },
              {
                  regex: /\/\/(embedgram\.com|vidoza\.net)/,
                  parse: async url => {
                      const res = await request(url);
                      if (!res) return [];
                      return Array.from(res?.querySelectorAll("video source") ?? []).map(
                          ({ src, title = "320p", type }) => {
                              return { src, title, type };
                          }
                      );
                  },
              },
          ];
          res = await Promise.allSettled(res.map(url => matchList.find(({ regex }) => regex.test(url))?.parse(url)));
          for (let index = 0, { length } = res; index < length; index++) {
              const { status, value } = res[index];
              if (status === "fulfilled" && value?.length) re.player = re.player.concat(value);
          }
          return re;
      }
      static async fetchTranslate(str) {
          const re = { title: "" };

          const res = await request(
              "https://translate.googleapis.com/translate_a/single",
              {
                  client: "gtx",
                  sl: "auto",
                  tl: "zh-CN",
                  dt: "t",
                  q: str.trim(),
              },
              "GET",
              { responseType: "json" }
          );
          if (res?.[0]) {
              re.title = res[0].map(item => item[0]).join("");
          }
          return re;
      }
      static async _fetchMagnet(code, { site, host, search, selectors, filter }) {
          const key = `${site.substring(0, 3).toLowerCase()}_magnet`;
          const re = { [key]: [] };
          const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

          let res = await request(`${host}${search}`, null, "GET", {
              headers: {
                  "User-Agent": BROWSER_UA,
                  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                  "Referer": host,
              },
          });
          if (!res) return re;

          res = res.querySelectorAll(selectors);
          if (!res.length) return re;

          const { regex } = codeParse(code);
          for (const item of res) {
              const name = (filter.name(item) ?? "").replace(/[\u200B-\u200D\uFEFF]/g, "");
              if (!regex.test(name)) continue;

              const size = filter.size(item);
              let href = filter.href(item);
              if (href && !href.includes("//")) href = `${host}${href.replace(/^\//, "")}`;

              re[key].push({
                  name,
                  zh: ZH_REGEX.test(name),
                  link: filter.link(item).split("&")[0],
                  size,
                  bytes: transToBytes(size),
                  date: filter.date(item),
                  href,
                  from: site,
              });
          }
          return re;
      }
      static fetchSukebei(code) {
          return this._fetchMagnet(code, {
              site: "Sukebei",
              host: "https://sukebei.nyaa.si/",
              search: `?f=0&c=0_0&q=${code}`,
              selectors: ".table-responsive table tbody tr",
              filter: {
                  name: e => e.querySelector("td:nth-child(2) a").textContent,
                  link: e => e.querySelector("td:nth-child(3) a:last-child").href,
                  size: e => e.querySelector("td:nth-child(4)").textContent,
                  date: e => e.querySelector("td:nth-child(5)").textContent.split(" ")[0],
                  href: e => e.querySelector("td:nth-child(2) a").getAttribute("href"),
              },
          });
      }
      static fetchBTSOW(code) {
          return this._fetchMagnet(code, {
              site: "BTSOW",
              host: "https://btsow.com/",
              search: `search/${code}`,
              selectors: ".data-list .row:not(.hidden-xs), .row",
              filter: {
                  name: e => e.querySelector(".file, .title")?.textContent ?? "",
                  link: e => {
                      const href = e.querySelector("a")?.href;
                      if (!href) return "";
                      const hash = href.split("/").pop();
                      return `magnet:?xt=urn:btih:${hash}`;
                  },
                  size: e => e.querySelector(".size, .length")?.textContent ?? "",
                  date: e => e.querySelector(".date")?.textContent ?? "",
                  href: e => e.querySelector("a")?.getAttribute("href") ?? "",
              },
          });
      }
      static fetchBTDigg(code, index = 0) {
          return this._fetchMagnet(code, {
              site: "BTDigg",
              host: `https://${index ? "www." : ""}btdig.com/`,
              search: `search?order=0&q=${code}`,
              selectors: ".one_result",
              filter: {
                  name: e => e.querySelector(".torrent_name").textContent,
                  link: e => e.querySelector(".torrent_magnet a").href,
                  size: e => e.querySelector(".torrent_size").textContent,
                  date: e => e.querySelector(".torrent_age").textContent,
                  href: e => e.querySelector(".torrent_name a").href,
              },
          });
      }
      static async fetchMGS({ code, title }) {
          const HOST = "https://www.mgstage.com";
          const MGS_HEADERS = {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              "Referer": HOST + "/",
              "Accept-Language": "ja-JP,ja;q=0.9,en;q=0.8",
          };
          const re = { mgs_score: [], video: "" };

          let res = await request(`${HOST}/search/cSearch.php?search_word=${title}&list_cnt=120`, {}, "GET", {
              headers: MGS_HEADERS,
          });
          if (!res) return re;

          res = res.querySelectorAll(".rank_list li");
          if (!res.length) return re;

          const { regex } = codeParse(code);
          code = code.toUpperCase();
          res = Array.from(res).find(item => {
              const str = item.querySelector("a").getAttribute("href").toUpperCase();
              return str.includes(code) && regex.test(str);
          });
          if (!res) return re;

          let [score, video] = await Promise.allSettled([
              request(`${HOST}${res.querySelector("a").getAttribute("href")}`, {}, "GET", { headers: MGS_HEADERS }),
              request(
                  `${HOST}${res
                      .querySelector(".sample_movie_btn a")
                      .getAttribute("href")
                      .replace("player.html/", "Respons.php?pid=")}`,
                  {},
                  "GET",
                  { responseType: "json", headers: MGS_HEADERS }
              ),
          ]);
          if (score.status === "fulfilled" && score.value) {
              score = score.value.querySelector(".detail_data .review")?.textContent?.match(NUM_REGEX);
              if (score?.length) re.mgs_score.push({ score: score[0], total: 5, num: score[1], from: "MGS" });
          }
          if (video.status === "fulfilled" && video.value) {
              video = video.value?.url.split("?")[0].replace("ism/request", "mp4");
              if (await request(video, {}, "HEAD")) re.video = video;
          }
          return re;
      }
      static async fetchLib(code) {
          const HOST = "https://www.javlibrary.com/cn/";
          const re = { lib_score: [], star: [] };

          let res = await request(`${HOST}vl_searchbyid.php?keyword=${code}`);
          if (!res) return re;

          if (res.querySelector(".videothumblist")) {
              res = res.querySelectorAll(".videothumblist .videos .video > a");
              if (!res.length) return re;

              const { regex } = codeParse(code);
              code = code.toUpperCase();
              res = Array.from(res).find(({ title }) => {
                  const str = title.toUpperCase();
                  return str.includes(code) && regex.test(str);
              });
              if (!res) return re;

              res = await request(`${HOST}${res.getAttribute("href")}`);
          }

          const score = res.querySelector("#video_review .text .score")?.textContent?.replace(/\(|\)/g, "") ?? "";
          if (score) re.lib_score.push({ score, total: 10, from: "JavLibrary" });

          re.star = Array.from(res.querySelectorAll("#video_cast .text .star")).map(item => item.textContent);
          return re;
      }
      static async fetchDMM({ code, title }) {
          const re = { fetchVideo: "", fetchInfo: "" };

          let res = await request(`https://jav.land/tw/id_search.php?keys=${code.toUpperCase()}`);
          if (!res) return re;

          res = res.querySelector("table.videotextlist tbody tr");
          if (!res) return re;

          res = res.querySelectorAll("td");
          if (!res?.length || res[0].textContent !== "內容 ID:") return re;
          const cid = res[1].textContent;

          re.fetchVideo = async () => {
              const result = { video: "" };

              const first = cid[0];
              const second = cid.substring(0, 3);
              const list = [
                  `https://cc3001.dmm.co.jp/litevideo/freepv/${first}/${second}/${cid}/${cid}_dmb_w.mp4`,
                  `https://cc3001.dmm.co.jp/litevideo/freepv/${first}/${second}/${cid}/${cid}_mhb_w.mp4`,
                  `https://cc3001.dmm.co.jp/litevideo/freepv/${first}/${second}/${cid}/${cid}_dm_w.mp4`,
                  `https://cc3001.dmm.co.jp/litevideo/freepv/${first}/${second}/${cid}/${cid}_sm_w.mp4`,
                  `https://cc3001.dmm.co.jp/vrsample/${first}/${second}/${cid}/${cid}vrlite.mp4`,
              ];

              const res = await Promise.allSettled(list.map(item => request(item, {}, "HEAD")));
              for (let index = 0, { length } = res; index < length; index++) {
                  const { status, value } = res[index];
                  if (status !== "fulfilled" || !value) continue;

                  result.video = list[index];
                  break;
              }
              return result;
          };

          re.fetchInfo = async () => {
              const result = { dmm_score: [], star: [], video: "" };

              const res = await request(`https://www.dmm.co.jp/digital/videoa/-/detail/=/cid=${cid}/`, {}, "GET", {
                  headers: { "accept-language": "ja-JP" },
              });
              if (!res) return result;

              let params = res.head.querySelector("script[type='application/ld+json']")?.textContent;
              if (!params) return result;

              params = JSON.parse(params);
              if (!params?.name || (title && !title.includes(params.name))) return result;

              if (params.aggregateRating) {
                  result.dmm_score.push({
                      score: params.aggregateRating.ratingValue,
                      total: 5,
                      num: params.aggregateRating.ratingCount,
                      from: "DMM",
                  });
              }
              result.star = Array.from(res.querySelectorAll("#performer a")).map(item => item.textContent);
              const video = params.subjectOf?.contentUrl;
              if (video && (await request(video, {}, "HEAD"))) result.video = video;
              return result;
          };

          return re;
      }
      static async fetchDB(code) {
          const HOST = `${location.protocol}//${location.host}`;
          const re = { db_score: [], star: [], video: "", sub: [] };

          let res = await request(`${HOST}/search?q=${code}&sb=0`);
          if (!res) return re;

          res = res.querySelectorAll(".movie-list .item a");
          if (!res.length) return re;

          const { regex } = codeParse(code);
          code = code.toUpperCase();
          res = Array.from(res).find(item => {
              const str = item.querySelector("strong").textContent.toUpperCase();
              return str.includes(code) && regex.test(str);
          });
          if (!res) return re;

          const href = `${HOST}${res.getAttribute("href")}`;
          res = await request(href);
          if (!res) return re;

          const scoreReg = /評分|Rating/;
          const starReg = /演員|Actor/;
          for (const item of res.querySelectorAll(".movie-panel-info .panel-block")) {
              let [label, value] = item.querySelectorAll("strong, .value");
              if (!label || !value) continue;

              label = label.textContent;
              value = value.textContent;
              if (scoreReg.test(label)) {
                  const [score, num] = value.match(NUM_REGEX);
                  re.db_score.push({ score, total: 5, num, from: "JavDB" });
                  continue;
              }
              if (!starReg.test(label)) continue;

              re.star = value
                  .split("\n")
                  .filter(item => item.includes("♀"))
                  .map(item => item.replace("♀", "").trim());
          }

          if (res.querySelector("a.preview-video-container")) {
              const video = res.querySelector("#preview-video source")?.src || "";
              if (video && (await request(video, {}, "HEAD"))) re.video = video;
          }

          for (const item of res.querySelectorAll("#magnets-content .item")) {
              const first = item.querySelector("a");
              if (!first) continue;

              const size = first.querySelector(".meta")?.textContent?.trim() ?? "";
              re.sub.push({
                  from: "JavDB",
                  href,
                  name: first.querySelector(".name").textContent,
                  link: first.href.split("&")[0],
                  size,
                  bytes: transToBytes(size),
                  zh: !!first.querySelector(".tag.is-warning.is-small.is-light"),
                  date: item.querySelector(".time")?.textContent ?? "",
              });
          }
          return re;
      }
      static async _driveSearch(params, keys = []) {
          if (typeof params === "string") params = { search_value: params };

          const res = await request(
              "https://webapi.115.com/files/search",
              {
                  offset: 0,
                  limit: 11500,
                  date: "",
                  aid: 1,
                  cid: 0,
                  pick_code: "",
                  type: 4,
                  source: "",
                  format: "json",
                  o: "user_ptime",
                  asc: 0,
                  star: "",
                  suffix: "",
                  ...params,
              },
              "GET",
              { responseType: "json" }
          );
          if (!res) return;
          if (!res.state) return notify({ title: res.error });

          return res.data.map(({ n, pc, fid, cid, ...item }) => {
              const _item = { n, pc, fid, cid };
              for (const key of keys) _item[key] = item[key];
              return _item;
          });
      }
      static async _driveCid(name, type, pid = 0) {
          let res = await this.driveFile({ cid: pid });
          if (!res) return;
          if (!res.state) return notify({ title: res?.errNo === 20130827 ? "文件排序不支持" : res.error });

          res = res.data.find(({ n }) => n === name)?.cid ?? "";
          if (res || type === "find") return res;

          res = await request("https://webapi.115.com/files/add", { pid, cname: name }, "POST");
          if (!res) return;
          if (!res.state) return notify({ title: res.error });
          return res?.cid ?? "";
      }
      static driveFile(params = {}) {
          if (typeof params === "string") params = { cid: params };

          return request(
              "https://webapi.115.com/files",
              {
                  aid: 1,
                  cid: 0,
                  o: "user_ptime",
                  asc: 0,
                  offset: 0,
                  show_dir: 1,
                  limit: 11500,
                  code: "",
                  scid: "",
                  snap: 0,
                  natsort: 1,
                  record_open_time: 1,
                  source: "",
                  format: "json",
                  ...params,
              },
              "GET",
              { responseType: "json" }
          );
      }
      static async driveVideo(cid, keys = []) {
          if (!cid) return;

          const res = await this.driveFile({ cid, custom_order: 0, star: "", suffix: "", type: 4 });
          if (!res?.data) return;

          return res.data.map(({ n, pc, fid, cid, t, ...item }) => {
              const _item = { n, pc, fid, cid, t };
              for (const key of keys) _item[key] = item[key];
              return _item;
          });
      }
      static async driveSign() {
          const res = await request(
              "https://115.com/",
              { ct: "offline", ac: "space", _: new Date().getTime() },
              "GET",
              {
                  responseType: "json",
              }
          );
          if (res?.state) return { sign: res.sign, time: res.time };
      }
      static driveAddTask({ url, wp_path_id, sign, time }) {
          return request(
              "https://115.com/web/lixian/?ct=lixian&ac=add_task_url",
              { url, wp_path_id, sign, time },
              "POST"
          );
      }
      static driveRename(res) {
          const data = {};
          for (const { fid, file_name } of res) data[`files_new_name[${fid}]`] = file_name;

          return request("https://webapi.115.com/files/batch_rename", data, "POST");
      }
      static driveClear({ pid, fids }) {
          const data = { pid, ignore_warn: 1 };
          fids.forEach(({ fid, cid }, index) => {
              data[`fid[${index}]`] = fid ?? cid;
          });

          return request("https://webapi.115.com/rb/delete", data, "POST");
      }
      static driveInitUpload(params) {
          return request("https://uplb.115.com/3.0/sampleinitupload.php", { userid: "", ...params }, "POST");
      }
      static driveUpload({ host, object, policy, accessid, callback, signature }, blob, name) {
          const formdata = new FormData();
          formdata.append("name", name);
          formdata.append("key", object);
          formdata.append("policy", policy);
          formdata.append("OSSAccessKeyId", accessid);
          formdata.append("success_action_status", 200);
          formdata.append("callback", callback);
          formdata.append("signature", signature);
          formdata.append("file", blob, name);
          return GM_xmlhttpRequest({ method: "POST", url: host, data: formdata });
      }
      static async driveLabel() {
          const res = await request("https://webapi.115.com/label/list?keyword=&limit=11500", {}, "GET", {
              responseType: "json",
          });
          if (res?.state) return res.data.list;
      }
      static driveTag({ file_ids, file_label }) {
          return request("https://webapi.115.com/files/batch_label", { file_ids, file_label, action: "add" }, "POST");
      }
      static driveDetail(fid) {
          return request(`https://webapi.115.com/category/get?cid=${fid}`, {}, "GET", {
              responseType: "json",
          });
      }
  }
  class Common {
      menus = [
          {
              title: "站点设置",
              key: "global",
              prefix: "G",
              options: [
                  {
                      name: "暗黑模式",
                      key: "DARK",
                      type: "switch",
                      info: "常用页面暗黑模式",
                      defaultVal: window.matchMedia("(prefers-color-scheme: dark)").matches,
                      hotkey: "d",
                  },
                  {
                      name: "快捷搜索",
                      key: "SEARCH",
                      type: "switch",
                      info: "快捷键 <kbd>/</kbd> 获取搜索框焦点，<kbd>Ctrl</kbd> + <kbd>/</kbd> 快速搜索粘贴板首项",
                      defaultVal: true,
                      hotkey: "k",
                  },
                  {
                      name: "点击事件",
                      key: "CLICK",
                      type: "switch",
                      info: "<code>影片</code> / <code>演员</code> / <code>站点跳转</code> 点击新窗口 (左键前台，右键后台) 打开",
                      defaultVal: true,
                      hotkey: "c",
                  },
              ],
          },
          {
              title: "列表页设置",
              key: "list",
              prefix: "L",
              options: [
                  {
                      name: "预览替换",
                      key: "MIT",
                      type: "switch",
                      info: "影片预览图替换为封面图",
                      defaultVal: true,
                  },
                  {
                      name: "悬停预览",
                      key: "MV",
                      type: "number",
                      info: "设置封面悬停时长 (ms) 以预览视频，建议 300+，0 禁用预览<br>仅 <strong>预览替换</strong> / <strong>(JavDB)大封面</strong> 模式下生效，获取自 <a href='https://avpreview.com/zh/' class='link-primary'>AVPreview</a> / <a href='https://adult.xiaojiadianmovie.be/' class='link-primary'>FC2</a>",
                      placeholder: "仅支持整数 ≥ 0",
                      defaultVal: 300,
                  },
                  {
                      name: "标题等高",
                      key: "MTH",
                      type: "switch",
                      info: "影片标题强制等高",
                      defaultVal: true,
                  },
                  {
                      name: "标题最大行",
                      key: "MTL",
                      type: "number",
                      info: "影片标题最大显示行数，超出省略。0 不限制 (等高模式下最小有效值 1)",
                      placeholder: "仅支持整数 ≥ 0",
                      defaultVal: 2,
                  },
                  {
                      name: "滚动加载",
                      key: "SCROLL",
                      type: "switch",
                      info: "滚动加载下一页",
                      defaultVal: true,
                  },
                  {
                      name: "合并列表",
                      key: "MERGE",
                      type: "textarea",
                      info: "列表名不可重复，同一列表内地址不可重复 (仅支持影片列表相对地址)<br>合并列表每页按 <code>影片评分</code> (如有) > <code>影片日期</code> > <code>填写顺序</code> 综合排序，并自动去重<br>多列表需以空行分隔",
                      placeholder: "[列表1]\n/genre/28#连裤袜\n/star/two#星宮一花\n\n[列表2]\n/\n/uncensored",
                      defaultVal: "",
                  },
                  {
                      name: "影片筛选",
                      key: "FILTER",
                      type: "textarea",
                      info: '支持 <code>[code]</code> / <code>[title]</code> / <code>[score]</code> / <code>[tags]</code> 分组的 <code>屏蔽</code> (优先) & <code>高亮</code> 规则设置<br>规则类型默认为屏蔽规则，高亮需以 <code>^</code> 开头标识<br>规则语法默认全字符查找，支持追加参数：<code>#start</code> 仅匹配开头，<code>#end</code> 仅匹配结尾<br>规则语法兼容 <a href="https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Regular_Expressions" class="link-primary">正则</a> (不同时支持追加参数)，格式如 <code>reg:/^stars-/i</code><br><code>[score]</code> 仅 <strong>JavDB</strong>，提取格式如 <code>5.0分, 由6人評價</code><br><code>[tags]</code> 提取格式如 <code>高清,字幕,3天前新種</code><br>格式参考『<strong>合并列表</strong>』',
                      placeholder: "[title]\n排泄\n失禁\n\n[code]\n^SSIS-#start\nIPX#start",
                      defaultVal: "",
                  },
              ],
          },
          {
              title: "详情页设置",
              key: "movie",
              prefix: "M",
              options: [
                  {
                      name: "在线资源",
                      key: "RES",
                      type: "input",
                      info: '自定义资源配置，支持参数：<br><code>#img</code> 预览大图，<code>#video</code> 视频预览，<code>#player</code> 在线视频<br>获取自 <a href="https://blogjav.net/" class="link-primary">BlogJav</a> / <a href="https://javstore.net/" class="link-primary">JavStore</a>，<a href="https://avpreview.com/zh/" class="link-primary">AVPreview</a> / <a href="https://adult.xiaojiadianmovie.be/" class="link-primary">FC2</a> / <a href="https://www.mgstage.com/" class="link-primary">MGS</a> / <a href="https://www.dmm.co.jp/" class="link-primary">DMM</a> / <a href="https://javdb.com/" class="link-primary">JavDB</a>，<a href="https://netflav.com/" class="link-primary">Netflav</a>',
                      placeholder: "为空时展示页面默认",
                      defaultVal: "#video#img#player",
                  },
                  {
                      name: "快捷复制",
                      key: "COPY",
                      type: "switch",
                      info: "为 <code>标题</code> / <code>番号</code> / <code>演员</code> (右键) / <code>磁链</code> 提供快捷复制",
                      defaultVal: true,
                  },
                  {
                      name: "标题机翻",
                      key: "TITLE",
                      type: "switch",
                      info: '翻自 <a href="https://translate.google.com/" class="link-primary">Google</a>',
                      defaultVal: true,
                  },
                  {
                      name: "演员匹配",
                      key: "STAR",
                      type: "switch",
                      info: '如无，获取自 <a href="https://www.javlibrary.com/cn/" class="link-primary">JavLibrary</a> / <a href="https://www.dmm.co.jp/" class="link-primary">DMM</a> / <a href="https://javdb.com/" class="link-primary">JavDB</a>',
                      defaultVal: true,
                  },
                  {
                      name: "影片评分",
                      key: "SCORE",
                      type: "input",
                      info: '自定义评分配置，支持参数：<br><code>#db</code> 获取自 <a href="https://javdb.com/" class="link-primary">JavDB</a>，<code>#lib</code> 获取自 <a href="https://www.javlibrary.com/cn/" class="link-primary">JavLibrary</a>，<code>#dmm</code> 获取自 <a href="https://www.dmm.co.jp/" class="link-primary">DMM</a>，<code>#mgs</code> 获取自 <a href="https://www.mgstage.com/" class="link-primary">MGS</a>',
                      placeholder: "为空时展示页面默认",
                      defaultVal: "#db#lib#dmm",
                  },
                  {
                      name: "站点跳转",
                      key: "JUMP",
                      type: "textarea",
                      info: `番号关键词以 <code>${REP}</code> 表示<br>支持追加参数：<code>#query</code> 预查询资源及字幕，<code>#jump</code> 跳转后自动匹配首项<br>格式参考『<strong>合并列表</strong>』`,
                      placeholder: `[数据库]\nhttps://javdb.com/search?q=${REP}&f=all#jump\nhttps://www.javlibrary.com/cn/vl_searchbyid.php?keyword=${REP}\n\n[在线视频]\nhttps://www3.bestjavporn.com/search/${REP}/#query#jump\nhttps://jable.tv/search/${REP}/#query#jump\n\n[磁力链接]\nhttps://btsow.com/search/${REP}#query\nhttps://sukebei.nyaa.si/?f=0&c=0_0&q=${REP}#query`,
                      defaultVal: `[跳转]\nhttps://www.JavLibrary.com/cn/vl_searchbyid.php?keyword=${REP}#query#jump\n${
                          Domain === "JavDB"
                              ? `https://www.javbus.com/${REP}#query#jump`
                              : `${location.protocol}//${location.host}/search?f=all&q=${REP}&sb=0#query#jump`
                      }`,
                  },
                  {
                      name: "磁链最大行",
                      key: "LINE",
                      type: "number",
                      info: "磁力链接最大显示行数，超出以滚动显示。0 不限制",
                      placeholder: "仅支持整数 ≥ 0",
                      defaultVal: 10,
                  },
                  {
                      name: "字幕筛选",
                      key: "SUB",
                      type: "switch",
                      info: '替换为 <a href="https://javdb.com/" class="link-primary">JavDB</a> 磁链数据',
                      defaultVal: false,
                  },
                  {
                      name: "磁链排序",
                      key: "SORT",
                      type: "switch",
                      info: "综合排序 <code>字幕</code> ＞ <code>大小</code> ＞ <code>日期</code>",
                      defaultVal: true,
                  },
                  {
                      name: "磁链搜索",
                      key: "MAGNET",
                      type: "input",
                      info: '自定义搜索配置并自动去重，支持参数：<br><code>#suk</code> 获取自 <a href="https://sukebei.nyaa.si/" class="link-primary">Sukebei</a>，<code>#bts</code> 获取自 <a href="https://btsow.com/" class="link-primary">BTSOW</a>，<code>#btd</code> 获取自 <a href="https://btdig.com/" class="link-primary">BTDigg</a>',
                      placeholder: "为空时展示页面默认",
                      defaultVal: "#btd#bts#suk",
                  },
              ],
          },
          {
              title: "115 相关",
              key: "drive",
              prefix: "D",
              options: [
                  {
                      name: "网盘资源",
                      key: "MATCH",
                      type: "switch",
                      info: '<strong>需要 <a href="https://115.com/" class="link-primary">网盘</a> 已登录，并调整文件排序方式为 <code>修改时间</code></strong><br>列表页：网盘资源匹配<br>详情页：网盘资源匹配 & (一键) 离线按钮开关<br>(完整体验建议允许弹窗通知权限)',
                      defaultVal: true,
                  },
                  {
                      name: "列表离线",
                      key: "LOL",
                      type: "switch",
                      info: "影片列表支持简易『<strong>一键离线</strong>』执行动作：<br>『<strong>磁链搜索</strong>』『<strong>磁链排序</strong>』『<strong>离线验证</strong>』『<strong>最大失败数</strong>』『<strong>离线清理</strong>』『<strong>文件重命名</strong>』",
                      defaultVal: true,
                  },
                  {
                      name: "下载目录",
                      key: "CID",
                      type: "input",
                      info: "设置离线下载目录，支持三种写法：<br>① <strong>cid</strong>：纯数字目录 id，直接使用（效率最高）<br>② <strong>多级路径</strong>：用 <code>/</code> 分隔层级（如 <code>云下载/片商</code>），逐级自动查找、未找到时动态创建<br>③ <strong>动态模板</strong>：用 <code>${...}</code> 包裹，支持参数 <code>#star</code> 女演员、<code>#series</code> 系列、<code>#studio</code> 片商、<code>#date</code>/<code>#year</code>/<code>#month</code>/<code>#day</code> 日期；同一层可用 <code>|</code> 指定候选（取首个非空），如 <code>${#studio|#star}/云下载</code>",
                      placeholder: "cid / 路径 / 动态模板",
                      defaultVal: "${云下载}",
                  },
                  {
                      name: "离线验证",
                      key: "VERIFY",
                      type: "number",
                      info: "添加离线后执行，查询以验证离线下载结果，每次间隔一秒<br>设置验证次数上限，上限次数越多验证越精准<br>建议 3 ~ 5，默认 5",
                      placeholder: "仅支持整数 ≥ 0",
                      defaultVal: 5,
                  },
                  {
                      name: "最大失败数",
                      key: "FAIL",
                      type: "number",
                      info: "『<strong>一键离线</strong>』时累计验证失败的磁链数，最大值时终止本次任务。0 不限制",
                      placeholder: "仅支持整数 ≥ 0",
                      defaultVal: 5,
                  },
                  {
                      name: "离线清理",
                      key: "CLEAR",
                      type: "switch",
                      info: "『<strong>离线验证</strong>』成功后执行，匹配番号以清理无关文件",
                      defaultVal: true,
                  },
                  {
                      name: "文件重命名",
                      key: "RENAME",
                      type: "input",
                      info: '『<strong>离线验证</strong>』成功后执行，支持参数：<br><code>${字幕}</code> "【中文字幕】"，非字幕资源则为空<br><code>${番号}</code> 页面番号 (番号为必须值，如重命名未包含将自动追加前缀)<br><code>${标题}</code> 页面标题，已去除番号<br><code>${序号}</code> 仅作用于视频文件，数字 1 起',
                      placeholder: "勿填写后缀，可能导致资源不可用",
                      defaultVal: "${字幕}${番号} ${标题}",
                  },
                  {
                      name: "自动打标",
                      key: "TAG",
                      type: "input",
                      info: "『<strong>离线验证</strong>』成功后执行，根据设置值匹配网盘已有标签自动打标，支持参数：<br><code>#genre</code> 类别，<code>#star</code> 演员",
                      placeholder: "如 #genre#star",
                      defaultVal: "#genre#star",
                  },
                  {
                      name: "图片上传",
                      key: "UPLOAD",
                      type: "input",
                      info: "『<strong>离线验证</strong>』成功后执行 (弹窗通知)，支持参数：<br><code>#cover</code> 封面图，<code>#img</code> 预览大图 (通常较大，确保网络通畅并耐心等待上传)",
                      placeholder: "如 #cover#img",
                      defaultVal: "#cover#img",
                  },
                  {
                      name: "资源调整",
                      key: "MODIFY",
                      type: "input",
                      info: "针对详情页网盘匹配资源的自定义调整配置，支持参数 (顺序不分先后)：<br><code>#delete</code> 删除对应视频文件，并忽略其他参数<br><code>#rename</code> 详见『<strong>文件重命名</strong>』<br><code>#upload</code> 详见『<strong>图片上传</strong>』<br><code>#clear</code> 详见『<strong>离线清理</strong>』<br><code>#tag</code> 详见『<strong>自动打标</strong>』",
                      placeholder: "如 #rename#clear#tag#upload",
                      defaultVal: "#rename#clear#tag#upload",
                  },
              ],
          },
          {
              title: "进阶",
              key: "advanced",
              prefix: "A",
              options: [
                  {
                      name: "资源跳转",
                      key: "LINK",
                      type: "textarea",
                      info: "自定义网盘资源跳转链接，兼容列表及详情页，仅支持分组 <code>[left]</code> / <code>[right]</code>，链接参数：<br><code>${#pickcode}</code> 可用于跳转播放<br><code>${#cid}</code> 可用于跳转目录<br><code>${#path}</code> 资源路径<br><code>${#name}</code> 资源名称<br>格式参考『<strong>合并列表</strong>』",
                      placeholder:
                          "[left]\nhttps://v.anxia.com/?pickcode=${#pickcode}\n\n[right]\nhttps://115.com/?cid=${#cid}&offset=0&mode=wangpan",
                      defaultVal: "",
                  },
              ],
          },
      ];
      style = {
          custom: `
        :root {
            --x-bgc: #121212;
            --x-sub-bgc: #202020;
            --x-ftc: #fffffff2;
            --x-sub-ftc: #aaa;
            --x-grey: #313131;
            --x-blue: #0a84ff;
            --x-orange: #ff9f0a;
            --x-green: #30d158;
            --x-red: #ff453a;
            --x-yellow: #ffd60a;
            --x-line-h: 22px;
            --x-thumb-w: 190px;
            --x-cover-w: 360px;
            --x-thumb-ratio: 147 / 200;
            --x-cover-ratio: 400 / 269;
            --x-avatar-ratio: 1;
            --x-sprite-ratio: 4 / 3;
        }
        .x-hide, .x-scrollbar-hide body::-webkit-scrollbar {
            display: none !important;
        }
        .x-show {
            display: block !important;
        }
        #x-mask {
            position: fixed;
            top: 0;
            left: 0;
            z-index: 9999;
            display: none;
            box-sizing: border-box;
            width: 100vw;
            height: 100vh;
            margin: 0;
            padding: 0;
            background: transparent;
            border: none;
        }
        .x-in {
            opacity: 1 !important;
            transition: opacity .25s linear !important;
        }
        .x-cover {
            width: var(--x-cover-w) !important;
        }
        .x-cover > :first-child {
            aspect-ratio: var(--x-cover-ratio) !important;
        }
        .x-cover img {
            object-fit: contain !important;
        }
        .x-ellipsis {
            display: -webkit-box !important;
            overflow: hidden;
            white-space: unset !important;
            text-overflow: ellipsis;
            -webkit-line-clamp: 1;
            -webkit-box-orient: vertical;
            word-break: break-all;
        }
        .x-line {
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
        }
        #x-status {
            margin-bottom: 20px;
            color: var(--x-sub-ftc);
            font-size: 14px !important;
            text-align: center;
        }
        .x-highlight {
            box-shadow: 0 0 0 4px var(--x-red) !important;
        }
        .x-ml {
            margin-left: 10px;
        }
        .x-side {
            position: absolute;
            top: 50%;
            z-index: 7;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 60px;
            height: 60px;
            color: var(--x-sub-bgc);
            font-size: 30px;
            background: #fff;
            border-radius: 50%;
            transform: translateY(-50%);
            cursor: pointer;
            opacity: .4;
            transition: opacity .2s linear;
            user-select: none;
        }
        .x-side:hover {
            opacity: .8;
        }
        .x-side > * {
            top: 0;
        }
        .x-side.prev {
            left: 30px;
        }
        .x-side.next {
            right: 30px;
        }
        .x-flex-center {
            display: flex !important;
            align-items: center;
        }
        .x-grid {
            display: grid !important;
        }
        *:has(> .x-jump) {
            margin-right: -5px !important;
        }
        .x-jump {
            min-width: 44px;
            margin: 0 5px 5px 0 !important;
            cursor: pointer;
        }
        .x-title {
            line-height: var(--x-line-h) !important;
        }
        *:has(> .x-player) .x-title {
            color: var(--x-blue) !important;
            font-weight: bold;
        }
        .x-preview,
        .x-loading *:has(> img),
        .x-player {
            position: relative;
            display: block;
            overflow: hidden;
        }
        .x-loading *:has(> img)::before,
        .x-player::before,
        .x-player::after {
            position: absolute;
            top: 50%;
            left: 50%;
            cursor: pointer;
            opacity: .8;
            content: "";
        }
        .x-loading *:has(> img):not(.x-player)::before,
        .x-player::before {
            z-index: 8;
            width: 60px;
            height: 60px;
            background: #0a5ee0;
            border-radius: 50%;
            filter: drop-shadow(2px 5px 10px rgb(0 0 0 / 50%));
            translate: -50% -50%;
        }
        .x-loading *:has(> img)::before,
        .x-zh.x-player::before {
            border: 6px solid var(--x-yellow);
        }
        .x-player::after {
            z-index: 9;
            border-top: 15px solid transparent;
            border-bottom: 15px solid transparent;
            border-left: 30px solid #fff;
            transform: translate(-40%, -50%);
        }
        .x-loading *:has(> img)::before {
            border-color: transparent;
            border-bottom-color: var(--x-orange) !important;
            animation: rotation 1s linear infinite;
        }
        .x-loading *:has(> img):not(.x-player)::before {
            background: transparent;
            border-color: #000c;
        }
        .x-loading.success *:has(> img)::before {
            border-color: var(--x-green) !important;
        }
        .x-loading.timeout *:has(> img)::before {
            border-color: var(--x-orange) !important;
        }
        .x-loading.fail *:has(> img)::before {
            border-color: var(--x-red) !important;
        }
        @keyframes rotation {
            0% {
                rotate: 0deg;
            }
            100% {
                rotate: 360deg;
            }
        }
        .x-preview :is(img, video) {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: contain;
        }
        .x-preview video {
            z-index: 10;
            background-color: inherit;
            opacity: 0;
            transition: opacity .25s ease-in !important;
        }
        .x-preview video::-webkit-media-controls-fullscreen-button {
            display: none;
        }
        .x-btn {
            display: none;
            margin-right: 4px;
            padding: 1px 4px;
            color: #fff !important;
            font-weight: normal;
            font-size: calc(1em - 2px);
            background: var(--x-blue);
            border-radius: 2px;
            cursor: pointer;
        }
        .x-btn::after {
            content: "调整";
        }
        .x-btn.active {
            cursor: wait;
            opacity: .8;
        }
        .x-btn.active::after {
            content: "请求中...";
        }
        .x-btn.pending::after {
            content: "校验中...";
        }
        `,
          common: "::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:var(--x-sub-ftc,#aaa);border-radius:4px}*{text-decoration:none!important;text-shadow:none!important;outline:0!important}",
          dark: "::-webkit-scrollbar-thumb,button{background:var(--x-grey)!important}*{box-shadow:none!important}:not(span[class]){border-color:var(--x-grey)!important}body,html,input{background:var(--x-bgc)!important}::placeholder,body{color:var(--x-sub-ftc)!important}nav{background:var(--x-sub-bgc)!important}a,button,h3,h4,input,p{color:var(--x-ftc)!important}img,video{filter:brightness(.9) contrast(.9)!important}",
      };

      init() {
          Store.init();
          const key = Object.keys(this.routes).find(key => this.routes[key].test(location.pathname));
          this.registerMenu(key);
          return { ...this, ...this[key] };
      }
      registerMenu(active) {
          const exclude = this.excludeMenu ?? [];
          const menus = this.menus.filter(item => !exclude.includes(`${item.prefix}_`));
          const { length } = menus;
          if (!length) return;

          let tabStr = "";
          let panelStr = "";
          const commands = [];
          if (!menus.some(item => item.key === active)) active = menus[0].key;
          for (let index = 0; index < length; index++) {
              const { title, key, prefix, options } = menus[index];

              let sections = "";
              for (let idx = 0, len = options.length; idx < len; idx++) {
                  let { name, key: curKey, type, info, placeholder = "", defaultVal, hotkey = "" } = options[idx];
                  curKey = `${prefix}_${curKey}`;
                  if (exclude.includes(curKey)) continue;

                  commands.push(curKey);
                  const uniKey = `${Domain}_${curKey}`;
                  const val = GM_getValue(uniKey, defaultVal);
                  this[curKey] = val;

                  let section = "";
                  if (type === "switch") {
                      if (hotkey && hotkey !== "s") {
                          GM_registerMenuCommand(
                              `${val ? "关闭" : "开启"}${name}`,
                              () => {
                                  GM_setValue(uniKey, !val);
                                  location.reload();
                              },
                              hotkey
                          );
                      }
                      section = `
                    <div class="form-check form-switch">
                        <input
                            type="checkbox"
                            class="form-check-input"
                            role="switch"
                            id="${curKey}"
                            aria-describedby="${curKey}_Help"
                            ${val ? "checked" : ""}
                            name="${curKey}"
                        >
                        <label class="form-check-label" for="${curKey}">${name}</label>
                    </div>
                    `;
                  } else if (type === "textarea") {
                      section = `
                    <label class="form-label" for="${curKey}">${name}</label>
                    <textarea
                        rows="5"
                        class="form-control"
                        id="${curKey}"
                        aria-describedby="${curKey}_Help"
                        placeholder="${placeholder}"
                        name="${curKey}"
                    >${val ?? ""}</textarea>
                    `;
                  } else {
                      section = `
                    <label class="form-label" for="${curKey}">${name}</label>
                    <input
                        type="${type}"
                        class="form-control"
                        id="${curKey}"
                        aria-describedby="${curKey}_Help"
                        value="${val ?? ""}"
                        placeholder="${placeholder}"
                        name="${curKey}"
                    >
                    `;
                  }
                  if (info) section += `<div id="${curKey}_Help" class="form-text">${info}</div>`;
                  sections += `<div class="mb-3">${section}</div>`;
              }
              if (!sections) continue;

              const isActive = key === active;
              tabStr += `
            <button
                class="nav-link${isActive ? " active" : ""} text-start"
                id="${key}-tab"
                data-bs-toggle="pill"
                data-bs-target="#${key}"
                type="button"
                role="tab"
                aria-controls="${key}"
                aria-selected="${isActive}"
            >${title}</button>
            `;
              panelStr += `
            <div
                class="tab-pane fade${isActive ? " show active" : ""}"
                id="${key}"
                role="tabpanel"
                aria-labelledby="${key}-tab"
                tabindex="0"
            >
                ${sections}
            </div>
            `;
          }
          if (!tabStr || !panelStr) return;

          GM_addStyle(this.style.custom);
          DOC.addEventListener(
              "XContentLoaded",
              () => {
                  const title = `${GM_info.script.name} v${GM_info.script.version}`;
                  DOC.body.insertAdjacentHTML(
                      "beforeend",
                      `<iframe id="x-mask" src="about:blank" title="${title}"></iframe>`
                  );
                  const iframe = DOC.querySelector("#x-mask");
                  const _DOC = iframe.contentWindow.document;
                  const { body } = _DOC;

                  _DOC.head.insertAdjacentHTML(
                      "beforeend",
                      `<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.2.2/dist/css/bootstrap.min.css" rel="stylesheet" integrity="sha384-Zenh87qX5JnK2Jl0vWa8Ck2rdkQ2Bzep5IDxbcnCeuOxjzrPF/et3URy9Bv1WTRi" crossorigin="anonymous"><style>${this.style.common}*{overscroll-behavior-y:contain}</style><base target="_blank">`
                  );
                  GM_addElement(body, "script", {
                      src: "https://cdn.jsdelivr.net/npm/bootstrap@5.2.2/dist/js/bootstrap.min.js",
                      integrity: "sha384-IDwe1+LCz02ROU9k972gdyvl+AESN10+x7tBKgc9I5HFtuNz0wWnPclzo6p9vxnk",
                      crossorigin: "anonymous",
                  });

                  body.classList.add("bg-transparent");
                  body.insertAdjacentHTML(
                      "afterbegin",
                      `<button
                        id="openControlPanel"
                        type="button"
                        class="d-none"
                        data-bs-toggle="modal"
                        data-bs-target="#controlPanel"
                    >openControlPanel</button>
                    <div
                        class="modal fade"
                        id="controlPanel"
                        tabindex="-1"
                        aria-labelledby="controlPanelLabel"
                        aria-hidden="true"
                    >
                        <div class="modal-dialog modal-lg modal-fullscreen-lg-down modal-dialog-scrollable">
                            <div class="modal-content">
                                <div class="modal-header">
                                    <h5 class="modal-title fs-5" id="controlPanelLabel">控制面板
                                        - <a
                                            href="https://sleazyfork.org/zh-CN/scripts/435360-javscript"
                                            class="link-secondary"
                                        >${title}</a>
                                    </h5>
                                    <button
                                        type="button"
                                        class="btn-close"
                                        data-bs-dismiss="modal"
                                        aria-label="Close"
                                    ></button>
                                </div>
                                <div class="modal-body">
                                    <form class="mb-0">
                                        <div class="d-flex align-items-start">
                                            <div
                                                class="nav flex-column nav-pills me-4 sticky-top"
                                                id="v-pills-tab"
                                                role="tablist"
                                                aria-orientation="vertical"
                                            >
                                                ${tabStr}
                                            </div>
                                            <div class="tab-content flex-fill" id="v-pills-tabContent">
                                                ${panelStr}
                                            </div>
                                        </div>
                                    </form>
                                </div>
                                <div class="modal-footer">
                                    <div class="flex-fill">
                                        <div class="btn-group" role="group" aria-label="Import and Export">
                                            <button type="button" class="btn btn-link" data-action="import">导入</button>
                                            <button type="button" class="btn btn-link" data-action="export">导出</button>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        class="btn btn-danger"
                                        data-bs-dismiss="modal"
                                        data-action="restart"
                                    >重置脚本</button>
                                    <button
                                        type="button"
                                        class="btn btn-secondary"
                                        data-bs-dismiss="modal"
                                        data-action="clear"
                                    >清除缓存</button>
                                    <button
                                        type="button"
                                        class="btn btn-secondary"
                                        data-bs-dismiss="modal"
                                        data-action="reset"
                                    >默认设置</button>
                                    <button
                                        type="button"
                                        class="btn btn-primary"
                                        data-bs-dismiss="modal"
                                        data-action="save"
                                    >保存设置</button>
                                </div>
                            </div>
                        </div>
                    </div>`
                  );
                  body.querySelector("#controlPanel .modal-footer").addEventListener("click", e => {
                      const { action } = e.target.dataset;
                      if (!action) return;

                      e.preventDefault();
                      e.stopPropagation();

                      const prefixes = MatchDomains.slice(0, -1).map(item => item.domain);
                      if (action === "import") {
                          const upConfig = file => {
                              const fileReader = new FileReader();
                              fileReader.readAsText(file);
                              fileReader.onload = () => {
                                  for (const [key, val] of Object.entries(JSON.parse(fileReader.result))) {
                                      if (prefixes.includes(key.split("_")[0])) GM_setValue(key, val);
                                  }
                                  location.reload();
                              };
                          };

                          const upload = DOC.create("input", { type: "file", accept: ".json" });
                          upload.addEventListener(
                              "change",
                              e => {
                                  const file = e.target.files[0];
                                  if (file?.type !== "application/json") return;
                                  if (file.name.split(".json")[0] === title) return upConfig(file);
                                  if (window.confirm("导入配置可能与当前版本不符，是否继续？")) return upConfig(file);
                              },
                              false
                          );
                          return upload.click();
                      }
                      if (action === "export") {
                          const config = {};
                          GM_listValues().forEach(key => {
                              if (prefixes.includes(key.split("_")[0])) config[key] = GM_getValue(key);
                          });
                          const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });

                          const download = DOC.create("a", {
                              download: `${title}.json`,
                              href: URL.createObjectURL(blob),
                          });
                          return download.click();
                      }
                      if (action === "save") {
                          const data = Object.fromEntries(
                              new FormData(body.querySelector("#controlPanel form")).entries()
                          );
                          commands.forEach(key => GM_setValue(`${Domain}_${key}`, data[key] ?? ""));
                      }
                      if (action === "reset") {
                          GM_listValues().forEach(name => name.startsWith(Domain) && GM_deleteValue(name));
                      }
                      if (action === "clear") {
                          GM_setValue("DETAILS", {});
                          GM_setValue("RESOURCE", {});
                          localStorage.clear();
                      }
                      if (action === "restart") GM_listValues().forEach(name => GM_deleteValue(name));

                      location.reload();
                  });

                  const toggleIframe = () => {
                      DOC.body.parentNode.classList.toggle("x-scrollbar-hide");
                      iframe.classList.toggle("x-show");
                  };
                  const openModal = () => {
                      if (iframe.classList.contains("x-show")) return;
                      toggleIframe();
                      _DOC.querySelector("#openControlPanel").click();
                  };
                  GM_registerMenuCommand("控制面板", openModal, "s");
                  _DOC.querySelector("#controlPanel").addEventListener("hidden.bs.modal", toggleIframe);
              },
              { once: true }
          );
      }

      // G_DARK
      globalDark = (style = "", dmStyle = "") => {
          if (!style && !dmStyle) return;

          const { common, dark } = this.style;
          if (style && common) style = `${common}${style}`;
          if (!this.G_DARK) dmStyle = "";
          if (dmStyle && dark) dmStyle = `${dark}${dmStyle}`;

          const css = `${style}${dmStyle}`;
          if (css) GM_addStyle(css);
      };
      // G_SEARCH
      globalSearch = () => {
          if (!this.G_SEARCH) return;

          const { selectors, pathname } = this.search;
          if (selectors) {
              DOC.addEventListener("keyup", ({ code }) => {
                  if (code !== "Slash" || ["INPUT", "TEXTAREA"].includes(DOC.activeElement.nodeName)) return;
                  DOC.querySelector(selectors)?.focus();
              });
          }
          if (pathname) {
              DOC.addEventListener("keydown", async e => {
                  if (e.ctrlKey && e.code === "Slash") {
                      const text = await navigator.clipboard.readText();
                      if (text) openInTab(`${location.origin}${pathname}#jump#${REP}`.replaceAll(REP, text));
                  }
              });
          }
      };
      // G_CLICK
      globalClick = () => {
          const { selectors, codeQuery, upQuery } = this.click;
          if (!selectors?.length) return;

          selectors.push(".x-jump");
          const getTarget = ({ target }) => target.closest(selectors) || false;

          DOC.addEventListener("click", e => {
              const closest = getTarget(e);
              if (!closest) return;

              let url = "";
              let code = "";
              const { classList, dataset } = e.target;

              if (classList.contains("x-player") && dataset.pc) {
                  return this.advancedLink(e, { type: "left" });
              } else if (classList.contains("x-btn") && dataset.code) {
                  return this.driveListOffLine(e, dataset);
              } else if (classList.contains("x-jump") && dataset.href) {
                  url = dataset.href;
              } else if (closest.href) {
                  url = closest.href;
                  if (codeQuery) code = closest.querySelector(codeQuery)?.textContent;
              }
              if (!url) return;

              e.preventDefault();
              e.stopPropagation();
              if (this.G_CLICK) {
                  const tab = openInTab(url);
                  if (code) tab.onclose = () => this.driveMatchForList([{ item: closest, code }], upQuery);
                  return;
              }
              location.href = url;
          });
          if (!this.G_CLICK) return;

          let _event;
          DOC.addEventListener("mousedown", e => {
              if (e.button !== 2) return;

              const target = getTarget(e);
              if (!target) return;

              e.preventDefault();
              target.oncontextmenu = e => e.preventDefault();
              _event = e;
          });
          DOC.addEventListener("mouseup", e => {
              if (e.button !== 2 || !_event) return;

              const target = getTarget(e);
              if (!target) return;

              e.preventDefault();
              const { clientX, clientY } = e;
              const { clientX: _clientX, clientY: _clientY } = _event;
              if (Math.abs(clientX - _clientX) + Math.abs(clientY - _clientY) > 5) return;
              if (target.dataset.href) return openInTab(target.dataset.href, false);

              const tab = openInTab(target.href, false);
              const code = codeQuery ? target.querySelector(codeQuery)?.textContent : "";
              if (code) tab.onclose = () => this.driveMatchForList([{ item: target, code }], upQuery);
          });
      };

      // L_MIT
      listMovieImgType = (node, condition) => {
          if (!this.L_MIT) return;

          const img = node.querySelector("img");
          if (!img) return;

          node.classList.add("x-cover");
          const { src = "" } = img;
          img.src = condition.find(({ regex }) => regex.test(src))?.replace(src) ?? src;
      };
      // L_MV
      listMovieVideo = container => {
          if (!container.querySelector(".movie-list:is(.h, .cols-3) .cover, .movie-box.x-cover")) return;

          const DELAY = parseInt(this.L_MV ?? 0, 10);
          if (DELAY <= 0) return;

          let locking = null;
          unsafeWindow.addEventListener("scroll", () => {
              if (locking) clearTimeout(locking);

              if (!container.style.pointerEvents) container.style.pointerEvents = "none";

              locking = setTimeout(() => {
                  container.style.pointerEvents = "";
              }, 100);
          });

          const { selectors, codeQuery, upQuery } = this.click;
          const ITEM_NODE = selectors[0];
          const LOCK_NODE = "x-loading";
          const HOLD_NODE = "x-holding";
          let current = null;
          let timer = null;

          DOC.addEventListener("mouseover", ({ relatedTarget, target }) => {
              if (current) {
                  if (timer && relatedTarget?.nodeName === "IMG" && target.contains(relatedTarget)) {
                      clearTimeout(timer);
                      current = null;
                  }
                  return;
              }

              target = target.closest(upQuery);
              if (!target) return;

              if (!container.contains(target)) return;

              current = target;
              showPreview(current);
          });
          DOC.addEventListener("mouseout", ({ relatedTarget }) => {
              if (!current) return;

              while (relatedTarget) {
                  if (relatedTarget === current) return;
                  relatedTarget = relatedTarget.parentNode;
              }

              hidePreview(current);
              current = null;
          });

          const showPreview = cover => {
              cover.classList.add("x-preview", HOLD_NODE);
              timer = setTimeout(() => getVideo(cover), DELAY < 100 ? 100 : DELAY);
          };
          const hidePreview = cover => {
              cover.classList.remove(HOLD_NODE);
              if (timer) clearTimeout(timer);

              const video = cover.querySelector("video");
              if (!video) return;

              video.classList.remove("x-in");
              setTimeout(() => video.remove(), 250);
          };

          let isMuted = true;
          const getVideo = cover => {
              const closest = cover.closest(ITEM_NODE);
              if (!closest || closest.classList.contains(LOCK_NODE)) return;

              let code = closest.querySelector(codeQuery)?.textContent.trim() ?? "";
              if (!code) return;

              code = /^FC2-\d/i.test(code) ? code.replace("-", "-PPV-") : code;
              let { video, poster } = cover.dataset;

              if (!video) {
                  const detail = Store.getDetail(code);
                  if (detail.video) {
                      video = detail.video;
                      cover.setAttribute("data-video", video);
                  }
              }
              if (!poster) {
                  poster = cover.querySelector("img")?.src ?? "";
                  cover.setAttribute("data-poster", poster);
              }
              if (video) return setVideo(cover);

              closest.classList.add(LOCK_NODE);
              const _timer = setTimeout(() => cancelLock("timeout"), 8000);
              let count = FC2_REGEX.test(code) ? 7 : 6;

              const cancelLock = status => {
                  if (_timer) clearTimeout(_timer);
                  count = 0;

                  if (status === "success" && cover.classList.contains(HOLD_NODE)) {
                      return closest.classList.remove(LOCK_NODE);
                  }
                  closest.classList.add(status);
                  setTimeout(() => closest.classList.remove(status, LOCK_NODE), 800);
              };
              const callback = ({ video }) => {
                  if (count <= 0) return;

                  if (!video) {
                      count--;
                      if (count <= 0) cancelLock("fail");
                  } else {
                      cancelLock("success");
                      cover.setAttribute("data-video", video);
                      Store.upDetail(code, { video });
                      setVideo(cover);
                  }
              };

              if (count === 7) Apis.fetchFC2(code).then(callback);
              Apis.fetchAVPreview(code).then(callback);
              Apis.fetchJavSpyl(code).then(callback);
              Apis.fetchVBGFL(code).then(callback);
              Apis.fetchDMM({ code }).then(({ fetchVideo }) => {
                  if (fetchVideo) fetchVideo().then(callback);
              });

              const isVR = VR_REGEX.test(closest.textContent);
              Apis.fetchVideoByGuess({ code, isVR }).then(callback);
              Apis.fetchVBL({ node: closest, isVR }).then(callback);
          };
          const setVideo = cover => {
              if (!cover.classList.contains(HOLD_NODE) || cover.querySelector("video")) return;

              let { video, poster } = cover.dataset;
              video = DOC.create("video", {
                  poster,
                  src: video,
                  "x-webkit-airplay": "deny",
                  controlslist: "nodownload nofullscreen noremoteplayback noplaybackrate",
                  preload: "metadata",
                  title: "",
              });
              video.autoplay = true;
              video.autoPictureInPicture = false;
              video.controls = true;
              video.currentTime = 3;
              video.disablePictureInPicture = true;
              video.disableRemotePlayback = true;
              video.loop = true;
              video.muted = isMuted;
              video.playsInline = true;
              video.volume = localStorage.getItem("volume") ?? 0.2;
              video.addEventListener("keyup", ({ code, target }) => {
                  if (code !== "KeyM") return;
                  isMuted = !target.muted;
                  target.muted = isMuted;
              });
              cover.append(video);
              video?.focus();
              video?.load();
              setTimeout(() => video?.classList?.add("x-in"), 50);
          };
      };
      // L_MTH, L_MTL
      listMovieTitle = () => {
          let num = parseInt(this.L_MTL ?? 0, 10);
          if (this.L_MTH && num < 1) num = 1;

          return `.x-ellipsis {
            -webkit-line-clamp: ${num <= 0 ? "unset" : num};
            ${this.L_MTH ? `height: calc(var(--x-line-h) * ${num}) !important;` : ""}
  }`;
      };
      // L_SCROLL
      listScroll = async function ({ container, itemSelector = ".item", path, start, showPage, onLoad }) {
          let { list: domList = [DOC], active: isMerge = false } = this.merge;

          const getItems = async list => {
              list = await Promise.all(list.map(item => (typeof item !== "string" ? item : request(item))));
              list = list.filter(Boolean);
              if (!list.length) return list;

              domList = list;
              list = list.map(item => [...item.querySelectorAll(itemSelector)]).flat();
              if (!list.length) return list;

              return this.modifyItem(list, isMerge);
          };
          const items = await getItems(domList);
          const { length } = items;
          start(items);

          if (typeof container === "string") container = DOC.querySelector(container);
          container.classList.add("x-in");

          if (length) this.listMovieVideo(container);
          if (!isMerge && !this.L_SCROLL) return showPage();

          const hasMore = "加载中...";
          const noMore = "没有更多了";
          const status = DOC.create("div", { id: "x-status" }, length ? hasMore : noMore);
          container.insertAdjacentElement("afterend", status);
          if (!length) return;

          let urls = [];
          const getNext = list => {
              urls = list.map(item => item.querySelector(path)?.href).filter(Boolean);
              addPrefetch(urls);
          };
          getNext(domList);
          if (!urls.length) {
              status.textContent = noMore;
              return;
          }

          let isLoading = false;
          let observer = new IntersectionObserver(async entries => {
              if (!urls.length) {
                  status.textContent = noMore;
                  return observer.disconnect();
              }
              if (!entries[0].isIntersecting || isLoading) return;
              status.textContent = hasMore;

              isLoading = true;
              const _items = await getItems(urls);
              isLoading = false;

              if (!_items.length) {
                  status.textContent = "请求失败，检查后滚动以重试";
                  return;
              }
              getNext(domList);
              onLoad(_items);
          });
          observer.observe(status);
      };
      // L_MERGE
      listMerge = () => {
          let merge = this.L_MERGE.trim();
          if (!merge) return;

          merge = merge.split("\n\n").filter(Boolean);
          if (!merge.length) return;

          const list = {};
          const regex = /^\[.+\]$/;
          const replace = /\[|\]/g;
          for (const item of merge) {
              const res = unique(item.split("\n").filter(Boolean));
              if (res.length <= 1) continue;

              const first = res.shift();
              if (!regex.test(first)) continue;

              list[first.replace(replace, "")] = res;
          }
          const keys = Object.keys(list);
          if (!keys.length) return;

          let active = "";
          const { activePath = "/", start } = this.merge;
          if (location.pathname === activePath) {
              const { search } = location;
              if (search.startsWith("?merge=")) {
                  active = decodeURIComponent(search.split("=").at(-1));
                  if (!keys.includes(active)) active = "";
              }
          }
          DOC.addEventListener("XContentLoaded", () => start(keys, active), { once: true });
          if (!active) return;

          this.merge.active = active;
          this.merge.list = list[active].map(item => (item.split("#")[0] === activePath ? DOC : item));
          DOC.title = `${active} - 合并列表 - ${Domain}`;
      };
      // L_FILTER
      listFilter = ({ code = "", title = "", score, tags }) => {
          const filter = this.L_FILTER.trim();
          if (!filter || (!code && !title)) return;

          const hlRegex = /^\^/;
          tags = tags?.length
              ? Array.from(tags)
                    .map(item => item.textContent)
                    .join(",")
              : "";
          const match = (rule, word) => {
              if (rule.endsWith("#start")) {
                  return word.startsWith(rule.replace(/#start$/, ""));
              } else if (rule.endsWith("#end")) {
                  return word.endsWith(rule.replace(/#end$/, ""));
              } else {
                  if (!rule.startsWith("reg:")) return word.includes(rule);

                  rule = rule.replace(/^reg:/, "");
                  return rule ? eval(rule)?.test(word) : rule;
              }
          };

          let res = "";
          for (const item of filter.split("\n\n")) {
              let word = "";
              if (item.startsWith("[code]")) word = code;
              if (item.startsWith("[title]")) word = title;
              if (item.startsWith("[score]")) word = score;
              if (item.startsWith("[tags]")) word = tags;
              if (!word && word !== "") continue;

              const rules = unique(item.split("\n").filter(Boolean));
              if (rules.length <= 1) continue;

              const highlight = [];
              for (const rule of rules.slice(1)) {
                  if (hlRegex.test(rule)) {
                      highlight.push(rule.replace(hlRegex, ""));
                      continue;
                  }
                  if (match(rule, word)) res = "x-hide";
                  if (res === "x-hide") break;
              }
              if (res === "x-hide") break;

              for (const rule of highlight) {
                  if (match(rule, word)) res = "x-highlight";
                  if (res === "x-highlight") break;
              }
          }
          return res;
      };

      // M_RES, M_TITLE, M_STAR, M_SCORE, M_SUB, M_MAGNET
      getMovieResource = function ({ video, transTitle, star, code, cid, studio, isVR, title }) {
          let res = [];

          if (this.M_RES?.trim()) {
              res = paramParse(this.M_RES, ["img", "video", "player"]);
              this.params.res = res;
          }
          if (this.M_SCORE?.trim()) {
              const param = paramParse(this.M_SCORE, ["db", "lib", "dmm", "mgs"]);
              const _res = param.filter(item => Domain !== "JavDB" || item !== "db").map(item => `${item}_score`);
              res = [...res, ..._res];
              if (_res.length) this.params.score = param;
          }
          if (this.M_MAGNET?.trim()) {
              const param = paramParse(this.M_MAGNET, ["suk", "bts", "btd"]);
              res = [...res, ...param.map(item => `${item}_magnet`)];
              this.params.magnet = param;
          }
          if (this.M_TITLE) res.push("title");
          if (!star?.length && this.M_STAR) res.push("star");
          if (this.M_SUB) res.push("sub");

          const needs = [];
          const detail = Store.getDetail(code);
          const resource = { video, title: transTitle };
          for (const key of res) {
              let val = detail[key];
              this.params[key] = val;
              if (val?.length) continue;

              val = resource[key];
              if (val?.length) {
                  this.setMovieResource({ [key]: val });
                  continue;
              }

              needs.push(key);
          }
          if (!needs.length) return;

          if (needs.includes("img")) {
              DOC.head.insertAdjacentHTML("beforeend", '<meta name="referrer" content="never">');
              let _code = code;
              if (/^HEYZO-\d/i.test(_code)) _code = _code.replace("-", " ");

              Apis.fetchJavStore(_code).then(res => res.img && this.setMovieResource(res));
              Apis.fetchBlogJav(_code).then(res => this.setMovieResource(res));
          }
          if (needs.includes("video")) {
              Apis.fetchVideoByGuess({ code, isVR, cid }).then(res => res.video && this.setMovieResource(res));
              Apis.fetchVideoByStudio({ code, studio }).then(res => res.video && this.setMovieResource(res));
              Apis.fetchJavSpyl(code).then(res => this.setMovieResource(res));
              Apis.fetchAVPreview(code).then(res => this.setMovieResource(res));
              if (FC2_REGEX.test(code)) Apis.fetchFC2(code).then(res => this.setMovieResource(res));
          }
          if (needs.includes("player")) Apis.fetchNetflav(code).then(res => this.setMovieResource(res));
          if (needs.includes("title")) Apis.fetchTranslate(title).then(res => this.setMovieResource(res));
          if (needs.includes("suk_magnet")) Apis.fetchSukebei(code).then(res => this.setMovieResource(res));
          if (needs.includes("bts_magnet")) Apis.fetchBTSOW(code).then(res => this.setMovieResource(res));
          if (needs.includes("btd_magnet")) {
              Apis.fetchBTDigg(code).then(res => {
                  if (res.btd_magnet.length) return this.setMovieResource(res);
                  Apis.fetchBTDigg(code, 1).then(re => this.setMovieResource(re));
              });
          }

          const isMGS = ["mgs_score", "video"];
          if (needs.some(item => isMGS.includes(item))) {
              Apis.fetchMGS({ code, title }).then(res => this.setMovieResource(res));
          }

          const isLib = ["lib_score", "star"];
          if (needs.some(item => isLib.includes(item))) Apis.fetchLib(code).then(res => this.setMovieResource(res));

          const isDMM = ["dmm_score", "star", "video"];
          if (needs.some(item => isDMM.includes(item))) {
              Apis.fetchDMM({ code, title }).then(({ fetchVideo, fetchInfo }) => {
                  if (!fetchVideo) return this.setMovieResource({ dmm_score: [], star: [], video: "" });
                  if (needs.includes("video")) fetchVideo().then(re => this.setMovieResource(re));
                  if (needs.includes("dmm_score")) fetchInfo().then(re => this.setMovieResource(re));
              });
          }

          if (Domain === "JavDB") return;
          const isDB = ["db_score", "star", "video", "sub"];
          if (needs.some(item => isDB.includes(item))) Apis.fetchDB(code).then(res => this.setMovieResource(res));
      };
      setMovieResource = function (res) {
          if (!res) return;
          const { code } = this.info;
          const detail = Store.getDetail(code);
          for (const [key, val] of Object.entries(res)) {
              if (detail[key]?.length) continue;
              if (val?.length) Store.upDetail(code, { [key]: val });
              if (this.params.hasOwnProperty(key)) this.params[key] = val;
          }
      };
      upMovieResource = function (key, update, start) {
          if (!this.params.hasOwnProperty(key)) return;

          start?.();
          if (this.params[key]?.length) return update(this.params[key]);
          Object.defineProperty(this.params, key, { set: update, get: undefined });
      };
      // M_JUMP
      movieJump = ({ code }, start, update) => {
          if (!code || !start || !update) return;

          let jump = this.M_JUMP?.trim().split("\n\n").filter(Boolean);
          let { length } = jump;
          if (!length) return;

          const regex = /^\[.+\]$/;
          const replace = /\[|\]/g;
          const urlReg = /^https?:\/\/[a-z0-9]+/i;

          const group = [];
          for (let index = 0; index < length; index++) {
              const items = unique(jump[index].split("\n").filter(Boolean));
              if (items.length <= 1 || !regex.test(items[0])) continue;

              const list = items.filter(item => urlReg.test(item));
              if (!list.length) continue;

              group.push({
                  group: items[0].replace(replace, ""),
                  list: list.map(item => {
                      return {
                          url: `${item.replaceAll(REP, code).trim()}#${code}`,
                          query: item.includes("#query"),
                          name: item.split("//")[1].split("/")[0].split(".").at(-2),
                      };
                  }),
              });
          }
          if (group.length) start(group);

          const nodeList = DOC.querySelectorAll(".x-jump");
          length = nodeList.length;
          if (!length) return;

          jump = Store.getDetail(code)?.jump ?? [];
          for (let index = 0; index < length; index++) {
              const node = nodeList[index];
              const { query, href } = node.dataset;
              if (query !== "true") continue;

              const key = href.split("#")[0];
              let item = jump.find(item => item.key.toLowerCase() === key.toLowerCase());
              if (item) {
                  if (item.href) update(item, node);
                  continue;
              }
              request(key).then(dom => {
                  if (!dom) return;

                  item = captureQuery(code, dom);
                  if (!item?.href) return;

                  update(item, node);
                  jump.push({ ...item, key });
                  Store.upDetail(code, { jump });
              });
          }
      };
      // M_SORT
      movieSort = (magnets, start) => {
          if (!this.M_SORT) return magnets;

          start?.();
          magnets = magnets.filter(item => item.bytes > 300 * 1024 ** 2);
          return magnets.length <= 1
              ? magnets
              : magnets.sort((pre, next) => {
                    if (pre.zh === next.zh) {
                        if (pre.bytes === next.bytes) return next.date - pre.date;
                        return next.bytes - pre.bytes;
                    } else {
                        return pre.zh > next.zh ? -1 : 1;
                    }
                });
      };

      // D_MATCH
      driveMatchForList = async (items, selectors) => {
          if (!this.D_MATCH) return;

          const update = ({ item }, res) => {
              const node = item.querySelector(selectors);
              if (!node) return;

              const keys = ["n", "pc", "fid", "cid"];
              const { classList, dataset } = node;

              if (!res.length) {
                  keys.forEach(key => delete dataset[key]);
                  node.removeAttribute("title");
                  return classList.remove("x-zh", "x-player");
              }

              classList.add("x-player");
              let str = "已有";
              let _item = res[0];
              const zh = res.find(({ n }) => ZH_REGEX.test(n));
              if (zh) {
                  classList.add("x-zh");
                  str = "字幕";
                  _item = zh;
              }
              node.setAttribute("title", `${str}资源`);
              keys.forEach(key => {
                  dataset[key] = _item[key];
              });
          };

          const params = {};
          for (let index = 0, { length } = items; index < length; index++) {
              const item = items[index];
              let { code } = item;
              code = /^FC2-\d/i.test(code) ? code.replace("-", "-PPV-") : code;
              item.code = code;

              const { res } = Store.getDetail(code);
              if (res) {
                  update(item, res);
                  continue;
              }

              const key = code.split("-")[0];
              params.hasOwnProperty(key) ? params[key].push(item) : (params[key] = [item]);
          }
          for (const [prefix, items] of Object.entries(params)) {
              let res = Store.getResource(prefix);
              if (!res) {
                  res = await Apis._driveSearch(prefix);
                  if (!res) break;
                  Store.upResource(prefix, res);
              }
              if (!res.length) continue;

              for (let index = 0, { length } = items; index < length; index++) {
                  const item = items[index];
                  const { regex } = codeParse(item.code);
                  const _res = res.filter(({ n }) => regex.test(n));
                  if (_res.length) update(item, _res);
              }
          }
      };
      driveMatchForMovie = async function ({ code }, update, start) {
          if (!this.D_MATCH) return;

          start?.();
          const cid = await this.driveCid();
          if (cid === undefined) return update([]);

          const { prefix, regex } = codeParse(code);
          const list = await Promise.allSettled([Apis._driveSearch(prefix, ["t"]), Apis.driveVideo(cid)]);

          let res;
          for (let index = 0, { length } = list; index < length; index++) {
              const { status, value } = list[index];
              if (status !== "fulfilled" || !value?.length) continue;

              if (!res) res = [];
              for (let idx = 0, len = value.length; idx < len; idx++) {
                  const item = value[idx];
                  if (res.some(re => re.fid === item.fid) || !regex.test(item.n)) continue;
                  res.push(item);
              }
          }
          update(res || []);
          if (res) Store.upDetail(code, { res });
      };
      // D_LOL
      upLOLTarget = () => {
          if (!this.D_MATCH || !this.D_LOL) return;
          GM_addStyle('.x-btn{display:revert}.x-btn::after{content:"离线"}');
      };
      driveListOffLine = async (e, { code, title }) => {
          e.preventDefault();
          e.stopPropagation();

          const LOCK = "active";
          const { classList } = e.target;
          if (classList.contains(LOCK)) return;
          classList.add(LOCK);

          const magnet = paramParse(this.M_MAGNET, ["suk", "bts", "btd"]);
          if (!magnet.length) return classList.remove(LOCK);

          const detail = Store.getDetail(code);
          let magnets = magnet.map(item => detail[`${item}_magnet`] ?? []).flat();
          if (!magnets.length) {
              const list = {
                  suk: () => Apis.fetchSukebei(code),
                  bts: () => Apis.fetchBTSOW(code),
                  btd: () => Apis.fetchBTDigg(code),
              };

              const res = await Promise.allSettled(magnet.map(item => list[item]()));
              for (let index = 0, { length } = res; index < length; index++) {
                  const { status, value } = res[index];
                  if (status !== "fulfilled" || !value) continue;

                  Store.upDetail(code, value);
                  magnets.push(...value[`${magnet[index]}_magnet`]);
              }
          }
          if (!magnets.length) return classList.remove(LOCK);

          magnets = this.movieSort(magnets);
          magnets = this.driveFail(magnets);

          const [wp_path_id, sign] = await Promise.all([this.driveCid("create"), Apis.driveSign()]);
          if (!wp_path_id || !sign) return classList.remove(LOCK);

          for (let index = 0, { length } = magnets; index < length; index++) {
              const isLast = index + 1 === length;
              const { link: url, zh } = magnets[index];

              let res = await Apis.driveAddTask({ url, wp_path_id, ...sign });
              if (!res) break;

              const { state, errcode, error_msg } = res;
              if (!state) {
                  if ([10008, 10007].includes(errcode)) {
                      if (errcode === 10008 && !isLast) continue;
                      notify({ type: "warn", title: error_msg });
                      break;
                  }
                  if (errcode === 911) {
                      classList.add("pending");

                      if (Store.getVerifyStatus() !== "pending") {
                          notify({ type: "warn", title: `${code} 任务暂停，等待校验` });
                          verify();
                      }
                      const listener = GM_addValueChangeListener(
                          "VERIFY_STATUS",
                          (name, old_value, new_value, remote) => {
                              if (!remote || !["verified", "failed"].includes(new_value)) return;
                              GM_removeValueChangeListener(listener);
                              classList.remove(LOCK, "pending");
                              if (new_value === "verified") this.driveListOffLine(e, { code, title });
                          }
                      );
                      break;
                  }
              }

              const cid = wp_path_id;
              const clickUrl = FILE_RUL.replace(REP, cid);
              res = await this.driveVerify({ code, cid });
              if (!res) {
                  if (!isLast) continue;
                  notify({
                      type: "info",
                      title: `${code} 验证失败`,
                      clickUrl: "https://115.com/?tab=offline&mode=wangpan",
                  });
                  break;
              }
              if (res?.length) {
                  notify({
                      type: "success",
                      title: `${code} 离线成功`,
                      text: `点击跳转目录`,
                      clickUrl: FILE_RUL.replace(REP, res[0].cid),
                  });

                  const list = [() => this.driveClear({ cid, res, code })];
                  let { file_name, fetch } = this.driveRename({ cid, res, zh, code, title });
                  if (fetch) {
                      res[0].n = file_name;
                      list.push(() => fetch());
                  }

                  Store.upDetail(code, { res });
                  const { selectors, upQuery } = this.click;
                  const item = e.target.closest(selectors);
                  if (item) this.driveMatchForList([{ item, code }], upQuery);

                  await Promise.allSettled(list.map(item => item()));
              } else {
                  notify({ type: "info", title: `${code} 任务结束`, clickUrl });
              }
              break;
          }
          if (!classList.contains("pending")) classList.remove(LOCK);
      };
      // D_CID —— 下载目录路径：支持 cid / 多级路径 / 动态模板
      driveCid = async function (type = "find") {
          let raw = (this.D_CID ?? "").toString().trim();

          // ① 纯 cid（可带 # 前缀）：直接使用，无需查找/创建
          if (/^#?\d+$/.test(raw) && raw.replace(/^#/, "").length) return raw.replace(/^#/, "");

          // ② 空值 → 默认目录
          if (!raw) raw = "${云下载}";

          // ③ 解析为「层级 -> 候选名列表」：`/` 分隔层级，`|` 分隔同层候选
          const template = raw.replace(/[${}]/g, "");
          let levels = template
              .split("/")
              .map(seg => seg.split("|").map(s => s.trim()).filter(Boolean))
              .filter(seg => seg.length);
          if (!levels.length) levels = [["云下载"]];

          // ④ 逐级解析名称并查找/创建子目录（未找到则动态创建）
          let pid = 0;
          let lastCid = "";
          for (const candidates of levels) {
              let name = "";
              for (const item of candidates) {
                  const val = this.dirParam(item);
                  if (val) {
                      name = val;
                      break;
                  }
              }
              name = sanitizeDirName(name);
              if (!name) continue; // 该层无有效名称则跳过，不创建空目录

              const cid = await Apis._driveCid(name, type, pid);
              if (!cid) return lastCid; // 某一层失败则返回已创建到的层级
              pid = cid;
              lastCid = cid;
          }

          // ⑤ 兜底：动态参数全部为空时回退到默认目录，避免离线任务因目录为空而中止
          if (!lastCid && type !== "find") lastCid = await Apis._driveCid("云下载", type, 0);

          return lastCid;
      };
      // 解析单个目录层级：`#` 开头为动态参数，其余视为字面量
      dirParam = function (item) {
          if (!item.startsWith("#")) return item;

          const key = item.slice(1).toLowerCase();
          const now = new Date();
          const mm = `${now.getMonth() + 1}`.padStart(2, "0");
          const dd = `${now.getDate()}`.padStart(2, "0");
          const dynamic = {
              year: `${now.getFullYear()}`,
              month: mm,
              day: dd,
              date: `${now.getFullYear()}-${mm}-${dd}`,
          };
          let val = dynamic[key] ?? this.info?.[key];
          if (Array.isArray(val)) val = val[0];
          return typeof val === "string" ? val.trim() : "";
      };
      // D_VERIFY
      driveVerify = async ({ code, cid }) => {
          let verify = this.D_VERIFY <= 0;

          const { regex } = codeParse(code);
          const exist = Store.getDetail(code)?.res ?? [];
          for (let idx = 0; idx < this.D_VERIFY; idx++) {
              await delay();

              let res = await Apis.driveVideo(cid, ["ico"]);
              res = res.filter(({ n, t }) => regex.test(n) && t.startsWith(getDate()));
              if (!res?.length) continue;

              res = res.filter(item => !exist.find(e => e.fid === item.fid));
              if (!res.length) continue;

              verify = res;
              break;
          }
          return verify;
      };
      // D_FAIL
      driveFail = magnets => {
          const num = parseInt(this.D_FAIL ?? 0, 10);
          return num <= 0 ? magnets : magnets.slice(0, num);
      };
      // D_CLEAR
      driveClear = ({ cid, res, code }) => {
          if (!this.D_CLEAR) return;

          const { regex } = codeParse(code);
          unique(res.map(item => item.cid).filter(item => item !== cid)).forEach(async pid => {
              let fids = await Apis.driveFile(pid);
              if (!fids?.data) return;

              fids = fids.data.filter(({ n }) => !regex.test(n));
              if (fids.length) Apis.driveClear({ pid, fids });
          });
      };
      // D_RENAME
      driveRename = ({ cid, res, zh, code, title }) => {
          let file_name = this.D_RENAME?.trim();
          if (!file_name) return { file_name: `${code} ${title}` };

          file_name = file_name
              .replace(/\$\{字幕\}/g, zh ? "【中文字幕】" : "")
              .replace(/\$\{番号\}/g, code)
              .replace(/\$\{标题\}/g, title);

          if (!codeParse(code).regex.test(file_name)) file_name = `${code} - ${file_name}`;

          res = res.filter(item => item.ico);
          const noRegex = /\$\{序号\}/g;
          const data = [];

          unique(res.map(item => `${item.cid}/${item.ico}`)).forEach(key => {
              const [_cid, _ico] = key.split("/");
              res.filter(item => item.cid === _cid && item.ico === _ico).forEach((item, index) => {
                  data.push({ ...item, file_name: `${file_name.replace(noRegex, index + 1)}.${_ico}` });
              });
          });

          file_name = file_name.replace(noRegex, "");
          unique(res.map(item => item.cid).filter(item => item !== cid)).forEach(fid => {
              data.push({ fid, file_name });
          });

          return { file_name, fetch: () => Apis.driveRename(data) };
      };
      // D_TAG
      driveTag = async function (file_ids) {
          if (!file_ids?.length || !this.D_TAG?.trim()) return;

          let tag = paramParse(this.D_TAG, ["genre", "star"]);
          if (!tag.length) return;

          tag = tag.map(key => this.info[key] ?? []);
          tag = tag
              .flat()
              .map(item => item.trim())
              .filter(Boolean);
          if (!tag.length) return;

          const label = await Apis.driveLabel();
          if (!label?.length) return;

          let file_label = unique(tag).map(item => label.find(({ name }) => name === item)?.id ?? "");
          file_label = file_label.filter(Boolean);
          if (file_label.length) Apis.driveTag({ file_ids, file_label: file_label.join(",") });
      };
      // D_UPLOAD
      driveUpload = async function ({ cid, name, res }) {
          const keys = res;
          res = res.map(key => this.info[key]).filter(Boolean);
          const list = await Promise.allSettled(res.map(item => request(item, {}, "GET", { responseType: "blob" })));

          const target = `U_1_${cid}`;
          for (let index = 0, { length } = list; index < length; index++) {
              const { status, value } = list[index];
              if (status === "rejected" || !value?.size) continue;

              const filename = `${name}_${keys[index]}_.${res[index].split(".").at(-1)}`;
              const init = await Apis.driveInitUpload({ filename, filesize: value.size, target });
              if (!init?.host) continue;

              await Apis.driveUpload(init, value, filename);
          }
          notify({ text: "", type: "", title: "图传任务结束" });
      };
      // D_MODIFY
      upModifyTarget = () => {
          const modify = paramParse(this.D_MODIFY, ["clear", "rename", "tag", "upload", "delete"]);
          if (!modify.length) return modify;

          GM_addStyle(".x-btn{display:revert}");
          if (!modify.includes("delete")) return modify;

          GM_addStyle(".x-btn{background:var(--x-red)}.x-btn::after{content:'删除'}");
          return modify;
      };
      driveModify = async function (e, modify) {
          e.preventDefault();
          e.stopPropagation();

          const { classList, parentNode } = e.target;
          if (classList.contains("active")) return;

          classList.add("active");
          const { cid, fid, n } = parentNode.dataset;
          const list = [];

          if (modify.includes("delete")) {
              list.push(() => Apis.driveClear({ pid: cid, fids: [{ fid }] }));
          } else {
              const { code, title } = this.info;
              const { regex } = codeParse(code);

              let file_name = this.D_RENAME?.trim();
              if (file_name) {
                  file_name = file_name
                      .replace(/\$\{字幕\}/g, ZH_REGEX.test(n) ? "【中文字幕】" : "")
                      .replace(/\$\{番号\}/g, code)
                      .replace(/\$\{标题\}/g, title)
                      .replace(/\$\{序号\}/g, "");
                  if (!regex.test(file_name)) file_name = `${code} - ${file_name}`;
              }

              if (modify.includes("rename") && file_name) {
                  let name = n.split(".");
                  name.pop();
                  if (name.join("") !== file_name) list.push(() => Apis.driveRename([{ fid, file_name }]));
              }
              if (modify.includes("tag")) list.push(() => this.driveTag(fid));
              if (modify.some(item => ["clear", "upload"].includes(item))) {
                  const { data } = await Apis.driveFile(cid);

                  if (modify.includes("clear")) {
                      const fids = data.filter(({ n }) => !regex.test(n));
                      if (fids.length) list.push(() => Apis.driveClear({ pid: cid, fids }));
                  }
                  if (modify.includes("upload")) {
                      let uploads = paramParse(this.D_UPLOAD, ["cover", "img"]);
                      if (uploads.length) {
                          const items = data.filter(item => regex.test(item.n) && item.class === "PIC");
                          uploads = uploads.filter(item => !items.some(({ n }) => n.includes(`_${item}_`)));
                          if (uploads.length) {
                              file_name = file_name || `${code} ${title}`;
                              list.push(() => this.driveUpload({ cid, name: file_name, res: uploads }));
                          }
                      }
                  }
              }
          }

          if (list.length) await Promise.allSettled(list.map(item => item()));
          classList.remove("active");
          if (!DOC.querySelector(".x-btn.active")) this.driveMatch();
      };
      // OFFLINE
      driveOffLine = async function (e, { code, title, magnets }) {
          const { target } = e;
          const { magnet: type } = target.dataset;
          if (!type) return;

          e.preventDefault();
          e.stopPropagation();

          const setTab = type === "all";
          magnets = setTab ? this.driveFail(magnets) : magnets.filter(item => item.link === type);
          const length = magnets?.length ?? 0;
          if (!length) return;

          const { classList } = target;
          classList.remove("pending");
          classList.add("active");
          const originText = setTab ? "一键离线" : "添加离线";
          target.textContent = "请求中...";
          target.inert = true;

          const handleComplete = () => {
              classList.remove("active");
              target.textContent = originText;
              target.inert = false;
          };

          const [wp_path_id, sign] = await Promise.all([this.driveCid("create"), Apis.driveSign()]);
          if (!wp_path_id || !sign) return handleComplete();

          const warnTitle = `${code} 一键离线失败`;
          if (setTab) setTabBar({ title: `${code} 一键离线中...` });
          for (let index = 0; index < length; index++) {
              const isLast = index + 1 === length;
              const { link: url, zh } = magnets[index];

              let res = await Apis.driveAddTask({ url, wp_path_id, ...sign });
              if (!res) {
                  if (!index) return handleComplete();
                  break;
              }

              const { state, errcode, error_msg } = res;
              if (!state) {
                  if ([10008, 10007].includes(errcode)) {
                      if (errcode === 10008 && !isLast) continue;
                      notify({ type: "warn", title: error_msg });
                      if (setTab) setTabBar({ type: "warn", title: warnTitle });
                      break;
                  }
                  if (errcode === 911) {
                      classList.add("pending");
                      target.textContent = "校验中...";
                      const msg = { type: "warn", title: `${code} 任务暂停，等待校验` };

                      if (setTab) setTabBar(msg);
                      if (Store.getVerifyStatus() !== "pending") {
                          notify(msg);
                          verify();
                      }
                      const listener = GM_addValueChangeListener(
                          "VERIFY_STATUS",
                          (name, old_value, new_value, remote) => {
                              if (!remote || !["verified", "failed"].includes(new_value)) return;
                              GM_removeValueChangeListener(listener);
                              if (new_value !== "verified") return handleComplete();
                              this.driveOffLine(e, { magnets: magnets.slice(index), code, title });
                          }
                      );
                      break;
                  }
              }

              const cid = wp_path_id;
              const clickUrl = FILE_RUL.replace(REP, cid);
              res = await this.driveVerify({ code, cid });
              if (!res) {
                  if (!isLast) continue;
                  notify({
                      type: "info",
                      title: `${code} 验证失败`,
                      clickUrl: "https://115.com/?tab=offline&mode=wangpan",
                      setTab,
                  });
                  break;
              }
              if (res?.length) {
                  const _cid = res[0].cid;
                  const uploads = paramParse(this.D_UPLOAD, ["cover", "img"]);
                  notify({
                      type: "success",
                      title: `${code} 离线成功`,
                      setTab,
                      text: `点击跳转目录${uploads.length ? "，尝试图传中..." : ""}`,
                      clickUrl: FILE_RUL.replace(REP, _cid),
                  });
                  const { file_name, fetch } = this.driveRename({ cid, res, zh, code, title });
                  if (fetch) await fetch();

                  if (uploads.length) this.driveUpload({ cid: _cid, name: file_name, res: uploads });
                  this.driveTag(
                      res
                          .map(({ fid }) => fid)
                          .filter(Boolean)
                          .join(",")
                  );
                  this.driveClear({ cid, res, code });
              } else {
                  notify({ type: "info", title: `${code} 任务结束`, clickUrl, setTab });
              }
              break;
          }

          if (classList.contains("pending")) return;
          await delay();
          this.driveMatch();
          handleComplete();
      };

      // A_LINK
      advancedLink = async (e, { type = "left", defaultLink }) => {
          e.preventDefault();
          e.stopPropagation();

          const { n: name, pc: pickcode, fid, cid } = e.target.dataset;
          defaultLink = defaultLink ?? type === "left" ? `${PICK_RUL}${pickcode}` : FILE_RUL.replace(REP, cid);

          if (!fid || fid === "undefined") return openInTab(defaultLink);

          let config = this.A_LINK?.trim()?.split("\n");
          let index = config.findIndex(item => item === `[${type}]`);
          if (index === -1) return openInTab(defaultLink);

          config = config[index + 1]?.trim();
          if (!config) return openInTab(defaultLink);

          config = config
              .replaceAll("${#pickcode}", pickcode)
              .replaceAll("${#cid}", cid)
              .replaceAll("${#name}", encodeURIComponent(name));
          if (!config.includes("${#path}")) return openInTab(config);

          let path = await Apis.driveDetail(fid);
          if (!path?.paths?.length) return;

          path = path.paths
              .map(item => item.file_name)
              .splice(1)
              .join("/");
          openInTab(config.replaceAll("${#path}", encodeURIComponent(path)));
      };
  }

  class JavDB extends Common {
      constructor() {
          super();
          // —— 修复：原构造函数里 super.init() 会立即根据 location.pathname 路由并 spread 页面方法，
          //    导致 SPA 切换到其他页面（如列表→详情）后对象上的方法仍是旧页面的。
          //    改为只做 Store 初始化和菜单注册，页面路由交给外部的 routeToPage() 在每次导航时动态执行。
          Store.init();
          const activeKey = Object.keys(this.routes).find(key => this.routes[key].test(location.pathname));
          this.registerMenu(activeKey);
          return this;
      }

      excludeMenu = ["G_DARK", "L_MIT", "M_SUB"];
      routes = {
          list: /^\/($|guess|(un)?censored|western|fc2|anime|(advanced_)?search|video_codes|tags|rankings|actors|series|makers|directors|publishers|lists|users)/i,
          movie: /^\/v\/\w+/i,
          others: /.*/i,
      };
      _style = {
          common: `
        html {
            overflow: overlay;
            padding-bottom: 0 !important;
        }
        body {
            min-height: 100%;
        }
        .section {
            padding: 20px;
        }
        #search-bar-container {
            margin-bottom: 8px !important;
        }
        .search-panel button {
            border: none;
        }
        #search-type, #video-search {
            z-index: auto;
            border: none;
            box-shadow: none;
        }
        .title:not(:last-child) {
            margin-bottom: 20px;
        }
        .main-title {
            padding-top: 0;
        }
        .app-desktop-banner, #footer {
            display: none !important;
        }
        :root[data-theme="dark"] ::-webkit-scrollbar-thumb {
            background: var(--x-grey) !important;
        }
        a.box:is(:focus, :hover) {
            box-shadow: none !important;
        }
        :root[data-theme="dark"] .box:hover {
            background: unset;
        }
        :root[data-theme="dark"] img {
            filter: brightness(.9) contrast(.9) !important;
        }
        nav.pagination {
            display: none;
            margin: 0 -4px 20px !important;
            padding: 0;
            border: none;
        }
        :root[data-theme="dark"] nav.pagination {
            border: none !important;
        }
        .float-buttons {
            right: 8px;
        }
        `,
      };
      search = {
          selectors: "#video-search",
          pathname: `/search?q=${REP}&f=all`,
      };
      click = {
          selectors: [":is(.movie-list, .actors, .section-container) a:has(strong)"],
          codeQuery: ".video-title strong",
          upQuery: ".cover",
      };
      merge = {
          start: list => {
              DOC.querySelector("#navbar-menu-hero .navbar-start")?.insertAdjacentHTML(
                  "beforeend",
                  `<div class="navbar-item has-dropdown is-hoverable">
                    <a class="navbar-link" href="/?merge=${list[0]}">合并列表</a>
                    <div class="navbar-dropdown is-boxed">
                        ${list.map(item => `<a class="navbar-item" href="/?merge=${item}">${item}</a>`).join("")}
                    </div>
                </div>`
              );
          },
      };

      list = {
          docStart() {
              const style = `
            .awards,
            .form-panel .user-profile,
            .section:has(.actors, .movie-list, .section-container, .user-container .common-list) {
                padding-bottom: 0;
            }
            :is(.tabs, .message):not(:last-child) {
                margin-bottom: 20px;
            }
            .movie-list {
                opacity: 0;
            }
            .actors, .movie-list, .section-container {
                gap: 20px !important;
                margin: 0 0 20px !important;
                padding-bottom: 0;
            }
            .container > br,
            .actor-filter hr,
            .movie-list:has(.tags),
            .user-container > .column.is-10 > .message.is-warning {
                display: none;
            }
            .main-tabs, .box:has(> form) {
                margin-bottom: 20px !important;
            }
            .toolbar {
                margin-top: -10px;
                padding-bottom: 0;
                word-spacing: -20px;
            }
            .toolbar * {
                word-spacing: 0;
            }
            .toolbar .button-group, .actor-tags .content .tag {
                margin: 0 10px 10px 0;
            }
            #t {
                height: 2.2rem;
            }
            #tags {
                margin: -20px 0 20px;
            }
            #tags dt a.tag-expand {
                margin-top: .44rem;
            }
            .section:has(> .awards, > .user-container) {
                padding: 0;
            }
            .divider-title {
                margin-bottom: 16px !important;
                padding-bottom: 0;
                border-bottom: none;
            }
            .actors .box {
                margin-bottom: 0;
            }
            .actor-filter-toolbar {
                padding-bottom: 20px;
            }
            .section-columns {
                margin-bottom: 8px !important;
                padding-top: 0;
            }
            .columns:has(> .section-addition) {
                margin-bottom: 8px;
            }
            .actor-tags {
                margin-bottom: 20px !important;
                padding-bottom: 0;
                font-size: 0;
                border-bottom: none;
            }
            .actor-tags .content:not(.collapse) {
                margin-bottom: -10px;
            }
            .user-container {
                margin: -10px -10px 0 !important;
            }
            .user-container > .column {
                padding: 10px 10px 0;
            }
            .user-container > .column:first-child {
                padding-bottom: 10px;
            }
            .user-container .common-list ul {
                margin-bottom: 20px;
            }
            .list-item:not(:last-child) {
                border-bottom: 1px solid #dbdbdb;
            }
            .user-container .common-list .list-item {
                align-items: center;
                margin: 0;
                padding: 10px 2px;
            }
            .user-container .common-list .list-item:first-child {
                padding-top: 0;
            }
            .user-container .common-list .list-item:last-child {
                padding-bottom: 0;
            }
            .user-container .common-list .list-item .column {
                padding: 0;
            }
            .user-container .common-list .list-item .column:first-child {
                flex: 1;
            }
            .user-container .common-list .list-item .column:last-child {
                width: auto;
            }
            `;
              const layout = `
            @media (width < 576px) {
                .movie-list.v, .actors {
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                }
                .movie-list.h {
                    grid-template-columns: repeat(1, minmax(0, 1fr)) !important;
                }
            }
            @media (width >= 576px) {
                .movie-list.v, .actors {
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                }
                .movie-list.h {
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                }
            }
            @media (width >= 768px) {
                .movie-list.v, .actors {
                    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                }
                .movie-list.h {
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                }
            }
            @media (width >= 992px) {
                .movie-list.v, .actors {
                    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
                }
                .movie-list.h {
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                }
            }
            @media (width >= 1200px) {
                .movie-list.v, .actors {
                    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
                }
                .movie-list.h {
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                }
            }
            @media (width >= 1400px) {
                .movie-list.v, .actors {
                    grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
                }
                .movie-list.h {
                    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                }
            }
            .user-container .column:has(.movie-list, .actors) {
                container-type: inline-size;
            }
            @container (width < 576px) {
                .column .movie-list {
                    grid-template-columns: repeat(1, minmax(0, 1fr)) !important;
                }
                .column .movie-list.v, .actors {
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                }
            }
            @container (width >= 576px) {
                .column .movie-list {
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                }
                .column .movie-list.v, .actors {
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                }
            }
            @container (width >= 768px) {
                .column .movie-list {
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                }
                .column .movie-list.v, .actors {
                    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                }
            }
            @container (width >= 992px) {
                .column .movie-list {
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                }
                .column .movie-list.v, .actors {
                    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
                }
            }
            @container (width >= 1200px) {
                .column .movie-list {
                    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                }
                .column .movie-list.v, .actors {
                    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
                }
            }
            @container (width >= 1400px) {
                .column .movie-list {
                    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                }
                .column .movie-list.v, .actors {
                    grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
                }
            }
            `;
              const card = `
            :is(.movie-list, .actors) .box {
                padding: 0 0 10px;
            }
            .movie-list .item .cover, .actor-box a figure {
                background: var(--x-sub-ftc);
            }
            :root[data-theme="dark"] :is(.movie-list .item .cover, .actor-box a figure) {
                background: var(--x-grey);
            }
            .movie-list .item .cover {
                padding: 0 !important;
                aspect-ratio: var(--x-cover-ratio);
            }
            .actors .box img {
                height: 100%;
                object-fit: cover;
                opacity: 0;
            }
            .movie-list .item .cover img {
                width: 100%;
                object-fit: contain;
                opacity: 0;
            }
            .movie-list .item .cover:hover img {
                z-index: auto;
                transform: none;
            }
            .movie-list.v .item .cover {
                aspect-ratio: var(--x-thumb-ratio);
            }
            .movie-list.v .item .cover img {
                object-fit: cover !important;
            }
            .movie-list .item .video-title, .actor-box a strong, .section-container .box {
                font-size: 14px;
                line-height: var(--x-line-h);
            }
            .movie-list .item .video-title {
                box-sizing: content-box;
                padding: 10px 0 0;
            }
            .movie-list .item .score {
                padding: 0;
            }
            .movie-list .item .box :is(.video-title, .score, .tags, .meta-buttons), .actor-box a strong {
                padding: 10px 10px 0;
            }
            .movie-list .item .meta {
                padding: 0 10px;
            }
            .movie-list .box .tags {
                min-height: 44px;
                margin-bottom: -10px;
            }
            .movie-list .box .tags .tag {
                margin-bottom: 10px;
            }
            .actor-box a figure {
                aspect-ratio: var(--x-avatar-ratio);
            }
            .actor-box a.button.is-danger {
                width: auto;
                margin: 10px 10px 0 !important;
            }
            .movie-list .box .meta-buttons a.button.is-danger {
                margin: 0 !important;
            }
            .section-container a:has(> strong) {
                display: flex;
            }
            .section-container .box strong {
                flex: 1;
                padding-right: 10px;
                overflow: hidden;
                white-space: nowrap;
                text-overflow: ellipsis;
            }
            `;
              this.globalDark(`${this._style.common}${style}${layout}${card}${this.listMovieTitle()}`);
              this.listMerge();
              this.upLOLTarget();
          },
          contentLoaded() {
              this.globalSearch();
              if (location.pathname === "/users/favorite_lists") {
                  this.click.selectors.push(".common-list .column.is-10 a");
              }
              this.globalClick();
              this.modifyLayout();
          },
          modifyLayout() {
              const tags = DOC.querySelector("#tags:not(select)");
              if (tags) {
                  const toggle = DOC.create("button", { class: "button is-info", type: "button" }, "折叠");
                  const tabs = DOC.querySelector(".tabs.is-boxed");
                  tabs.classList.add("is-align-items-flex-end");
                  tabs.append(toggle);
                  toggle.addEventListener("click", () => tags.classList.toggle("is-hidden"));
              }

              for (const list of DOC.querySelectorAll(".movie-list:not(:has(.tags))")) {
                  const _list = list.cloneNode(true);
                  const items = this.modifyItem([..._list.querySelectorAll(".item")]);
                  _list.innerHTML = "";
                  _list.append(...items);
                  _list.classList.add("x-in");
                  list.replaceWith(_list);
              }

              let container;
              const lists = DOC.querySelectorAll(".actors");
              const { length } = lists;
              if (length) {
                  if (length === 1) {
                      container = lists[0];
                  } else {
                      for (let index = 0; index < length; index++) {
                          for (const item of lists[index].querySelectorAll(".box")) fadeInImg(item);
                      }
                  }
              }
              container =
                  container ??
                  DOC.querySelector([
                      ".movie-list:has(.tags)",
                      ".section-container:has(.box)",
                      ".user-container:has(nav.pagination) .common-list ul",
                  ]);
              if (!container) {
                  if (DOC.querySelector(".movie-list:is(.h, .cols-3) .cover")) this.listMovieVideo(DOC);
                  return;
              }

              this.listScroll({
                  container,
                  itemSelector: [
                      ".movie-list:has(.tags) .item",
                      ".actors .box",
                      ".section-container .box",
                      ".common-list ul .list-item",
                  ],
                  path: ".pagination-next",
                  start: items => {
                      container.innerHTML = "";
                      container.append(...items);
                      container.classList.add("x-grid");
                  },
                  showPage: () => DOC.querySelector("nav.pagination")?.classList.add("x-flex-center"),
                  onLoad: items => container.append(...items),
              });
          },
          modifyItem(items, isMerge) {
              const isMovieList = items.some(item => item.querySelector(".video-title"));
              const res = [];
              const hlUrls = [];

              for (let index = 0, { length } = items; index < length; index++) {
                  const item = items[index];
                  let code = "";
                  let date = "";
                  let score = 0;
                  let highlight = false;

                  if (isMovieList) {
                      code = item.querySelector(".video-title strong");
                      if (!code) continue;

                      code = code.textContent.trim();
                      date = item.querySelector(".meta")?.textContent ?? "";
                      date = date.replaceAll("-", "").trim();

                      if (isMerge) {
                          if (res.some(t => t.code === code && t.date === date)) continue;
                          score = (item.querySelector(".score")?.textContent ?? "").match(NUM_REGEX)[0] ?? 0;
                          item.querySelector(".meta-buttons")?.remove();
                      }

                      this.modifyMovieCard(item);
                      if (item.matches(".x-hide")) continue;

                      highlight = item.matches(".x-highlight");
                      if (highlight) hlUrls.push(item.querySelector("a").href);
                  }

                  fadeInImg(item);
                  res.push({ code, date, score, highlight, item });
              }
              if (!res.length) return res;

              if (isMovieList) {
                  this.driveMatchForList(res, this.click.upQuery);
                  addPrefetch(hlUrls);
                  if (isMerge) {
                      res.sort((pre, next) => {
                          return pre.score === next.score ? next.date - pre.date : next.score - pre.score;
                      });
                  }
                  res.sort((pre, next) => (pre.highlight > next.highlight ? -1 : 1));
              }
              return res.map(({ item }) => item);
          },
          modifyMovieCard(item) {
              const titleNode = item.querySelector(".video-title");
              const code = titleNode.querySelector("strong").textContent.trim();
              const title = titleNode.textContent.replace(code, "").trim();
              const score = item
                  .querySelector(".score .value")
                  .textContent.replace(/&nbsp;/g, "")
                  .trim();
              const tags = item.querySelectorAll(".tags .tag");

              const filterClass = this.listFilter({ code, title, score, tags });
              if (filterClass) item.classList.add(filterClass);
              if (filterClass === "x-hide") return;

              titleNode.insertAdjacentHTML(
                  "afterbegin",
                  `<span class="x-btn" title="列表离线" data-code="${code}" data-title="${title}"></span>`
              );
              if (item.querySelector(".tags")) titleNode.classList.add("x-ellipsis");
              titleNode.classList.add("x-title");
          },
      };
      movie = {
          info: {},
          params: {},
          magnets: [],

          docStart() {
              const style = `
            .video-meta-panel {
                margin: -10px 0 20px;
                padding: 0;
            }
            .video-meta-panel > .columns {
                margin: 0;
                align-items: start;
            }
            .video-meta-panel > .columns > .column {
                padding: 0 10px;
            }
            .video-meta-panel > .columns > .column-video-cover {
                margin: 10px;
                padding: 0;
                aspect-ratio: var(--x-cover-ratio);
            }
            .column-video-cover a:has(> :is(img, video)),
            .column-video-cover .cover-container::after,
            .preview-video-container::after {
                width: 100%;
                height: 100%;
            }
            img, video {
                vertical-align: top;
            }
            :is(.column-video-cover, .tile-images) a:has(> :is(img, video)) {
                display: block;
                background: var(--x-sub-ftc);
            }
            .tile-images a:has(> img) {
                aspect-ratio: var(--x-thumb-ratio);
            }
            .preview-images a:has(> img) {
                aspect-ratio: var(--x-sprite-ratio);
            }
            :root[data-theme="dark"] :is(.column-video-cover, .tile-images) a:has(> :is(img, video)) {
                background: var(--x-grey) !important;
            }
            :is(.column-video-cover, .tile-images) :is(img, video) {
                width: 100% !important;
                height: 100% !important;
                max-height: unset !important;
                object-fit: contain;
            }
            .movie-panel-info div.panel-block {
                padding: 10px 0;
                font-size: 14px;
                line-height: var(--x-line-h);
            }
            :root[data-theme="dark"] .panel .panel-block:last-child {
                border-bottom: none;
            }
            .panel-block:has(#x-res) {
                padding-bottom: 0;
                border-bottom: 0;
            }
            .panel-block:has(#x-match) {
                border-bottom: 0;
            }
            .panel-block:has(#toolbar) {
                padding-top: 0;
            }
            .movie-panel-info .copy-to-clipboard {
                height: var(--x-line-h);
            }
            .video-detail > .columns {
                margin-bottom: 8px;
            }
            .message-header,
            .message-body,
            #magnets-content > .columns > .column {
                padding: 10px;
            }
            .video-panel .tile-images, .plain-grid-list {
                gap: 10px;
            }
            .video-panel .tile-images .tile-item .video-number {
                padding-top: 6px;
            }
            .columns[data-controller="movie-tab"],
            #magnets-content > .columns,
            .plain-grid-list a.box {
                margin: 0;
            }
            .columns[data-controller="movie-tab"] > .column,
            .video-panel .message-body .top-meta {
                padding: 0;
            }
            #tabs-container .message {
                margin-bottom: 20px !important;
            }
            .top-meta :is(.button.is-info, .moj-content) {
                display: none;
            }
            #reviews .review-items .review-item {
                padding: 10px 0;
            }
            #reviews .review-items .review-item:first-child {
                padding-top: 0;
            }
            #reviews .review-items .review-item:last-child {
                padding-bottom: 0;
            }
            .plain-grid-list .item,
            nav.pagination.no-line:has(a) {
                display: flex;
            }
            .plain-grid-list .item {
                align-items: baseline;
            }
            .plain-grid-list .item strong {
                flex: 1;
                padding-right: 10px;
                overflow: hidden;
                white-space: nowrap;
                text-overflow: ellipsis;
            }
            .column-video-cover .cover-container {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
            }
            .isPlayer .cover-container {
                top: 25%;
            }
            .column-video-cover .cover-container .play-button {
                position: unset;
                transform: none;
            }
            .column-video-cover a[id] {
                opacity: 0;
                position: absolute;
                top: 0;
                left: 0;
            }
            .column-video-cover a[id].active {
                z-index: 1;
                opacity: 1;
                transition: opacity .25s linear;
            }
            .column-video-cover video {
                display: inline !important;
            }
            #x-res, #toolbar {
                width: 100%;
            }
            :is(#x-res, #toolbar) button {
                flex: 1;
            }
            .tags:has(.x-jump) {
                margin-bottom: -5px;
            }
            html:has(.fancybox-is-open) {
                overflow: hidden;
            }
            .fancybox-slide--image.fancybox-slide--current {
                overflow: overlay;
            }
            .fancybox-slide--image.fancybox-slide--current .fancybox-content {
                left: 50%;
                width: fit-content !important;
                height: auto !important;
                padding: 44px 0;
                transform: translateX(-50%) !important;
            }
            .fancybox-slide--image.fancybox-slide--current .fancybox-content img {
                position: static;
                width: auto;
                max-width: calc(100vw - 140px);
                height: auto;
            }
            .top-meta:has(.tag) {
                margin-bottom: 10px;
                padding-right: 10px !important;
            }
            .top-meta .tags {
                flex: 1;
                margin: 0 0 -8px;
            }
            #magnets-content {
                ${this.M_LINE > 0 ? `max-height: calc(45px * ${this.M_LINE});` : ""}
                overscroll-behavior-y: contain;
                overflow: overlay;
            }
            :root[data-theme="dark"] #magnets-content::-webkit-scrollbar-thumb {
                background: #4a4a4a !important;
            }
            #magnets-content .item {
                height: 45px;
                border-bottom: 1px solid #ededed;
            }
            :root[data-theme=dark] #magnets-content .item {
                border-color: #4a4a4a;
            }
            #magnets-content .item:last-child {
                border: none;
            }
            #magnets-content .item .column:first-child {
                flex: 3;
                font-weight: bold;
            }
            #magnets-content .item .column:is(:nth-child(1), :nth-child(2), :nth-child(3)) {
                text-align: left;
            }
            #magnets-content .item .column.x-line {
                max-width: 180px;
            }
            #magnets-content .x-from {
                min-width: 65px;
            }
            #magnets-content .item .column:last-child {
                flex: none;
                text-align: right;
            }
            #x-total {
                padding: 10px 10px 0;
                text-align: right;
            }
            #toolbar button.active,
            #magnets-content a[data-magnet].active {
                opacity: .5;
            }
            `;
              this.globalDark(`${this._style.common}${style}`);
              this.listMerge();
          },
          async contentLoaded() {
              this.globalSearch();
              this.modifyLayout();

              // —— 容错：先等页面主要元素出现，再继续（兼容 Turbo / 慢加载场景）
              const waitFor = (sel, timeout = 8000) => new Promise(resolve => {
                  const start = Date.now();
                  const tick = () => {
                      const el = DOC.querySelector(sel);
                      if (el) return resolve(el);
                      if (Date.now() - start > timeout) return resolve(null);
                      requestAnimationFrame(tick);
                  };
                  tick();
              });
              const titleNode = await waitFor("h2.title");
              if (!titleNode) {
                  console.warn("[JavScript] JavDB movie: 未找到 h2.title，页面可能未加载完成或DOM已改版");
                  return;
              }
              const currentTitle = titleNode.querySelector(".current-title") || titleNode;
              const originTitle = titleNode.querySelector(".origin-title");
              // —— 容错：番号可能不在 .first-block .value，新版可能位置变化
              const codeNode = DOC.querySelector(".first-block .value, .movie-panel-info .panel-block:first-child .value, [data-clipboard-text]");
              const code = (codeNode?.textContent || "").trim();
              if (!code) {
                  console.warn("[JavScript] JavDB movie: 未提取到番号");
                  return;
              }
              const title = (originTitle ?? currentTitle).textContent.replace(code, "").trim();
              // —— 容错：封面选择器
              const coverImg = DOC.querySelector(".column-video-cover img, .cover-container img, .column-video-cover a img");
              this.info = {
                  code: /^FC2-\d/i.test(code) ? code.replace("-", "-PPV-") : code,
                  title,
                  transTitle: originTitle ? currentTitle.textContent.trim() : "",
                  cover: coverImg?.src || "",
                  isVR: VR_REGEX.test(title),
                  studio: "",
                  series: "",
                  genre: [],
                  star: [],
                  video: "",
              };
              const video = DOC.querySelector("#preview-video source")?.getAttribute("src") ?? "";
              if (video && (await request(video, {}, "HEAD"))) this.info.video = video;
              // —— 容错：panel-block 可能在 .video-meta-panel 或 .movie-panel-info 下
              const panelRoot = DOC.querySelector(".movie-panel-info, .video-meta-panel, .panel-block")?.parentElement;
              const panelBlocks = panelRoot ? panelRoot.querySelectorAll(".panel-block") : DOC.querySelectorAll(".panel-block");
              for (const item of panelBlocks) {
                  let [label, value] = item.querySelectorAll(["strong", ".value"]);
                  if (!label || !value) continue;

                  label = label?.textContent?.trim();
                  if (!label) continue;

                  // —— 兼容繁简中文与英文版标签
                  if (/片商|賣家|卖家|Maker|Studio/i.test(label)) this.info.studio = value.textContent.trim();
                  if (/系列|Series/i.test(label)) this.info.series = value.textContent.trim();
                  if (/評分|评分|Rating|Score/i.test(label)) item.classList.add("score");
                  if (/類別|类别|Tags|Genre/i.test(label)) {
                      item.classList.add("genre");
                      if (!value.querySelector("a")) continue;
                      this.info.genre = Array.from(value.querySelectorAll("a")).map(item => item.textContent);
                  }
                  if (/演員|演员|Actor|Star/i.test(label)) {
                      item.classList.add("star");
                      if (!value.querySelector("a")) continue;
                      const male = [];
                      const female = [];
                      value.textContent
                          .split("\n")
                          .map(item => item.trim())
                          .filter(Boolean)
                          .forEach(item => {
                              (item.includes("♂") ? male : female).push(item.replace(/♂|♀/, ""));
                          });
                      this.info.star = [...female, ...male];
                  }
              }
              this.getMovieResource(this.info);
              if (this.M_COPY) {
                  titleNode.insertAdjacentHTML(
                      "beforeend",
                      `&nbsp;<a class="copy-to-clipboard" title="原始标题" data-clipboard-text="${code} ${title}">复制</a>`
                  );
                  GM_addStyle("#magnets-content a[data-copy]{display:inline-flex!important}");
                  // —— 修复：.panel-block.star 可能不存在（无演员页），必须做空判断
                  const starPanel = DOC.querySelector(".panel-block.star .value");
                  if (starPanel) {
                      starPanel.addEventListener("contextmenu", e => {
                          const { target } = e;
                          if (target.matches("a")) handleCopy(e, "", target.textContent);
                      });
                  }
              }

              this.movieRes();
              this.movieTitle();
              this._movieJump();
              this.movieScore();
              this.movieStar();
              this.driveMatch();
              this.refactorTable();
          },
          modifyLayout() {
              if (history.scrollRestoration) history.scrollRestoration = "manual";
              // —— v4.6.1：详情页初始滚动由用户自己控制，不再自动滚屏
              // window.scrollTo({ top: 150, left: 0, behavior: "smooth" });
              this.modifyItem();

              // —— 修复：新版 JavDB 已移除 jQuery/fancybox，必须先检测再配置，否则直接抛 TypeError 导致整个详情页初始化中断
              try {
                  if (unsafeWindow.$ && unsafeWindow.$.fancybox && unsafeWindow.$.fancybox.defaults) {
                      const fb = unsafeWindow.$.fancybox.defaults;
                      fb.loop = true;
                      fb.smallBtn = false;
                      fb.toolbar = true;
                      fb.buttons = ["slideShow", "thumbs", "close"];
                      fb.animationEffect = "fade";
                      fb.animationDuration = 300;
                      fb.transitionDuration = 150;
                      fb.touch = { vertical: false };
                      fb.wheel = false;
                      fb.clickContent = false;
                  } else {
                      console.debug("[JavScript] JavDB movie: 当前页面未检测到 jQuery/fancybox，跳过 fancybox 配置");
                  }
              } catch (e) {
                  console.warn("[JavScript] JavDB movie: fancybox 配置失败（页面可能未加载该库）：", e?.message);
              }

              // —— v4.6.1 重要修复：完全不改动封面原生 DOM！
              //   之前的版本会：removeAttribute("rel")、removeAttribute("target")、修改 href、
              //   设置 data-fancybox、克隆 play-button 并替换原元素……这些操作都会破坏
              //   JavDB 新版封面的位置/样式/点击行为，导致封面"移位"或"变形"。
              //   这里彻底改为：封面链接/图片/按钮/class/href/rel/target 一律原封不动。
              //   脚本功能（预览视频、大图切换等）通过 movieRes() 在 column-video-cover 内
              //   额外追加容器实现，不触碰原封面元素。
              console.debug("[JavScript] JavDB movie: 封面保持原生DOM不动（v4.6.1+）");
          },
          modifyItem() {
              const selectors = [".tile-images.tile-small .tile-item"];
              const codeQuery = ".video-number";
              const upQuery = "a:has(> img)";

              const res = [];
              for (const item of DOC.querySelectorAll(selectors)) {
                  const img = item.querySelector("img");
                  if (!img) continue;

                  img.replaceWith(DOC.create("a", { href: VOID }, img.cloneNode()));
                  const code = item.querySelector(codeQuery)?.textContent;
                  if (!code) continue;

                  item.querySelector(".video-title")?.classList.add("x-title");
                  res.push({ item, code });
              }
              this.driveMatchForList(res, upQuery);

              this.click.selectors = selectors;
              this.click.codeQuery = codeQuery;
              this.click.upQuery = upQuery;
              this.globalClick();
          },
          movieRes() {
              const { res } = this.params;
              if (!res?.length) return;

              // —— v4.6.1：封面选择器容错，找到 column-video-cover 容器即可，不依赖 data-fancybox
              const box = DOC.querySelector(".column-video-cover, .cover-container");
              const info = DOC.querySelector(".movie-panel-info, .video-meta-panel");
              if (!box || !info) {
                  console.warn("[JavScript] JavDB movieRes: 未找到封面容器或信息面板，跳过资源切换");
                  return;
              }
              const first = "x-cover";
              const firstQuery = `button[for=${first}]`;

              // —— v4.6.1：不再依赖 fancybox 做切换（新版 JavDB 已移除），改用纯JS控制显隐
              //   不修改原封面 a 标签的任何属性，而是在封面容器 box 内外挂一个覆盖层 .x-res-layer
              //   所有脚本添加的预览图/视频都放在这个覆盖层里，默认 display:none，激活时显示，
              //   不会把原封面移走、不会改变它的位置和尺寸。
              const origCover = box.querySelector("a.cover, a[rel], .cover");
              if (!origCover) {
                  console.warn("[JavScript] JavDB movieRes: 未找到原始封面 a 标签");
              }

              // 给 box 加上相对定位，方便覆盖层绝对定位覆盖
              box.classList.add("x-res-box");

              // 左右翻页箭头仍可用
              if (!box.querySelector(".x-side.prev")) {
                  box.insertAdjacentHTML(
                      "afterbegin",
                      '<div class="x-side prev"><span>🔙</span></div><div class="x-side next"><span>🔜</span></div>'
                  );
              }

              // 切换按钮条
              if (!info.querySelector("#x-res")) {
                  info.insertAdjacentHTML(
                      "afterbegin",
                      `<div class="panel-block">
                        <div id="x-res" class="buttons has-addons are-small">
                            <button class="button is-light is-active" for="${first}">封面</button>
                            ${res
                                .map(
                                    item =>
                                        `<button class="button is-light is-loading" for="x-${item}" disabled>暂无</button>`
                                )
                                .join("")}
                        </div>
                    </div>`
                  );
              }

              // 覆盖层容器（脚本预览资源都放在这里，不触碰原封面）
              let layer = box.querySelector(".x-res-layer");
              if (!layer) {
                  layer = DOC.create("div", { class: "x-res-layer" });
                  // 覆盖层在原封面之后插入，通过 CSS 覆盖在封面之上（见 GM_addStyle）
                  box.append(layer);
              }

              // 显示/隐藏辅助函数
              const showLayer = () => {
                  layer.style.display = "flex";
                  if (origCover) origCover.style.visibility = "hidden";
              };
              const hideLayer = () => {
                  layer.style.display = "none";
                  if (origCover) origCover.style.visibility = "";
                  // 暂停所有视频
                  layer.querySelectorAll("video").forEach(v => v.pause());
              };

              box.addEventListener("click", e => {
                  const { target } = e;

                  const side = target.closest(".x-side");
                  if (side) {
                      e.stopPropagation();
                      e.preventDefault();

                      const navs = info.querySelectorAll("#x-res button:not([disabled])");
                      const { length } = navs;
                      if (length === 1) return;

                      let index = Array.from(navs).findIndex(item => item.classList.contains("is-active"));
                      index = side.classList.contains("next") ? index + 1 : index - 1;
                      if (index > length - 1) index = 0;
                      if (index === -1) index = length - 1;
                      return navs[index].click();
                  }

                  if (target.closest(".x-player")) {
                      e.stopPropagation();
                      e.preventDefault();
                      return box.querySelector(".x-side.next").click();
                  }
              });
              info.querySelector("#x-res").addEventListener("click", ({ target }) => {
                  const tag = target.getAttribute("for");
                  if (!tag) return;

                  if (target.classList.contains("is-active")) {
                      // 点击当前激活的封面按钮 → 回到原封面
                      if (target.matches(firstQuery)) {
                          hideLayer();
                      } else {
                          const active = layer.querySelector(`#${tag}`);
                          active?.querySelector("video")?.focus();
                      }
                      return;
                  }

                  const _target = info.querySelector("#x-res .is-active");
                  _target.classList.toggle("is-active");

                  target.classList.toggle("is-active");

                  // 隐藏覆盖层里的所有资源，只显示当前激活的
                  layer.querySelectorAll(".x-res-item").forEach(el => (el.style.display = "none"));

                  if (target.matches(firstQuery)) {
                      // 切回封面
                      box.classList.remove("x-player");
                      hideLayer();
                  } else {
                      const active = layer.querySelector(`#${tag}`);
                      if (active) {
                          showLayer();
                          active.style.display = "flex";
                          box.classList.add("x-player");
                          const video = active.querySelector("video");
                          if (video) {
                              video.focus();
                              video.play();
                          }
                      }
                  }
              });
              res.forEach(key => {
                  this.upMovieResource(key, val => {
                      const id = `x-${key}`;
                      const nav = info.querySelector(`button[for=${id}]`);
                      if (!nav) return;
                      nav.classList.remove("is-loading");
                      if (!val.length) return;

                      this.info[key] = val;
                      nav.removeAttribute("disabled");
                      nav.innerHTML = TAB_NAME[key];

                      const targetId = `${id}-target`;
                      const node = key === "img"
                          ? DOC.create("img", { src: val, style: "max-width:100%;max-height:100%;object-fit:contain;" })
                          : createVideo(val, { id: targetId });
                      const container = DOC.create(
                          "div",
                          { class: "x-res-item", id, style: "display:none;width:100%;height:100%;align-items:center;justify-content:center;" },
                          node
                      );
                      layer.append(container);
                      if (key !== "img" && nav.previousElementSibling?.matches(firstQuery)) {
                          // 默认不自动切到播放器，只在用户点击"预览"按钮时才显示；
                          // 保持页面打开时仍是封面
                      }
                  });
              });

              // —— 追加覆盖层的最小样式（仅定位，不影响原封面尺寸）
              if (!DOC.getElementById("x-res-layer-style")) {
                  GM_addStyle(`
                      #x-res-layer-style {}
                      .x-res-box { position: relative !important; }
                      .x-res-layer {
                          position: absolute;
                          top: 0; left: 0; right: 0; bottom: 0;
                          display: none;
                          align-items: center;
                          justify-content: center;
                          background: #000;
                          z-index: 5;
                      }
                      .x-res-layer img, .x-res-layer video {
                          max-width: 100%;
                          max-height: 100%;
                      }
                  `);
              }
          },
          movieTitle() {
              this.upMovieResource(
                  "title",
                  val => {
                      DOC.querySelector("#x-title").textContent = val.length ? val : "暂无数据";
                  },
                  () => {
                      DOC.querySelector(".panel-block.first-block").insertAdjacentHTML(
                          "beforebegin",
                          '<div class="panel-block"><strong>机翻:</strong>&nbsp;<span id="x-title" class="value">查询中...</span></div>'
                      );
                  }
              );
          },
          _movieJump() {
              this.movieJump(
                  this.info,
                  res => {
                      DOC.querySelector(".panel-block.first-block").insertAdjacentHTML(
                          "afterend",
                          res
                              .map(
                                  ({ group, list }) =>
                                      `<div class="panel-block"><strong>${group}:</strong>&nbsp;<div class="tags">${list
                                          .map(
                                              ({ url, query, name }) =>
                                                  `<span class="x-jump tag is-light${
                                                      query ? " is-info" : ""
                                                  }" data-query="${query}" data-href="${url}">${name}</span>`
                                          )
                                          .join("")}</div></div>`
                              )
                              .join("")
                      );
                  },
                  (res, { classList }) => {
                      classList.remove("is-light");
                      if (res.zh) classList.replace("is-info", "is-warning");
                  }
              );
          },
          movieScore() {
              const { score } = this.params;
              if (!score?.length) return;

              const scoreTarget = DOC.querySelector(".panel-block.score");
              const insertTarget = scoreTarget ?? DOC.querySelector(".panel-block.genre, .panel-block.star");
              const insertScore = (position, item) => {
                  insertTarget?.insertAdjacentHTML(
                      position,
                      `<div class="panel-block"><strong>${item.toUpperCase()}评分:</strong>&nbsp;<span id="x-${item}_score" class="value">查询中...</span></div>`
                  );
              };

              let position = "beforebegin";
              for (const item of score) {
                  if (item === "db") {
                      if (scoreTarget) {
                          scoreTarget.querySelector("strong").innerHTML = "DB评分:";
                          position = "afterend";
                      }
                      continue;
                  }
                  insertScore(position, item);
              }
              score
                  .filter(key => key !== "db")
                  .forEach(key => {
                      key = `${key}_score`;
                      this.upMovieResource(key, val => {
                          const node = DOC.querySelector(`#x-${key}`);

                          if (!val.length) {
                              node.textContent = "暂无数据";
                              return;
                          }

                          const { score, total, num } = val[0];
                          let stars = Math.floor((score / total) * 5);
                          stars = Array(5).fill("", 0, stars).fill(" gray", stars, 5);

                          node.innerHTML = `<span class="score-stars">${stars
                              .map(item => `<i class="icon-star${item}"></i>`)
                              .join("")}</span>&nbsp;${score}分${num ? `, 由${num}人评价` : ""}`;
                      });
                  });
          },
          movieStar() {
              const target = DOC.querySelector(".panel-block.star .value");
              // —— 修复：没有演员信息的影片（如素人、无码流出等）不存在 star 面板
              if (!target) return;
              this.upMovieResource(
                  "star",
                  val => {
                      this.info.star = val;
                      target.innerHTML = !val.length
                          ? "暂无数据"
                          : val
                                .map(
                                    item =>
                                        `<a href="/search?f=actor&q=${item}">${item}</a><strong class="symbol female">♀</strong>`
                                )
                                .join("&nbsp;");
                  },
                  () => {
                      target.innerHTML = "查询中...";
                  }
              );
          },
          refactorTable() {
              let caption = DOC.querySelector(".top-meta");
              // —— 修复：.top-meta 在部分 JavDB 版本/页面可能不存在，容错
              if (!caption) {
                  console.warn("[JavScript] JavDB movie: 未找到 .top-meta，跳过磁力表重构");
                  return;
              }
              caption.classList.add("is-flex");
              caption.insertAdjacentHTML("afterbegin", '<div class="tags"></div>');
              caption = caption.querySelector(".tags");
              const table = DOC.querySelector("#magnets-content");
              // —— 修复：#magnets-content 可能不存在（无磁链页面）
              if (!table || !table.parentElement) {
                  console.warn("[JavScript] JavDB movie: 未找到 #magnets-content，跳过磁力表重构");
                  return;
              }
              table.parentElement.insertAdjacentHTML("beforeend", '<div id="x-total">总数 0</div>');

              const magnets = [];
              for (const item of table.querySelectorAll(".item")) {
                  const first = item.querySelector("a");
                  if (!first) continue;

                  const size = first.querySelector(".meta")?.textContent?.trim() ?? "";
                  magnets.push({
                      name: first.querySelector(".name").textContent,
                      link: first.href.split("&")[0],
                      size,
                      bytes: transToBytes(size),
                      zh: !!first.querySelector(".tag.is-warning.is-small.is-light"),
                      date: item.querySelector(".time")?.textContent ?? "",
                  });
              }
              table.innerHTML = "暂无数据";
              this.refactorTbody(magnets);

              (this.params?.magnet ?? []).forEach(key => {
                  key = `${key}_magnet`;
                  this.upMovieResource(
                      key,
                      res => this.refactorTbody(res, key),
                      () => {
                          caption.insertAdjacentHTML(
                              "beforeend",
                              `<span class="tag is-success is-light" id="x-${key}">${key
                                  .split("_")[0]
                                  .toUpperCase()}搜索</span>`
                          );
                      }
                  );
              });
          },
          refactorTbody(magnets, key) {
              if (!magnets.length) return;

              if (key) DOC.querySelector(`#x-${key}`)?.classList.remove("is-light");
              let start;

              if (this.magnets.length) {
                  for (const item of magnets) {
                      const { link, zh } = item;
                      const index = this.magnets.findIndex(item => item.link.toLowerCase() === link.toLowerCase());
                      if (index === -1) {
                          this.magnets.push(item);
                          continue;
                      }
                      if (zh) this.magnets[index].zh = zh;
                  }
                  magnets = this.magnets;
              } else {
                  const caption = DOC.querySelector(".top-meta");
                  start = () => {
                      caption
                          .querySelector(".tags")
                          .insertAdjacentHTML("beforeend", '<span class="tag is-success">磁力排序</span>');
                  };

                  if (this.M_COPY) {
                      caption.insertAdjacentHTML(
                          "beforeend",
                          `<a href="${VOID}" data-copy="all" title="复制全部磁链" class="tag is-info">复制全部</a>`
                      );
                  }

                  DOC.querySelector("#magnets .message-body").addEventListener("click", e => {
                      const { copy, magnet } = e.target.dataset;
                      if (!copy && !magnet) return;

                      if (magnet) return this._driveOffLine(e);
                      if (copy !== "all") return handleCopy(e);
                      handleCopy(e, "", this.magnets.map(item => item.link).join("\n"));
                  });
              }
              const total = DOC.querySelector("#x-total");
              if (total) total.textContent = `总数 ${magnets.length}`;
              magnets = this.movieSort(magnets, start);
              this.magnets = magnets;
              DOC.querySelector("#magnets-content").innerHTML = this.refactorTr(magnets);
          },
          refactorTr(magnets) {
              return magnets
                  .map(
                      ({ name, link, size, date, from, href, zh }) =>
                          `<div class="item columns odd">
                            <div class="column" title="${name}">
                                <a href="${link}" class="x-ellipsis">${name}</a>
                            </div>
                            <div class="column x-line" title="${size}">${size}</div>
                            <div class="column x-line" title="${date}">${date}</div>
                            <div class="column">
                                <a
                                    class="tag is-danger is-light x-from"
                                    href="${href || VOID}"
                                    ${href ? ' target="_blank" title="查看详情"' : ""}
                                >${from || Domain}</a>
                            </div>
                            <div class="column">
                                ${zh ? '<span class="tag is-warning is-light">字幕</span>' : ""}
                            </div>
                            <div class="column">
                                <a
                                    href="${VOID}"
                                    class="tag is-info is-hidden"
                                    title="复制磁力链接"
                                    data-copy="${link}"
                                >复制链接</a><a
                                    href="${VOID}"
                                    class="tag is-info x-ml is-hidden"
                                    title="添加离线任务"
                                    data-magnet="${link}"
                                >添加离线</a>
                            </div>
                        </div>`
                  )
                  .join("");
          },
          driveMatch() {
              this.driveMatchForMovie(
                  this.info,
                  res => {
                      const refresh = DOC.querySelector("#x-refresh");
                      refresh.inert = false;
                      refresh.textContent = "刷新资源";
                      refresh.classList.remove("active");

                      DOC.querySelector("#x-match").innerHTML = !res.length
                          ? "暂无数据"
                          : res
                                .map(
                                    ({ n, pc, fid, cid, t }) =>
                                        `<a class="x-ellipsis" href="${VOID}" data-n="${n}" data-pc="${pc}" data-fid="${fid}" data-cid="${cid}" title="[${t}] ${n}"><span class="x-btn" title="资源调整"></span>${n}</a>`
                                )
                                .join("");
                  },
                  () => {
                      const refresh = DOC.querySelector("#x-refresh");
                      if (refresh) {
                          refresh.inert = true;
                          refresh.textContent = "请求中...";
                          return refresh.classList.add("active");
                      }

                      const { icon, resources } = GM_info.script;
                      addPrefetch([icon, ...resources.map(item => item.url)]);
                      GM_addStyle("#magnets-content a[data-magnet]{display:inline-flex!important}");
                      DOC.querySelector(".movie-panel-info").insertAdjacentHTML(
                          "beforeend",
                          '<div class="panel-block"><strong>资源:</strong>&nbsp;<span class="value" id="x-match">查询中...</span></div><div class="panel-block"><div id="toolbar" class="buttons has-addons are-small"><button class="button is-info" id="x-magnet" data-magnet="all">一键离线</button><button class="button is-info" id="x-refresh" inert>请求中...</button></div></div>'
                      );
                      DOC.querySelector("#x-refresh").addEventListener("click", () => this.driveMatch());
                      DOC.querySelector("#x-magnet").addEventListener("click", e => this._driveOffLine(e));
                      const modify = this.upModifyTarget();
                      DOC.querySelector("#x-match").addEventListener("click", e => {
                          if (e.target.dataset.pc) this.advancedLink(e, { type: "left" });
                          if (e.target.classList.contains("x-btn")) this.driveModify(e, modify);
                      });
                      DOC.querySelector("#x-match").addEventListener("contextmenu", e => {
                          if (e.target.dataset.cid) this.advancedLink(e, { type: "right" });
                      });
                  }
              );
          },
          _driveOffLine(e) {
              this.driveOffLine(e, { ...this.info, magnets: this.magnets });
          },
      };
      others = {
          docStart() {
              this.globalDark(this._style.common);
              this.listMerge();
          },
          contentLoaded() {
              this.globalSearch();
          },
      };
  }
  class JavBus extends Common {
      constructor() {
          super();
          // 与 JavDB 保持一致：构造时只做基础初始化，不预绑定路由
          Store.init();
          const activeKey = Object.keys(this.routes).find(key => this.routes[key].test(location.pathname));
          this.registerMenu(activeKey);
          return this;
      }

      routes = {
          list: /^\/((uncensored\/?)?(page\/\d+)?$)|((uncensored\/)?(((search|star)+|genre|studio|label|series|director|member)+\/)|actresses(\/\d+)?)+/i,
          genre: /^\/(uncensored\/)?genre$/i,
          forum: /^\/forum\//i,
          movie: /^\/[a-z0-9]+(-|\w)+/i,
      };
      _style = {
          common: `
        body {
            overflow-y: overlay;
        }
        .ad-box,
        footer {
            display: none;
        }
        `,
          card: `
        a:is(.movie-box, .avatar-box) {
            width: var(--x-thumb-w);
            margin: 10px !important;
        }
        .photo-frame {
            height: auto !important;
            margin: 10px !important;
            background: var(--x-sub-ftc);
            border: none;
        }
        .movie-box .photo-frame {
            aspect-ratio: var(--x-thumb-ratio);
        }
        .avatar-box .photo-frame {
            aspect-ratio: var(--x-avatar-ratio);
        }
        .photo-frame img {
            width: 100%;
            max-width: none !important;
            height: 100% !important;
            max-height: none !important;
            margin: 0 !important;
            object-fit: cover;
        }
        .photo-info {
            height: auto !important;
            padding: 0 10px 10px;
            line-height: var(--x-line-h);
            background: unset;
            border: none;
        }
        `,
          dark: `
        :is(.nav, .dropdown-menu) > li > a:is(:hover, :focus) {
            background: var(--x-grey) !important;
        }
        .nav > :is(li.active, .open) > a,
        .nav > .open > a:is(:hover, :focus),
        .dropdown-menu {
            background: var(--x-bgc) !important;
        }
        .modal-content, .alert {
            background: var(--x-sub-bgc) !important;
        }
        .btn-primary {
            background: var(--x-blue) !important;
            border: none;
        }
        .btn-success {
            background: var(--x-green) !important;
            border: none;
        }
        .btn-warning {
            background: var(--x-orange) !important;
            border: none;
        }
        .btn-danger {
            background: var(--x-red) !important;
            border: none;
        }
        .btn-link {
            background: none !important;
            border: none;
        }
        .btn.disabled, .btn[disabled], fieldset[disabled] .btn {
            opacity: .8 !important;
        }
        `,
          dmCard: `
        .movie-box, .avatar-box {
            background: var(--x-sub-bgc) !important;
        }
        .photo-frame {
            background: var(--x-grey);
        }
        .photo-info {
            color: unset;
        }
        .photo-info span date {
            color: var(--x-sub-ftc);
        }
        `,
      };
      search = {
          selectors: "#search-input",
          pathname: `/search/${REP}`,
      };
      click = {
          selectors: [".movie-box", ".avatar-box"],
          codeQuery: "date",
          upQuery: ".photo-frame",
      };
      merge = {
          start: (list, active) => {
              if (active) {
                  active = " active";
                  DOC.querySelector("#navbar .active").classList.remove("active");
              }
              DOC.querySelector("#navbar > .nav.navbar-nav")?.insertAdjacentHTML(
                  "beforeend",
                  `<li id="merge" class="dropdown hidden-sm${active}">
                    <a
                        href="#"
                        class="dropdown-toggle"
                        data-toggle="dropdown"
                        data-hover="dropdown"
                        role="button"
                        aria-expanded="false"
                    >合并列表 <span class="caret"></span></a>
                    <ul class="dropdown-menu" role="menu">
                        ${list.reduce((prev, curr) => `${prev}<li><a href="/?merge=${curr}">${curr}</a></li>`, "")}
                    </ul>
                </li>`
              );
          },
      };

      list = {
          imgReplace: [
              {
                  regex: /\/thumbs?\//i,
                  replace: val => val.replace(/\/thumbs?\//g, "/cover/").replace(".jpg", "_b.jpg"),
              },
              {
                  regex: /pics\.dmm\.co\.jp/i,
                  replace: val => val.replace("ps.jpg", "pl.jpg"),
              },
          ],

          docStart() {
              const { common, card, dark, dmCard } = this._style;
              const style = `
            .alert-common, .alert-page {
                margin-top: 20px;
            }
            .search-header {
                padding: 0;
                background: none;
                box-shadow: none;
            }
            .search-header .nav-tabs, #waterfall {
                display: none;
            }
            #waterfall, #waterfall img {
                opacity: 0;
            }
            .text-center.hidden-xs {
                display: none;
                line-height: 0;
            }
            .pagination {
                margin-bottom: 40px;
            }
            .movie-box .x-title + div {
                height: var(--x-line-h) !important;
                margin: 4px 0;
            }
            .mleft {
                display: flex !important;
                align-items: center;
            }
            .mleft .btn-xs {
                margin: 0 6px 0 0 !important;
            }
            `;
              const dmStyle = `
            .nav-pills > li.active > a {
                background-color: var(--x-blue) !important;
            }
            .pagination > li > a {
                color: var(--x-ftc) !important;
                background-color: var(--x-sub-bgc) !important;
            }
            .pagination > li:not(.active) > a:hover {
                background-color: var(--x-grey) !important;
            }
            `;
              this.globalDark(`${common}${style}${card}${this.listMovieTitle()}`, `${dark}${dmStyle}${dmCard}`);
              this.listMerge();
              this.upLOLTarget();
          },
          contentLoaded() {
              this.globalSearch();
              this.globalClick();
              this.modifyLayout();
          },
          modifyLayout() {
              DOC.querySelector(".search-header .nav")?.classList.replace("nav-tabs", "nav-pills");

              const container = unsafeWindow.$("#waterfall");
              this.listScroll({
                  container: "#waterfall",
                  path: "#next",
                  start: items => container.empty().append(items).show().masonry("reload"),
                  showPage: () => DOC.querySelector(".text-center.hidden-xs")?.classList.add("x-show"),
                  onLoad: items => {
                      items = unsafeWindow.$(items);
                      container.append(items).masonry("appended", items);
                  },
              });
          },
          modifyItem(items, isMerge) {
              const isMovieList = items.some(item => item.querySelector(".movie-box"));
              const res = [];
              const hlUrls = [];

              for (let index = 0, { length } = items; index < length; index++) {
                  const item = items[index];
                  let code = "";
                  let date = "";
                  let highlight = false;

                  if (isMovieList) {
                      [code, date] = item.querySelectorAll("date");
                      if (!code || !date) continue;

                      code = code?.textContent.trim();
                      date = date?.textContent.replaceAll("-", "").trim();
                      if (!code || !date) continue;

                      if (isMerge && res.some(t => t.code === code && t.date === date)) continue;

                      this.modifyMovieCard(item);
                      if (item.querySelector(".x-hide")) continue;

                      highlight = item.querySelector(".x-highlight");
                      if (highlight) hlUrls.push(highlight.href);
                  } else {
                      this.modifyAvatarCard(item);
                  }

                  fadeInImg(item);
                  res.push({ code, date, highlight: !!highlight, item });
              }
              if (!res.length) return res;

              if (isMovieList) {
                  this.driveMatchForList(res, this.click.upQuery);
                  addPrefetch(hlUrls);
                  if (isMerge) res.sort((pre, next) => next.date - pre.date);
                  res.sort((pre, next) => (pre.highlight > next.highlight ? -1 : 1));
              }
              return res.map(({ item }) => item);
          },
          modifyMovieCard(item) {
              item = item.querySelector(".movie-box");
              if (!item) return;

              const info = item.querySelector(".photo-info span");
              info.querySelector(".__cf_email__")?.remove();
              info.innerHTML = info.innerHTML.replace("<br>", "");

              const titleNode = info.firstChild;
              const title = titleNode.textContent.trim();
              const code = info.querySelector("date").textContent.trim();
              const tags = info.querySelectorAll(".item-tag button");

              const filterClass = this.listFilter({ code, title, tags });
              if (filterClass) item.classList.add(filterClass);
              if (filterClass === "x-hide") return;

              this.listMovieImgType(item, this.imgReplace);
              const reTitle = DOC.create("div", { title, class: "x-ellipsis x-title" }, title);
              reTitle.insertAdjacentHTML(
                  "afterbegin",
                  `<span class="x-btn" title="列表离线" data-code="${code}" data-title="${title}"></span>`
              );
              titleNode.replaceWith(reTitle);
          },
          modifyAvatarCard(item) {
              item = item.querySelector(".avatar-box");
              if (!item) return;

              const info = item.querySelector("span");
              if (!info.classList.contains("mleft")) return info.classList.add("x-line");

              const titleNode = info.firstChild;
              const title = titleNode.textContent.trim();
              titleNode.replaceWith(DOC.create("div", { title, class: "x-line" }, title));
              info.insertAdjacentElement("afterbegin", info.querySelector("button"));
          },
      };
      genre = {
          docStart() {
              const { common, dark } = this._style;
              const style =
                  ":root{accent-color:var(--x-blue)}.container-fluid{padding:0 20px!important}.alert-common{margin:20px 0 0!important}h4{margin:20px 0 10px 0!important}.genre-box{margin:10px 0 20px 0!important;padding:20px!important}.genre-box a{text-align:left!important;cursor:pointer!important;user-select:none!important}.genre-box input{margin:0 4px 0 0!important;vertical-align:middle!important}.x-last-box{margin-bottom:70px!important}button.btn.btn-danger.btn-block.btn-genre{position:fixed!important;bottom:0!important;left:0!important;margin:0!important;border:none!important;border-radius:0!important}";
              const dmStyle = ".genre-box{background:var(--x-sub-bgc)!important}";
              this.globalDark(`${common}${style}`, `${dark}${dmStyle}`);
              this.listMerge();
          },
          contentLoaded() {
              this.globalSearch();
              if (!DOC.querySelector("button.btn.btn-danger.btn-block.btn-genre")) return;

              const box = DOC.querySelectorAll(".genre-box");
              box[box.length - 1].classList.add("x-last-box");

              DOC.querySelector(".container-fluid.pt10").addEventListener("click", ({ target }) => {
                  if (target.nodeName !== "A" || !target.classList.contains("text-center")) return;
                  const checkbox = target.querySelector("input");
                  checkbox.checked = !checkbox.checked;
              });
          },
      };
      forum = {
          docStart() {
              const style =
                  "#nv_search #ft,.banner300,.banner728,.bcpic,.bcpic2,.jav-footer{display:none!important}#toptb{position:fixed!important;top:0!important;right:0!important;left:0!important;z-index:999!important;border-color:#e7e7e7;box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 1px 5px rgba(0,0,0,.075)}#search-input{border-right:none!important}.jav-button{margin-top:-3px!important;margin-left:-4px!important}#wp{margin-top:55px!important}#ct:has(#scform){margin-top:38px}.biaoqicn_show a{width:20px!important;height:20px!important;line-height:20px!important;opacity:.7;user-select:none!important}#online .bm_h{border-bottom:none!important}#online .bm_h .o img{margin-top:48%}#moquu_top{right:20px;bottom:20px;box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 1px 5px rgba(0,0,0,.075)}";
              const ifDark = this.G_DARK
                  ? "::-webkit-scrollbar-thumb{background:var(--x-grey)!important}*{box-shadow:none!important;font-weight:600}#x-mask,html,img{filter:invert(1) hue-rotate(.5turn)}img{opacity:.85}"
                  : "";
              this.globalDark(`${this._style.common}${style}${ifDark}`);

              this.merge.start = list => {
                  DOC.querySelector("#toptb ul")?.insertAdjacentHTML(
                      "beforeend",
                      `<li class="nav-title nav-inactive"><a href="/?merge=${list[0]}">合并列表</a></li>`
                  );
              };
              this.listMerge();
          },
          contentLoaded() {
              this.globalSearch();
          },
      };
      movie = {
          info: {},
          params: {},
          magnets: [],

          docStart() {
              const { common, card, dark, dmCard } = this._style;
              const style = `
            #mag-submit-show,
            #mag-submit,
            #magnet-table,
    h4[style="position:relative"],
    h4[style="position:relative"] + .row,
            .info .glyphicon-info-sign {
        display: none !important;
    }
            html {
                padding-right: 0 !important;
            }
            .container {
        margin-bottom: 40px;
    }
            @media (width >= 1270px) {
        .container {
                    width: 1270px;
                }
    }
            .row.movie {
                padding: 10px 0;
            }
            @media (width <= 480px) {
                .row.movie {
                    padding: 0 !important;
                }
            }
            .screencap, .info {
                border: none !important;
                padding: 0 10px;
            }
            .bigImage {
                position: relative;
                overflow: hidden;
                display: block;
                background: var(--x-sub-ftc);
                aspect-ratio: var(--x-cover-ratio);
            }
            .bigImage :is(img, video) {
                width: 100%;
                height: 100%;
                object-fit: contain;
            }
            .bigImage [id] {
                opacity: 0;
                position: absolute;
                top: 0;
                left: 0;
            }
            .bigImage .active {
                z-index: 1;
                opacity: 1 !important;
                transition: opacity .25s linear;
            }
            @media (width <= 992px) {
                .info {
                    padding-top: 10px !important;
                }
            }
            .info p {
                line-height: var(--x-line-h) !important;
            }
            .info :is(.header, .star-show, ul) {
                margin-bottom: 0;
            }
            .info :is(.glyphicon-plus, .glyphicon-minus) {
                margin-left: 4px;
                font-size: 13px;
            }
            .star-box li {
                background: var(--x-sub-ftc) !important;
            }
            .star-box img {
        width: 100% !important;
        height: 100% !important;
                aspect-ratio: var(--x-avatar-ratio) !important;
                font-size: 0;
        margin: 0 !important;
    }
            .star-box .star-name {
                padding: 6px 4px !important;
                background: #fff;
                border: none !important;
            }
            .star-box .star-name,
            :is(.avatar-box, .movie-box) span {
                display: block;
                overflow: hidden;
                white-space: nowrap;
                text-overflow: ellipsis;
            }
            #magneturlpost + .movie {
                margin-top: 20px !important;
                padding: 10px !important;
            }
            #avatar-waterfall,
    #sample-waterfall,
    #related-waterfall {
        margin: -10px !important;
        word-spacing: -20px;
    }
            .avatar-box,
    .sample-box,
    .movie-box {
        vertical-align: top !important;
        word-spacing: 0 !important;
    }
            .avatar-box span {
                padding-top: 0 !important;
                background-color: unset !important;
                border: none !important;
            }
            .sample-box {
                margin: 10px !important;
                width: var(--x-thumb-w) !important;
            }
            .sample-box .photo-frame {
                aspect-ratio: var(--x-sprite-ratio);
            }
            .is-loading {
                animation: spinAround .7s linear infinite;
            }
            @keyframes spinAround {
                0% { transform: rotate(0deg) }
                to { transform: rotate(359deg) }
            }
            .x-star {
                color: var(--x-orange);
            }
            .x-table {
                margin: 0 !important;
            }
            .x-caption .label {
                position: unset !important;
            }
            .x-table tr {
                display: table;
                width: 100%;
                table-layout: fixed;
            }
            .x-table tr > * {
                vertical-align: middle !important;
                border-left: none !important;
    }
            .x-table tr > *:first-child {
                width: 50px;
            }
            .x-table tr > *:nth-child(2) {
                width: 33.3%;
            }
            .x-table tr > *:last-child,
            .x-table tfoot tr > th:not(:nth-child(3)) {
                border-right: none !important;
            }
            .x-table tbody {
                display: block;
                ${this.M_LINE > 0 ? `max-height: calc(39px * ${this.M_LINE} - 1px);` : ""}
                overscroll-behavior-y: contain;
                overflow: overlay;
                table-layout: fixed;
            }
            .x-table tbody tr > * {
                border-top: none !important;
            }
            .x-table tbody tr:last-child > *,
            .x-table tfoot tr > * {
                border-bottom: none !important;
            }
            .x-table code {
                display: inline-block;
                min-width: 65px;
            }
            .x-table td a:not(:last-child) {
                margin-right: 10px;
            }
            #x-match a {
                color: #CC0000 !important;
            }
            `;
              const dmStyle = `
            .bigImage,
            .btn-group a,
            .star-box li,
            tbody tr:hover,
            .table-striped > tbody > tr:nth-of-type(odd):hover,
            .x-table code {
                background: var(--x-grey) !important;
            }
            .btn-group a.active {
                background: var(--x-bgc) !important;
            }
            .movie,
            .btn-group a[disabled],
            .star-box .star-name,
            .sample-box,
            .table-striped > tbody > tr:nth-of-type(odd) {
                background: var(--x-sub-bgc) !important;
            }
            .avatar-box span {
                color: unset !important;
            }
            `;
              this.globalDark(`${common}${style}${card}`, `${dark}${dmStyle}${dmCard}`);
              this.listMerge();
          },
          contentLoaded() {
              this.globalSearch();
              this.modifyItem();

              const infoNode = DOC.querySelector(".info");
              if (!infoNode) {
                  console.warn("[JavScript] JavBus movie: 未找到 .info 节点");
                  return;
              }
              const info = infoNode.textContent || "";
              // —— 容错：番号可能不是固定 style=color:#CC0000，新版可能是 class 或其他颜色
              const codeNode =
                  infoNode.querySelector("span[style='color:#CC0000;'], span[style*='#CC0000'], span.header + p span, .info > p > span:first-child") ||
                  Array.from(infoNode.querySelectorAll("span")).find(s => CODE_REGEX.test(s.textContent.trim()));
              if (!codeNode) {
                  console.warn("[JavScript] JavBus movie: 未提取到番号");
                  return;
              }
              const code = codeNode.textContent.trim();
              const titleNode = DOC.querySelector("h3");
              if (!titleNode) {
                  console.warn("[JavScript] JavBus movie: 未找到 h3 标题");
                  return;
              }
              const title = titleNode.textContent.replace(code, "").trim();
              const coverImg = DOC.querySelector(".bigImage img, .screencap img, a.bigImage img");

              this.info = {
                  code,
                  title,
                  cover: coverImg?.src || "",
                  isVR: VR_REGEX.test(title),
                  studio: info.match(/(?<=製作商: ).+/g)?.pop(0) || info.match(/(?<=制作商: ).+/g)?.pop(0),
                  star: Array.from(infoNode.querySelectorAll("ul + p a, .star-box a")).map(item => item.textContent),
                  series: info.match(/(?<=系列: ).+/g)?.pop(0),
                  genre: Array.from(infoNode.querySelectorAll("p.header + p a, .genre a")).map(item => item.textContent),
              };
              const cid = DOC.querySelector("#sample-waterfall a.sample-box")?.href;
              if (cid?.includes("pics.dmm.co.jp")) this.info.cid = cid.split("/").at(-2);
              this.getMovieResource(this.info);

              if (this.M_COPY) {
                  addCopy(titleNode, { title: "复制标题" });
                  addCopy(codeNode, { title: "复制番号" });
                  GM_addStyle("tbody a[data-copy]{display:inline!important}");
                  infoNode.addEventListener("contextmenu", e => {
                      const { target } = e;
                      if (!target.closest("#x-star") || !target.matches("a")) return;
                      handleCopy(e, "", target.textContent);
                  });
              }

              this.movieRes();
              this.movieTitle();
              this._movieJump();
              this.movieScore();
              this.movieStar();
              this.driveMatch();

              const tableObs = new MutationObserver((_, obs) => {
                  obs.disconnect();
                  this.refactorTable();
              });
              tableObs.observe(DOC.querySelector("#movie-loading"), { attributeFilter: ["style"] });
          },
          modifyItem() {
              const container = DOC.querySelector("#related-waterfall");
              if (!container) return;

              const res = [];
              for (const item of container.querySelectorAll(".movie-box")) {
                  const code = item.href?.split("/").at(-1);
                  if (!CODE_REGEX.test(code)) continue;

                  item.append(DOC.create("date", { class: "x-hide" }, code));
                  item.querySelector(".photo-info span").classList.add("x-title");
                  res.push({ item, code });
              }
              this.driveMatchForList(res, ".photo-frame");
              this.globalClick();
          },
          movieRes() {
              const { res } = this.params;
              if (!res?.length) return;

              unsafeWindow.$(".bigImage").magnificPopup({
                  type: "image",
                  closeOnContentClick: true,
                  closeBtnInside: false,
                  image: { verticalFit: false },
              });
              const box = DOC.querySelector(".bigImage");
              const info = DOC.querySelector(".info");
              const first = "x-cover";
              const firstQuery = `a[for=${first}]`;

              const cover = box.querySelector("img");
              cover.setAttribute("id", first);
              cover.classList.add("active");
              box.insertAdjacentHTML(
                  "afterbegin",
                  '<div class="x-side prev"><span class="glyphicon glyphicon-chevron-left"></div><div class="x-side next"><span class="glyphicon glyphicon-chevron-right"></div>'
              );
              info.insertAdjacentHTML(
                  "afterbegin",
                  `<div id="x-res" class="btn-group btn-group-sm btn-group-justified mb10">
                    <a href="${VOID}" class="btn btn-default active" role="button" for="${first}">封面</a>
                    ${res
                        .map(
                            item =>
                                `<a href="${VOID}" class="btn btn-default" role="button" for="x-${item}" disabled><span class="glyphicon glyphicon-repeat is-loading" aria-hidden="true"></span></a>`
                        )
                        .join("")}
                </div>`
              );

              box.addEventListener(
                  "click",
                  e => {
                      const { target } = e;

                      const side = target.closest(".x-side");
                      if (side) {
                          e.stopPropagation();
                          e.preventDefault();

                          const navs = info.querySelectorAll("#x-res a:not([disabled])");
                          const { length } = navs;
                          if (length === 1) return;

                          let index = Array.from(navs).findIndex(item => item.classList.contains("active"));
                          index = side.classList.contains("next") ? index + 1 : index - 1;
                          if (index > length - 1) index = 0;
                          if (index === -1) index = length - 1;
                          return navs[index].click();
                      }

                      if (target.closest(".x-player")) {
                          e.stopPropagation();
                          e.preventDefault();
                          return box.querySelector(".x-side.next").click();
                      }

                      const { nodeName } = target;
                      if (nodeName === "IMG") box.href = target.src;
                      if (nodeName !== "VIDEO") return;

                      e.stopPropagation();
                      e.preventDefault();
                      target.paused ? target.play() : target.pause();
                  },
                  true
              );
              info.querySelector("#x-res").addEventListener("click", ({ target }) => {
                  const tag = target.getAttribute("for");
                  if (!tag) return;

                  const active = box.querySelector(`#${tag}`);
                  if (target.classList.contains("active")) return active.focus();

                  const _target = info.querySelector("#x-res .active");
                  _target.classList.toggle("active");
                  if (_target.matches(firstQuery)) box.classList.remove("x-player");

                  target.classList.toggle("active");
                  if (target.matches(firstQuery) && box.classList.contains("isPlayer")) {
                      box.classList.add("x-player");
                  }

                  const _active = box.querySelector(".active");
                  _active.classList.toggle("active");
                  if (_active.nodeName === "VIDEO") _active.pause();

                  active.classList.toggle("active");
                  if (active.nodeName !== "VIDEO") return;

                  active.focus();
                  active.play();
              });
              res.forEach(key => {
                  this.upMovieResource(key, val => {
                      const id = `x-${key}`;
                      const nav = info.querySelector(`a[for=${id}]`);
                      if (!val.length) {
                          nav.innerHTML = "暂无";
                          return;
                      }

                      this.info[key] = val;
                      nav.removeAttribute("disabled");
                      nav.innerHTML = TAB_NAME[key];

                      const node = key === "img" ? DOC.create(key, { src: val, id }) : createVideo(val, { id });
                      box.append(node);
                      if (key === "img" || !nav.previousElementSibling?.matches(firstQuery)) return;
                      box.classList.add("isPlayer", "x-player");
                  });
              });
          },
          movieTitle() {
              this.upMovieResource(
                  "title",
                  val => {
                      DOC.querySelector("#x-title").textContent = val.length ? val : "暂无数据";
                  },
                  () => {
                      DOC.querySelector("span[style='color:#CC0000;']").parentElement.insertAdjacentHTML(
                          "beforebegin",
                          '<p><span class="header">机翻标题:</span> <span id="x-title">查询中...</span></p>'
                      );
                  }
              );
          },
          _movieJump() {
              this.movieJump(
                  this.info,
                  res => {
                      DOC.querySelector("span[style='color:#CC0000;']").parentElement.insertAdjacentHTML(
                          "afterend",
                          res
                              .map(
                                  ({ group, list }) =>
                                      `<p><span class="header">${group}:</span> ${list
                                          .map(
                                              ({ url, query, name }) =>
                                                  `<button type="button" class="x-jump btn ${
                                                      query ? "btn-default" : "btn-link"
                                                  } btn-xs" data-query="${query}" data-href="${url}">${name}</button>`
                                          )
                                          .join("")}</p>`
                              )
                              .join("")
                      );
                  },
                  (res, node) => node.classList.replace("btn-default", res.zh ? "btn-warning" : "btn-primary")
              );
          },
          movieScore() {
              const { score } = this.params;
              if (!score?.length) return;

              DOC.querySelector("p.header, p.star-show").insertAdjacentHTML(
                  "beforebegin",
                  score
                      .map(
                          item =>
                              `<p><span class="header">${item.toUpperCase()}评分:</span> <span id="x-${item}_score">查询中...</span></p>`
                      )
                      .join("")
              );
              score.forEach(key => {
                  key = `${key}_score`;
                  this.upMovieResource(key, val => {
                      const node = DOC.querySelector(`#x-${key}`);

                      if (!val.length) {
                          node.textContent = "暂无数据";
                          return;
                      }

                      const { score, total, num } = val[0];
                      let stars = Math.floor((score / total) * 5);
                      stars = Array(5).fill(" x-star", 0, stars).fill("", stars, 5);

                      node.innerHTML = `${stars
                          .map(item => `<span class="glyphicon glyphicon-star${item}"></span>`)
                          .join("")} ${score}分${num ? `, ${num}人评价` : ""}`;
                  });
              });
          },
          movieStar() {
              const noStar = DOC.querySelector(".glyphicon-info-sign");
              if (!noStar) return DOC.querySelector(".info ul + p").setAttribute("id", "x-star");
              noStar.nextSibling.replaceWith(DOC.create("p", { id: "x-star" }, "暫無出演者資訊"));

              this.upMovieResource(
                  "star",
                  val => {
                      this.info.star = val;
                      DOC.querySelector("#x-star").innerHTML = !val.length
                          ? "暂无数据"
                          : val
                                .map(item => `<span class="genre"><a href="/searchstar/${item}">${item}</a></span>`)
                                .join("");
                  },
                  () => {
                      DOC.querySelector("#x-star").innerHTML = "查询中...";
                  }
              );
          },
          refactorTable() {
              const table = DOC.querySelector("#magnet-table");
              const keys = (this.params?.magnet ?? []).map(item => `${item}_magnet`);
              const magnets = [];

              if (this.params.hasOwnProperty("sub")) {
                  keys.unshift("sub");
              } else {
                  for (const tr of table.querySelectorAll("tr")) {
                      let [first, size, date] = tr.querySelectorAll("td");
                      if (!first || !size || !date) continue;

                      const link = first.querySelector("a");
                      if (!link?.href) continue;

                      size = size?.textContent?.trim() ?? "";
                      magnets.push({
                          name: link?.textContent?.trim() ?? "",
                          link: link.href.split("&")[0],
                          zh: !!first.querySelector("a.btn.btn-mini-new.btn-warning.disabled"),
                          size,
                          bytes: transToBytes(size),
                          date: date?.textContent?.trim() ?? "",
                      });
                  }
              }
              table.parentElement.innerHTML = `
                <table class="table table-striped table-hover table-bordered x-table">
                    <caption><div class="x-flex-center x-caption">重构的表格</div></caption>
                    <thead>
                        <tr>
                            <th scope="col">#</th>
                            <th scope="col">磁力名称</th>
                            <th scope="col">档案大小</th>
                            <th scope="col">分享日期</th>
                            <th scope="col" class="text-center">来源</th>
                            <th scope="col" class="text-center">字幕</th>
                            <th scope="col">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr><th scope="row" colspan="7" class="text-center text-muted">暂无数据</th></tr>
                    </tbody>
                    <tfoot>
                        <tr>
                            <th scope="row"></th>
                            <th></th>
                            <th colspan="4" class="text-right">总数</th>
                            <td>0</td>
                        </tr>
                    </tfoot>
                </table>`;
              const caption = DOC.querySelector(".x-table .x-caption");

              this.refactorTbody(magnets);
              keys.forEach(key => {
                  this.upMovieResource(
                      key,
                      res => this.refactorTbody(res, key),
                      () => {
                          caption.insertAdjacentHTML(
                              "beforeend",
                              `<span class="label label-default" id="x-${key}"><span class="glyphicon glyphicon-ok-sign" aria-hidden="true"></span> ${
                                  key === "sub" ? "字幕筛选" : `${key.split("_")[0].toUpperCase()}搜索`
                              }</span>`
                          );
                      }
                  );
              });
          },
          refactorTbody(magnets, key) {
              if (!magnets.length) return;

              const table = DOC.querySelector(".x-table");
              if (key) table.querySelector(`#x-${key}`).classList.replace("label-default", "label-success");
              let start;

              if (this.magnets.length) {
                  for (const item of magnets) {
                      const { link, zh } = item;
                      const index = this.magnets.findIndex(item => item.link.toLowerCase() === link.toLowerCase());
                      if (index === -1) {
                          this.magnets.push(item);
                          continue;
                      }
                      if (zh) this.magnets[index].zh = zh;
                  }
                  magnets = this.magnets;
              } else {
                  start = () => {
                      table
                          .querySelector(".x-caption")
                          .insertAdjacentHTML(
                              "beforeend",
                              '<span class="label label-success" id="x-sort"><span class="glyphicon glyphicon-ok-sign" aria-hidden="true"></span> 磁力排序</span>'
                          );
                  };

                  if (this.M_COPY) {
                      table.querySelector(
                          "thead th:last-child"
                      ).innerHTML = `<a href="${VOID}" data-copy="all" title="复制全部磁链">复制全部</a>`;
                  }

                  table.addEventListener("click", e => {
                      const { copy, magnet } = e.target.dataset;
                      if (!copy && !magnet) return;

                      if (magnet) return this._driveOffLine(e);
                      if (copy !== "all") return handleCopy(e);
                      handleCopy(e, "", this.magnets.map(item => item.link).join("\n"));
                  });
              }
              table.querySelector("tfoot td").textContent = magnets.length;
              magnets = this.movieSort(magnets, start);
              this.magnets = magnets;
              table.querySelector("tbody").innerHTML = this.refactorTr(magnets);
          },
          refactorTr(magnets) {
              return magnets
                  .map(
                      ({ name, link, size, date, from, href, zh }, index) => `
                    <tr>
                        <th scope="row">${++index}</th>
                        <th class="x-line" title="${name}">
                            <a href="${link}">${name}</a>
                        </th>
                        <td>${size}</td>
                        <td>${date}</td>
                        <td class="text-center">
                            <a href="${href || VOID}"${href ? ` target="_blank" title="查看详情"` : ""}>
                                <code>${from || Domain}</code>
                            </a>
                        </td>
                        <td class="text-center">
                            <span class="glyphicon glyphicon-${zh ? "ok" : "remove"}-circle text-${
                          zh ? "success" : "danger"
                      }"></span>
                        </td>
                        <td>
                            <a hidden href="${VOID}" data-copy="${link}" title="复制磁力链接">复制磁链</a><a hidden href="${VOID}" data-magnet="${link}" class="text-success" title="添加离线任务">添加离线</a>
                        </td>
                    </tr>`
                  )
                  .join("");
          },
          driveMatch() {
              this.driveMatchForMovie(
                  this.info,
                  res => {
                      const refresh = DOC.querySelector("#x-refresh");
                      refresh.inert = false;
                      refresh.textContent = "刷新资源";
                      refresh.classList.remove("active");

                      DOC.querySelector("#x-match").innerHTML = !res.length
                          ? "暂无数据"
                          : res
                                .map(
                                    ({ n, pc, fid, cid, t }) =>
                                        `<a class="show x-line" href="${VOID}" data-n="${n}" data-pc="${pc}" data-fid="${fid}" data-cid="${cid}" title="[${t}] ${n}"><span class="x-btn" title="资源调整"></span>${n}</a>`
                                )
                                .join("");
                  },
                  () => {
                      const refresh = DOC.querySelector("#x-refresh");
                      if (refresh) {
                          refresh.inert = true;
                          refresh.textContent = "请求中...";
                          return refresh.classList.add("active");
                      }

                      const { icon, resources } = GM_info.script;
                      addPrefetch([icon, ...resources.map(item => item.url)]);
                      GM_addStyle("tbody a[data-magnet]{display:inline!important}");
                      DOC.querySelector(".info").insertAdjacentHTML(
                          "beforeend",
                          `<p class="header">网盘资源:</p><p id="x-match">查询中...</p><div class="btn-group btn-group-sm btn-group-justified"><a href="${VOID}" class="btn btn-default" role="button" id="x-magnet" data-magnet="all">一键离线</a><a href="${VOID}" class="btn btn-default active" role="button" id="x-refresh" inert>请求中...</a></div>`
                      );
                      DOC.querySelector("#x-refresh").addEventListener("click", () => this.driveMatch());
                      DOC.querySelector("#x-magnet").addEventListener("click", e => this._driveOffLine(e));
                      const modify = this.upModifyTarget();
                      DOC.querySelector("#x-match").addEventListener("click", e => {
                          if (e.target.dataset.pc) this.advancedLink(e, { type: "left" });
                          if (e.target.classList.contains("x-btn")) this.driveModify(e, modify);
                      });
                      DOC.querySelector("#x-match").addEventListener("contextmenu", e => {
                          if (e.target.dataset.cid) this.advancedLink(e, { type: "right" });
                      });
                  }
              );
          },
          _driveOffLine(e) {
              this.driveOffLine(e, { ...this.info, magnets: this.magnets });
          },
      };
  }
  class Drive115 {
      beforeUnload_time = 0;
      docStart() {
          Store.setVerifyStatus("pending");

          unsafeWindow.onbeforeunload = () => {
              this.beforeUnload_time = new Date().getTime();
          };
          unsafeWindow.onunload = () => {
              if (new Date().getTime() - this.beforeUnload_time > 5) return;
              Store.setVerifyStatus("failed");
          };
      }
      contentLoaded() {
          unsafeWindow.focus();
          DOC.querySelector("#js_ver_code_box button[rel=verify]").addEventListener("click", () => {
              const interval = setInterval(() => {
                  if (DOC.querySelector(".vcode-hint").getAttribute("style").indexOf("none") !== -1) {
                      Store.setVerifyStatus("verified");
                      unsafeWindow.onbeforeunload = null;
                      unsafeWindow.onunload = null;
                      clearTimer();
                      unsafeWindow.open("", "_self");
                      unsafeWindow.close();
                  }
              }, 300);
              const timeout = setTimeout(() => clearTimer(), 600);

              const clearTimer = () => {
                  clearInterval(interval);
                  clearTimeout(timeout);
              };
          });
      }
  }

  try {
      // —— 修复：每次进入新页面都重新根据 pathname 路由，避免从列表页点进详情页时 Process 仍是 list 对象
      //    原实现只在脚本首次执行时做一次路由，Turbo SPA 导航后 pathname 变了但方法还是 list 的，导致详情页功能完全不执行
      let Process = null;
      let lastRouteKey = null;
      const SiteInstance = eval(`new ${Domain}()`);

      const routeToPage = () => {
          const key = Object.keys(SiteInstance.routes).find(k => SiteInstance.routes[k].test(location.pathname));
          if (key === lastRouteKey && Process) return Process; // 同页无需重建
          console.log(`[JavScript] 路由到页面: ${key} (path=${location.pathname})`);
          Process = { ...SiteInstance, ...SiteInstance[key] };
          lastRouteKey = key;
          return Process;
      };

      // 首次路由
      Process = routeToPage();
      Process.docStart?.();

      // —— 首次加载
      const runContentLoaded = () => {
          try {
              // 每次执行前都重新路由，保证 SPA 切换到新页面时调用正确的 contentLoaded
              const cur = routeToPage();
              cur.contentLoaded?.();
          } catch (err) {
              console.error(`[JavScript] contentLoaded 执行出错:`, err);
          }
      };
      if (document.readyState !== "loading") {
          runContentLoaded();
      } else {
          DOC.addEventListener("DOMContentLoaded", runContentLoaded, { once: true });
      }

      // —— 兼容 JavDB 的 Turbo SPA 导航：页面内部跳转时重新路由 + 重新执行 contentLoaded
      //    避免点击链接进入详情页/列表页后脚本功能消失
      if (Domain === "JavDB") {
          let lastUrl = location.href;
          const onSpaNavigate = () => {
              if (location.href === lastUrl) return;
              lastUrl = location.href;
              console.log(`[JavScript] 检测到SPA导航: ${location.pathname}`);
              // 等待 DOM 真正更新（Turbo 渲染完成）
              setTimeout(runContentLoaded, 100);
              setTimeout(runContentLoaded, 400); // 再补一次，应对慢加载场景
          };
          DOC.addEventListener("turbo:load", onSpaNavigate);
          DOC.addEventListener("turbo:render", onSpaNavigate);
          window.addEventListener("popstate", onSpaNavigate);
      }
  } catch (err) {
      console.error(`${GM_info.script.name}: 初始化失败`, err);
  }
})();


/* ==========================================================================================
 *  模块 B（主体）：JAV-JHS v3.3.6.031
 *  原始代码整块原样保留。仅在外层加一个"同步站点守卫"IIFE：
 *  只有当当前站点属于 JAV-JHS 原生适配范围时才执行，避免在无关网站挂载全局变量。
 *  ⚠ 守卫为纯同步判断，没有任何 setTimeout / 轮询 / 重试 / 延时调度。
 * ========================================================================================== */

(function () {
    var __host = ("" + location.hostname).toLowerCase();
    var __isJhsSite = /javdb|javbus|javsee|seejav|javtrailers|subtitlecat/i.test(__host);
    if (!__isJhsSite) {
        try {
            var __n = document.querySelector(".hidden-xs");
            __isJhsSite = !!__n && ("" + __n.getAttribute("alt")).trim().toLowerCase() === "javbus";
        } catch (e) {}
    }
    if (!__isJhsSite) return;

var _a, _StorageManager_instances, setItem_fn, saveFilterItem_fn, __defProp = Object.defineProperty, __typeError = msg => {
    throw TypeError(msg);
}, __publicField = (obj, key, value) => ((obj, key, value) => key in obj ? __defProp(obj, key, {
    enumerable: !0,
    configurable: !0,
    writable: !0,
    value: value
}) : obj[key] = value)(obj, "symbol" != typeof key ? key + "" : key, value), __privateMethod = (obj, member, method) => (((obj, member, msg) => {
    member.has(obj) || __typeError("Cannot " + msg);
})(obj, member, "access private method"), method);

const currentHref = window.location.href, currentHost = window.location.hostname.toLowerCase(), isJavDb = currentHost.includes("javdb"), isJavBus = !isJavDb && (currentHost.includes("javbus") || currentHost.includes("seejav") || currentHost.includes("bus") || currentHost.includes("javsee") || "javbus" === (null == (_a = $(".hidden-xs").attr("alt")) ? void 0 : _a.trim().toLowerCase())), isSearchPage = currentHref.includes("/search?q") || currentHref.includes("/search/") || currentHref.includes("/users/"), Status_FILTER = "filter", Status_FAVORITE = "favorite", Status_HAS_DOWN = "hasDown", Status_HAS_WATCH = "hasWatch", NO = "no", YES = "yes", qualityOptions = [ {
    id: "video-mhb",
    quality: "dmb_w",
    text: "旧视频源-中画质宽版 (404p)",
    canSelect: !1
}, {
    id: "video-mhb",
    quality: "sm_s",
    text: "旧视频源-低画质 (240p)",
    canSelect: !1
}, {
    id: "video-mhb",
    quality: "dm_s",
    text: "旧视频源-中画质 (360p)",
    canSelect: !1
}, {
    id: "video-mhb",
    quality: "dmb_s",
    text: "旧视频源-中画质 (480p)",
    canSelect: !1
}, {
    id: "video-mhb",
    quality: "mhb_w",
    text: "旧视频源-高画质宽版 (404p)",
    canSelect: !1
}, {
    id: "video-mmb",
    quality: "mmb",
    text: "中画质 (432p)",
    canSelect: !0
}, {
    id: "video-mhb",
    quality: "mhb",
    text: "高画质 (576p)",
    canSelect: !0
}, {
    id: "video-hmb",
    quality: "hmb",
    text: "HD (720p)",
    canSelect: !0
}, {
    id: "video-hhb",
    quality: "hhb",
    text: "FullHD (1080p)",
    canSelect: !0
}, {
    id: "video-hhbs",
    quality: "hhbs",
    text: "FullHD (1080p60fps)",
    canSelect: !0
}, {
    id: "video-4k",
    quality: "4k",
    text: "4K (2160p)",
    canSelect: !0
}, {
    id: "video-4ks",
    quality: "4ks",
    text: "4K (2160p60fps)",
    canSelect: !0
} ];

let detailPageCss$1 = "";

window.location.href.includes("hideNav=1") && (detailPageCss$1 = "\n         .navbar-default {\n            display: none !important;\n        }\n        body {\n            padding-top:0px!important;\n        }\n    ");

const javBusStyle = `\n<style>\n    .top-bar {\n        z-index: 12345689 !important;\n    }\n    \n    .overlay-contentscale {\n        z-index: 12345699 !important;\n    }\n    \n    ${detailPageCss$1}\n\n    .masonry {\n        height: 100% !important;\n        width: 100% !important;\n        padding: 0 15px !important;\n    }\n    .masonry {\n        display: grid;\n        column-gap: 10px; /* 列间距*/\n        row-gap: 10px; /* 行间距 */\n        grid-template-columns: repeat(4, minmax(0, 1fr));\n        align-items: start;\n    }\n    .masonry .item {\n        /*position: initial !important;*/\n        top: initial !important;\n        left: initial !important;\n        float: none !important;\n        background-color:#c4b1b1;\n        position: relative !important;\n    }\n    \n    .masonry .item:hover {\n        box-shadow: 0 .5em 1em -.125em rgba(10, 10, 10, .1), 0 0 0 1px #485fc7;\n    }\n    .masonry .movie-box{\n        width: 100% !important;\n        height: 100% !important;\n        margin: 0 !important;\n        overflow: inherit !important;\n    }\n    .masonry .movie-box .photo-frame {\n        /*height: 70% !important;*/\n        height:auto !important;\n        margin: 0 !important;\n        position:relative; /* 方便预览视频定位*/\n    }\n    .masonry .movie-box img {\n        max-height: 500px;\n        height: 100% !important;\n        object-fit: contain;\n        object-position: top;\n    }\n    .masonry .movie-box img:hover {\n      transform: scale(1.04);\n      transition: transform 0.3s;\n    }\n    .masonry .photo-info{\n        /*height: 30% !important;*/\n    }\n    .masonry .photo-info span {\n      display: inline-block; /* 或者 block */\n      max-width: 100%;      /* 根据父容器限制宽度 */\n      white-space: nowrap;  /* 禁止换行 */\n      overflow: hidden;     /* 隐藏溢出内容 */\n      text-overflow: ellipsis; /* 显示省略号 */\n    }\n    \n    /* 无码页面的样式 */\n    .photo-frame .mheyzo,\n    .photo-frame .mcaribbeancom2{\n        margin-left: 0 !important;\n    }\n    .avatar-box{\n        width: 100% !important;\n        display: flex !important;\n        margin:0 !important;\n    }\n    .avatar-box .photo-info{\n        display: flex;\n        justify-content: center;\n        align-items: center;\n        gap: 30px;\n        flex-direction: row;\n        background-color:#fff !important;\n    }\n    \n    footer{\n        display: none!important;\n    }\n    \n        \n    .video-title {\n        white-space: normal !important;\n        height: 75px; /* 固定高度 容器就不会出现高低不一*/\n        \n        display: -webkit-box !important; /* 必须设置，使接下来的属性生效 */\n        -webkit-box-orient: vertical; /* 垂直方向堆叠行 */\n        -webkit-line-clamp: 3; /* 设置文本最多显示的行数*/\n    }\n\n    \n</style>\n`;

let detailPageCss = "";

window.location.href.includes("hideNav=1") && (detailPageCss = "\n        .main-nav,#search-bar-container {\n            display: none !important;\n        }\n        \n        html {\n            padding-top:0px!important;\n        }\n    ");

const javdbStyle = `\n<style>\n    ${detailPageCss}\n    \n    .navbar {\n        z-index: 12345679 !important;\n        padding: 0 0;\n    }\n    \n    .navbar-link:not(.is-arrowless) {\n        padding-right: 33px;\n    }\n    \n    .sub-header,\n    /*#search-bar-container, !*搜索框*!*/\n    #footer,\n    /*.search-recent-keywords, !*搜索框底部热搜词条*!*/\n    .app-desktop-banner,\n    div[data-controller="movie-tab"] .tabs,\n    h3.main-title,\n    div.video-detail > div:nth-child(4) > div > div.tabs.no-bottom > ul > li:nth-child(3), /* 相关清单*/\n    div.video-detail > div:nth-child(4) > div > div.tabs.no-bottom > ul > li:nth-child(2), /* 短评按钮*/\n    div.video-detail > div:nth-child(4) > div > div.tabs.no-bottom > ul > li:nth-child(1), /*磁力面板 按钮*/\n    .top-meta,\n    .float-buttons {\n        display: none !important;\n    }\n    \n    div.tabs.no-bottom,\n    .tabs ul {\n        border-bottom: none !important;\n    }\n    \n    \n    /* 视频列表项 相对相对 方便标签绝对定位*/\n    .movie-list .item {\n        position: relative !important;\n    }\n    \n    .video-title {\n        white-space: normal !important;\n        height: 80px; /* 固定高度 容器就不会出现高低不一*/\n        \n        display: -webkit-box; /* 必须设置，使接下来的属性生效 */\n        -webkit-box-orient: vertical; /* 垂直方向堆叠行 */\n        -webkit-line-clamp: 3; /* 设置文本最多显示的行数*/\n    }\n    \n    /* 列表页顶部分类自适应 */\n    .main-tabs, .tabs {\n        overflow-x:hidden;\n        flex-wrap: wrap;\n        justify-content: flex-start;\n    }\n    \n    .main-tabs ul, .tabs ul {\n        flex-wrap: wrap;\n        flex-grow: 0;\n    }\n    \n    \n    /* 二级工具栏 大小封面,可播放,含磁链...*/\n    .toolbar {\n        display: flex;\n    }\n\n</style>\n`;

const mainCss = `\n<style>\n    /* 全局通用样式 */\n    .fr-btn {\n        float: right;\n        margin-left: 4px !important;\n    }\n    \n    .menu-box {\n        position: fixed;\n        right: 10px;\n        top: 50%;\n        transform: translateY(-50%);\n        display: flex;\n        flex-direction: column;\n        z-index: 1000;\n        gap: 6px;\n    }\n    \n    .menu-btn {\n        display: inline-block;\n        min-width: 80px;\n        padding: 7px 12px;\n        border-radius: 4px;\n        color: white !important;\n        text-decoration: none;\n        font-weight: bold;\n        font-size: 12px;\n        text-align: center;\n        cursor: pointer;\n        transition: all 0.3s ease;\n        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);\n        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.2);\n        border: none;\n        line-height: 1.3;\n        margin: 0;\n    }\n    \n    .menu-btn:hover {\n        transform: translateY(-1px);\n        box-shadow: 0 3px 6px rgba(0, 0, 0, 0.15);\n        opacity: 0.9;\n    }\n    \n    .menu-btn:active {\n        transform: translateY(0);\n        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);\n    }\n    \n    .do-hide {\n        display: none !important;\n    }\n    \n    .main-tab-btn {\n        border-bottom:none !important; \n        border-radius:3px !important; \n        height: 30px; \n        margin-left: 5px !important; \n    }\n\n    .jhs-icon {\n        width: 16px;\n        height: 16px;\n    }\n    \n    .tool-box .jhs-icon {\n        width: 1.5rem;\n        height: 1.5rem; \n    }\n     \n    .tabulator{\n        margin: 0 !important;\n    }\n    \n    /*表格内按钮溢出,防止被隐藏*/\n    .tabulator .tabulator-row .action-cell-dropdown {\n        overflow: visible !important;\n    }\n    /* 去除行内鼠标小手*/\n    .tabulator .tabulator-row.tabulator-selectable:hover {\n        cursor: default !important;\n    }\n    \n    /* 排序小箭头颜色 */\n    .tabulator .tabulator-col.tabulator-sortable[aria-sort="ascending"] .tabulator-arrow {\n        border-bottom-color: #337ab7 !important;\n    }\n    .tabulator .tabulator-col.tabulator-sortable[aria-sort="descending"] .tabulator-arrow {\n        border-top-color: #337ab7 !important;\n    }\n    \n    /* 针对折叠行的容器或内容进行样式修改 */\n    .tabulator-responsive-collapse {\n        border-top: none !important;\n    }\n    \n    .tabulator-responsive-collapse table{\n        margin-left: 50px !important;\n    }\n    \n    .tabulator-cell {\n        height:auto !important;\n    }\n    \n    /* 列允许换行,去除省略号 */\n    .tabulator .tabulator-cell {\n        white-space: normal !important; \n        text-overflow: clip !important; \n    }\n    \n    .tabulator-tableholder {\n        overflow-x: hidden !important;\n    }\n\n    ${function() {
    const changeScrollbarClassList = [ ".jhs-scrollbar", ".content-panel", ".tabulator-tableholder", ".has-navbar-fixed-top", ".layui-layer-content" ], createSelectorList = (classList, pseudoElement) => classList.map((className => `${className}${pseudoElement}`)).join(","), pseudoElements_track = "::-webkit-scrollbar-track", pseudoElements_thumb = "::-webkit-scrollbar-thumb", pseudoElements_hover = "::-webkit-scrollbar-thumb:hover";
    return `\n    ${createSelectorList(changeScrollbarClassList, "::-webkit-scrollbar")}{width:6px;height:6px;}\n    ${createSelectorList(changeScrollbarClassList, pseudoElements_track)}{background:#f1f1f1;border-radius:10px;}\n    ${createSelectorList(changeScrollbarClassList, pseudoElements_thumb)}{background:#888;border-radius:10px;}\n    ${createSelectorList(changeScrollbarClassList, pseudoElements_hover)}{background:#555;}\n    `.trim().replace(/\n/g, "");
}()}\n</style>\n`;

function insertStyle(css) {
    if (css) if (css.includes("<style>")) document.head.insertAdjacentHTML("beforeend", css); else {
        const style = document.createElement("style");
        style.textContent = css;
        document.head.appendChild(style);
    }
}

isJavBus && insertStyle(javBusStyle);

isJavDb && insertStyle(javdbStyle);

insertStyle("\n<style>\n    .a-normal, /* 白色 */\n    .a-primary, /* 浅蓝色 */\n    .a-success, /* 浅绿色 */\n    .a-danger, /* 浅粉色 */\n    .a-warning, /* 浅橙色 */\n    .a-info /* 灰色 */\n    {\n        display: inline-flex;\n        align-items: center;\n        justify-content: center;\n        padding: 6px 14px;\n        margin-right: 10px;\n        border-radius: 6px;\n        text-decoration: none;\n        font-size: 13px;\n        font-weight: 500;\n        transition: all 0.2s ease;\n        cursor: pointer;\n        border: 1px solid rgba(0, 0, 0, 0.08);\n        white-space: nowrap;\n    }\n    \n    .a-primary {\n        background: #e0f2fe;\n        color: #0369a1;\n        border-color: #bae6fd;\n    }\n    \n    .a-primary:hover {\n        background: #bae6fd;\n    }\n    \n    .a-success {\n        background: #dcfce7;\n        color: #166534;\n        border-color: #bbf7d0;\n    }\n    \n    .a-success:hover {\n        background: #bbf7d0;\n    }\n    \n    .a-danger {\n        background: #fee2e2;\n        color: #b91c1c;\n        border-color: #fecaca;\n    }\n    \n    .a-danger:hover {\n        background: #fecaca;\n    }\n    \n    .a-warning {\n        background: #ffedd5;\n        color: #9a3412;\n        border-color: #fed7aa;\n    }\n    \n    .a-warning:hover {\n        background: #fed7aa;\n    }\n    \n    .a-info {\n        background: #e2e8f0;\n        color: #334155;\n        border-color: #cbd5e1;\n    }\n    \n    .a-info:hover {\n        background: #cbd5e1;\n    }\n    \n    .a-normal {\n        background: transparent;\n        color: #64748b;\n        border-color: #cbd5e1;\n    }\n    \n    .a-normal:hover {\n        background: #f8fafc;\n    }\n</style>\n");

insertStyle(mainCss);

_StorageManager_instances = new WeakSet;

setItem_fn = async function(key, data) {
    key === this.favorite_actresses_key && window.clean_cacheFavoriteActressList();
    key === this.blacklist_car_list_key && window.clean_cacheBlacklistCarList();
    key === this.setting_key && window.clean_cacheSettingObj();
    key === this.car_list_key && window.clean_cacheCarList();
    await this.forage.setItem(key, data);
};

saveFilterItem_fn = async function(items, storageKey, itemName) {
    let itemList;
    if (Array.isArray(items)) itemList = [ ...items ]; else {
        itemList = await this.forage.getItem(storageKey) || [];
        if (itemList.includes(items)) {
            const errorMsg = `${items} ${itemName}已存在`;
            show.error(errorMsg);
            throw new Error(errorMsg);
        }
        itemList.push(items);
    }
    await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, storageKey, itemList);
    return itemList;
};

let StorageManager = class _StorageManager {
    constructor() {
        obj = this, (member = _StorageManager_instances).has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
        var obj, member, value;
        __publicField(this, "car_list_key", "car_list");
        __publicField(this, "filter_keyword_title_key", "filter_keyword_title");
        __publicField(this, "filter_keyword_review_key", "filter_keyword_review");
        __publicField(this, "setting_key", "setting");
        __publicField(this, "blacklist_key", "blacklist");
        __publicField(this, "blacklist_car_list_key", "blacklist_car_list");
        __publicField(this, "favorite_actresses_key", "favorite_actresses");
        __publicField(this, "highlighted_tags_key", "highlighted_tags");
        __publicField(this, "forage", localforage.createInstance({
            driver: localforage.INDEXEDDB,
            name: "JAV-JHS",
            version: 1,
            storeName: "appData"
        }));
        __publicField(this, "cacheCarList", null);
        __publicField(this, "cacheBlacklistCarList", null);
        __publicField(this, "cacheFavoriteActressList", null);
        __publicField(this, "cacheSettingObj", null);
        if (_StorageManager.instance) throw new Error("StorageManager已被实例化过了!");
        _StorageManager.instance = this;
    }
    async getCarList() {
        if (this.cacheCarList) return utils.copyObj(this.cacheCarList);
        this.cacheCarList = await this.forage.getItem(this.car_list_key) || [];
        return utils.copyObj(this.cacheCarList);
    }
    async getCar(carNum2) {
        return (await this.getCarList()).find((item => item.carNum.toLowerCase() === carNum2.toLowerCase()));
    }
    _handleSingleCar(carParam, carList) {
        let {carNum: carNum2, url: url, names: names, actionType: actionType, publishTime: publishTime, starId: starId} = carParam;
        if (!carNum2) {
            show.error("番号为空!");
            throw new Error("番号为空!");
        }
        if (!url) {
            show.error("url为空!");
            throw new Error("url为空!");
        }
        url.includes("http") || (url = window.location.origin + url);
        names && (names = names.trim());
        let carData = carList.find((item => item.carNum === carNum2));
        if (carData) {
            names && (carData.names = names);
            url && (carData.url = url);
            publishTime && (carData.publishTime = publishTime);
            carData.updateDate = utils.getNowStr();
        } else {
            let nowStr = utils.getNowStr();
            carData = {
                carNum: carNum2,
                url: url,
                names: names,
                status: "",
                createDate: nowStr,
                updateDate: nowStr,
                publishTime: publishTime
            };
            starId && (carData.starId = starId);
            carList.push(carData);
        }
        switch (actionType) {
          case Status_FILTER:
            if (carData.status === Status_FILTER) {
                const msg2 = `${carNum2} 已在屏蔽列表中`;
                show.error(msg2);
                throw new Error(msg2);
            }
            carData.status = Status_FILTER;
            break;

          case Status_FAVORITE:
            if (carData.status === Status_FAVORITE) {
                const msg2 = `${carNum2} 已在收藏列表中`;
                show.error(msg2);
                throw new Error(msg2);
            }
            carData.status = Status_FAVORITE;
            break;

          case Status_HAS_DOWN:
            carData.status = Status_HAS_DOWN;
            break;

          case Status_HAS_WATCH:
            carData.status = Status_HAS_WATCH;
            break;

          default:
            const msg = "actionType错误, 请联系作者更正: " + actionType;
            show.error(msg);
            throw new Error(msg);
        }
    }
    async saveCar(carData) {
        const carList = await this.forage.getItem(this.car_list_key) || [];
        this._handleSingleCar(carData, carList);
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.car_list_key, carList);
        await this.removeNewVideoList([ carData.carNum ]);
    }
    async updateCarInfo(carParam) {
        let {carNum: carNum2, url: url, names: names, actionType: actionType, publishTime: publishTime, remark: remark} = carParam;
        if (!carNum2) {
            show.error("番号为空!");
            throw new Error("番号为空!");
        }
        if (!url) {
            show.error("url为空!");
            throw new Error("url为空!");
        }
        names && (names = names.trim());
        const carList = await this.forage.getItem(this.car_list_key) || [];
        let carData = carList.find((item => item.carNum === carNum2));
        if (!carData) {
            const msg = "数据不存在: " + carNum2;
            show.error(msg);
            throw new Error(msg);
        }
        carData.names = names;
        carData.url = url;
        carData.remark = remark;
        carData.updateDate = utils.getNowStr();
        switch (actionType) {
          case Status_FILTER:
            carData.status = Status_FILTER;
            break;

          case Status_FAVORITE:
            carData.status = Status_FAVORITE;
            break;

          case Status_HAS_DOWN:
            carData.status = Status_HAS_DOWN;
            break;

          case Status_HAS_WATCH:
            carData.status = Status_HAS_WATCH;
            break;

          default:
            const msg = "actionType错误, 请联系作者更正: " + actionType;
            show.error(msg);
            throw new Error(msg);
        }
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.car_list_key, carList);
    }
    async saveCarList(carRecords) {
        if (!carRecords || !Array.isArray(carRecords) || 0 === carRecords.length) {
            show.error("记录列表为空!");
            throw new Error("记录列表为空!");
        }
        const carList = await this.forage.getItem(this.car_list_key) || [];
        for (const record of carRecords) try {
            this._handleSingleCar(record, carList);
        } catch (error) {
            throw error;
        }
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.car_list_key, carList);
    }
    async removeNewVideoList(carNumList) {
        const favoriteActressesList = await this.getFavoriteActressList();
        let hasAnyListBeenModified = !1;
        const updatedActressList = favoriteActressesList.map((actress => {
            if (!actress.newVideoList || !Array.isArray(actress.newVideoList)) return actress;
            const newFilteredVideoList = actress.newVideoList.filter((carNumString => {
                const isRemoved = carNumList.includes(carNumString);
                if (isRemoved) {
                    clog.log("移除关联女优新作品", actress.name, carNumString);
                    hasAnyListBeenModified = !0;
                }
                return !isRemoved;
            }));
            return {
                ...actress,
                newVideoList: newFilteredVideoList
            };
        }));
        hasAnyListBeenModified && await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.favorite_actresses_key, updatedActressList);
    }
    async removeCar(carNum2) {
        const carList = await this.getCarList(), initialLength = carList.length, updatedList = carList.filter((car => car.carNum !== carNum2));
        if (updatedList.length === initialLength) {
            show.error(`${carNum2} 不存在`);
            return !1;
        }
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.car_list_key, updatedList);
        return !0;
    }
    async batchRemoveCars(carNumList) {
        if (!carNumList || 0 === carNumList.length) throw new Error("未传入参数");
        const carList = await this.getCarList(), initialLength = carList.length, carNumsSet = new Set(carNumList), updatedList = carList.filter((car => !carNumsSet.has(car.carNum))), removedCount = initialLength - updatedList.length;
        if (0 === removedCount) return removedCount;
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.car_list_key, updatedList);
        return removedCount;
    }
    async getBlacklist() {
        return await this.forage.getItem(this.blacklist_key) || [];
    }
    async addBlacklistItem(item) {
        let {starId: starId, name: name2, allName: allName, role: role, movieType: movieType, url: url} = item;
        if (!starId) throw new Error("缺失starId");
        if (!name2) throw new Error("缺失name");
        if (!role) throw new Error("缺失role");
        const blacklist = await this.getBlacklist(), existData = blacklist.find((item2 => item2.starId === starId));
        if (existData) {
            existData.url = url;
            existData.role = role;
            existData.movieType = movieType;
            clog.log("更新黑名单演员信息", existData);
        } else {
            const info = {
                starId: starId,
                name: name2,
                allName: allName || [ name2 ],
                createTime: utils.getNowStr(),
                role: role,
                movieType: movieType,
                url: url
            };
            blacklist.push(info);
            clog.log("增加黑名单演员信息", info);
        }
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.blacklist_key, blacklist);
    }
    async updateBlacklistItem(item) {
        if (!item || !item.starId) throw new Error("参数不全");
        const filterActorActressInfoList = await this.getBlacklist(), waitUpdateObj = filterActorActressInfoList.find((i => i.starId === item.starId));
        if (!waitUpdateObj) throw new Error(`未找到黑名单演员信息:${item.name} ${item.starId}`);
        item.checkTime && (waitUpdateObj.checkTime = item.checkTime);
        item.lastPublishTime && (waitUpdateObj.lastPublishTime = item.lastPublishTime);
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.blacklist_key, filterActorActressInfoList);
    }
    async deleteBlacklistItem(starId) {
        const blacklist = await this.getBlacklist(), updatedList = blacklist.filter((item => item.starId !== starId));
        blacklist.length !== updatedList.length && await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.blacklist_key, updatedList);
    }
    async getBlacklistCarList() {
        if (this.cacheBlacklistCarList && this.cacheBlacklistCarList.length > 0) return utils.deepFreeze(this.cacheBlacklistCarList);
        this.cacheBlacklistCarList = await this.forage.getItem(this.blacklist_car_list_key) || [];
        setTimeout((() => {
            utils.deepFreeze(this.cacheBlacklistCarList);
        }), 0);
        return this.cacheBlacklistCarList;
    }
    async batchSaveBlacklistCarList(carDataList) {
        const carList = await this.getCarList();
        let blacklistCarList = await this.getBlacklistCarList(), hasChanged = !1, copyBlacklistCarList = null, carNumList = [];
        for (const carData of carDataList) {
            let existBlacklistCarData = blacklistCarList.find((item => item.carNum === carData.carNum));
            if (existBlacklistCarData) {
                console.log("已在鉴定记录中", existBlacklistCarData);
                continue;
            }
            let existCarData = carList.find((item => item.carNum === carData.carNum));
            if (existCarData) console.log("已在鉴定记录中", existCarData); else {
                copyBlacklistCarList || (copyBlacklistCarList = utils.copyObj(blacklistCarList));
                this._handleSingleCar(carData, copyBlacklistCarList);
                clog.log(`屏蔽演员番号: <span style="color: #f40">${carData.names} ${carData.carNum}</span>`);
                hasChanged = !0;
                carNumList.push(carData.carNum);
            }
        }
        if (hasChanged) {
            if (!copyBlacklistCarList) throw new Error("程序异常, 黑名单番号数据对象为空!");
            await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.blacklist_car_list_key, copyBlacklistCarList);
            await this.removeNewVideoList(carNumList);
        }
    }
    async removeBlacklistCarList(starId) {
        const filterActorActressCarList = await this.getBlacklistCarList(), newList = filterActorActressCarList.filter((car => car.starId !== starId));
        newList.length !== filterActorActressCarList.length && await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.blacklist_car_list_key, newList);
    }
    async batchRemoveBlacklistCars(carNumList) {
        if (!carNumList || 0 === carNumList.length) throw new Error("未传入参数");
        const blacklistCarList = await this.getBlacklistCarList(), initialLength = blacklistCarList.length, carNumsSet = new Set(carNumList), updatedList = blacklistCarList.filter((car => !carNumsSet.has(car.carNum))), removedCount = initialLength - updatedList.length;
        if (0 === removedCount) return removedCount;
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.blacklist_car_list_key, updatedList);
        return removedCount;
    }
    async getFavoriteActressList() {
        if (this.cacheFavoriteActressList) return utils.copyObj(this.cacheFavoriteActressList);
        this.cacheFavoriteActressList = await this.forage.getItem(this.favorite_actresses_key) || [];
        return utils.copyObj(this.cacheFavoriteActressList);
    }
    async addFavoriteActressList(actressList) {
        const favoriteActressesInfoList = await this.getFavoriteActressList();
        let resultCount = 0;
        for (const actress of actressList) {
            let {starId: starId, name: name2, allName: allName, avatar: avatar, lastCheckTime: lastCheckTime, lastPublishTime: lastPublishTime, actressType: actressType} = actress;
            if (!starId) throw new Error("缺失starId");
            if (!name2) throw new Error("缺失name");
            allName || (allName = [ name2 ]);
            const uncensoredText = "(無碼)";
            if (!actressType) {
                actressType = name2.includes(uncensoredText) || allName.some((element => element.includes(uncensoredText))) ? "uncensored" : "censored";
            }
            name2 = name2.replace(uncensoredText, "");
            allName = allName.map((n => n.replace(uncensoredText, "")));
            let favoriteActresses = favoriteActressesInfoList.find((item => item.starId === starId));
            if (favoriteActresses) {
                if ((!favoriteActresses.avatar || !favoriteActresses.avatar.includes("https")) && avatar) {
                    clog.log(avatar);
                    favoriteActresses.avatar = avatar;
                    clog.log(`<span style="color: #f40">补全女优头像: ${name2}</span>`);
                    resultCount++;
                }
                if (!favoriteActresses.actressType && actressType) {
                    favoriteActresses.actressType = actressType;
                    clog.log(`<span style="color: #f40">补全女优类别: ${name2} ${actressType}</span>`);
                    resultCount++;
                }
                if (favoriteActresses.name.includes(uncensoredText)) {
                    favoriteActresses.name = name2;
                    favoriteActresses.allName = allName;
                    clog.log(`<span style="color: #f40">更正女优名字: ${name2} ${allName}</span>`);
                    resultCount++;
                }
                continue;
            }
            const nowStr = utils.getNowStr();
            favoriteActressesInfoList.push({
                starId: starId,
                name: name2,
                allName: allName,
                avatar: avatar,
                lastCheckTime: lastCheckTime,
                lastPublishTime: lastPublishTime,
                createDate: nowStr,
                updateDate: nowStr,
                actressType: actressType
            });
            clog.log(`<span style="color: #f40">同步JavDB已收藏的演员: ${name2}</span>`);
            resultCount++;
        }
        resultCount > 0 ? await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.favorite_actresses_key, favoriteActressesInfoList) : clog.log("信息已记录, 无需要进行同步收藏的演员");
        return resultCount;
    }
    async removeFavoriteActress(starId) {
        const favoriteActressesInfoList = await this.getFavoriteActressList(), initialLength = favoriteActressesInfoList.length, updatedList = favoriteActressesInfoList.filter((car => car.starId !== starId));
        if (updatedList.length === initialLength) {
            clog.error(`移除演员失败, ${starId} 不存在`);
            return !1;
        }
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.favorite_actresses_key, updatedList);
        return !0;
    }
    async updateFavoriteActress(actress) {
        const favoriteActressesInfoList = await this.getFavoriteActressList(), {starId: starId, name: name2, allName: allName, avatar: avatar, lastCheckTime: lastCheckTime, newVideoList: newVideoList, lastPublishTime: lastPublishTime, actressType: actressType, remark: remark} = actress;
        if (!starId) throw new Error("缺失starId");
        let favoriteActresses = favoriteActressesInfoList.find((item => item.starId === starId));
        if (!favoriteActresses) {
            clog.error("未找到演员信息", starId, name2);
            return !1;
        }
        name2 && (favoriteActresses.name = name2);
        allName && (favoriteActresses.allName = allName);
        avatar && (favoriteActresses.avatar = avatar);
        null != actressType && (favoriteActresses.actressType = actressType);
        lastCheckTime && (favoriteActresses.lastCheckTime = lastCheckTime);
        newVideoList && (favoriteActresses.newVideoList = newVideoList);
        lastPublishTime && (favoriteActresses.lastPublishTime = lastPublishTime);
        remark && (favoriteActresses.remark = remark);
        favoriteActresses.updateDate = utils.getNowStr();
        await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.favorite_actresses_key, favoriteActressesInfoList);
    }
    async getHighlightedTags() {
        return await this.forage.getItem(this.highlighted_tags_key) || [];
    }
    async setHighlightedTags(highlightedTags) {
        return await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.highlighted_tags_key, highlightedTags);
    }
    async saveTitleFilterKeyword(keywords) {
        await __privateMethod(this, _StorageManager_instances, saveFilterItem_fn).call(this, keywords, this.filter_keyword_title_key, "标题关键词");
        if (Array.isArray(keywords)) return null;
        const favoriteActressesList = await this.getFavoriteActressList();
        let hasAnyListBeenModified = !1;
        const updatedActressList = favoriteActressesList.map((actress => {
            if (!actress.newVideoList || !Array.isArray(actress.newVideoList)) return actress;
            const newFilteredVideoList = actress.newVideoList.filter((carNumString => {
                const isRemoved = carNumString.startsWith(keywords);
                if (isRemoved) {
                    clog.log("移除关联女优新作品", actress.name, carNumString);
                    hasAnyListBeenModified = !0;
                }
                return !isRemoved;
            }));
            return {
                ...actress,
                newVideoList: newFilteredVideoList
            };
        }));
        hasAnyListBeenModified && await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.favorite_actresses_key, updatedActressList);
    }
    async getTitleFilterKeyword() {
        return await this.forage.getItem(this.filter_keyword_title_key) || [];
    }
    async getReviewFilterKeywordList() {
        return await this.forage.getItem(this.filter_keyword_review_key) || [];
    }
    async saveReviewFilterKeyword(keywords) {
        return __privateMethod(this, _StorageManager_instances, saveFilterItem_fn).call(this, keywords, this.filter_keyword_review_key, "评论关键词");
    }
    async getSetting(attribute = null, defaultVal) {
        this.cacheSettingObj || (this.cacheSettingObj = await this.forage.getItem(this.setting_key) || {});
        let settingObj = utils.copyObj(this.cacheSettingObj);
        if (null === attribute) return settingObj;
        const value = settingObj[attribute];
        return value ? "true" === value || "false" === value ? "true" === value.toLowerCase() : "string" != typeof value || "" === value.trim() || isNaN(Number(value)) ? value : Number(value) : defaultVal;
    }
    async saveSetting(settingObj) {
        settingObj ? await __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, this.setting_key, settingObj) : show.error("设置对象为空");
    }
    async saveSettingItem(key, value) {
        if (!key) {
            show.error("key 不能为空");
            return;
        }
        let settingObj = await this.getSetting();
        settingObj[key] = value;
        await this.saveSetting(settingObj);
    }
    async importData(jsonData) {
        await this.forage.clear();
        const importPromises = [];
        for (const key in jsonData) {
            const value = jsonData[key], setPromise = __privateMethod(this, _StorageManager_instances, setItem_fn).call(this, key, value);
            importPromises.push(setPromise);
        }
        await Promise.all(importPromises);
    }
    async exportData() {
        const dataMap = {};
        await this.forage.iterate(((value, key) => {
            dataMap[key] = value;
        }));
        if (0 === Object.keys(dataMap).length) throw new Error("没有可导出的数据");
        return dataMap;
    }
};

const apiUrl = "https://jdforrepam.com/api";

function buildSignature() {
    const curr = Math.floor(Date.now() / 1e3), stored_sign = localStorage.getItem("jhs_jdsignature");
    if (stored_sign) {
        const parts = stored_sign.split(".");
        if (3 === parts.length) {
            if (curr - parseInt(parts[0]) <= 300) return stored_sign;
        }
    }
    const sign = `${curr}.lpw6vgqzsp.${md5(`${curr}71cf27bb3c0bcdf207b64abecddc970098c7421ee7203b9cdae54478478a199e7d5a6e1a57691123c1a931c057842fb73ba3b3c83bcd69c17ccf174081e3d8aa`)}`;
    localStorage.setItem("jhs_jdsignature", sign);
    return sign;
}

const _updateImgServer = originalStr => originalStr.replace(/https:\/\/.*?\/rhe951l4q/g, "https://c0.jdbstatic.com"), javDbApi = {
    getReviews: async (movieId, pageNum = 1, pageSize = 20) => {
        let url = `${apiUrl}/v1/movies/${movieId}/reviews`, headers = {
            jdSignature: await buildSignature()
        };
        return (await gmHttp.get(url, {
            page: pageNum,
            sort_by: "hotly",
            limit: pageSize
        }, headers)).data.reviews;
    },
    searchMovie: async keyword => {
        let url = `${apiUrl}/v2/search`, headers = {
            "user-agent": "Dart/3.5 (dart:io)",
            "accept-language": "zh-TW",
            host: "jdforrepam.com",
            jdsignature: await buildSignature()
        }, params = {
            q: keyword,
            page: 1,
            type: "movie",
            limit: 1,
            movie_type: "all",
            from_recent: "false",
            movie_filter_by: "all",
            movie_sort_by: "relevance"
        };
        return (await gmHttp.get(url, params, headers)).data.movies;
    },
    searchMovieId: async carNum2 => {
        const otherSitePlugin = window.pluginManager.getBean("OtherSitePlugin"), url = `${await otherSitePlugin.getJavDbUrl()}/search?q=${null == carNum2 ? void 0 : carNum2.trim()}`, html = await gmHttp.get(url), $dom = utils.htmlTo$dom(html), itemSelector = otherSitePlugin.getSelector("javdb").itemSelector, $boxList = $dom.find(itemSelector);
        return otherSitePlugin.getBoxCarInfoList($boxList);
    },
    getMovieDetail: async movieId => {
        let url = `${apiUrl}/v4/movies/${movieId}`, headers = {
            jdSignature: await buildSignature()
        };
        const res = await gmHttp.get(url, null, headers);
        if (!res.data) {
            show.error("获取视频详情失败: " + res.message);
            throw new Error(res.message);
        }
        const movie = res.data.movie, preview_images = movie.preview_images, imgList = [];
        preview_images.forEach((item => {
            const newSrc = _updateImgServer(item.large_url);
            imgList.push(newSrc);
        }));
        return {
            movieId: movie.id,
            actors: movie.actors,
            duration: movie.duration,
            title: movie.origin_title,
            carNum: movie.number,
            score: movie.score,
            releaseDate: movie.release_date,
            watchedCount: movie.watched_count,
            imgList: imgList
        };
    },
    related: async (movieId, page = 1, limit = 20) => {
        let url = `${apiUrl}/v1/lists/related?movie_id=${movieId}&page=${page}&limit=${limit}`, headers = {
            jdSignature: await buildSignature()
        };
        const res = await gmHttp.get(url, null, headers), dataList = [];
        res.data.lists.forEach((item => {
            dataList.push({
                relatedId: item.id,
                name: item.name,
                movieCount: item.movies_count,
                collectionCount: item.collections_count,
                viewCount: item.views_count,
                createTime: utils.formatDate(item.created_at)
            });
        }));
        return dataList;
    },
    getMagnets: async movieId => {
        let url = `${apiUrl}/v1/movies/${movieId}/magnets`, headers = {
            jdSignature: await buildSignature()
        };
        return (await gmHttp.get(url, null, headers)).data.magnets;
    },
    playback: async (period = "daily", filter_by = "high_score") => {
        let url = `${apiUrl}/v1/rankings/playback?period=${period}&filter_by=${filter_by}`, headers = {
            jdSignature: await buildSignature()
        };
        return (await gmHttp.get(url, null, headers)).data.movies;
    },
    login: async (username, password) => {
        let url = `${apiUrl}/v1/sessions?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&device_uuid=04b9534d-5118-53de-9f87-2ddded77111e&device_name=iPhone&device_model=iPhone&platform=ios&system_version=17.4&app_version=official&app_version_number=1.9.29&app_channel=official`, headers = {
            "user-agent": "Dart/3.5 (dart:io)",
            "accept-language": "zh-TW",
            "content-type": "multipart/form-data; boundary=--dio-boundary-2210433284",
            jdsignature: await buildSignature()
        };
        return await gmHttp.post(url, null, headers);
    },
    top250: async (type = "all", type_value = "", page = 1, limit = 40) => {
        let url = `${apiUrl}/v1/movies/top?start_rank=1&type=${type}&type_value=${type_value}&ignore_watched=false&page=${page}&limit=${limit}`, headers = {
            "user-agent": "Dart/3.5 (dart:io)",
            "accept-language": "zh-TW",
            host: "jdforrepam.com",
            authorization: "Bearer " + localStorage.getItem("jhs_appAuthorization"),
            jdsignature: await buildSignature()
        };
        return await gmHttp.get(url, null, headers);
    },
    buildSignature: buildSignature,
    removeSignature: () => {
        localStorage.removeItem("jhs_jdsignature");
    },
    markDataListHtml: movies => {
        let moviesHtml = "";
        movies.forEach((movie => {
            const newSrc = _updateImgServer(movie.cover_url);
            moviesHtml += `\n            <div class="item" id="${movie.id}">\n                <a href="/v/${movie.id}" class="box" title="${movie.origin_title}">\n                    <div class="cover ">\n                        <img loading="lazy" src="${newSrc}" alt="">\n                    </div>\n                    <div class="video-title"><strong>${movie.number}</strong> ${movie.origin_title}</div>\n                    <div class="score" id="score_${movie.id}">\n                    </div>\n                    <div class="meta">\n                        ${movie.release_date}\n                    </div>\n                    <div class="tags has-addons">\n                       ${movie.has_cnsub ? '<span class="tag is-warning">含中字磁鏈</span>' : movie.magnets_count > 0 ? '<span class="tag is-success">含磁鏈</span>' : '<span class="tag is-info">无磁鏈</span>'}\n                       ${movie.new_magnets ? '<span class="tag is-info">今日新種</span>' : ""}\n                    </div>\n                </a>\n            </div>\n        `;
        }));
        return moviesHtml;
    }
};

class Utils {
    constructor() {
        __publicField(this, "intervalContainer", {});
        __publicField(this, "mimeTypes", {
            txt: "text/plain",
            html: "text/html",
            css: "text/css",
            csv: "text/csv",
            json: "application/json",
            xml: "application/xml",
            jpg: "image/jpeg",
            jpeg: "image/jpeg",
            png: "image/png",
            gif: "image/gif",
            webp: "image/webp",
            svg: "image/svg+xml",
            pdf: "application/pdf",
            doc: "application/msword",
            docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            xls: "application/vnd.ms-excel",
            xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            ppt: "application/vnd.ms-powerpoint",
            pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            zip: "application/zip",
            rar: "application/x-rar-compressed",
            "7z": "application/x-7z-compressed",
            mp3: "audio/mpeg",
            wav: "audio/wav",
            mp4: "video/mp4",
            webm: "video/webm",
            ogg: "audio/ogg"
        });
        __publicField(this, "timers", new Map);
        __publicField(this, "insertStyle", (css => {
            if (css) {
                -1 === css.indexOf("<style>") && (css = "<style>" + css + "</style>");
                $("head").append(css);
            }
        }));
        __publicField(this, "layerIndexStack", []);
        Utils.instance || (Utils.instance = this);
        return Utils.instance;
    }
    importResource(url) {
        let tag;
        if (url.indexOf("css") >= 0) {
            tag = document.createElement("link");
            tag.setAttribute("rel", "stylesheet");
            tag.href = url;
        } else {
            tag = document.createElement("script");
            tag.setAttribute("type", "text/javascript");
            tag.src = url;
        }
        document.documentElement.appendChild(tag);
    }
    openPage(url, title, shadeClose, event) {
        if (!url) throw new Error("未传入url");
        shadeClose = shadeClose ?? !0;
        if (event && (event.ctrlKey || event.metaKey)) {
            GM_openInTab(url.includes("http") ? url : window.location.origin + url, {
                insert: 0
            });
            return;
        }
        let finalUrl = url;
        url.includes("/actors/") || url.includes("/star/") || (finalUrl = url.includes("?") ? `${url}&hideNav=1` : `${url}?hideNav=1`);
        layer.open({
            type: 2,
            title: title,
            content: finalUrl,
            scrollbar: !1,
            shadeClose: shadeClose,
            area: this.getResponsiveArea([ "85%", "90%" ]),
            isOutAnim: !1,
            anim: -1,
            success: (layero, index) => {
                this.setupEscClose(index);
            }
        });
    }
    _handleGlobalEscKey(e) {
        if ("Escape" !== e.key && 27 !== e.keyCode) return;
        if (0 === this.layerIndexStack.length) return;
        const topLayerIndex = this.layerIndexStack[this.layerIndexStack.length - 1], $layer = $(`#layui-layer${topLayerIndex}`);
        let viewerExists = !1;
        if ($layer.find(".viewer-container").length > 0) viewerExists = !0; else {
            const iframe = $layer.find(`#layui-layer-iframe${topLayerIndex}`)[0];
            if (iframe && iframe.contentDocument) try {
                $(iframe.contentDocument).find(".viewer-container").length > 0 && (viewerExists = !0);
            } catch (error) {
                clog.warn("无法检查跨域 iframe 内的 .viewer-container");
            }
        }
        if (!viewerExists) {
            this.layerIndexStack.pop();
            layer.close(topLayerIndex);
        }
    }
    setupEscClose(layerIndex) {
        var _a2;
        if (!this._boundHandler) {
            this._boundHandler = this._handleGlobalEscKey.bind(this);
            $(document).off("keydown.globalLayerEsc");
            $(document).on("keydown.globalLayerEsc", this._boundHandler);
        }
        -1 === this.layerIndexStack.indexOf(layerIndex) && this.layerIndexStack.push(layerIndex);
        const $iframe = $(`#layui-layer-iframe${layerIndex}`), eventNamespace = `keydown.layerEsc${layerIndex}`;
        try {
            const iframeDocument = null == (_a2 = $iframe[0]) ? void 0 : _a2.contentDocument;
            if (iframeDocument) {
                if ("yes" === $iframe.attr("data-esc-bound")) return;
                $(iframeDocument).off(eventNamespace);
                $(iframeDocument).on(eventNamespace, this._boundHandler);
                $iframe.attr("data-esc-bound", "yes");
            }
        } catch (e) {
            clog.error("iframe监听失败 (跨域或未加载完毕):", e);
        }
    }
    closePage() {
        storageManager.getSetting("needClosePage", "yes").then((needClosePage => {
            if ("yes" !== needClosePage) return;
            parent.document.documentElement.style.overflow = "auto";
            [ ".layui-layer-shade", ".layui-layer-move", ".layui-layer" ].forEach((function(selector) {
                const elements = parent.document.querySelectorAll(selector);
                if (elements.length > 0) {
                    const elementToRemove = elements.length > 1 ? elements[elements.length - 1] : elements[0];
                    elementToRemove.parentNode.removeChild(elementToRemove);
                }
            }));
            window.close();
        }));
    }
    loopDetector(condition, after, detectInterval = 20, timeout = 1e4, runWhenTimeout = !0) {
        const uuid = Math.random(), start = (new Date).getTime(), stopAndRun = shouldRun => {
            clearInterval(this.intervalContainer[uuid]);
            shouldRun && after && after();
            delete this.intervalContainer[uuid];
        };
        this.intervalContainer[uuid] = setInterval((() => {
            const timeElapsed = (new Date).getTime() - start;
            condition() ? stopAndRun(!0) : timeElapsed >= timeout && stopAndRun(runWhenTimeout);
        }), detectInterval);
    }
    rightClick(container, targetSelector, callback) {
        let containerElement;
        "string" == typeof container ? containerElement = document.querySelector(container) : container instanceof HTMLElement && (containerElement = container);
        if (!containerElement) {
            console.warn("rightClick(), 容器无效或未提供，将使用 document.body 进行全局委托。");
            containerElement = document.body;
        }
        "string" == typeof targetSelector && "" !== targetSelector.trim() ? containerElement.addEventListener("contextmenu", (event => {
            const targetElement = event.target.closest(targetSelector);
            targetElement && callback(event, targetElement);
        })) : console.error("rightClick(), 必须提供有效的 targetSelector。");
    }
    q(event, msg, fun, cancelFun) {
        let x, y;
        if (event) {
            x = event.clientX - 130;
            y = event.clientY - 120;
        } else {
            x = window.innerWidth / 2 - 120;
            y = window.innerHeight / 2 - 120;
        }
        let confirmIndex = layer.confirm(msg, {
            offset: [ y, x ],
            title: "提示",
            btn: [ "确定", "取消" ],
            shade: 0,
            zIndex: 999999991
        }, (function() {
            fun && fun();
            layer.close(confirmIndex);
        }), (function() {
            cancelFun && cancelFun();
        }));
    }
    alert(event, msg, yesFun) {
        let offset;
        event && (offset = [ event.clientX - 200, event.clientY - 120 ]);
        let confirmIndex = layer.alert(msg, {
            offset: offset,
            shade: 0,
            zIndex: 999999991
        }, (function() {
            yesFun && yesFun();
            layer.close(confirmIndex);
        }));
    }
    getNowStr(dateSplitStr = "-", timeSplitStr = ":", dateString = null) {
        let now;
        now = dateString ? new Date(dateString) : new Date;
        const year = now.getFullYear(), month = String(now.getMonth() + 1).padStart(2, "0"), day = String(now.getDate()).padStart(2, "0"), hours = String(now.getHours()).padStart(2, "0"), minutes = String(now.getMinutes()).padStart(2, "0"), seconds = String(now.getSeconds()).padStart(2, "0");
        return `${[ year, month, day ].join(dateSplitStr)} ${[ hours, minutes, seconds ].join(timeSplitStr)}`;
    }
    formatDate(date, dateSplitStr = "-", timeSplitStr = ":") {
        let targetDate;
        if (date instanceof Date) targetDate = date; else {
            if ("string" != typeof date) throw new Error("Invalid date input: must be Date object or date string");
            targetDate = new Date(date);
            if (isNaN(targetDate.getTime())) throw new Error("Invalid date string");
        }
        const year = targetDate.getFullYear(), month = String(targetDate.getMonth() + 1).padStart(2, "0"), day = String(targetDate.getDate()).padStart(2, "0"), hours = String(targetDate.getHours()).padStart(2, "0"), minutes = String(targetDate.getMinutes()).padStart(2, "0"), seconds = String(targetDate.getSeconds()).padStart(2, "0");
        return `${[ year, month, day ].join(dateSplitStr)} ${[ hours, minutes, seconds ].join(timeSplitStr)}`;
    }
    getHourDifference(date1, date2) {
        const timestamp1 = date1.getTime(), timestamp2 = date2.getTime(), differenceInHours = Math.abs(timestamp2 - timestamp1) / 36e5;
        return Math.floor(differenceInHours);
    }
    download(data, fileName) {
        show.info("开始请求下载...");
        const fileExtension = fileName.split(".").pop().toLowerCase();
        let blob, mimeType = this.mimeTypes[fileExtension] || "application/octet-stream";
        if (data instanceof Blob) blob = data; else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) blob = new Blob([ data ], {
            type: mimeType
        }); else if ("string" == typeof data && data.startsWith("data:")) {
            const byteString = atob(data.split(",")[1]), arrayBuffer = new ArrayBuffer(byteString.length), uintArray = new Uint8Array(arrayBuffer);
            for (let i = 0; i < byteString.length; i++) uintArray[i] = byteString.charCodeAt(i);
            blob = new Blob([ uintArray ], {
                type: mimeType
            });
        } else blob = new Blob([ data ], {
            type: mimeType
        });
        const url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        setTimeout((() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }), 100);
    }
    smoothScrollToTop(duration = 500) {
        return new Promise((resolve => {
            const start = performance.now(), startPosition = window.pageYOffset;
            window.requestAnimationFrame((function scrollStep(timestamp) {
                const elapsed = timestamp - start, progress = Math.min(elapsed / duration, 1), easeInOutCubic = progress < .5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
                window.scrollTo(0, startPosition * (1 - easeInOutCubic));
                progress < 1 ? window.requestAnimationFrame(scrollStep) : resolve();
            }));
        }));
    }
    simpleId() {
        return crypto.randomUUID().replace("-", "");
    }
    isUrl(urlString) {
        try {
            new URL(urlString);
            return !0;
        } catch (_) {
            return !1;
        }
    }
    setHrefParam(key, val) {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set(key, val);
        window.history.pushState({}, "", newUrl.toString());
    }
    getUrlParam(url, key) {
        const searchString = url.split("?")[1];
        if (!searchString) return null;
        const regex = new RegExp(`(?:^|&)${key}=([^&]*)`), match = searchString.match(regex);
        let value = "";
        match && match[1] && (value = decodeURIComponent(match[1].replace(/\+/g, " ")));
        return value ? "true" === value || "false" === value ? "true" === value.toLowerCase() : "string" != typeof value || "" === value.trim() || isNaN(Number(value)) ? value : Number(value) : value;
    }
    setUrlParam(url, key, value) {
        if (null == value) {
            const regex2 = new RegExp(`([?&])${key}=[^&]*(&?)`, "i"), match = url.match(regex2);
            if (match) {
                let replacement = match[2] ? match[1] : "";
                "?" === match[1] && "" === match[2] ? replacement = "" : "?" === match[1] && "&" === match[2] ? replacement = "?" : "&" === match[1] && "" === match[2] ? replacement = "" : "&" === match[1] && "&" === match[2] && (replacement = "&");
                return url.replace(regex2, replacement).replace(/([?&])$/, "");
            }
            return url;
        }
        const urlParts = url.split("#"), baseUrl = urlParts[0], hash = urlParts[1] ? `#${urlParts[1]}` : "", encodedValue = encodeURIComponent(String(value)), regex = new RegExp("([?&])" + key + "=.*?(&|$)", "i");
        let separator = -1 !== baseUrl.indexOf("?") ? "&" : "?";
        return baseUrl.match(regex) ? baseUrl.replace(regex, "$1" + key + "=" + encodedValue + "$2") + hash : baseUrl + separator + key + "=" + encodedValue + hash;
    }
    reBuildSignature() {
        return javDbApi.buildSignature();
    }
    getResponsiveArea(defaultArea) {
        const screenWidth = window.innerWidth;
        return screenWidth >= 1200 ? defaultArea || this.getDefaultArea() : screenWidth >= 768 ? [ "70%", "90%" ] : [ "95%", "95%" ];
    }
    getDefaultArea() {
        return [ "85%", "90%" ];
    }
    isMobile() {
        const userAgent = navigator.userAgent.toLowerCase();
        return [ "iphone", "ipod", "ipad", "android", "blackberry", "windows phone", "nokia", "webos", "opera mini", "mobile", "mobi", "tablet" ].some((keyword => userAgent.includes(keyword)));
    }
    copyToClipboard(type, text) {
        navigator.clipboard.writeText(text).then((() => show.info(`${type}已复制到剪切板, ${text}`))).catch((err => console.error("复制失败: ", err)));
    }
    htmlTo$dom(html) {
        const parser = new DOMParser;
        return $(parser.parseFromString(html, "text/html"));
    }
    addCookie(cookieStr, options = {}) {
        const {maxAge: maxAge = 604800, path: path = "/", domain: domain = "", secure: secure = !1, sameSite: sameSite = "Lax"} = options;
        cookieStr.split(";").forEach((cookie => {
            const trimmed = cookie.trim();
            if (trimmed) {
                const parts = trimmed.split("=");
                if (parts.length >= 2 && parts[0].trim()) {
                    let cookieParts = [ `${parts[0].trim()}=${parts.slice(1).join("=")}` ];
                    maxAge > 0 && cookieParts.push(`max-age=${maxAge}`);
                    cookieParts.push(`path=${path}`);
                    domain && cookieParts.push(`domain=${domain}`);
                    secure && cookieParts.push("Secure");
                    sameSite && cookieParts.push(`SameSite=${sameSite}`);
                    console.log("document.cookie = '" + cookieParts.join("; ") + "'");
                    document.cookie = cookieParts.join("; ");
                }
            }
        }));
    }
    isHidden(el) {
        const element = el.jquery ? el[0] : el;
        return !element || (element.offsetWidth <= 0 && element.offsetHeight <= 0 || "none" === window.getComputedStyle(element).display);
    }
    time(label = "default", unit = "s", precision = 2) {
        if (this.timers.has(label)) {
            const timer = this.timers.get(label), elapsedTime = performance.now() - timer.startTime;
            let formattedTime, unitLabel;
            if ("s" === timer.unit) {
                formattedTime = (elapsedTime / 1e3).toFixed(timer.precision);
                unitLabel = "秒";
            } else {
                formattedTime = elapsedTime.toFixed(timer.precision);
                unitLabel = "毫秒";
            }
            this.timers.delete(label);
            return `${label}: ${formattedTime}${unitLabel}`;
        }
        this.timers.set(label, {
            startTime: performance.now(),
            unit: unit,
            precision: precision
        });
    }
    async sleep(ms = 1e3) {
        return new Promise((resolve => setTimeout(resolve, ms)));
    }
    genericSort(arr, sortRules, emptyLast = !0) {
        if (!Array.isArray(arr) || 0 === arr.length) return [];
        if (!Array.isArray(sortRules) || 0 === sortRules.length) return [ ...arr ];
        const sortedArr = [ ...arr ], safeDateConvert = value => {
            if (value instanceof Date) return value;
            if ("string" == typeof value) {
                const date = new Date(value);
                if (!isNaN(date.getTime())) return date;
            }
            return value;
        };
        return sortedArr.sort(((a, b) => {
            for (const rule of sortRules) {
                const {key: key, order: order = "asc"} = rule;
                let valA = a, valB = b;
                if (null != key) if ("function" == typeof key) {
                    valA = key(a);
                    valB = key(b);
                } else {
                    valA = a && "object" == typeof a ? a[key] : void 0;
                    valB = b && "object" == typeof b ? b[key] : void 0;
                }
                const dateA = safeDateConvert(valA), dateB = safeDateConvert(valB);
                let comparison = 0;
                const aIsNull = null == valA, bIsNull = null == valB;
                if (aIsNull && bIsNull) return 0;
                if (aIsNull) return emptyLast ? 1 : -1;
                if (bIsNull) return emptyLast ? 1 : -1;
                comparison = dateA instanceof Date && dateB instanceof Date ? dateA.getTime() - dateB.getTime() : "number" == typeof valA && "number" == typeof valB ? valA - valB : "string" == typeof valA && "string" == typeof valB ? valA.localeCompare(valB) : String(valA).localeCompare(String(valB));
                "desc" === order && (comparison *= -1);
                if (0 !== comparison) return comparison;
            }
            return 0;
        }));
    }
    async retry(fun, tryCount = 3) {
        var _a2, _b;
        let runCount = 0;
        for (;runCount < tryCount; ) try {
            const result = await fun();
            runCount > 0 && clog.debug(`[重试] 成功，共发起 ${runCount + 1} 次。`);
            return result;
        } catch (e) {
            let errorString = (null == (_b = null == (_a2 = e.response) ? void 0 : _a2.data) ? void 0 : _b.error) || e.message || String(e);
            errorString.startsWith("Error: ") && (errorString = errorString.replace("Error: ", ""));
            if (errorString.includes("Just a moment") || errorString.includes("重定向") || errorString.toLowerCase().includes("404 page not found") || errorString.toLowerCase().includes("已過期") || errorString.toLowerCase().includes("404 not found")) throw e;
            runCount++;
            if (runCount === tryCount) {
                clog.debug(`[重试] 达到最大重试次数 (${tryCount})，最终失败：`, e);
                throw e;
            }
            clog.debug(`[重试] 准备第 ${runCount + 1} 次重试, 错误信息: ${errorString}`);
        }
    }
    copyObj(data) {
        return JSON.parse(JSON.stringify(data));
    }
    deepFreeze(obj) {
        if (null === obj || "object" != typeof obj || Object.isFrozen(obj)) return obj;
        const propNames = Object.getOwnPropertyNames(obj);
        for (const name2 of propNames) {
            const value = obj[name2];
            value && "object" == typeof value && this.deepFreeze(value);
        }
        return Object.freeze(obj);
    }
}

unsafeWindow.utils = window.utils = new Utils;

unsafeWindow.gmHttp = window.gmHttp = new class {
    async get(url, params = {}, headers = {}, noRedirect) {
        return this.gmRequest("GET", url, null, params, headers, noRedirect);
    }
    post(url, data = {}, headers = {}) {
        headers = {
            "Content-Type": "application/json",
            ...headers
        };
        let jsonData = JSON.stringify(data);
        return this.gmRequest("POST", url, jsonData, null, headers);
    }
    postForm(url, data = {}, headers = {}) {
        headers || (headers = {});
        headers["Content-Type"] || (headers["Content-Type"] = "application/x-www-form-urlencoded");
        let body = "";
        data && Object.keys(data).length > 0 && (body = Object.entries(data).map((([key, value]) => `${key}=${value}`)).join("&"));
        return this.gmRequest("POST", url, body, null, headers);
    }
    postFileFormData(url, data = {}, headers = {}) {
        headers || (headers = {});
        const boundary = `----WebKitFormBoundary${Math.random().toString(36).substring(2)}`;
        headers["Content-Type"] = `multipart/form-data; boundary=${boundary}`;
        let body = "";
        data && Object.keys(data).length > 0 && (body = Object.entries(data).map((([key, value]) => `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`)).join(""));
        body += `--${boundary}--`;
        return this.gmRequest("POST", url, body, null, headers);
    }
    async downloadFileInChunks(url, headers = {}) {
        const httpTimeout = await storageManager.getSetting("httpTimeout", 5e3), httpRetryCount = await storageManager.getSetting("httpRetryCount", 3);
        clog.log("正在获取文件大小...");
        let fileSize, mimeType;
        try {
            const sizeResponse = await utils.retry((() => new Promise(((resolve, reject) => {
                GM_xmlhttpRequest({
                    method: "GET",
                    url: url,
                    headers: {
                        ...headers,
                        Range: "bytes=0-0"
                    },
                    timeout: httpTimeout,
                    onload: resolve,
                    onerror: e => reject(new Error("网络错误：无法获取文件大小")),
                    ontimeout: () => reject(new Error("超时：获取文件大小"))
                });
            }))), httpRetryCount);
            if (206 !== sizeResponse.status && 200 !== sizeResponse.status) throw new Error(`请求文件大小失败，状态码: ${sizeResponse.status}`);
            {
                const rangeHeader = sizeResponse.responseHeaders.match(/content-range:\s*bytes\s*\d+-\d+\/(\d+)/i), typeHeader = sizeResponse.responseHeaders.match(/content-type:\s*([^\s;]+)/i);
                if (rangeHeader && rangeHeader[1]) fileSize = parseInt(rangeHeader[1], 10); else {
                    if (!sizeResponse.responseHeaders.match(/content-length:\s*(\d+)/i) || 200 !== sizeResponse.status) throw new Error("无法从响应头中获取文件总大小，服务器可能不支持 Range 请求。");
                    {
                        const lengthHeader = sizeResponse.responseHeaders.match(/content-length:\s*(\d+)/i);
                        fileSize = parseInt(lengthHeader[1], 10);
                        clog.warn("服务器返回 200 状态码，可能不支持 Range 请求。将尝试完整下载。");
                    }
                }
                typeHeader && typeHeader[1] && (mimeType = typeHeader[1]);
                clog.log(`文件总大小：${(fileSize / 1024 / 1024).toFixed(2)} MB, MIME 类型: ${mimeType || "未知"}`);
            }
        } catch (e) {
            clog.error("获取文件大小失败:", e.message);
            throw e;
        }
        if (!fileSize || fileSize <= 0) throw new Error("获取到的文件大小无效或服务器拒绝提供大小信息。");
        const numChunks = Math.ceil(fileSize / 1048576), chunkPromises = [], downloadedChunks = new Array(numChunks);
        clog.log(`文件将被分为 ${numChunks} 块进行下载 (每块约 ${1..toFixed(2)} MB)`);
        for (let i = 0; i < numChunks; i++) {
            const start = 1048576 * i, rangeHeader = `bytes=${start}-${Math.min(start + 1048576 - 1, fileSize - 1)}`, chunkPromise = await utils.retry((() => new Promise(((resolve, reject) => {
                const currentHeaders = {
                    ...headers,
                    Range: rangeHeader,
                    Accept: "application/octet-stream"
                };
                GM_xmlhttpRequest({
                    method: "GET",
                    url: url,
                    headers: currentHeaders,
                    timeout: httpTimeout,
                    responseType: "arraybuffer",
                    onload: response => {
                        if (206 === response.status || 200 === response.status) if (response.response instanceof ArrayBuffer) {
                            downloadedChunks[i] = response.response;
                            clog.log(`成功下载第 ${i + 1}/${numChunks} 块 (${rangeHeader})`);
                            resolve();
                        } else reject(new Error(`第 ${i + 1} 块响应不是 ArrayBuffer。`)); else reject(new Error(`第 ${i + 1} 块请求失败，状态码: ${response.status}`));
                    },
                    onerror: error => reject(new Error(`第 ${i + 1} 块网络错误: ${error.error}`)),
                    ontimeout: () => reject(new Error(`第 ${i + 1} 块超时。`))
                });
            }))), httpRetryCount);
            chunkPromises.push(chunkPromise);
        }
        try {
            await Promise.all(chunkPromises);
            clog.log("所有分块下载完成，开始合并...");
        } catch (e) {
            clog.error("分块下载过程中发生错误:", e.message);
            throw e;
        }
        const finalBlob = new Blob(downloadedChunks);
        finalBlob.size !== fileSize && clog.warn(`警告：合并后的 Blob 大小 (${finalBlob.size}) 与预期文件大小 (${fileSize}) 不匹配！`);
        return await finalBlob.text();
    }
    async gmRequest(method, url, data = {}, params = {}, headers = {}, noRedirect = !1) {
        if (params && Object.keys(params).length) {
            const queryString = new URLSearchParams(params).toString();
            url += (url.includes("?") ? "&" : "?") + queryString;
        }
        const httpTimeout = await storageManager.getSetting("httpTimeout", 5e3), httpRetryCount = await storageManager.getSetting("httpRetryCount", 3);
        data || (data = void 0);
        return await utils.retry((() => new Promise(((resolve, reject) => {
            GM_xmlhttpRequest({
                method: method,
                url: url,
                headers: headers,
                timeout: httpTimeout,
                data: data,
                onload: response => {
                    try {
                        noRedirect && response.finalUrl !== url && reject("请求被重定向了,URL是:" + response.finalUrl);
                        if (response.status >= 200 && response.status < 300) if (response.responseText) try {
                            resolve(JSON.parse(response.responseText));
                        } catch (e) {
                            resolve(response.responseText);
                        } else resolve(response.responseText || response); else {
                            clog.error("请求失败,状态码:", response.status, url);
                            if (response.responseText) try {
                                const errorData = JSON.parse(response.responseText);
                                reject(errorData);
                            } catch {
                                reject(new Error(response.responseText || `请求发生错误 ${response.status}`));
                            } else reject(new Error(`请求发生错误 ${response.status}`));
                        }
                    } catch (e) {
                        reject(e);
                    }
                },
                onerror: error => {
                    clog.error("网络错误:", url);
                    reject(new Error(error.error || "网络错误"));
                },
                ontimeout: () => {
                    reject(new Error("请求超时: " + url));
                }
            });
        }))), httpRetryCount);
    }
};

unsafeWindow.storageManager = window.storageManager = new StorageManager;

const senderChannel = new BroadcastChannel("jhs-channel");

window.refresh = function() {
    senderChannel.postMessage({
        type: "refresh"
    });
};

window.clean_cacheBlacklistCarList = function() {
    storageManager.cacheBlacklistCarList && (storageManager.cacheBlacklistCarList = null);
    senderChannel.postMessage({
        type: "clean_cacheBlacklistCarList"
    });
};

window.clean_cacheSettingObj = function() {
    storageManager.cacheSettingObj && (storageManager.cacheSettingObj = null);
    senderChannel.postMessage({
        type: "clean_cacheSettingObj"
    });
};

window.clean_cacheFavoriteActressList = function() {
    storageManager.cacheFavoriteActressList && (storageManager.cacheFavoriteActressList = null);
    senderChannel.postMessage({
        type: "clean_cacheFavoriteActressList"
    });
};

window.clean_cacheCarList = function() {
    storageManager.cacheCarList && (storageManager.cacheCarList = null);
    senderChannel.postMessage({
        type: "clean_cacheCarList"
    });
};

new BroadcastChannel("jhs-channel").addEventListener("message", (async event => {
    let dataType = event.data.type;
    if ("refresh" === dataType) {
        const listPagePlugin = window.pluginManager.getBean("ListPagePlugin");
        await listPagePlugin.doFilter();
        const historyPlugin = window.pluginManager.getBean("HistoryPlugin");
        historyPlugin.tableObj && historyPlugin.tableObj.setData();
        const newVideoPlugin = window.pluginManager.getBean("NewVideoPlugin");
        if (newVideoPlugin) {
            newVideoPlugin.showNewVideoCount().then();
            newVideoPlugin.loadData();
        }
    } else "clean_cacheBlacklistCarList" === dataType ? storageManager.cacheBlacklistCarList && (storageManager.cacheBlacklistCarList = null) : "clean_cacheSettingObj" === dataType ? storageManager.cacheSettingObj && (storageManager.cacheSettingObj = null) : "clean_cacheFavoriteActressList" === dataType ? storageManager.cacheFavoriteActressList && (storageManager.cacheFavoriteActressList = null) : "clean_cacheCarList" === dataType && storageManager.cacheCarList && (storageManager.cacheCarList = null);
}));

!function() {
    document.head.insertAdjacentHTML("beforeend", '\n        <style>\n            .loading-container {\n                position: fixed;\n                top: 0;\n                left: 0;\n                width: 100%;\n                height: 100%;\n                display: flex;\n                flex-direction: column; /* 垂直排列 */\n                justify-content: center;\n                align-items: center;\n                background-color: rgba(0, 0, 0, 0.1);\n                z-index: 99999999;\n            }\n    \n            .loading-animation {\n                position: relative;\n                width: 60px;\n                height: 12px;\n                background: linear-gradient(90deg, #4facfe 0%, #00f2fe 100%);\n                border-radius: 6px;\n                animation: loading-animate 1.8s ease-in-out infinite;\n                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);\n                margin-bottom: 30px; /* 和按钮之间留出间距 */\n            }\n    \n            .loading-animation:before,\n            .loading-animation:after {\n                position: absolute;\n                display: block;\n                content: "";\n                animation: loading-animate 1.8s ease-in-out infinite;\n                height: 12px;\n                border-radius: 6px;\n                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);\n            }\n    \n            .loading-animation:before {\n                top: -20px;\n                left: 10px;\n                width: 40px;\n                background: linear-gradient(90deg, #ff758c 0%, #ff7eb3 100%);\n            }\n    \n            .loading-animation:after {\n                bottom: -20px;\n                width: 35px;\n                background: linear-gradient(90deg, #ff9a9e 0%, #fad0c4 100%);\n            }\n            \n            /* 新增按钮样式 */\n            .loading-close-btn {\n                padding: 8px 15px;\n                border: none;\n                border-radius: 4px;\n                background-color: #f44336; /* 红色背景 */\n                color: white;\n                cursor: pointer;\n                font-size: 14px;\n                opacity: 0; /* 默认隐藏 */\n                transition: opacity 0.3s ease; /* 渐变效果 */\n            }\n\n            .loading-close-btn.visible {\n                opacity: 1; /* 3秒后显示 */\n            }\n    \n            @keyframes loading-animate {\n                0% {\n                    transform: translateX(40px);\n                }\n                50% {\n                    transform: translateX(-30px);\n                }\n                100% {\n                    transform: translateX(40px);\n                }\n            }\n        </style>\n    ');
    unsafeWindow.loading = window.loading = function() {
        const container = document.createElement("div");
        container.className = "loading-container";
        const animation = document.createElement("div");
        animation.className = "loading-animation";
        const closeBtn = document.createElement("button");
        closeBtn.className = "loading-close-btn";
        closeBtn.textContent = "关闭";
        closeBtn.addEventListener("click", (() => {
            close();
        }));
        setTimeout((() => {
            closeBtn.classList.add("visible");
        }), 3e3);
        container.appendChild(animation);
        container.appendChild(closeBtn);
        document.body.appendChild(container);
        const close = () => {
            container && container.parentNode && container.parentNode.removeChild(container);
        };
        return {
            close: close
        };
    };
}();

!function() {
    const showMessage = (msg, type, gravityOrOptions, positionOrOptions, options) => {
        let finalOptions;
        if ("object" == typeof gravityOrOptions) finalOptions = gravityOrOptions; else {
            finalOptions = "object" == typeof positionOrOptions ? positionOrOptions : options || {};
            finalOptions.gravity = gravityOrOptions || "top";
            finalOptions.position = "string" == typeof positionOrOptions ? positionOrOptions : "center";
        }
        finalOptions.gravity && "center" !== finalOptions.gravity || (finalOptions.offset = {
            y: "calc(50vh - 150px)"
        });
        const colors_infoStart = "#60A5FA", colors_infoEnd = "#93C5FD", colors_successStart = "#10B981", colors_successEnd = "#6EE7B7", colors_errorStart = "#EF4444", colors_errorEnd = "#FCA5A5", commonStyles = {
            borderRadius: "12px",
            color: "white",
            padding: "12px 16px",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
            minWidth: "150px",
            textAlign: "center",
            zIndex: 999999999
        }, defaultConfig = {
            text: msg,
            duration: 1e3,
            close: !1,
            gravity: "top",
            position: "center",
            style: {
                info: {
                    ...commonStyles,
                    background: `linear-gradient(to right, ${colors_infoStart}, ${colors_infoEnd})`
                },
                success: {
                    ...commonStyles,
                    background: `linear-gradient(to right, ${colors_successStart}, ${colors_successEnd})`
                },
                error: {
                    ...commonStyles,
                    background: `linear-gradient(to right, ${colors_errorStart}, ${colors_errorEnd})`
                }
            }[type],
            stopOnFocus: !0,
            oldestFirst: !1,
            ...finalOptions
        };
        -1 === defaultConfig.duration && (defaultConfig.close = !0);
        const toast = Toastify(defaultConfig);
        toast.showToast();
        toast.closeShow = () => {
            toast.toastElement.remove();
        };
        return toast;
    };
    unsafeWindow.show = window.show = {
        ok: (msg, gravityOrOptions = "center", positionOrOptions, options) => showMessage(msg, "success", gravityOrOptions, positionOrOptions, options),
        error: (msg, gravityOrOptions = "center", positionOrOptions, options) => showMessage(msg, "error", gravityOrOptions, positionOrOptions, options),
        info: (msg, gravityOrOptions = "center", positionOrOptions, options) => showMessage(msg, "info", gravityOrOptions, positionOrOptions, options)
    };
}();

!function() {
    document.head.insertAdjacentHTML("beforeend", "\n        <style>\n            .viewer-canvas {\n                overflow: auto !important;\n            }\n            \n            .viewer-close {\n                background: rgba(255,0,0,0.6) !important;\n            }\n            .viewer-close:hover {\n                background: rgba(255,0,0,0.8) !important;\n            }\n        </style>\n    ");
    function smartToggleBodyScroll2(waitTime = 10) {
        setTimeout((() => {
            const openLayerCount = document.querySelectorAll(".layui-layer-shade").length;
            document.documentElement.style.overflow = openLayerCount > 0 ? "hidden" : "";
        }), waitTime);
    }
    window.showImageViewer = function(imgUrlOrContainer, altText = "") {
        let $container = null, isTempContainer = !1;
        if ("string" == typeof imgUrlOrContainer || imgUrlOrContainer instanceof String) {
            $container = $('<div class="temporary-container" style="display:none;">').append(`<img src="${imgUrlOrContainer}" alt="${altText}">`).appendTo("body");
            isTempContainer = !0;
        } else $container = $(imgUrlOrContainer);
        const options = {
            zIndex: 999999990,
            navbar: !1,
            zoomOnWheel: !1,
            zoomRatio: .1,
            toggleOnDblclick: !1,
            toolbar: {
                zoomIn: 1,
                zoomOut: 1,
                reset: 1,
                rotateLeft: 0,
                rotateRight: 0,
                flipHorizontal: 0,
                flipVertical: 0
            },
            title: !1,
            keyboard: !1,
            viewed() {
                viewerInstance.zoomTo(1.4);
                let left = (viewerInstance.viewerData.width - viewerInstance.imageData.width) / 2;
                viewerInstance.moveTo(left, 0);
            },
            shown() {
                isTempContainer && $container.remove();
                document.documentElement.style.overflow = "hidden";
                document.body.style.overflow = "hidden";
                viewerInstance.handleKeydown = function(e) {
                    if ("Escape" === e.key || " " === e.key) {
                        e.preventDefault();
                        e.stopPropagation();
                        viewerInstance.destroy();
                        document.removeEventListener("keydown", viewerInstance.handleKeydown);
                        document.documentElement.style.overflow = "";
                        document.body.style.overflow = "";
                        smartToggleBodyScroll2();
                    }
                };
                document.addEventListener("keydown", viewerInstance.handleKeydown);
            },
            hidden() {
                viewerInstance && viewerInstance.handleKeydown && document.removeEventListener("keydown", viewerInstance.handleKeydown);
                viewerInstance.destroy();
                document.documentElement.style.overflow = "";
                document.body.style.overflow = "";
                smartToggleBodyScroll2();
            }
        }, viewerInstance = new Viewer($container[0], options);
        viewerInstance.show();
    };
}();

window.ImageHoverPreview = class {
    constructor(options = {}) {
        this.config = {
            selector: ".hover-preview",
            dataAttribute: "data-full",
            maxWidth: 1e3,
            maxHeight: 1e3,
            offsetX: 20,
            offsetY: 20,
            zIndex: 9999999999,
            transition: .2,
            autoAdjustPosition: !0,
            ...options
        };
        this.preview = null;
        this.currentTarget = null;
        this.timer = null;
        this.imgElement = null;
        this.boundElements = new WeakSet;
        this.init();
    }
    init() {
        this.injectStyles();
        this.createPreviewElement();
        this.bindEvents();
    }
    injectStyles() {
        const css = `\n                <style>\n                    .image-hover-preview {\n                        position: fixed;\n                        display: none;\n                        z-index: ${this.config.zIndex};\n                        border-radius: 4px;\n                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);\n                        overflow: hidden;\n                        pointer-events: none;\n                        opacity: 0;\n                        transition: opacity ${this.config.transition}s ease;\n                        background-color: #fff;\n                    }\n                    \n                    .image-hover-preview.active {\n                        opacity: 1;\n                    }\n                    \n                    .image-hover-preview img {\n                        max-width: ${this.config.maxWidth + "px"};\n                        max-height: ${this.config.maxHeight + "px"};\n                        display: block;\n                        object-fit: contain;\n                    }\n                    \n                    .image-hover-preview::after {\n                        content: '';\n                        position: absolute;\n                        top: 0;\n                        left: 0;\n                        right: 0;\n                        bottom: 0;\n                        background: rgba(0, 0, 0, 0.03);\n                        pointer-events: none;\n                    }\n                    \n                    .image-hover-preview.loading::before {\n                        content: '加载中...';\n                        position: absolute;\n                        top: 50%;\n                        left: 50%;\n                        transform: translate(-50%, -50%);\n                        color: #666;\n                        font-size: 14px;\n                    }\n                </style>\n            `;
        document.head.insertAdjacentHTML("beforeend", css);
    }
    createPreviewElement() {
        this.preview = document.createElement("div");
        this.preview.className = "image-hover-preview";
        document.body.appendChild(this.preview);
    }
    bindEvents() {
        document.querySelectorAll(this.config.selector).forEach((el => {
            if (!this.boundElements.has(el)) {
                el.addEventListener("mouseenter", (e => this.handleMouseEnter(e)));
                el.addEventListener("mouseleave", (e => this.handleMouseLeave(e)));
                el.addEventListener("mousemove", (e => this.handleMouseMove(e)));
                this.boundElements.add(el);
            }
        }));
    }
    handleMouseEnter(e) {
        clearTimeout(this.timer);
        this.currentTarget = e.currentTarget;
        const imgUrl = this.currentTarget.getAttribute(this.config.dataAttribute) || this.currentTarget.src;
        if (!imgUrl) return;
        this.preview.innerHTML = "";
        this.preview.classList.add("loading");
        this.preview.style.display = "block";
        this.preview.classList.remove("active");
        const img = new Image;
        img.onload = () => {
            this.preview.classList.remove("loading");
            this.preview.innerHTML = `<img src="${imgUrl}" alt="预览图">`;
            this.imgElement = this.preview.querySelector("img");
            const {width: width, height: height} = this.calculateImageSize(img);
            this.preview.style.width = `${width}px`;
            this.preview.style.height = `${height}px`;
            this.preview.offsetHeight;
            this.preview.classList.add("active");
            this.handleMouseMove(e);
        };
        img.onerror = () => {
            this.preview.classList.remove("loading");
            this.preview.innerHTML = '<div style="padding:10px;color:#f00;">图片加载失败</div>';
        };
        img.src = imgUrl;
    }
    calculateImageSize(img) {
        let width = img.naturalWidth, height = img.naturalHeight;
        if (width > this.config.maxWidth || height > this.config.maxHeight) {
            const ratio = Math.min(this.config.maxWidth / width, this.config.maxHeight / height);
            width *= ratio;
            height *= ratio;
        }
        return {
            width: width,
            height: height
        };
    }
    handleMouseMove(e) {
        if (!this.currentTarget || !this.preview.classList.contains("active")) return;
        let {offsetX: offsetX, offsetY: offsetY} = this.config, left = e.clientX + offsetX, top = e.clientY + offsetY;
        if (this.config.autoAdjustPosition) {
            const previewWidth = this.preview.offsetWidth, previewHeight = this.preview.offsetHeight;
            left + previewWidth > window.innerWidth && (left = e.clientX - previewWidth - offsetX);
            top + previewHeight > window.innerHeight && (top = e.clientY - previewHeight - offsetY);
            left = Math.max(0, left);
            top = Math.max(0, top);
        }
        this.preview.style.left = `${left}px`;
        this.preview.style.top = `${top}px`;
    }
    handleMouseLeave() {
        this.preview.classList.remove("active");
        this.preview.style.display = "none";
        this.currentTarget = null;
        this.imgElement = null;
    }
    destroy() {
        document.querySelectorAll(this.config.selector).forEach((el => {
            if (this.boundElements.has(el)) {
                el.removeEventListener("mouseenter", this.handleMouseEnter);
                el.removeEventListener("mouseleave", this.handleMouseLeave);
                el.removeEventListener("mousemove", this.handleMouseMove);
                this.boundElements.delete(el);
            }
        }));
        this.preview && this.preview.parentNode && this.preview.parentNode.removeChild(this.preview);
    }
};

!async function() {
    document.head.insertAdjacentHTML("beforeend", "\n        <style>\n            .console-logger-container {\n                position: fixed;\n                bottom: 0;\n                right: 0;\n                z-index: 99999999;\n                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;\n                display: flex;\n                flex-direction: column; \n                align-items: flex-end;\n                width: fit-content;\n            }\n\n            .console-logger-toggle {\n                width: 40px;\n                height: 30px;\n                background: #2c3e50;\n                border-radius: 120px 10px 0 0;\n                display: flex;\n                align-items: center;\n                justify-content: center;\n                cursor: pointer;\n                box-shadow: -2px 0 5px rgba(0, 0, 0, 0.1);\n                transition: all 0.3s ease;\n                color: white;\n                font-size: 16px;\n            }\n\n            .console-logger-toggle:hover {\n                background: #34495e;\n            }\n\n            .console-logger-toggle::after {\n                content: '▼';\n                transition: transform 0.3s ease;\n            }\n\n            .console-logger-toggle.collapsed::after {\n                content: '▲';\n            }\n\n            .console-logger-window {\n                width: 400px;\n                height: 400px;\n                background: white;\n                border-radius: 10px 0 10px 10px;\n                box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);\n                display: flex;\n                flex-direction: column;\n                overflow: hidden;\n                transform: translateY(0);\n                opacity: 1;\n                /* 简化过渡属性 */\n                transition: width 0.3s ease, height 0.3s ease, opacity 0.3s ease, transform 0.3s ease;\n            }\n\n            .console-logger-window.maximized {\n                width: 600px !important;\n                height: 85vh !important;\n                border-radius: 10px 0 0 10px; /* 调整圆角以匹配右下角 */\n            }\n\n            .console-logger-window.collapsed {\n                height: 0 !important;\n                min-height: 0 !important; \n                opacity: 0;\n            }\n\n            .console-logger-header {\n                background: #2c3e50;\n                color: white;\n                padding: 12px 15px;\n                display: flex;\n                justify-content: space-between;\n                align-items: center;\n                flex-shrink: 0;\n            }\n\n            .console-logger-title {\n                font-weight: 600;\n                font-size: 16px;\n            }\n\n            .console-logger-controls {\n                display: flex;\n                gap: 10px;\n            }\n\n            .console-logger-controls button {\n                background: transparent;\n                border: 1px solid rgba(255, 255, 255, 0.3);\n                padding: 5px 10px;\n                font-size: 12px;\n                color: white;\n                border-radius: 4px;\n                cursor: pointer;\n                transition: background 0.3s;\n            }\n\n            .console-logger-controls button:hover {\n                background: rgba(255, 255, 255, 0.1);\n            }\n\n            /* 新增的按钮样式 */\n            .console-logger-maximize-toggle {\n                line-height: 1;\n                font-size: 14px !important; /* 使箭头看起来更大 */\n                padding: 5px 8px !important;\n            }\n            .console-logger-maximize-toggle::before {\n                content: '⇱'; /* Unicode symbol for maximized */\n            }\n            .console-logger-maximize-toggle.active::before {\n                content: '⇲'; /* Unicode symbol for minimized */\n            }\n\n\n            .console-logger-filters {\n                display: flex;\n                align-items: center;\n                gap: 5px;\n                padding: 10px;\n                background: #f8f9fa;\n                border-bottom: 1px solid #e9ecef;\n                flex-shrink: 0;\n                overflow-x: hidden; \n            }\n\n            /* 新增: 过滤器按钮组的容器，负责滚动 */\n            .console-logger-filter-group {\n                display: flex;\n                gap: 5px;\n                overflow-x: auto; /* 允许过滤器按钮滚动 */\n                flex-grow: 1; /* 占据剩余空间 */\n                padding-right: 10px; /* 避免滚动条影响按钮 */\n            }\n\n            .console-logger-filter {\n                padding: 5px 10px;\n                font-size: 12px;\n                border-radius: 15px;\n                background: #ecf0f1;\n                color: #7f8c8d;\n                border: 1px solid #ddd;\n                cursor: pointer;\n                transition: all 0.3s;\n                white-space: nowrap;\n                flex-shrink: 0; /* 确保不被压缩 */\n            }\n\n            .console-logger-filter.active {\n                background: #3498db;\n                color: white;\n                border-color: #3498db;\n            }\n\n            /* 新增: 滚动到底部按钮的样式 (位于 filtersContainer 内部右侧) */\n            .console-logger-scroll-to-bottom {\n                background: #3498db;\n                border: none;\n                padding: 5px 10px;\n                font-size: 12px;\n                color: white;\n                border-radius: 4px;\n                cursor: pointer;\n                transition: background 0.3s;\n                line-height: 1;\n                height: fit-content;\n                white-space: nowrap;\n                margin-left: auto; /* 将按钮推到最右侧 */\n                flex-shrink: 0; /* 确保不被压缩 */\n            }\n\n            .console-logger-scroll-to-bottom:hover {\n                background: #2980b9;\n            }\n\n\n            .console-logger-content {\n                flex: 1;\n                overflow-y: auto;\n                padding: 10px;\n                background: #ffffff;\n                word-wrap: break-word;\n                text-align: left;\n            }\n\n            .console-logger-entry {\n                padding: 8px 10px;\n                margin-bottom: 3px;\n                border-radius: 4px;\n                font-size: 12px;\n                line-height: 1.4;\n                /*animation: consoleFadeIn 0.3s ease;*/\n                border-left: 3px solid transparent;\n            }\n\n            @keyframes consoleFadeIn {\n                from { opacity: 0; transform: translateY(5px); }\n                to { opacity: 1; transform: translateY(0); }\n            }\n\n            .console-logger-timestamp {\n                color: #7f8c8d;\n                font-size: 11px;\n                margin-right: 2px;\n            }\n\n            @media (max-width: 768px) {\n                .console-logger-container {\n                    right: 10px;\n                    bottom: 10px;\n                }\n\n                .console-logger-window {\n                    width: calc(100vw - 20px);\n                    height: 300px;\n                }\n            }\n            \n            .console-logger-message[data-type=\"json\"] {\n                white-space: pre-wrap; \n            }\n        </style>\n    ");
    const groupTypes = {
        base: {
            label: "信息",
            background: "#e8f4fd",
            borderLeftColor: "#3498db"
        },
        warn: {
            label: "警告",
            background: "#fef9e7",
            borderLeftColor: "#f39c12"
        },
        error: {
            label: "错误",
            background: "#fdedec",
            borderLeftColor: "#e74c3c"
        },
        debug: {
            label: "调试",
            background: "#f4f6f6",
            borderLeftColor: "#95a5a6"
        }
    }, filterMap = {
        base: [ "base", "warn", "error" ],
        warn: [ "warn" ],
        error: [ "error" ],
        debug: [ "base", "warn", "error", "debug" ]
    }, maxEntries = await storageManager.getSetting("clogMsgCount", 2e3);
    class CLog {
        constructor() {
            const storedFilter = localStorage.getItem("jhs_clog_filter");
            this.currentFilter = storedFilter && groupTypes[storedFilter] ? storedFilter : "base";
            this.logs = [];
            this.isInitialized = !1;
            this.userScrolledUp = !1;
        }
        tryInitialize() {
            if ("loading" === document.readyState) return !1;
            if (this.isInitialized) return !0;
            this.init();
            this.isInitialized = !0;
            return !0;
        }
        init() {
            this.createContainer();
            this.bindEvents();
            this.checkInitialMaximizeState();
            this.checkInitialCollapseState();
        }
        createContainer() {
            this.container = document.createElement("div");
            this.container.className = "console-logger-container";
            this.container.style.display = "none";
            this.toggleBtn = document.createElement("div");
            this.toggleBtn.className = "console-logger-toggle collapsed";
            this.container.appendChild(this.toggleBtn);
            this.window = document.createElement("div");
            this.window.className = "console-logger-window collapsed";
            const header = document.createElement("div");
            header.className = "console-logger-header";
            const title = document.createElement("div");
            title.className = "console-logger-title";
            title.textContent = "JHS V3.3.6.031";
            const controls = document.createElement("div");
            controls.className = "console-logger-controls";
            this.maximizeBtn = document.createElement("button");
            this.maximizeBtn.textContent = "";
            this.maximizeBtn.classList.add("console-logger-maximize-toggle");
            controls.appendChild(this.maximizeBtn);
            const clearBtn = document.createElement("button");
            clearBtn.textContent = "清空";
            clearBtn.addEventListener("click", (() => this.clear()));
            controls.appendChild(clearBtn);
            header.appendChild(title);
            header.appendChild(controls);
            this.filtersContainer = document.createElement("div");
            this.filtersContainer.className = "console-logger-filters";
            this.filterButtonGroup = document.createElement("div");
            this.filterButtonGroup.className = "console-logger-filter-group";
            this.filtersContainer.appendChild(this.filterButtonGroup);
            this.scrollToBottomBtn = document.createElement("button");
            this.scrollToBottomBtn.className = "console-logger-scroll-to-bottom";
            this.scrollToBottomBtn.textContent = "到底部";
            this.filtersContainer.appendChild(this.scrollToBottomBtn);
            this.content = document.createElement("div");
            this.content.className = "console-logger-content jhs-scrollbar";
            this.window.appendChild(header);
            this.window.appendChild(this.filtersContainer);
            this.window.appendChild(this.content);
            this.container.appendChild(this.window);
            document.body.appendChild(this.container);
            Object.keys(groupTypes).forEach((type => {
                const filterBtn = document.createElement("div");
                filterBtn.className = "console-logger-filter";
                type === this.currentFilter && filterBtn.classList.add("active");
                filterBtn.textContent = groupTypes[type].label;
                filterBtn.dataset.type = type;
                filterBtn.addEventListener("click", (() => this.setFilter(type)));
                this.filterButtonGroup.appendChild(filterBtn);
            }));
        }
        bindEvents() {
            this.toggleBtn.addEventListener("click", (() => {
                this.toggleExpandCollapsed();
            }));
            this.maximizeBtn.addEventListener("click", (() => this.toggleMaximize()));
            this.scrollToBottomBtn.addEventListener("click", (() => {
                this.content.scrollTop = this.content.scrollHeight;
                this.userScrolledUp = !1;
            }));
            this.content.addEventListener("scroll", (() => {
                const isAtBottom = this.content.scrollHeight - this.content.clientHeight <= this.content.scrollTop + 5;
                this.userScrolledUp = !isAtBottom;
            }));
            this.content.addEventListener("wheel", (e => {
                const isAtTop = 0 === this.content.scrollTop, isAtBottom = this.content.scrollHeight - this.content.clientHeight <= this.content.scrollTop + 1;
                if (isAtTop && e.deltaY < 0 || isAtBottom && e.deltaY > 0) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }), {
                passive: !1
            });
        }
        toggleExpandCollapsed() {
            const isCollapsed = this.window.classList.toggle("collapsed");
            this.toggleBtn.classList.toggle("collapsed");
            if (isCollapsed) localStorage.setItem("jhs_clog_expand", "no"); else {
                localStorage.setItem("jhs_clog_expand", "yes");
                this.reRenderAllLogs();
            }
        }
        checkInitialCollapseState() {
            const expandStatus = localStorage.getItem("jhs_clog_expand");
            if (expandStatus && "no" !== expandStatus) {
                this.window.classList.toggle("collapsed");
                this.toggleBtn.classList.toggle("collapsed");
                setTimeout((() => {
                    this.content.scrollTop = this.content.scrollHeight;
                }), 0);
            } else {
                this.window.classList.add("collapsed");
                this.toggleBtn.classList.add("collapsed");
            }
        }
        checkInitialMaximizeState() {
            if ("maximized" === localStorage.getItem("jhs_clog_maximize")) {
                this.window.classList.add("maximized");
                this.maximizeBtn.classList.add("active");
            }
        }
        toggleMaximize() {
            const isMaximized = this.window.classList.toggle("maximized");
            this.maximizeBtn.classList.toggle("active", isMaximized);
            isMaximized ? localStorage.setItem("jhs_clog_maximize", "maximized") : localStorage.setItem("jhs_clog_maximize", "minimized");
            this.window.classList.contains("collapsed") || (this.content.scrollTop = this.content.scrollHeight);
        }
        addLog(primaryContent, type = "base", ...optionalParams) {
            const initialized = this.tryInitialize();
            let logType, extraParams = [];
            if (groupTypes[type]) {
                logType = type;
                extraParams = optionalParams;
            } else {
                logType = "base";
                extraParams = [ type, ...optionalParams ];
            }
            logType = groupTypes[logType] ? logType : "base";
            const allContents = [ primaryContent, ...extraParams ];
            let messageType = "msg";
            const processedParts = [];
            allContents.forEach((content => {
                if ("[object Error]" === Object.prototype.toString.call(content)) processedParts.push(String(content)); else if ("object" == typeof content && null !== content) try {
                    processedParts.push("<br/>" + JSON.stringify(content, null, 2));
                    messageType = "json";
                } catch (e) {
                    processedParts.push(String(content));
                    messageType = "msg";
                } else processedParts.push(String(content));
            }));
            let formattedMessage = processedParts.join("  ");
            formattedMessage = formattedMessage.replace(/(?:(?:https?|ftp):\/\/|www\.|(?:\/\/))[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|]/gi, (url => {
                const isFullProtocol = url.startsWith("http") || url.startsWith("ftp"), isProtocolRelative = url.startsWith("//"), isWww = url.startsWith("www.");
                let fullUrl = url;
                isProtocolRelative ? fullUrl = `http:${url}` : !isFullProtocol && isWww && (fullUrl = `http://${url}`);
                return `<a href="${fullUrl}" target="_blank">${url}</a>`;
            }));
            const logEntry = {
                message: formattedMessage,
                messageType: messageType,
                type: logType,
                timestamp: new Date,
                id: Date.now() + Math.random()
            };
            this.logs.push(logEntry);
            if (this.logs.length > maxEntries) {
                const firstLog = this.logs[0];
                if (initialized) {
                    const elementToRemove = this.content.querySelector(`.console-logger-entry[data-id="${firstLog.id}"]`);
                    if (elementToRemove) {
                        this.logs.shift();
                        this.content.removeChild(elementToRemove);
                    }
                }
            }
            initialized && this.renderLog(logEntry);
        }
        log(...message) {
            const [mainMessage, ...optionalParams] = message;
            setTimeout((() => {
                this.addLog(mainMessage, "base", ...optionalParams);
            }), 0);
        }
        error(...message) {
            const [mainMessage, ...optionalParams] = message;
            console.error(...message);
            setTimeout((() => {
                this.addLog(mainMessage, "error", ...optionalParams);
            }), 0);
        }
        warn(...message) {
            const [mainMessage, ...optionalParams] = message;
            setTimeout((() => {
                this.addLog(mainMessage, "warn", ...optionalParams);
            }), 0);
        }
        debug(...message) {
            const [mainMessage, ...optionalParams] = message;
            setTimeout((() => {
                this.addLog(mainMessage, "debug", ...optionalParams);
            }), 0);
        }
        renderLog(logEntry) {
            if ("none" === this.container.style.display) return;
            if (this.window.classList.contains("collapsed")) return;
            if (!(filterMap[this.currentFilter] || []).includes(logEntry.type)) return;
            const entryEl = this._createLogElement(logEntry);
            this.content.appendChild(entryEl);
            this.window.classList.contains("collapsed") || this.userScrolledUp || (this.content.scrollTop = this.content.scrollHeight);
        }
        reRenderAllLogs() {
            "none" !== this.container.style.display && (this.window.classList.contains("collapsed") || setTimeout((() => {
                this.content.innerHTML = "";
                if (0 === this.logs.length) return;
                const allowedTypes = filterMap[this.currentFilter] || [], fragment = document.createDocumentFragment();
                this.logs.forEach((logEntry => {
                    if (allowedTypes.includes(logEntry.type)) {
                        const entryEl = this._createLogElement(logEntry);
                        fragment.appendChild(entryEl);
                    }
                }));
                this.content.appendChild(fragment);
                this.content.scrollTop = this.content.scrollHeight;
            }), 0));
        }
        _createLogElement(logEntry) {
            const entryEl = document.createElement("div");
            entryEl.className = "console-logger-entry";
            entryEl.dataset.type = logEntry.type;
            entryEl.dataset.id = logEntry.id;
            const config = groupTypes[logEntry.type] || groupTypes.base;
            entryEl.style.borderLeft = "3px solid " + config.borderLeftColor;
            entryEl.style.background = config.background;
            const timeStr = (logEntry.timestamp instanceof Date ? logEntry.timestamp : new Date(logEntry.timestamp)).toTimeString().split(" ")[0];
            entryEl.innerHTML = `\n                <span class="console-logger-timestamp">[${timeStr}]</span>\n                <span class="console-logger-message" data-type="${logEntry.messageType}">${logEntry.message}</span>\n            `;
            return entryEl;
        }
        setFilter(type) {
            if (this.currentFilter === type) return;
            this.currentFilter = type;
            localStorage.setItem("jhs_clog_filter", type);
            this.filterButtonGroup.querySelectorAll(".console-logger-filter").forEach((btn => {
                btn.dataset.type === type ? btn.classList.add("active") : btn.classList.remove("active");
            }));
            this.reRenderAllLogs();
        }
        clear() {
            this.logs = [];
            this.content.innerHTML = "";
        }
        show() {
            if (this.isInitialized && this.container) {
                this.container.style.display = "";
                this.reRenderAllLogs();
            } else if (this.tryInitialize() && this.container) {
                this.container.style.display = "";
                this.reRenderAllLogs();
            }
        }
        hide() {
            this.isInitialized && this.container && (this.container.style.display = "none");
        }
        lowZIndex() {
            this.isInitialized && this.container && (this.container.style.zIndex = "12345678");
        }
        highZIndex() {
            this.isInitialized && this.container && (this.container.style.zIndex = "999999999");
        }
    }
    if (isJavBus || isJavDb) {
        try {
            unsafeWindow.parent.clog && "function" == typeof unsafeWindow.parent.clog.log ? window.clog = unsafeWindow.clog = unsafeWindow.parent.clog : window.clog = unsafeWindow.clog = new CLog;
        } catch (e) {
            console.error("创建日志控制台出现异常", e);
            window.clog = unsafeWindow.clog = new CLog;
        }
        !function() {
            const clog2 = window.clog || console;
            window.addEventListener("error", (function(errorEvent) {
                const filename = errorEvent.filename, message = errorEvent.message;
                filename.includes("javdb") || filename.includes("javbus") || clog2.error(`[全局 Error 异常捕获] ${message} 来源: ${filename}`);
            }));
            window.addEventListener("unhandledrejection", (function(event) {
                const reason = event.reason, message = (null == reason ? void 0 : reason.message) ?? "";
                if (message.includes("play()")) return;
                if (message.includes("The element has no supported sources")) {
                    show.error("播放失败, 请检查是否已对节点分流?");
                    clog2.error("播放失败, 请检查是否已对节点分流?");
                    return;
                }
                if (message.includes("<span>1005</span>") && message.includes("fc2ppvdb")) return;
                const errorMessage = `[全局 Promise 异常捕获] ${reason.message || reason}`;
                clog2.error(errorMessage, reason);
                event.preventDefault();
            }));
        }();
        document.addEventListener("mousedown", (event => {
            const clog2 = window.clog;
            if (!clog2.isInitialized || !clog2.container) return;
            const target = event.target, whitelistSelector = [ ".console-logger-container", ".layui-layer-shade", ".loading-container" ].join(",");
            target.closest(whitelistSelector) ? clog2.highZIndex() : clog2.lowZIndex();
        }));
    }
}();

!function() {
    document.head.insertAdjacentHTML("beforeend", "\n        <style>\n            .js-tooltip {\n                /* 通用样式 */\n                position: fixed;\n                padding: 8px 12px; \n                border-radius: 6px; \n                white-space: normal;\n                max-width: 600px; \n                \n                pointer-events: none;\n                font-size: 14px;\n                line-height: 1.5;\n                z-index: 9999999999;\n                \n                background: #F0FDF4; \n                color: #166534;      \n                border: none; \n                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3); \n                \n                display: none; \n            }\n            .js-tooltip.is-active {\n                display: block !important;\n            }\n\n        </style>\n    ");
    function positionTooltip(target, content, preferredPosition) {
        const el = function(content) {
            const el = document.createElement("div");
            el.classList.add("js-tooltip");
            const contentEl = document.createElement("div");
            contentEl.innerHTML = content;
            el.appendChild(contentEl);
            document.body.appendChild(el);
            return el;
        }(content);
        el.style.display = "block";
        const targetRect = target.getBoundingClientRect(), tooltipRect = el.getBoundingClientRect();
        el.style.display = "none";
        const viewportWidth = window.innerWidth, viewportHeight = window.innerHeight;
        let finalLeft, finalTop, finalPosition = preferredPosition;
        const fitsVertical = y => y >= 8 && y + tooltipRect.height <= viewportHeight - 8, fitsHorizontal = x => x >= 8 && x + tooltipRect.width <= viewportWidth - 8, centerHorizontal = targetRect.left + targetRect.width / 2 - tooltipRect.width / 2, centerVertical = targetRect.top + targetRect.height / 2 - tooltipRect.height / 2;
        switch (preferredPosition) {
          case "top":
            finalTop = targetRect.top - tooltipRect.height - 0;
            if (finalTop < 8 && fitsVertical(targetRect.bottom + 0)) {
                finalTop = targetRect.bottom + 0;
                finalPosition = "bottom";
            }
            break;

          case "bottom":
            finalTop = targetRect.bottom + 0;
            if (finalTop + tooltipRect.height > viewportHeight - 8 && fitsVertical(targetRect.top - tooltipRect.height - 0)) {
                finalTop = targetRect.top - tooltipRect.height - 0;
                finalPosition = "top";
            }
            break;

          case "left":
            finalLeft = targetRect.left - tooltipRect.width - 0;
            if (finalLeft < 8 && fitsHorizontal(targetRect.right + 0)) {
                finalLeft = targetRect.right + 0;
                finalPosition = "right";
            }
            break;

          case "right":
            finalLeft = targetRect.right + 0;
            if (finalLeft + tooltipRect.width > viewportWidth - 8 && fitsHorizontal(targetRect.left - tooltipRect.width - 0)) {
                finalLeft = targetRect.left - tooltipRect.width - 0;
                finalPosition = "left";
            }
        }
        const isHorizontal = "left" === finalPosition || "right" === finalPosition;
        if ("top" === finalPosition || "bottom" === finalPosition) {
            finalLeft = centerHorizontal;
            finalLeft < 8 ? finalLeft = 8 : finalLeft + tooltipRect.width > viewportWidth - 8 && (finalLeft = viewportWidth - tooltipRect.width - 8);
        } else if (isHorizontal) {
            finalTop = centerVertical;
            finalTop < 8 ? finalTop = 8 : finalTop + tooltipRect.height > viewportHeight - 8 && (finalTop = viewportHeight - tooltipRect.height - 8);
        }
        el.style.left = `${finalLeft}px`;
        el.style.top = `${finalTop}px`;
        el.classList.add("is-active");
        target.tooltipElement = el;
    }
    const selector = "[data-tip-top], [data-tip-bottom], [data-tip-left], [data-tip-right], [data-tip]";
    document.addEventListener("mouseover", (event => {
        const target = event.target.closest(selector);
        if (target && !target.tooltipElement) {
            let tipContent, preferredPosition = "top";
            if (target.hasAttribute("data-tip-bottom")) {
                tipContent = target.getAttribute("data-tip-bottom");
                preferredPosition = "bottom";
            } else if (target.hasAttribute("data-tip-left")) {
                tipContent = target.getAttribute("data-tip-left");
                preferredPosition = "left";
            } else if (target.hasAttribute("data-tip-right")) {
                tipContent = target.getAttribute("data-tip-right");
                preferredPosition = "right";
            } else if (target.hasAttribute("data-tip-top")) {
                tipContent = target.getAttribute("data-tip-top");
                preferredPosition = "top";
            } else if (target.hasAttribute("data-tip")) {
                tipContent = target.getAttribute("data-tip");
                preferredPosition = "top";
            }
            if (!tipContent) return;
            target.hoverTimeout = setTimeout((() => {
                target.matches(":hover") && !target.tooltipElement && positionTooltip(target, tipContent, preferredPosition);
            }), 50);
        }
    }));
    document.addEventListener("mouseout", (event => {
        const target = event.target.closest(selector);
        if (target) {
            if (target.hoverTimeout) {
                clearTimeout(target.hoverTimeout);
                target.hoverTimeout = null;
            }
            if (!target.contains(event.relatedTarget) && target.tooltipElement) {
                (el = target.tooltipElement) && el.parentNode && el.remove();
                target.tooltipElement = null;
            }
        }
        var el;
    }));
}();

class PluginManager {
    constructor() {
        this.plugins = new Map;
    }
    register(pluginClass) {
        if ("function" != typeof pluginClass) throw new Error("插件必须是一个类");
        const instance = new pluginClass;
        instance.pluginManager = this;
        const lowerName = instance.getName();
        if (this.plugins.has(lowerName)) throw new Error(`插件"${name}"已注册`);
        this.plugins.set(lowerName, instance);
    }
    getBean(name2) {
        return this.plugins.get(name2);
    }
    async processCss() {
        const failedCssLoads = (await Promise.allSettled(Array.from(this.plugins).map((async ([name2, instance]) => {
            try {
                if ("function" == typeof instance.initCss) {
                    const css = await instance.initCss();
                    css && utils.insertStyle(css);
                    return {
                        name: name2,
                        status: "fulfilled"
                    };
                }
                return {
                    name: name2,
                    status: "skipped"
                };
            } catch (e) {
                console.error(`插件 ${name2} 加载 CSS 失败`, e);
                return {
                    name: name2,
                    status: "rejected",
                    error: e
                };
            }
        })))).filter((r => "rejected" === r.status));
        failedCssLoads.length && console.error("以下插件的 CSS 加载失败：", failedCssLoads.map((p => p.value.name)));
    }
    async processPlugins() {
        await Promise.allSettled(Array.from(this.plugins).map((async ([name2, instance]) => {
            try {
                if ("function" == typeof instance.handle) {
                    await instance.handle();
                    return {
                        name: name2,
                        status: "fulfilled"
                    };
                }
            } catch (e) {
                console.error(`插件 ${name2} 执行失败`, e);
                return {
                    name: name2,
                    status: "rejected",
                    error: e
                };
            }
        })));
    }
}

class BasePlugin {
    constructor() {
        __publicField(this, "pluginManager", null);
        __publicField(this, "settingSvg", '<svg t="1760926954860" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="4947" width="200" height="200"><path d="M511.099222 365.825763c-80.7786 0-146.26579 65.482515-146.26579 146.259556 0 80.7786 65.48719 146.259556 146.26579 146.259556 80.777041 0 146.259556-65.480957 146.259556-146.259556C657.358779 431.308278 591.876263 365.825763 511.099222 365.825763L511.099222 365.825763zM511.099222 585.215097c-40.391637 0-73.136012-32.742816-73.136012-73.129778 0-40.391637 32.742816-73.129778 73.136012-73.129778 40.386962 0 73.129778 32.738141 73.129778 73.129778C584.229 552.472281 551.486184 585.215097 511.099222 585.215097L511.099222 585.215097zM511.099222 585.215097M900.893017 568.24369l-26.451395-15.268032c3.065451-27.021784 3.138697-54.472139 0.077922-81.822754l26.373473-15.225955c69.953678-40.391637 93.920921-129.844512 53.533959-199.799749-40.390079-69.95212-129.839837-93.925596-199.799749-53.533959l-26.373473 15.225955c-22.153219-16.330888-45.963059-29.99217-70.896534-40.843585l0-30.545416c0-80.777041-65.48719-146.259556-146.26579-146.259556-80.7786 0-146.259556 65.482515-146.259556 146.259556l0 30.515806c-12.377127 5.421811-24.587501 11.55583-36.562551 18.473743-11.97505 6.917913-23.396854 14.420242-34.277879 22.432179l-26.431136-15.258682c-69.958353-40.391637-159.406553-16.424395-199.79819 53.533959C27.378272 326.082437 51.343956 415.535311 121.299193 455.922273l26.449837 15.275825c-3.063892 27.020226-3.137139 54.465905-0.077922 81.822754l-26.373473 15.224397c-69.953678 40.391637-93.920921 129.841395-53.533959 199.799749 40.391637 69.95212 129.839837 93.920921 199.79819 53.533959l26.375032-15.224397c22.153219 16.32933 45.963059 29.984378 70.896534 40.843585l0 30.537624c0 80.7786 65.48719 146.26579 146.26579 146.26579 80.777041 0 146.259556-65.48719 146.259556-146.26579l0-30.515806c12.377127-5.415577 24.587501-11.55583 36.567226-18.467509 11.97505-6.917913 23.398412-14.420242 34.277879-22.432179l26.423343 15.258682c69.959912 40.391637 159.408111 16.418162 199.799749-53.533959C994.813938 698.085085 970.848254 608.635327 900.893017 568.24369L900.893017 568.24369zM891.096666 731.474653c-20.198936 34.982294-64.923035 46.962019-99.900654 26.770875l-63.331869-36.567226 0 0 0 0-7.988562-4.611422c-18.134004 18.450366-39.024886 34.787489-62.516805 48.353705-23.49971 13.559983-48.091888 23.482568-73.129778 29.964118l0 9.222846 0 0 0 65.828489 0 7.301289c0 40.391637-32.742816 73.136012-73.136012 73.136012-40.386962 0-73.129778-32.742816-73.129778-73.136012l0-7.402588 0-65.72719 0 0 0-9.300768c-50.682014-13.090892-97.855981-39.682547-135.652816-78.232109l-7.983886 4.606747 0 0-63.331869 36.567226c-34.977618 20.191144-79.706394 8.206743-99.900654-26.770875-20.192702-34.977618-8.206743-79.701718 26.770875-99.899095l6.341291-3.657657 0 0 64.972905-37.516316c-14.487254-52.005129-13.929333-106.151555 0.073247-156.593569l-8.057133-4.650384 0 0-63.331869-36.567226c-34.982294-20.192702-46.963578-64.923035-26.770875-99.900654 20.192702-34.97606 64.923035-46.962019 99.900654-26.763083l6.324148 3.649866 0 0 64.996282 37.528784c18.132445-18.450366 39.024886-34.790606 62.516805-48.353705 23.493477-13.559983 48.085654-23.485685 73.129778-29.964118l0-9.229079L437.960093 153.739276l0-7.309082c0-40.385404 32.742816-73.129778 73.129778-73.129778 40.391637 0 73.129778 32.744375 73.129778 73.129778l0 7.404147 0 65.72719 0 9.307001c50.686689 13.086217 97.862215 39.684106 135.657491 78.232109l48.487732-27.997368 22.828023-13.176607c34.977618-20.192702 79.701718-8.212977 99.89442 26.763083 20.198936 34.982294 8.212977 79.706394-26.764641 99.900654l-30.822819 17.79738-32.50905 18.769847 0 0 0 0-7.983886 4.605189c14.488813 52.009805 13.929333 106.159347-0.077922 156.599803l64.979139 37.511641 0 0 6.414537 3.701294C899.303409 651.772936 911.289368 696.498594 891.096666 731.474653L891.096666 731.474653zM891.096666 731.474653M197.330785 324.240361c-1.932465 3.232203-3.824411 6.497135-5.649343 9.785442L197.330785 324.240361 197.330785 324.240361zM197.330785 324.240361M830.515443 690.133926l-5.655577 9.804144C826.793889 696.699632 828.685835 693.433143 830.515443 690.133926L830.515443 690.133926zM830.515443 690.133926M505.297151 146.430195l11.304921 0C512.835324 146.369416 509.067017 146.374091 505.297151 146.430195L505.297151 146.430195zM505.297151 146.430195M516.898176 877.740444l-11.31583 0C509.350653 877.796547 513.125193 877.796547 516.898176 877.740444L516.898176 877.740444zM516.898176 877.740444" fill="#272636" p-id="4948"></path></svg>');
        __publicField(this, "editSvg", '<svg t="1760920692801" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="3545" width="200" height="200"><path d="M1013.929675 128.26571a143.759824 143.759824 0 0 1 10.44409 53.858738 84.576649 84.576649 0 0 1-5.836403 30.308339 92.870485 92.870485 0 0 1-18.635533 29.284408 1314.726599 1314.726599 0 0 1-24.983901 24.574329c-7.372299 7.06512-13.82306 13.311095-19.249891 18.737926-6.143582 6.143582-12.082378 11.672806-17.406817 16.382886L720.266444 82.598415c9.317766-8.601015 20.478607-18.942712 33.277737-31.02509s23.448006-21.604931 31.946628-28.67005a102.085858 102.085858 0 0 1 68.193763-22.731255c11.263234 0.307179 22.116896 2.047861 32.560985 5.222045 10.546483 3.071791 19.659463 6.655547 27.441334 10.546483 16.280493 8.601015 34.301667 23.550399 54.063524 45.052936 19.864249 21.502538 35.120812 43.82422 46.076867 67.272226z m-907.20231 570.943576l32.560986-33.38013c17.099637-17.509209 38.397389-39.216533 64.098041-64.917186l84.986221-85.395793 94.303987-94.815953 250.350976-251.477299L850.817567 389.163169 600.46659 640.640468l-93.177663 94.815953c-31.02509 30.410732-58.978389 58.364031-83.859898 83.655111-24.779115 25.29108-45.360116 46.17926-61.743001 62.562146a504.797674 504.797674 0 0 1-55.804206 50.274981c-10.239304 7.884264-20.581 14.130239-31.537055 18.737926a507.152714 507.152714 0 0 1-47.715156 19.86425 1609.311367 1609.311367 0 0 1-131.063087 42.185931c-20.478607 5.426831-35.837563 8.908194-45.974474 10.546483-20.88818 2.35504-34.813633-0.819144-41.981145-9.42016-6.860333-8.601015-8.805801-22.93604-5.73401-43.312254a396.261054 396.261054 0 0 1 11.058448-47.305584c5.836403-20.683394 12.082378-42.185931 18.635532-64.40522 6.553154-22.219289 13.003916-42.697897 19.249891-61.435822 6.143582-18.635533 11.263234-31.537055 15.15417-38.602176 4.607687-10.853662 9.829732-20.785787 15.666135-29.796373a192.49891 192.49891 0 0 1 25.086294-29.796374z" fill="#FF9500" p-id="3546"></path></svg>');
        __publicField(this, "deleteSvg", '<svg t="1760921450746" class="jhs-icon icon" viewBox="0 0 1194 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="4530" width="200" height="200"><path d="M761.086847 36.028779s309.754321-147.538628 424.952209 231.50509c2.047962 6.570546 71.337359 253.862013-220.838618 415.139055-12.970429 7.167869-267.515096 145.746661-370.339877 341.327076 0 0-90.963666-205.649563-393.379455-351.566888-6.399883-3.071944-304.549083-156.583796-163.751664-487.2444 3.669266-8.533177 163.666333-336.20717 466.423449-99.411511l24.575549 27.391498L387.931021 324.279495l237.648977 159.570408-109.139333 145.746661L625.579998 849.069874l-30.719437-205.820227 166.226286-169.81022-216.486698-168.103585L761.086847 36.028779z" fill="#F4382E" p-id="4531"></path></svg>');
        __publicField(this, "checkSvg", '<svg t="1760921633527" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="5603" width="200" height="200"><path d="M924.928 544A413.76 413.76 0 0 1 544 924.736v3.264h-64v-3.2A413.696 413.696 0 0 1 99.072 544H96v-64h3.072A413.696 413.696 0 0 1 480 99.2V96h64v3.2a413.76 413.76 0 0 1 380.928 380.8h3.072v64h-3.072z m-64-64A350.016 350.016 0 0 0 544 163.2V288h-64V163.2A350.016 350.016 0 0 0 163.072 480H288v64H163.072A350.016 350.016 0 0 0 480 860.8V736h64v124.8a350.016 350.016 0 0 0 316.928-316.8H736v-64h124.928zM512 544a32 32 0 1 1 32-32 32 32 0 0 1-32 32z" fill="#333333" p-id="5604"></path></svg>');
        __publicField(this, "actressSvg", '<svg t="1760926744637" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="1948" width="200" height="200"><path d="M265.950168 668.467036V209.809493A209.809493 209.809493 0 0 1 475.759661 0h40.949536A209.809493 209.809493 0 0 1 726.564189 209.809493v440.435" p-id="1949"></path><path d="M916.558657 825.861124a193.463804 193.463804 0 0 0-137.442564-155.83573l-186.001889-45.795231-10.487631-124.293214H424.106373L412.231008 624.025416l-170.623063 44.44162a193.452429 193.452429 0 0 0-133.666108 154.698244L76.410695 1023.192384h871.189985z" fill="#FFE7D9" p-id="1950"></path><path d="M668.472724 265.682859c68.431223-29.187919 96.140409 100.349111 5.20969 151.774902z" fill="#FFCFB5" p-id="1951"></path><path d="M676.378259 334.421203c1.137487-99.814492-38.674561-172.158671-38.674561-172.15867l-59.740822 11.920865a493.805894 493.805894 0 0 1-80.761583 9.099896 493.669396 493.669396 0 0 1-80.761583-9.099896l-59.683948-11.88674s-39.812048 72.344179-38.776934 172.15867l-1.080613 92.05683c5.209691 56.271486 92.4777 121.381247 195.022161 119.163147 61.196805 0.034125 165.59537-51.573665 165.59537-119.197272z" fill="#FFE7D9" p-id="1952"></path><path d="M322.198905 274.703131c-68.419848-29.187919-96.140409 100.349111-5.209691 151.774902z" fill="#FFCFB5" p-id="1953"></path><path d="M297.390311 812.461526H742.034014a38.458438 38.458438 0 0 1 38.458438 38.458439V1020.325917H258.931873V850.90859a38.458438 38.458438 0 0 1 38.458438-38.447064z" fill="#FFD527" p-id="1954"></path><path d="M690.539973 92.284327c-20.645391 84.287793-275.613121 235.323328-424.589805 117.525166l104.955934-95.548915 139.399042-64.529643z" p-id="1955"></path><path d="M285.321573 383.708519h33.624119v177.118114h-33.624119zM675.855015 383.708519h33.624118v177.118114h-33.624118z" fill="#FFD527" p-id="1956"></path></svg>');
        __publicField(this, "newSvg", '<svg t="1760926857487" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="3954" width="200" height="200"><path d="M508.330667 733.994667c-11.008-7.338667-13.44-17.109333-7.338667-29.333334 28.117333-37.888 41.557333-98.986667 40.341333-183.317333v-165.013333c0-14.656 7.338667-23.210667 21.994667-25.664 37.888-1.216 82.496-5.504 133.845333-12.842667 13.44-2.432 21.376 3.072 23.829334 16.512 1.216 12.224-4.266667 19.562667-16.512 21.994667a1787.093333 1787.093333 0 0 1-113.664 11.008c-6.101333 0-9.173333 3.669333-9.173334 10.986666v84.330667h135.68c12.224 1.237333 18.944 7.957333 20.16 20.181333-1.216 10.986667-7.936 17.109333-20.16 18.346667h-36.672v223.658667c-1.216 12.202667-7.936 18.944-20.16 20.16-11.008-1.216-17.109333-7.957333-18.346666-20.16V501.162667h-60.48v18.346666c1.216 92.885333-13.44 161.92-44.010667 207.146667-6.101333 12.224-15.893333 14.677333-29.333333 7.338667z m-131.989334-282.325334c-1.237333 0-2.453333 0.618667-3.669333 1.834667h45.824a522.666667 522.666667 0 0 0 16.512-31.168c7.317333-12.224 12.224-20.778667 14.656-25.664 6.122667-11.008 15.274667-14.677333 27.52-11.008 9.770667 6.122667 12.202667 14.058667 7.317333 23.829333-4.906667 9.792-13.44 24.448-25.664 44.010667h49.493334c9.770667 1.216 15.274667 6.72 16.512 16.490667-1.237333 11.008-6.741333 17.109333-16.512 18.346666h-82.496a12.437333 12.437333 0 0 1 3.669333 9.173334v38.485333h69.653333c9.792 1.216 15.296 6.72 16.512 16.490667-1.216 11.008-6.72 17.130667-16.512 18.346666h-69.653333v108.16c0 34.218667-15.274667 51.946667-45.845333 53.162667h-16.490667a195.157333 195.157333 0 0 1-20.16 1.834667c-12.224 0-19.562667-6.72-22.016-20.16 1.237333-12.224 7.338667-18.944 18.346667-20.16 2.432 0 6.101333 0.597333 10.986666 1.834666h11.008c15.893333 0 23.829333-8.554667 23.829334-25.685333v-98.986667H314.026667c-11.008-1.216-17.109333-7.338667-18.346667-18.346666 1.237333-9.770667 7.338667-15.274667 18.346667-16.490667h75.157333V497.493333c0-3.669333 1.216-6.72 3.669333-9.173333h-89.813333c-11.029333-1.216-17.130667-7.317333-18.346667-18.325333 1.216-9.770667 7.317333-15.274667 18.346667-16.490667h56.810667c-3.669333-1.216-6.72-4.266667-9.173334-9.173333-1.216-1.216-3.050667-4.266667-5.482666-9.173334a758.336 758.336 0 0 0-14.677334-23.829333c-4.885333-9.770667-3.050667-17.706667 5.504-23.829333 11.008-3.669333 19.562667-1.216 25.664 7.338666 2.453333 2.432 6.122667 7.338667 11.008 14.656 6.101333 8.554667 9.770667 14.08 10.986667 16.512 4.906667 9.770667 2.453333 18.346667-7.317333 25.664z m-60.501333-71.509333c-9.792-1.216-15.274667-7.317333-16.512-18.346667 1.237333-9.749333 6.72-15.253333 16.512-16.490666h75.157333c-3.669333-12.202667-7.338667-21.973333-10.986666-29.333334-1.237333-12.202667 3.648-19.541333 14.656-21.973333 12.224-2.453333 21.397333 1.216 27.52 10.986667 0 1.216 0.597333 3.669333 1.813333 7.338666 4.906667 15.872 9.173333 26.88 12.842667 32.981334h60.48c11.008 1.237333 17.130667 6.741333 18.346666 16.512-1.216 11.008-7.338667 17.109333-18.346666 18.346666h-181.482667z m-14.677333 311.68c-8.533333-6.122667-10.986667-14.08-7.338667-23.829333a1659.648 1659.648 0 0 0 33.002667-66.005334c4.906667-9.792 12.224-12.842667 22.016-9.173333 9.770667 4.906667 13.44 12.224 10.986666 21.994667-3.669333 6.122667-9.173333 17.728-16.490666 34.837333-8.554667 15.893333-14.677333 27.52-18.346667 34.837333-4.885333 8.554667-12.821333 11.008-23.829333 7.338667z m201.664-25.664c-9.770667 4.885333-18.346667 2.432-25.664-7.338667a1138.56 1138.56 0 0 1-27.498667-44.010666c-4.885333-8.533333-3.050667-16.490667 5.504-23.829334 9.770667-3.669333 18.346667-1.216 25.664 7.338667l14.677333 21.994667c6.101333 9.770667 10.389333 17.109333 12.821334 21.994666 4.906667 8.554667 3.050667 16.512-5.504 23.850667z" fill="#333333" p-id="3955"></path><path d="M675.328 117.717333A425.429333 425.429333 0 0 0 512 85.333333C276.352 85.333333 85.333333 276.352 85.333333 512s191.018667 426.666667 426.666667 426.666667 426.666667-191.018667 426.666667-426.666667c0-56.746667-11.093333-112-32.384-163.328a21.333333 21.333333 0 0 0-39.402667 16.341333A382.762667 382.762667 0 0 1 896 512c0 212.074667-171.925333 384-384 384S128 724.074667 128 512 299.925333 128 512 128c51.114667 0 100.8 9.984 146.986667 29.12a21.333333 21.333333 0 0 0 16.341333-39.402667z" fill="#333333" p-id="3956"></path></svg>');
        __publicField(this, "refreshSvg", '<svg t="1760926993643" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="5942" width="200" height="200"><path d="M511.966722 0a511.966722 511.966722 0 1 0 179.828311 32.445891l-22.46254 59.964102A447.970882 447.970882 0 1 1 511.966722 63.99584a31.99792 31.99792 0 0 0 0-63.99584z" fill="#333333" p-id="5943"></path><path d="M649.2378 9.151405A30.909991 30.909991 0 0 1 671.316364 0h193.267438a31.99792 31.99792 0 0 1 31.357962 31.99792c0 17.662852-13.759106 31.99792-31.357962 31.99792H703.954243v160.629559a31.99792 31.99792 0 0 1-31.99792 31.357962 31.485953 31.485953 0 0 1-31.99792-31.357962V31.357962c0-8.511447 3.647763-16.318939 9.343392-21.950573z" fill="#333333" p-id="5944"></path></svg>');
        __publicField(this, "blacklistSvg", '<svg t="1761386375897" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="1936" width="200" height="200"><path d="M513.199827 65.667605c-246.537999 0-446.399933 199.861934-446.399933 446.399933 0 246.553349 199.861934 446.399933 446.399933 446.399933 246.553349 0 446.399933-199.846584 446.399933-446.399933C959.599759 265.529539 759.753175 65.667605 513.199827 65.667605zM513.199827 894.697075c-211.320916 0-382.629537-171.322947-382.629537-382.628514 0-94.183056 34.029024-180.417069 90.461291-247.080352l165.389818 165.389818c4.320399 39.651069 26.816762 73.840752 58.981323 94.068446-72.189136 27.369348-123.517151 97.156784-123.517151 178.936345l337.541643 0 100.846826 100.846826C693.608709 860.664981 607.375719 894.697075 513.199827 894.697075zM805.362956 759.14175 697.264982 651.0448c-16.556071-58.332547-60.10082-105.306394-116.275213-126.601396 35.888372-22.570042 59.752896-62.511729 59.752896-108.032482 0-70.436212-57.108672-127.542838-127.542838-127.542838-48.218188 0-90.184999 26.765597-111.865787 66.245773L266.120498 219.900316c66.663282-56.432267 152.897296-90.461291 247.079328-90.461291 211.304544 0 382.628514 171.308621 382.628514 382.629537C895.82834 606.244454 861.796246 692.476421 805.362956 759.14175z" fill="#272636" p-id="1937"></path></svg>');
        __publicField(this, "removeSvg", '<svg t="1761958343616" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="1939" width="200" height="200"><path d="M405.312 736a32 32 0 0 1-32-32V448a32 32 0 0 1 64 0v256a32 32 0 0 1-32 32zM650.688 448a32 32 0 0 0-64 0v256a32 32 0 1 0 64 0V448z" fill="#333333" p-id="1940"></path><path d="M514.816 53.312h-2.752c-21.504 0-39.808 0-55.04 1.408a116.672 116.672 0 0 0-45.568 12.352c-5.76 3.008-11.2 6.528-16.32 10.496a116.608 116.608 0 0 0-30.144 36.352c-7.552 13.248-15.168 29.888-24.128 49.536l-17.856 39.232H128a32 32 0 0 0 0 64h32V832A160 160 0 0 0 320 992h384a160 160 0 0 0 160-160V266.688h32a32 32 0 0 0 0-64h-190.912l-20.992-43.264c-9.152-18.944-16.896-35.008-24.576-47.744a116.608 116.608 0 0 0-30.208-35.072 117.376 117.376 0 0 0-16.064-10.112 116.608 116.608 0 0 0-44.736-11.84c-14.784-1.28-32.64-1.28-53.696-1.28zM800 266.688V832a96 96 0 0 1-96 96H320A96 96 0 0 1 224 832V266.688h576z m-166.016-64h-240.64l5.184-11.456c9.664-21.184 16.064-35.2 22.016-45.568a54.144 54.144 0 0 1 13.568-17.28 53.312 53.312 0 0 1 7.424-4.8 54.144 54.144 0 0 1 21.312-5.12c11.968-1.088 27.328-1.152 50.624-1.152 22.72 0 37.76 0 49.344 1.088 11.072 0.96 16.704 2.752 20.928 4.928 2.56 1.28 4.992 2.88 7.36 4.608 3.776 2.816 7.808 7.168 13.504 16.64 6.016 10.048 12.608 23.488 22.528 43.968l6.848 14.08z" fill="#333333" p-id="1941"></path></svg>');
        __publicField(this, "copySvg", '<svg t="1749017229420" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="9184" width="200" height="200"><path d="M512 74.666667C270.933333 74.666667 74.666667 270.933333 74.666667 512S270.933333 949.333333 512 949.333333 949.333333 753.066667 949.333333 512 753.066667 74.666667 512 74.666667z m0 810.666666c-204.8 0-373.333333-168.533333-373.333333-373.333333S307.2 138.666667 512 138.666667 885.333333 307.2 885.333333 512 716.8 885.333333 512 885.333333z" fill="#666666" p-id="9185"></path><path d="M512 512m-42.666667 0a42.666667 42.666667 0 1 0 85.333334 0 42.666667 42.666667 0 1 0-85.333334 0Z" fill="#666666" p-id="9186"></path><path d="M341.333333 512m-42.666666 0a42.666667 42.666667 0 1 0 85.333333 0 42.666667 42.666667 0 1 0-85.333333 0Z" fill="#666666" p-id="9187"></path><path d="M682.666667 512m-42.666667 0a42.666667 42.666667 0 1 0 85.333333 0 42.666667 42.666667 0 1 0-85.333333 0Z" fill="#666666" p-id="9188"></path></svg>');
        __publicField(this, "titleSvg", '<svg t="1747553289744" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="7507" width="200" height="200"><path d="M959.8 150.8c0-2.3-1.9-4.2-4.2-4.2H253.3c-2.3 0-4.2 1.9-4.2 4.2v115.9c0 2.3 1.9 4.2 4.2 4.2h702.3c2.3 0 4.2-1.9 4.2-4.2V150.8z" fill="" p-id="7508"></path><path d="M126.4 208.8m-62.2 0a62.2 62.2 0 1 0 124.4 0 62.2 62.2 0 1 0-124.4 0Z" fill="" p-id="7509"></path><path d="M851.5 453.7c0-2.1-1.8-3.9-3.9-3.9H252.9c-2.1 0-3.9 1.7-3.9 3.9v116.6c0 2.1 1.7 3.9 3.9 3.9h594.7c2.1 0 3.9-1.7 3.9-3.9V453.7z" fill="" p-id="7510"></path><path d="M126.4 512m-62.2 0a62.2 62.2 0 1 0 124.4 0 62.2 62.2 0 1 0-124.4 0Z" fill="" p-id="7511"></path><path d="M851.5 756.9c0-2.1-1.8-3.9-3.9-3.9H252.9c-2.1 0-3.9 1.8-3.9 3.9v116.6c0 2.1 1.7 3.9 3.9 3.9h594.7c2.1 0 3.9-1.7 3.9-3.9V756.9z" fill="" p-id="7512"></path><path d="M126.4 815.2m-62.2 0a62.2 62.2 0 1 0 124.4 0 62.2 62.2 0 1 0-124.4 0Z" fill="" p-id="7513"></path></svg>');
        __publicField(this, "carNumSvg", '<svg t="1747552574854" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="3539" width="200" height="200"><path d="M920.337035 447.804932c-6.067182-6.067182-10.918677-11.643178-16.985859-17.71036l48.536436-30.334889-42.469254-109.207238-121.340579 12.134365c-6.067182-6.067182-6.067182-12.134365-12.134365-18.201547-12.134365-12.134365-18.201547-24.267706-24.267706-30.334889-24.26873-36.402071-30.334889-42.469254-54.603619-42.469254H339.116511c-18.201547 0-24.267706 6.067182-54.603619 42.469254-6.067182 6.067182-12.134365 18.201547-24.267706 30.334889 0 0-6.067182 6.067182-12.134365 18.201547l-115.27442-12.134365-48.536436 109.207238 51.090608 24.378223c-6.067182 6.067182-30.334889 34.660404-30.334889 34.660405l-15.542998 22.280446-12.282744 17.018605c-6.067182 12.134365-5.064342 10.868535-5.064342 29.070082v224.480635c0 36.402071 18.201547 60.670801 54.603618 60.670801h115.273397c36.402071 0 54.603619-24.267706 54.603619-54.603619v-18.201547h424.693562v18.201547c0 30.334889 18.201547 54.603619 54.603618 54.603619h115.273397c36.402071 0 60.670801-24.267706 60.670801-60.670801V539.300786c0-42.469254 0.685615-46.662763-11.44875-64.863287-4.731768-6.744611-11.94403-16.196891-20.101827-26.632567z m-35.186383-78.381161l-30.334889 18.201547-12.134365-12.134365c-6.067182-8.899694-12.134365-12.134365-12.134365-18.201547l42.469254-6.067183 12.134365 18.201548z m-533.899776-97.072873h339.755054l78.871325 103.140055H272.378527l78.872349-103.140055zM175.305655 357.290429h36.402071c-6.067182 6.067182-6.067182 12.134365-12.134365 18.201547l-18.201547 6.067183-18.201547-12.134365 12.135388-12.134365z m667.375743 394.35765h-54.603619V678.843936H242.043638v72.804143H132.837424V527.167444c0-12.134365-0.041956-20.662599 1.216711-23.556508 1.258667-2.89391 9.955746-16.924461 21.193695-29.173437l35.722596-38.276768h639.576607l21.917172 20.938891c6.067182 6.067182 21.847587 21.366633 25.712615 28.732392 7.621585 9.996678 6.973832 10.999518 13.041014 23.133883v242.682182h-48.536436zM242.043638 533.234627h133.474944v60.670801H242.043638v-60.670801z m412.559197 0h133.474944v60.670801H654.602835v-60.670801z" p-id="3540"></path></svg>');
        __publicField(this, "downSvg", '<svg t="1747552626242" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="4551" width="200" height="200"><path d="M641.6 660l-8.64-64 32-4.32a211.2 211.2 0 0 0-26.72-420.32 215.36 215.36 0 0 0-213.12 192 94.56 94.56 0 0 0 0 11.52v41.28h-64V384v-7.04a153.12 153.12 0 0 1 0-19.52A279.84 279.84 0 0 1 636.16 108H640A275.2 275.2 0 0 1 673.28 656z" fill="#333333" p-id="4552"></path><path d="M490.4 446.24l-7.52-39.84a182.4 182.4 0 0 1 107.52-162.88l29.12-13.28L646.08 288l-29.12 13.28a117.92 117.92 0 0 0-70.08 101.28l6.24 30.4zM392.96 652.32h-78.72A202.24 202.24 0 0 1 256 256l30.72-9.12 18.24 61.28-30.72 9.12a138.24 138.24 0 0 0 39.68 270.72h78.72zM479.2 512h64v320h-64z" fill="#333333" p-id="4553"></path><path d="M510.4 908l-156.32-147.68 43.84-46.4 112.48 106.08 112.8-106.08 43.84 46.56-156.64 147.52z" fill="#333333" p-id="4554"></path></svg>');
        __publicField(this, "handleSvg", '<svg t="1749106236917" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2628" width="200" height="200"><path d="M838 989.48a32 32 0 0 1-22.5-9.22L519.3 687.6 207.48 980.8a32 32 0 0 1-54-23.32V136.52A98.54 98.54 0 0 1 252 38.1h519.6A98.52 98.52 0 0 1 870 136.52v820.96a32 32 0 0 1-32 32zM252 102.1a34.46 34.46 0 0 0-34.42 34.42v746.96L498 619.84a32 32 0 0 1 44.42 0.56L806 880.88V136.52a34.46 34.46 0 0 0-34.4-34.42z" p-id="2629"></path><path d="M648 604.92a28 28 0 0 1-16.46-5.34l-112.84-82-112.84 82a28 28 0 0 1-43.08-31.32l43.1-132.64-112.84-82a28 28 0 0 1 16.46-50.66h139.48L492 170.34a28 28 0 0 1 53.26 0l43.1 132.64h139.48a28 28 0 0 1 16.46 50.66l-112.84 82 43.1 132.64A28 28 0 0 1 648 604.92z m-129.3-150a27.86 27.86 0 0 1 16.46 5.36l59.58 43.28-22.76-70a28 28 0 0 1 10.02-31.28l59.58-43.3H568a28 28 0 0 1-26.64-19.34l-22.76-70-22.76 70a28 28 0 0 1-26.62 19.34h-73.64l59.58 43.3a28 28 0 0 1 10.16 31.3l-22.76 70 59.58-43.28a28 28 0 0 1 16.46-5.32z" p-id="2630"></path></svg>');
        __publicField(this, "siteSvg", '<svg t="1749107903569" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="12439" width="200" height="200"><path d="M882.758621 133.674884C882.758621 59.84828 822.91034 0 749.083736 0 675.25715 0 615.40887 59.84828 615.40887 133.674884 615.40887 163.358402 625.152318 191.656395 642.813352 214.773283L670.872117 193.336726 648.314739 166.170836 253.911693 493.666092 276.469054 520.831982 302.371681 496.834595C277.256669 469.725608 241.995388 453.990153 204.295574 453.990153 130.46897 453.990153 70.62069 513.838433 70.62069 587.66502 70.62069 661.491624 130.46897 721.339904 204.295574 721.339904 255.555319 721.339904 301.619094 692.208675 324.036714 647.136344L276.646223 663.002394 706.082022 877.440106 721.856794 845.849335 690.37312 829.861888C680.932829 848.452414 675.940882 869.068818 675.940882 890.325116 675.940882 964.15172 735.789162 1024 809.615766 1024 883.442353 1024 943.290633 964.15172 943.290633 890.325116 943.290633 874.050807 940.36533 858.125365 934.723584 843.16446L868.645076 868.0826C871.294817 875.109252 872.669943 882.595452 872.669943 890.325116 872.669943 925.14899 844.439623 953.37931 809.615766 953.37931 774.791892 953.37931 746.561571 925.14899 746.561571 890.325116 746.561571 880.245089 748.902894 870.575616 753.340487 861.836782L769.436089 830.140063 737.631567 814.258564 308.195769 599.820853 276.554929 584.02108 260.805279 615.686903C250.212352 636.984797 228.494795 650.719214 204.295574 650.719214 169.4717 650.719214 141.241379 622.488894 141.241379 587.66502 141.241379 552.841163 169.4717 524.610842 204.295574 524.610842 222.12269 524.610842 238.680594 531.99985 250.566444 544.829369L273.29589 569.363385 299.026432 547.997855 693.429478 220.502616 719.514606 198.84265 698.930882 171.900169C690.596687 160.991373 686.029559 147.727007 686.029559 133.674884 686.029559 98.85101 714.25988 70.62069 749.083736 70.62069 783.90761 70.62069 812.137931 98.85101 812.137931 133.674884 812.137931 148.208022 807.249885 161.899255 798.379608 172.996785L853.543883 217.089695C872.331935 193.584128 882.758621 164.379366 882.758621 133.674884ZM749.083736 196.729062C729.149334 196.729062 710.818745 187.460449 698.930882 171.900169L642.813352 214.773283C667.922573 247.639305 706.904064 267.349751 749.083736 267.349751 790.225902 267.349751 828.357809 248.599782 853.543883 217.089695L798.379608 172.996785C786.455411 187.915034 768.530291 196.729062 749.083736 196.729062ZM337.970441 587.66502C337.970441 553.551854 325.093782 521.360666 302.371681 496.834595L250.566444 544.829369C261.309069 556.424898 267.349751 571.526356 267.349751 587.66502 267.349751 597.565263 265.091478 607.069184 260.805279 615.686903L324.036714 647.136344C333.156105 628.801148 337.970441 608.540036 337.970441 587.66502ZM809.615766 756.650249C758.753986 756.650249 712.986006 785.330865 690.37312 829.861888L753.340487 861.836782C764.027215 840.791658 785.603302 827.270938 809.615766 827.270938 836.08553 827.270938 859.461862 843.730308 868.645076 868.0826L934.723584 843.16446C915.252259 791.529949 865.714547 756.650249 809.615766 756.650249Z" fill="#389BFF" p-id="12440"></path></svg>');
        __publicField(this, "videoSvg", '<svg t="1749003664455" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="1952" width="200" height="200"><path d="M825.6 153.6H198.4C124.5 153.6 64 214.1 64 288v448c0 73.9 60.5 134.4 134.4 134.4h627.2c73.9 0 134.4-60.5 134.4-134.4V288c0-73.9-60.5-134.4-134.4-134.4z m-138.2 44.8l112 112H706l-112-112h93.4z m-156.8 0l112 112H526.7l-112-112h115.9z m-179.2 0l112 112H347.5l-112-112h115.9zM108.8 288c0-41.4 28.4-76.1 66.7-86.3l108.7 108.7H108.8V288z m806.4 448c0 49.4-40.2 89.6-89.6 89.6H198.4c-49.4 0-89.6-40.2-89.6-89.6V355.2h806.4V736z m0-425.6h-52.5l-112-112h74.9c49.4 0 89.6 40.2 89.6 89.6v22.4z" p-id="1953"></path><path d="M454 687.2l149.3-77.6c27.5-13.8 27.5-53 0-66.8L468 472.2c-31.2-15.6-68 7.1-68 42v139.6c0 27.8 29.2 45.8 54 33.4zM444.8 512l134.4 67.2-134.4 67.2V512z" p-id="1954"></path></svg>');
        __publicField(this, "screenSvg", '<svg t="1750691468062" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2693" width="200" height="200"><path d="M288 160a64 64 0 0 0-64 64v576a64 64 0 0 0 64 64h448a64 64 0 0 0 64-64v-576a64 64 0 0 0-64-64h-448m0-64h448a128 128 0 0 1 128 128v576a128 128 0 0 1-128 128h-448a128 128 0 0 1-128-128v-576a128 128 0 0 1 128-128z" fill="#4078FD" p-id="2694"></path><path d="M416 352m-64 0a64 64 0 1 0 128 0 64 64 0 1 0-128 0Z" fill="#FE9C23" p-id="2695"></path><path d="M352 732.448a32 32 0 0 1-32-32v-160a32 32 0 0 1 44.224-29.568l130.112 53.632 153.952-169.984a32 32 0 0 1 55.712 21.472v284.448a32 32 0 0 1-32 32z m0-32h320z" fill="#4078FD" opacity=".2" p-id="2696"></path><path d="M672 416l-169.088 186.656-150.912-62.208v160h320V416m0-32a32 32 0 0 1 32 32v284.448a32 32 0 0 1-32 32h-320a32 32 0 0 1-32-32v-160a32 32 0 0 1 44.192-29.6l130.112 53.632 153.984-169.984a32 32 0 0 1 23.712-10.496z" fill="#4078FD" p-id="2697"></path></svg>');
        __publicField(this, "recoveryVideoSvg", '<svg t="1749003779161" class="jhs-icon icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="8204" width="200" height="200"><path d="M938.666667 553.92V768c0 64.8-52.533333 117.333333-117.333334 117.333333H202.666667c-64.8 0-117.333333-52.533333-117.333334-117.333333V256c0-64.8 52.533333-117.333333 117.333334-117.333333h618.666666c64.8 0 117.333333 52.533333 117.333334 117.333333v297.92z m-64-74.624V256a53.333333 53.333333 0 0 0-53.333334-53.333333H202.666667a53.333333 53.333333 0 0 0-53.333334 53.333333v344.48A290.090667 290.090667 0 0 1 192 597.333333a286.88 286.88 0 0 1 183.296 65.845334C427.029333 528.384 556.906667 437.333333 704 437.333333c65.706667 0 126.997333 16.778667 170.666667 41.962667z m0 82.24c-5.333333-8.32-21.130667-21.653333-43.648-32.917333C796.768 511.488 753.045333 501.333333 704 501.333333c-121.770667 0-229.130667 76.266667-270.432 188.693334-2.730667 7.445333-7.402667 20.32-13.994667 38.581333-7.68 21.301333-34.453333 28.106667-51.370666 13.056-16.437333-14.634667-28.554667-25.066667-36.138667-31.146667A222.890667 222.890667 0 0 0 192 661.333333c-14.464 0-28.725333 1.365333-42.666667 4.053334V768a53.333333 53.333333 0 0 0 53.333334 53.333333h618.666666a53.333333 53.333333 0 0 0 53.333334-53.333333V561.525333zM320 480a96 96 0 1 1 0-192 96 96 0 0 1 0 192z m0-64a32 32 0 1 0 0-64 32 32 0 0 0 0 64z" fill="#000000" p-id="8205"></path></svg>');
    }
    getName() {
        throw new Error(`${this.constructor.name} 未显示getName()`);
    }
    getBean(name2) {
        return this.pluginManager.getBean(name2);
    }
    async initCss() {
        return "";
    }
    async handle() {}
    getPageInfo() {
        let carNum2, url, actress, actors, publishTime, currentHref2 = window.location.href;
        if (isJavDb) {
            carNum2 = $('a[title="複製番號"], a[title="复制番号"]').attr("data-clipboard-text");
            url = currentHref2.split("?")[0].split("#")[0];
            actress = $(".actor-female").map(((i, el) => $(el).text())).get().join(" ");
            actors = $(".value a:not(.actor-female)").map(((i, el) => $(el).text())).get().join(" ");
            publishTime = $('strong:contains("日期:")').parent(".panel-block").find(".value").text().trim();
        }
        if (isJavBus) {
            url = currentHref2.split("?")[0];
            carNum2 = url.split("/").filter(Boolean).pop().replace(/_\d{4}-\d{2}-\d{2}$/, "");
            actress = $('span[onmouseover*="star_"] a').map(((i, el) => $(el).text())).get().join(" ");
            actors = "";
            publishTime = $('span.header:contains("發行日期:")').parent("p").text().trim().replace("發行日期:", "").trim();
        }
        return {
            carNum: carNum2,
            url: url,
            actress: actress,
            actors: actors,
            publishTime: publishTime
        };
    }
    getActressId() {
        const match = currentHref.match(/\/actors\/([^/?]+)/);
        return match && match.length > 1 ? match[1] : null;
    }
    getActressPageInfo() {
        let currentHref2 = window.location.href;
        if (!currentHref2.includes("/actors/") && !currentHref2.includes("/star/")) throw new Error("接口调用错误, 非演员详情页");
        let nameList = [], $actor = isJavDb ? $(".actor-section-name") : $(".avatar-box .photo-info .pb10");
        $actor.length && $actor.text().trim().split(",").forEach((name2 => {
            nameList.push(name2.trim());
        }));
        let $sectionMeta = $(".section-meta:not(:contains('影片'))");
        $sectionMeta.length && $sectionMeta.text().trim().split(",").forEach((name2 => {
            nameList.push(name2.trim());
        }));
        let role = $(".section-meta:contains('男優')").length > 0 ? "actor" : "actress", movieType = "censored";
        nameList.some((n => n.includes("無碼"))) && (movieType = "uncensored");
        currentHref2.includes("uncensored") && (movieType = "uncensored");
        let blacklistUrl = null, starId = null;
        const urlObj = new URL(currentHref2);
        if (isJavDb) {
            starId = urlObj.pathname.split("/").filter((segment => "" !== segment.trim())).pop();
            const params = urlObj.searchParams;
            params.delete("sort_type");
            params.delete("page");
            blacklistUrl = urlObj.toString();
        } else if (isJavBus) {
            const splitStr = "/star/", parts = currentHref2.split(splitStr);
            if (parts.length < 2) throw new Error("提取演员url失败");
            const host = parts[0];
            starId = parts[1].split("/")[0];
            blacklistUrl = host + splitStr + starId;
        }
        return {
            starId: starId,
            name: nameList[0],
            allName: nameList,
            role: role,
            movieType: movieType,
            blacklistUrl: blacklistUrl
        };
    }
    getSelector(type) {
        const key = type || (isJavDb ? "javdb" : isJavBus ? "javbus" : null), selectors = {
            javdb: {
                boxSelector: ".movie-list",
                itemSelector: ".movie-list .item",
                coverImgSelector: ".cover img",
                requestDomItemSelector: ".movie-list .item",
                nextPageSelector: ".pagination-next"
            },
            javbus: {
                boxSelector: ".masonry",
                itemSelector: ".masonry .item:not(:has(.avatar-box))",
                coverImgSelector: ".masonry .movie-box .photo-frame img",
                requestDomItemSelector: "#waterfall .item",
                nextPageSelector: "#next"
            }
        };
        if (!key || !selectors[key]) throw new Error("类型错误: 无法确定选择器类型 (JavDb 或 JavBus)");
        return selectors[key];
    }
    parseMovieId(href) {
        return href.split("/").pop().split(/[?#]/)[0];
    }
    getBoxCarInfo($box2) {
        var _a2, _b, _c;
        const $aLink = $box2.find("a");
        let carNum2, title, publishTime, url = $aLink.attr("href");
        url && !url.includes("http") && (url = window.location.origin + url);
        if ($box2.find(".score").length > 0) {
            const $videoTitle = $box2.find(".video-title");
            carNum2 = $videoTitle.find("strong").text().trim();
            publishTime = $box2.find(".meta").text().trim();
            title = (null == (_a2 = $aLink.attr("title")) ? void 0 : _a2.trim()) || $videoTitle.text().replace(carNum2 || "", "").trim();
            carNum2 = this._formatWesternCar(carNum2, publishTime);
        } else {
            const $imgEle = $box2.find("img");
            title = (null == (_b = $imgEle.attr("title")) ? void 0 : _b.trim()) || (null == (_c = $imgEle.attr("data-title")) ? void 0 : _c.trim()) || $box2.find("a.movie-box").attr("title");
            const dateElements = $box2.find("date").map(((i, el) => $(el).text().trim())).get(), isDate = s => /^\d{4}-\d{1,2}-\d{1,2}$/.test(s);
            publishTime = dateElements.find(isDate) || "";
            carNum2 = dateElements.find((i => !isDate(i))) || "";
        }
        if (!carNum2) {
            throw new JhsError("提取番号信息失败: carNum 为空", $box2.get(0));
        }
        return {
            movieId: url.split("/").pop().split(/[?#]/)[0],
            carNum: carNum2,
            url: url,
            aHref: url,
            title: title ?? "",
            publishTime: publishTime
        };
    }
    _formatWesternCar(carNum2, rawDate) {
        if (!carNum2 || !rawDate) return carNum2;
        if (!/^[a-zA-Z\s]+$/.test(carNum2)) return carNum2;
        const dateMatch = rawDate.match(/\d{2}(\d{2})-(\d{2})-(\d{2})/);
        if (dateMatch) {
            return `${carNum2.replace(/\s+/g, "")}.${dateMatch[1]}.${dateMatch[2]}.${dateMatch[3]}`;
        }
        return carNum2;
    }
    getBoxCarInfoList($boxList = null) {
        $boxList || ($boxList = $(this.getSelector().itemSelector));
        if (0 === $boxList.length) {
            clog.error("获取当前列表页所有item的番号信息失败!");
            return [];
        }
        const results = [];
        $boxList.each(((index, element) => {
            const $box2 = $(element);
            try {
                const carInfo = this.getBoxCarInfo($box2);
                results.push(carInfo);
            } catch (error) {
                clog.error("[getBoxCarInfoList] 提取单个 boxCar 信息失败:", error.message, "元素索引:", index);
            }
        }));
        return results;
    }
    checkDuplicateCarNumbers(currentList, newList) {
        if (!isJavDb) return !1;
        if (!currentList || 0 === currentList.length || !newList || 0 === newList.length) return !1;
        const currentCarNums = new Set(currentList.map((item => item.carNum)).filter((n => n)));
        if (0 === currentCarNums.size) return !1;
        let consecutiveDuplicates = 0;
        for (let i = 0; i < newList.length; i++) {
            const newCarNum = newList[i] ? newList[i].carNum : null;
            if (newCarNum && currentCarNums.has(newCarNum)) {
                consecutiveDuplicates++;
                if (consecutiveDuplicates >= 2) {
                    clog.warn("警告: 检测到连续番号信息重复, 该类别可能已被限制页码。");
                    return !0;
                }
            } else consecutiveDuplicates = 0;
        }
        return !1;
    }
}

class DetailPagePlugin extends BasePlugin {
    getName() {
        return "DetailPagePlugin";
    }
    constructor() {
        super();
    }
    handle() {
        window.isDetailPage && $(".video-meta-panel a").each((function() {
            const href = $(this).attr("href");
            href && (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("/")) && $(this).attr("target", "_blank");
        }));
    }
}

const selectDefaultQuality = (dmmVideoQualityList, intendedDefault) => {
    if (!dmmVideoQualityList || 0 === dmmVideoQualityList.length) return null;
    const availableSet = new Set(dmmVideoQualityList);
    if (availableSet.has(intendedDefault)) return intendedDefault;
    const priorityOrder = qualityOptions.map((option => option.quality)).reverse();
    for (const quality of priorityOrder) if (availableSet.has(quality)) return quality;
    return dmmVideoQualityList[0];
}, CACHE_KEY = "jhs_dmm_video";

class DmmVideoFetcher {
    constructor(carNum2, showErrorMessages = !0) {
        this.carNum = carNum2;
        this.showErrorMessages = showErrorMessages;
    }
    _checkCache() {
        const cachedData = localStorage.getItem(CACHE_KEY) ? JSON.parse(localStorage.getItem(CACHE_KEY)) : {};
        if (cachedData[this.carNum]) {
            clog.debug("缓存中存在预览视频信息", cachedData[this.carNum]);
            return cachedData[this.carNum];
        }
        return null;
    }
    _updateCache(videoMap) {
        const cachedData = localStorage.getItem(CACHE_KEY) ? JSON.parse(localStorage.getItem(CACHE_KEY)) : {};
        cachedData[this.carNum] = videoMap;
        clog.debug("成功解析出预览视频并已缓存:", videoMap);
        localStorage.setItem(CACHE_KEY, JSON.stringify(cachedData));
    }
    async _searchContentIds() {
        const carNum2 = this.carNum, carNumNoHyphen = carNum2.replace(/-/g, ""), keywordAttempts = [ {
            keyword: carNum2.replace("-", "00"),
            name: "00-替换关键词"
        }, {
            keyword: carNum2,
            name: "原始番号关键词"
        }, {
            keyword: carNumNoHyphen,
            name: "无连字符关键词"
        } ], carNumLower = carNum2.toLowerCase();
        for (const attempt of keywordAttempts) {
            const {keyword: keyword, name: name2} = attempt, currentTempCarNumLower = keyword.toLowerCase(), apiUrl2 = `https://api.dmm.com/affiliate/v3/ItemList?${new URLSearchParams({
                api_id: "UrwskPfkqQ0DuVry2gYL",
                affiliate_id: "10278-996",
                output: "json",
                site: "FANZA",
                sort: "match",
                keyword: keyword
            }).toString()}`;
            let response;
            try {
                response = await gmHttp.get(apiUrl2);
            } catch (e) {
                clog.error(`API 请求失败，跳过 ${name2}:`, e);
                continue;
            }
            if (!response || !response.result || !response.result.result_count) {
                clog.debug(`使用 ${name2} (${keyword}) 进行 API 搜索 返回无结果，尝试下一个关键词。`);
                continue;
            }
            const newItems = [];
            for (const item of response.result.items) {
                if (newItems.length >= 2) break;
                const contentId = item.content_id || "", makerProduct = item.maker_product || "";
                if (contentId.includes(currentTempCarNumLower.replace("-", "")) || carNumLower === makerProduct.toLowerCase() || contentId.includes(carNumNoHyphen.toLowerCase())) {
                    newItems.push({
                        serviceCode: item.service_code,
                        floorCode: item.floor_code,
                        contentId: contentId,
                        pageUrl: item.URL
                    });
                    clog.debug(`[${name2}] cid|makerProduct 匹配成功:`, contentId, makerProduct);
                }
            }
            if (newItems.length > 0) {
                clog.debug(`--- 成功通过 ${name2} 找到 Content IDs ---`);
                const $btn2 = $("#fanzaBtn");
                let url = `https://www.dmm.co.jp/search/=/searchstr=${keyword}`, type = "single";
                if (newItems.length > 1) {
                    $btn2.attr("href", url);
                    $btn2.append('<span class="site-tag" style="top:-15px">多结果</span>');
                    $btn2.css("backgroundColor", "#7bc73b");
                    type = "multiple";
                } else {
                    url = newItems[0].pageUrl;
                    $btn2.attr("href", url);
                    $btn2.css("backgroundColor", "#7bc73b");
                }
                const dmmCacheKey = "jhs_other_site_dmm", dmmCacheData = localStorage.getItem(dmmCacheKey) ? JSON.parse(localStorage.getItem(dmmCacheKey)) : {};
                dmmCacheData[this.carNum] = {
                    type: type,
                    url: url
                };
                localStorage.setItem(dmmCacheKey, JSON.stringify(dmmCacheData));
                return newItems;
            }
            clog.debug(`[${name2}] API 返回结果数 ${response.result.result_count}，但无精确匹配的 Content ID。`);
        }
        clog.warn("所有关键词尝试均未找到匹配的Content ID, 解析Dmm视频失败");
        const $btn = $("#fanzaBtn");
        $btn.attr("href", `https://www.dmm.co.jp/search/=/searchstr=${this.carNum}`);
        $btn.attr("title", "未查询到, 点击前往搜索页");
        $btn.css("backgroundColor", "#de3333");
        return null;
    }
    async _extractTrailerLinks({contentId: contentId, serviceCode: serviceCode, floorCode: floorCode}) {
        const trailerPageUrl = `https://www.dmm.co.jp/service/digitalapi/-/html5_player/=/cid=${contentId}/mtype=AhRVShI_/service=${serviceCode}/floor=${floorCode}/mode=/`, htmlContent = await gmHttp.get(trailerPageUrl, null, {
            "accept-language": "ja-JP,ja;q=0.9",
            Cookie: "age_check_done=1"
        });
        if ("string" != typeof htmlContent) {
            clog.error(htmlContent);
            throw new Error("解析播放页内容失败, 非文本内容");
        }
        if (htmlContent.includes("このサービスはお住まいの地域からは")) throw new Error("节点不可用，请将DMM域名分流到日本ip");
        const match = htmlContent.match(/const\s+args\s+=\s+(.*);/);
        if (!match) throw new Error("未在脚本中找到 const args = ... 变量");
        let bitrates;
        try {
            ({bitrates: bitrates} = JSON.parse(match[1]));
        } catch (e) {
            throw new Error(`解析播放器脚本 JSON 失败: ${e.message}`);
        }
        const finalQualityMap = {}, qualityKeys = qualityOptions.map((o => o.quality)).join("|"), qualityNameRegex = new RegExp(`(${qualityKeys})\\.mp4$`);
        if (!Array.isArray(bitrates)) {
            clog.error("解析画质链接失败: bitrates 字段不是一个数组或不存在");
            throw new Error("解析画质链接失败: bitrates 字段不是一个数组或不存在");
        }
        clog.debug("原始数据返回:", bitrates);
        for (const item of bitrates) {
            const url = null == item ? void 0 : item.src;
            if (!url || "string" != typeof url || !url.endsWith(".mp4")) continue;
            const qualityMatch = url.match(qualityNameRegex);
            let qualityKey = "";
            qualityMatch && qualityMatch[1] && (qualityKey = qualityMatch[1]);
            qualityKey && !finalQualityMap[qualityKey] && (finalQualityMap[qualityKey] = url);
        }
        if (0 === Object.keys(finalQualityMap).length) throw new Error("未找到匹配要求的预览画质视频");
        return finalQualityMap;
    }
    async fetchVideo() {
        const cachedResult = this._checkCache();
        if (cachedResult) return cachedResult;
        let contentItems;
        try {
            const testCarNum = this.carNum.toLowerCase();
            if (testCarNum.startsWith("heyzo") || /^(n\d+|\d+(-\d+)*)$/.test(testCarNum) || /^n\d+$/.test(testCarNum)) throw new Error("无码番号类型, 取消dmm解析");
            if (this.carNum.includes("VR-")) throw new Error("VR类型, 取消dmm解析");
            contentItems = await this._searchContentIds();
        } catch (e) {
            clog.error("DMM API 搜索失败:", e);
            const $btn = $("#fanzaBtn");
            $btn.attr("href", `https://www.dmm.co.jp/search/=/searchstr=${this.carNum}`);
            $btn.attr("title", "未查询到, 点击前往搜索页");
            $btn.css("backgroundColor", "#de3333");
            return null;
        }
        if (!contentItems || 0 === contentItems.length) return null;
        try {
            const finalVideoMap = await Promise.any(contentItems.map((item => this._extractTrailerLinks(item))));
            this._updateCache(finalVideoMap);
            return finalVideoMap;
        } catch (error) {
            const errors = error.errors || [ error ];
            if (errors.some((err => err.message.includes("节点不可用")))) this.showErrorMessages && show.error("节点不可用，请将DMM域名分流到日本ip"); else {
                const displayError = errors[0].message || errors[0];
                clog.error(`解析失败: ${displayError}`, errors);
                this.showErrorMessages && show.error(`解析失败: ${displayError}`);
            }
            const $btn = $("#fanzaBtn");
            $btn.attr("href", `https://www.dmm.co.jp/search/=/searchstr=${this.carNum}`);
            $btn.attr("title", "未查询到, 点击前往搜索页");
            $btn.css("backgroundColor", "#de3333");
            return null;
        }
    }
}

const getDmmVideo = async (carNum2, showErrorMessages = !0) => new DmmVideoFetcher(carNum2, showErrorMessages).fetchVideo();

class PreviewVideoPlugin extends BasePlugin {
    getName() {
        return "PreviewVideoPlugin";
    }
    async initCss() {
        return "\n            .video-control-btn {\n                min-width:120px;\n                padding: 7px 12px;\n                font-size: 12px;\n                background: rgba(0,0,0,0.7);\n                color: white;\n                border: none;\n                border-radius: 4px;\n                cursor: pointer;\n            }\n            .video-control-btn.active {\n                background-color: #1890ff;\n                color: white;\n                font-weight: bold;\n                border: 2px solid #096dd9;\n            }\n            \n            #preview-video-box.fancybox__content {\n                width: 85% !important;\n            }\n            \n            .fancybox__container{\n                z-index: 99999999!important\n            }\n        ";
    }
    async handle() {
        if (!isDetailPage) return;
        $("#preview-video-box video").attr("id", "preview-video");
        let settingObj = await storageManager.getSetting();
        this.filterHotKey = settingObj.filterHotKey;
        this.favoriteHotKey = settingObj.favoriteHotKey;
        this.speedVideoHotKey = settingObj.speedVideoHotKey;
        const $previewVideo = $("#preview-video");
        $previewVideo.removeAttr("width height").css({
            width: "",
            height: ""
        });
        let $preview = $(".preview-video-container");
        $preview.on("click", (event => {
            utils.loopDetector((() => $(".fancybox__content #preview-video").length > 0), (() => {
                this.handleVideo().then();
            }));
        }));
        if (!$previewVideo.attr("src") && $previewVideo.attr("data-url")) {
            const url = $previewVideo.attr("data-url");
            $previewVideo.attr("back-data-url", url);
            $previewVideo.removeAttr("data-url");
        }
        await storageManager.getSetting("enableLoadPreviewVideo", YES) !== YES || currentHref.includes("autoPlay=1") || this.initDmm().then();
        let href = window.location.href;
        (href.includes("gallery-1") || href.includes("gallery-2")) && utils.loopDetector((() => $(".fancybox__content #preview-video").length > 0), (() => {
            $(".fancybox__content #preview-video").length > 0 && this.handleVideo().then();
        }));
        href.includes("autoPlay=1") && $preview.length > 0 && $preview[0].click();
    }
    async initDmm() {
        try {
            const dmmVideoMap = await getDmmVideo(this.getPageInfo().carNum, !1), $previewVideoEL = $("#preview-video");
            if (!dmmVideoMap) {
                $previewVideoEL.attr("data-url", $previewVideoEL.attr("back-data-url"));
                return;
            }
            let settingDefaultVideoQuality = await storageManager.getSetting("videoQuality");
            clog.debug("解析其它画质预览视频", "设置-期望画质", settingDefaultVideoQuality);
            const defaultVideoUrl = dmmVideoMap[selectDefaultQuality(Object.keys(dmmVideoMap), settingDefaultVideoQuality)];
            clog.log("切换其它画质预览视频: ", defaultVideoUrl);
            const videoEl = $previewVideoEL.length ? $previewVideoEL[0] : null, isVideoElementHidden = !videoEl || utils.isHidden($previewVideoEL);
            if ($previewVideoEL.length) {
                if (videoEl) {
                    const currentTime = videoEl.currentTime;
                    $previewVideoEL.attr("src", defaultVideoUrl);
                    if (!isVideoElementHidden) {
                        clog.debug("播放器已手动打开, 变更进度条");
                        videoEl.currentTime = currentTime;
                        videoEl.play();
                    }
                }
            } else {
                clog.debug("JavDB没有视频播放元素, 开始创建...");
                const videoCoverSrc = $(".column-video-cover img").attr("src");
                $(".preview-images").prepend(`\n                    <a class="preview-video-container" data-fancybox="gallery" href="#preview-video-box">\n                        <span>預告片</span>\n                        <img src="${videoCoverSrc}" class="video-cover" style="width: 150px; height: auto;" alt="">\n                    </a>\n                `);
                $("#preview-video").length || $(".preview-video-container").after('\n                        <video id="preview-video" playsinline controls muted preload="auto" loop style="display:none"> </video>\n                    ');
                $(".preview-video-container").on("click", (event => {
                    utils.loopDetector((() => $(".fancybox__content #preview-video").length > 0), (async () => {
                        await this.handleVideo();
                    }));
                }));
            }
        } catch (error) {
            clog.error("预加载dmm失败:", error);
        }
    }
    async handleVideo() {
        if (await storageManager.getSetting("enableLoadPreviewVideo", YES) === NO) return;
        const $videoEl = $("#preview-video");
        if (!$videoEl.length) return;
        if ($("#video-bottom-toolbar").length) return;
        const $videoContainer = $videoEl.parent();
        $videoContainer.css("position", "relative");
        const videoEl = $videoEl[0], jhs_videoMuted = localStorage.getItem("jhs_videoMuted");
        jhs_videoMuted && (videoEl.muted = "yes" === jhs_videoMuted);
        videoEl.addEventListener("volumechange", (function() {
            localStorage.setItem("jhs_videoMuted", videoEl.muted ? "yes" : "no");
        }));
        videoEl.play();
        let carNum2 = this.getPageInfo().carNum;
        const dmmVideoMap = await getDmmVideo(carNum2);
        let $bottomToolbar = $("<div></div>").attr("id", "video-bottom-toolbar").css({
            display: "flex",
            gap: "5px",
            "align-items": "center",
            "flex-wrap": "wrap",
            margin: "20px 0"
        }), $qualityButtonGroup = $("<div></div>").css({
            display: "flex",
            gap: "5px",
            "align-items": "center"
        }), defaultVideoQuality = null;
        if (dmmVideoMap) {
            let storedQuality = await storageManager.getSetting("videoQuality");
            defaultVideoQuality = selectDefaultQuality(Object.keys(dmmVideoMap), storedQuality);
            let defaultVideoUrl = dmmVideoMap[defaultVideoQuality];
            if ($videoEl.attr("src") !== defaultVideoUrl) {
                $videoEl.attr("src", defaultVideoUrl);
                videoEl.load();
                videoEl.play();
            }
            qualityOptions.forEach((option => {
                let dmmVideoUrl = dmmVideoMap[option.quality];
                if (dmmVideoUrl) {
                    const isActive = defaultVideoQuality === option.quality;
                    let qualityButton = $(`\n                    <button class="video-control-btn${isActive ? " active" : ""}" \n                            id="${option.id}" \n                            data-quality="${option.quality}"\n                            data-video-src="${dmmVideoUrl}"\n                            style="min-width: 40px; border: 1px solid #ccc; background-color: ${isActive ? "#007bff" : "#fff"}; color: ${isActive ? "white" : "black"};">\n                        ${option.text}\n                    </button>\n                `);
                    $qualityButtonGroup.append(qualityButton);
                }
            }));
        }
        $bottomToolbar.append($qualityButtonGroup);
        let $functionButtonGroup = $("<div></div>").css({
            display: "flex",
            gap: "5px",
            "align-items": "center",
            "margin-left": "auto"
        }), filterButton = $(`<button class="menu-btn" id="video-filterBtn" style="min-width: 120px; background-color:#de3333;">屏蔽 ${this.filterHotKey ? "(" + this.filterHotKey + ")" : ""}</button>`);
        $functionButtonGroup.append(filterButton);
        let favoriteButton = $(`<button class="menu-btn" id="video-favoriteBtn" style="min-width: 120px; background-color:#25b1dc;">收藏 ${this.favoriteHotKey ? "(" + this.favoriteHotKey + ")" : ""}</button>`);
        $functionButtonGroup.append(favoriteButton);
        let speedButton = $(`<button class="menu-btn" id="speed-btn" style="min-width: 120px; background-color:#76b45d;">快进 ${this.speedVideoHotKey ? "(" + this.speedVideoHotKey + ")" : ""}</button>`);
        $functionButtonGroup.append(speedButton);
        $bottomToolbar.append($functionButtonGroup);
        $videoContainer.append($bottomToolbar);
        $bottomToolbar.on("click", ".video-control-btn", (async e => {
            const $button = $(e.currentTarget), videoSrc = $button.data("video-src");
            if (!$button.hasClass("active")) try {
                const currentTime = videoEl.currentTime;
                $videoEl.attr("src", videoSrc);
                videoEl.load();
                videoEl.currentTime = currentTime;
                await videoEl.play();
                $bottomToolbar.find(".video-control-btn").removeClass("active").css({
                    "background-color": "#fff",
                    color: "black"
                });
                $button.addClass("active").css({
                    "background-color": "#007bff",
                    color: "white"
                });
            } catch (error) {
                console.error("切换画质失败:", error);
            }
        }));
        $("#speed-btn").on("click", (() => {
            this.getBean("DetailPageButtonPlugin").speedVideo();
        }));
        utils.rightClick(document.body, "#speed-btn", (event => {
            this.getBean("DetailPageButtonPlugin").filterOne(event);
        }));
        $("#video-filterBtn").on("click", (event => {
            this.getBean("DetailPageButtonPlugin").filterOne(event);
        }));
        $("#video-favoriteBtn").on("click", (event => {
            this.getBean("DetailPageButtonPlugin").favoriteOne(event);
        }));
    }
}

const _HotkeyManager = class _HotkeyManager {
    constructor() {
        if (new.target === _HotkeyManager) throw new Error("HotkeyManager cannot be instantiated.");
    }
    static registerHotkey(hotkeyString, callback, keyupCallback = null) {
        if (Array.isArray(hotkeyString)) {
            let id_list = [];
            hotkeyString.forEach((hotkey => {
                if (!this.isHotkeyFormat(hotkey)) throw new Error("快捷键格式错误");
                let id = this.recordHotkey(hotkey, callback, keyupCallback);
                id_list.push(id);
            }));
            return id_list;
        }
        if (!this.isHotkeyFormat(hotkeyString)) throw new Error("快捷键格式错误");
        return this.recordHotkey(hotkeyString, callback, keyupCallback);
    }
    static recordHotkey(hotkeyString, callback, keyupCallback) {
        let id = Math.random().toString(36).substr(2);
        this.registerHotKeyMap.set(id, {
            hotkeyString: hotkeyString,
            callback: callback,
            keyupCallback: keyupCallback
        });
        return id;
    }
    static unregisterHotkey(id) {
        this.registerHotKeyMap.has(id) && this.registerHotKeyMap.delete(id);
    }
    static isHotkeyFormat(hotkeyString) {
        return hotkeyString.toLowerCase().split("+").map((k => k.trim())).every((k => [ "ctrl", "shift", "alt" ].includes(k) || 1 === k.length));
    }
    static judgeHotkey(hotkeyString, event) {
        const keyList = hotkeyString.toLowerCase().split("+").map((k => k.trim())), ctrl = keyList.includes("ctrl"), shift = keyList.includes("shift"), alt = keyList.includes("alt"), key = keyList.find((k => "ctrl" !== k && "shift" !== k && "alt" !== k));
        return (this.isMac ? event.metaKey : event.ctrlKey) === ctrl && event.shiftKey === shift && event.altKey === alt && event.key.toLowerCase() === key;
    }
};

__publicField(_HotkeyManager, "isMac", 0 === navigator.platform.indexOf("Mac"));

__publicField(_HotkeyManager, "registerHotKeyMap", new Map);

__publicField(_HotkeyManager, "handleKeydown", (event => {
    for (const [id, data] of _HotkeyManager.registerHotKeyMap) {
        let hotkeyString = data.hotkeyString, callback = data.callback;
        _HotkeyManager.judgeHotkey(hotkeyString, event) && callback(event);
    }
}));

__publicField(_HotkeyManager, "handleKeyup", (event => {
    for (const [id, data] of _HotkeyManager.registerHotKeyMap) {
        let hotkeyString = data.hotkeyString, keyupCallback = data.keyupCallback;
        keyupCallback && (_HotkeyManager.judgeHotkey(hotkeyString, event) && keyupCallback(event));
    }
}));

let HotkeyManager = _HotkeyManager;

document.addEventListener("keydown", (event => {
    HotkeyManager.handleKeydown(event);
}));

document.addEventListener("keyup", (event => {
    HotkeyManager.handleKeyup(event);
}));

class JavTrailersPlugin extends BasePlugin {
    getName() {
        return "JavTrailersPlugin";
    }
    constructor() {
        super();
        this.hasBand = !1;
    }
    handle() {
        let href = window.location.href;
        if (!href.includes("handle=1")) return;
        if ($("h1:contains('Page not found')").length) {
            console.log("番号无法匹配, 跳搜索");
            let keyword = href.split("?")[0].split("video/")[1].toLowerCase().replace("00", "-");
            window.location.href = "/search/" + encodeURIComponent(keyword) + window.location.search;
            return;
        }
        let findList = $(".videos-list .video-link").toArray();
        if (findList.length) {
            const keyword = href.split("?")[0].split("search/")[1].toLowerCase(), matchedLink = findList.find((el => $(el).find(".vid-title").text().toLowerCase().includes(keyword)));
            if (matchedLink) {
                window.location.href = $(matchedLink).attr("href") + window.location.search;
                return;
            }
        }
        this.handlePlayJavTrailers();
        $("#videoPlayerContainer").on("click", (() => {
            this.handlePlayJavTrailers();
        }));
        window.addEventListener("message", (event => {
            let videoEl = document.getElementById("vjs_video_3_html5_api");
            videoEl && (videoEl.currentTime += 5);
        }));
        const urlParams = new URLSearchParams(window.location.search), filterHotKey = urlParams.get("filterHotKey"), favoriteHotKey = urlParams.get("favoriteHotKey"), speedVideoHotKey = urlParams.get("speedVideoHotKey");
        filterHotKey && HotkeyManager.registerHotkey(filterHotKey, (() => window.parent.postMessage(filterHotKey, "*")));
        favoriteHotKey && HotkeyManager.registerHotkey(favoriteHotKey, (() => window.parent.postMessage(favoriteHotKey, "*")));
        speedVideoHotKey && HotkeyManager.registerHotkey(speedVideoHotKey, (() => {
            const videoEl = document.getElementById("vjs_video_3_html5_api");
            videoEl && (videoEl.currentTime += 5);
        }));
    }
    handlePlayJavTrailers() {
        if (!this.hasBand) {
            utils.loopDetector((() => 0 !== $("#vjs_video_3_html5_api").length), (() => {
                setTimeout((() => {
                    this.hasBand = !0;
                    let videoEl = document.getElementById("vjs_video_3_html5_api");
                    console.log(videoEl);
                    videoEl.play();
                    videoEl.currentTime = 5;
                    videoEl.addEventListener("timeupdate", (function() {
                        videoEl.currentTime >= 14 && videoEl.currentTime < 16 && (videoEl.currentTime += 2);
                    }));
                    $("#vjs_video_3_html5_api").css({
                        position: "fixed",
                        width: "100vw",
                        height: "100vh",
                        objectFit: "cover",
                        zIndex: "999999999"
                    });
                    $(".vjs-control-bar").css({
                        position: "fixed",
                        bottom: "20px",
                        zIndex: "999999999"
                    });
                }), 100);
            }));
            utils.loopDetector((() => $("#vjs_video_3 canvas").length > 0), (() => {
                0 !== $("#vjs_video_3 canvas").length && $("#vjs_video_3 canvas").css({
                    position: "fixed",
                    width: "100vw",
                    height: "100vh",
                    objectFit: "cover",
                    top: "0",
                    right: "0",
                    zIndex: "999999998"
                });
            }));
        }
    }
}

class SubTitleCatPlugin extends BasePlugin {
    getName() {
        return "SubTitleCatPlugin";
    }
    handle() {
        $(".t-banner-inner").hide();
        $("#navbar").hide();
        let keyword = new URLSearchParams(window.location.search).get("search").toLowerCase(), findList = $(".sub-table tr td a").toArray(), visibleCount = 0;
        findList.forEach((el => {
            let item = $(el);
            item.text().toLowerCase().includes(keyword) ? visibleCount++ : item.parent().parent().hide();
        }));
        0 === visibleCount && show.error("该番号无字幕!");
        const $secTitle = $(".sec-title"), newHTML = $secTitle.html().replace(/^\d+/, visibleCount);
        $secTitle.html(newHTML);
    }
}

class Fc2Plugin extends BasePlugin {
    getName() {
        return "Fc2Plugin";
    }
    async initCss() {
        return "\n            <style>\n                /* 弹层样式 */\n                .movie-detail-layer .layui-layer-title {\n                    font-size: 18px;\n                    color: #333;\n                    background: #f8f8f8;\n                }\n                \n                \n                /* 容器样式 */\n                .movie-detail-container {\n                    margin: 40px;\n                    height: 100%;\n                    background: #fff;\n                }\n                \n                .movie-poster-container {\n                    flex: 0 0 60%;\n                    padding: 15px;\n                }\n                \n                .right-box {\n                    flex: 1;\n                    padding: 20px;\n                    overflow-y: auto;\n                }\n                \n                /* 预告片iframe */\n                .movie-trailer {\n                    width: 100%;\n                    height: 100%;\n                    min-height: 400px;\n                    background: #000;\n                    border-radius: 4px;\n                }\n                \n                /* 电影信息样式 */\n                .movie-title {\n                    font-size: 24px;\n                    margin-bottom: 15px;\n                    color: #333;\n                }\n                \n                .movie-meta {\n                    margin-bottom: 20px;\n                    color: #666;\n                }\n                \n                .movie-meta span {\n                    margin-right: 15px;\n                }\n                \n                /* 演员列表 */\n                .actor-list {\n                    display: flex;\n                    flex-wrap: wrap;\n                    gap: 8px;\n                    margin-top: 10px;\n                }\n                \n                .actor-tag {\n                    padding: 4px 12px;\n                    background: #f0f0f0;\n                    border-radius: 15px;\n                    font-size: 12px;\n                    color: #555;\n                }\n                \n                /* 图片列表 */\n                .image-list {\n                    display: flex;\n                    flex-wrap: wrap;\n                    gap: 10px;\n                    margin-top: 10px;\n                }\n                \n                .movie-image-thumb {\n                    width: 120px;\n                    height: 80px;\n                    object-fit: cover;\n                    border-radius: 4px;\n                    cursor: pointer;\n                    transition: transform 0.3s;\n                }\n                \n                .movie-image-thumb:hover {\n                    transform: scale(1.05);\n                }\n                \n                /* 加载中和错误状态 */\n                .search-loading, .movie-error {\n                    padding: 40px;\n                    text-align: center;\n                    color: #999;\n                }\n                \n                .movie-error {\n                    color: #f56c6c;\n                }\n                \n                .fancybox-container{\n                    z-index:99999999\n                 }\n                 \n                 \n                 /* 错误提示样式 */\n                .movie-not-found, .movie-error {\n                    text-align: center;\n                    padding: 30px;\n                    color: #666;\n                }\n                \n                .movie-not-found h3, .movie-error h3 {\n                    color: #f56c6c;\n                    margin: 15px 0;\n                }\n                \n                .icon-warning, .icon-error {\n                    font-size: 50px;\n                    color: #e6a23c;\n                }\n                \n                .icon-error {\n                    color: #f56c6c;\n                }\n                \n                .fc2-movie-panel-info .panel-block {\n                    padding: 0 !important;\n                }\n            </style>\n        ";
    }
    handle() {}
    openFc2Dialog(movieId, carNum2, href) {
        let tempCarNum = carNum2.replace("FC2-", "");
        if (href.includes("123av")) {
            this.getBean("Fc2By123AvPlugin").open123AvFc2Dialog(carNum2, href);
            return;
        }
        layer.open({
            type: 1,
            title: carNum2,
            content: '\n            <div class="movie-detail-container">\n                \x3c!--<div class="movie-poster-container">\n                    <iframe class="movie-trailer" frameborder="0" allowfullscreen scrolling="no"></iframe>\n                </div>--\x3e\n               \x3c!-- <div class="right-box">--\x3e\n                    <div class="movie-info-container">\n                        <div class="search-loading">加载中...</div>\n                    </div>\n                    \n                    <div class="movie-panel-info fc2-movie-panel-info" style="margin-top:20px"><strong>第三方资源: </strong></div>\n                    \n                    <div style="margin: 30px 0">\n                        <a id="filterBtn" class="menu-btn" style="background-color:#de3333"><span>🚫 屏蔽</span></a>\n                        <a id="favoriteBtn" class="menu-btn" style="background-color:#25b1dc"><span>⭐ 收藏</span></a>\n                        <a id="hasDownBtn" class="menu-btn" style="background-color:#7bc73b"><span>📥️ 已下载</span></a>\n                        <a id="hasWatchBtn" class="menu-btn" style="background-color:#d7a80c;"><span>🔍 已观看</span></a>\n                        \n                        <a id="search-subtitle-btn" class="menu-btn fr-btn" style="background:linear-gradient(to bottom, #8d5656, rgb(196,159,91))">\n                            <span>字幕 (SubTitleCat)</span>\n                        </a>\n                        <a id="xunLeiSubtitleBtn" class="menu-btn fr-btn" style="background:linear-gradient(to left, #375f7c, #2196F3)">\n                            <span>字幕 (迅雷)</span>\n                        </a>\n                        <a id="magnetSearchBtn" class="menu-btn fr-btn" style="width: 120px; background: linear-gradient(to right, rgb(245,140,1), rgb(84,161,29)); color: white; text-align: center; padding: 8px 0;">\n                            <span>磁力搜索</span>\n                        </a>\n                    </div>\n                    <div class="message video-panel" style="margin-top:20px">\n                        <div id="magnets-content" class="magnet-links" style="margin: 0 0.75rem">\n                            <div class="search-loading">加载中...</div>\n                        </div>\n                    </div>\n                    <div id="reviews-content">\n                    </div>\n                    <div id="related-content">\n                    </div>\n                    <span id="data-actress" style="display: none"></span>\n                \x3c!--</div>--\x3e\n            </div>\n        ',
            area: utils.getResponsiveArea([ "70%", "90%" ]),
            skin: "movie-detail-layer",
            scrollbar: !1,
            success: (layero, index) => {
                this.loadData(movieId, carNum2);
                $("#favoriteBtn").on("click", (async event => {
                    const actress = $("#data-actress").text(), publishTime = $("#data-releaseDate").text();
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: href,
                        names: actress,
                        actionType: Status_FAVORITE,
                        publishTime: publishTime
                    });
                    window.refresh();
                    layer.closeAll();
                }));
                $("#filterBtn").on("click", (event => {
                    utils.q(event, `是否屏蔽${carNum2}?`, (async () => {
                        const actress = $("#data-actress").text(), publishTime = $("#data-releaseDate").text();
                        await storageManager.saveCar({
                            carNum: carNum2,
                            url: href,
                            names: actress,
                            actionType: Status_FILTER,
                            publishTime: publishTime
                        });
                        window.refresh();
                        layer.closeAll();
                        window.location.href.includes("collection_codes?movieId") && utils.closePage();
                    }));
                }));
                $("#hasDownBtn").on("click", (async event => {
                    const actress = $("#data-actress").text(), publishTime = $("#data-releaseDate").text();
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: href,
                        names: actress,
                        actionType: Status_HAS_DOWN,
                        publishTime: publishTime
                    });
                    window.refresh();
                    layer.closeAll();
                }));
                $("#hasWatchBtn").on("click", (async event => {
                    const actress = $("#data-actress").text(), publishTime = $("#data-releaseDate").text();
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: href,
                        names: actress,
                        actionType: Status_HAS_WATCH,
                        publishTime: publishTime
                    });
                    window.refresh();
                    layer.closeAll();
                }));
                $("#search-subtitle-btn").on("click", (event => utils.openPage(`https://subtitlecat.com/index.php?search=${carNum2}`, carNum2, !1, event)));
                $("#xunLeiSubtitleBtn").on("click", (() => this.getBean("DetailPageButtonPlugin").searchXunLeiSubtitle(carNum2)));
                $("#magnetSearchBtn").on("click", (() => {
                    let magnetHub = this.getBean("MagnetHubPlugin").createMagnetHub(carNum2);
                    layer.open({
                        type: 1,
                        title: "磁力搜索",
                        content: '<div id="magnetHubBox"></div>',
                        area: utils.getResponsiveArea([ "60%", "80%" ]),
                        scrollbar: !1,
                        success: () => {
                            $("#magnetHubBox").append(magnetHub);
                        }
                    });
                }));
                this.getBean("OtherSitePlugin").loadOtherSite(tempCarNum, carNum2).then();
                utils.setupEscClose(index);
            },
            end() {
                window.location.href.includes("collection_codes?movieId") && utils.closePage();
            }
        });
    }
    loadData(movieId, carNum2) {
        let tempCarNum = carNum2.replace("FC2-", "");
        this.handleMovieDetail(movieId);
        this.handleLongImg(tempCarNum);
        this.handleMagnets(movieId);
        this.getBean("ReviewPlugin").showReview(movieId, $("#reviews-content")).then();
        this.getBean("RelatedPlugin").showRelated($("#related-content"), movieId).then();
    }
    handleMovieDetail(movieId) {
        javDbApi.getMovieDetail(movieId).then((res => {
            const actors = res.actors || [], imgList = res.imgList || [];
            let actorsHtml = "";
            if (actors.length > 0) {
                let actress = "";
                for (let i = 0; i < actors.length; i++) {
                    let actor = actors[i];
                    actorsHtml += `<span class="actor-tag"><a href="/actors/${actor.id}" target="_blank">${actor.name}</a></span>`;
                    0 === actor.gender && (actress += actor.name + " ");
                }
                $("#data-actress").text(actress);
            } else actorsHtml = '<span class="no-data">暂无演员信息</span>';
            let imagesHtml = "";
            imagesHtml = Array.isArray(imgList) && imgList.length > 0 ? imgList.map(((img, index) => `\n                <a href="${img}" data-fancybox="movie-gallery" data-caption="剧照 ${index + 1}">\n                    <img src="${img}" class="movie-image-thumb"  alt=""/>\n                </a>\n            `)).join("") : '<div class="no-data">暂无剧照</div>';
            $(".movie-info-container").html(`\n                <h3 class="movie-title"><strong class="current-title">${res.title || "无标题"}</strong></h3>\n                <div class="movie-meta">\n                    <span><strong>番号: </strong>${res.carNum || "未知"}</span>\n                    <span><strong>年份: </strong>${res.releaseDate || "未知"}</span>\n                    <span><strong>评分: </strong>${res.score || "无"}</span>\n                    <span><strong>时长: </strong>${res.duration + " m" || "无"}</span>\n                </div>\n                <div class="movie-meta">\n                    <span>\n                        <strong>站点: </strong>\n                        <a href="https://fc2ppvdb.com/articles/${res.carNum.replace("FC2-", "")}" target="_blank">fc2ppvdb</a>\n                        <a style="margin-left: 5px;" href="https://adult.contents.fc2.com/article/${res.carNum.replace("FC2-", "")}/" target="_blank">fc2电子市场</a>\n                    </span>\n                </div>\n                <div class="movie-actors">\n                    <div class="actor-list"><strong>主演: </strong>${actorsHtml}</div>\n                </div>\n                <div class="movie-gallery" style="margin-top:10px">\n                    <strong>剧照: </strong>\n                    <div class="image-list">${imagesHtml}</div>\n                </div>\n                <div id="data-releaseDate" style="display: none">${res.releaseDate || ""}</div>\n            `);
            this.getBean("TranslatePlugin").translate(res.carNum, !1).then();
        })).catch((err => {
            console.error(err);
            $(".movie-info-container").html(`\n                <div class="movie-error">加载失败: ${err.message}</div>\n            `);
        }));
    }
    handleLongImg(carNum2) {
        utils.loopDetector((() => $(".movie-gallery .image-list").length > 0), (async () => {
            $(".movie-gallery .image-list").prepend(' <a class="tile-item screen-container" style="overflow:hidden;max-height: 150px;max-width:150px; text-align:center;"><div style="margin-top: 50px;color: #000;cursor: auto">正在加载缩略图</div></a> ');
            const screenShotPlugin = this.getBean("ScreenShotPlugin"), imgUrl = await screenShotPlugin.getScreenshot(carNum2);
            imgUrl && await screenShotPlugin.addImg("缩略图", imgUrl);
        }));
    }
    handleMagnets(movieId) {
        javDbApi.getMagnets(movieId).then((magnetList => {
            let magnetsHtml = "";
            if (magnetList.length > 0) for (let i = 0; i < magnetList.length; i++) {
                let magnet = magnetList[i], oddClass = "";
                i % 2 == 0 && (oddClass = "odd");
                magnetsHtml += `\n                        <div class="item columns is-desktop ${oddClass}">\n                            <div class="magnet-name column is-four-fifths">\n                                <a href="magnet:?xt=urn:btih:${magnet.hash}" title="右鍵點擊並選擇「複製鏈接地址」">\n                                    <span class="name">${magnet.name}</span>\n                                    <br>\n                                    <span class="meta">\n                                        ${(magnet.size / 1024).toFixed(2)}GB, ${magnet.files_count}個文件 \n                                     </span>\n                                    <br>\n                                    <div class="tags">\n                                        ${magnet.hd ? '<span class="tag is-primary is-small is-light">高清</span>' : ""}\n                                        ${magnet.cnsub ? '<span class="tag is-warning is-small is-light">字幕</span>' : ""}\n                                    </div>\n                                </a>\n                            </div>\n                            <div class="buttons column">\n                                <button class="button is-info is-small copy-to-clipboard" data-clipboard-text="magnet:?xt=urn:btih:${magnet.hash}" type="button">&nbsp;複製&nbsp;</button>\n                            </div>\n                            <div class="date column"><span class="time">${magnet.created_at}</span></div>\n                        </div>\n                    `;
            } else magnetsHtml = '<span class="no-data">暂无磁力信息</span>';
            $("#magnets-content").html(magnetsHtml);
            $(".buttons button[data-clipboard-text*='magnet:']").each(((i, el) => {
                $(el).parent().append($("<button>").text("115离线下载").addClass("button is-info is-small").click((async event => {
                    event.stopPropagation();
                    event.preventDefault();
                    let loadObj = loading();
                    try {
                        await this.getBean("WangPan115TaskPlugin").handleAddTask($(el).attr("data-clipboard-text"));
                    } catch (e) {
                        show.error("发生错误:" + e);
                        console.error(e);
                    } finally {
                        loadObj.close();
                    }
                })));
            }));
        })).catch((err => {
            console.error(err);
            $("#magnets-content").html(`\n                <div class="movie-error">加载失败: ${err.message}</div>\n            `);
        }));
    }
    async openFc2Page(movieId, carNum2, url) {
        const otherSitePlugin = this.getBean("OtherSitePlugin");
        await otherSitePlugin.getJavDbUrl();
        window.open(url);
    }
}

class HighlightMagnetPlugin extends BasePlugin {
    getName() {
        return "HighlightMagnetPlugin";
    }
    doFilterMagnet() {
        this.handleDb();
        this.handleBus();
    }
    handleDb() {
        if (!isJavDb) return;
        let magnetNameList = $("#magnets-content .name");
        if (0 === magnetNameList.length) return;
        const HIGH_QUALITY_KEYWORDS = [ "4k", "-c", "-u", "-uc" ];
        let hasHighQuality = !1;
        magnetNameList.each(((_, el) => {
            const $el = $(el), text = $el.text().toLowerCase(), isHighQuality = HIGH_QUALITY_KEYWORDS.some((keyword => text.includes(keyword)));
            $el.parent().parent().parent().addClass("magnet-row");
            text.includes("4k") && $el.css("color", "#f40");
            if (isHighQuality) {
                hasHighQuality = !0;
                $el.parent().parent().parent().addClass("high-quality");
            }
        }));
        hasHighQuality ? $("#magnets-content .magnet-row").not(".high-quality").hide() : $("#enable-magnets-filter").addClass("do-hide");
    }
    handleBus() {
        isJavBus && isDetailPage && utils.loopDetector((() => $("#magnet-table td a").length > 0), (() => {
            const rows = $("#magnet-table tr"), QUALITY_KEYWORDS = [ "4k", "-c", "-u", "-uc" ];
            let hasHighQuality = !1;
            rows.each(((_, row) => {
                const $row = $(row), $firstTd = $row.find("td:first-child"), $firstLink = $firstTd.find("a:first-child"), $secondLink = $firstTd.find("a:nth-child(2)"), linkText = $firstLink.text().toLowerCase();
                linkText.includes("4k") && $firstLink.css("color", "#f40");
                if (QUALITY_KEYWORDS.some((keyword => linkText.includes(keyword))) || $secondLink.length && $secondLink.text().includes("字幕")) {
                    hasHighQuality = !0;
                    $row.addClass("high-quality");
                }
            }));
            hasHighQuality ? rows.each(((_, row) => {
                const $row = $(row);
                $row.hasClass("high-quality") || $row.hide();
            })) : $("#enable-magnets-filter").addClass("do-hide");
        }));
    }
    showAll() {
        if (isJavDb) {
            $("#magnets-content .item").toArray().forEach((el => $(el).show()));
        }
        isJavBus && $("#magnet-table tr").toArray().forEach((el => $(el).show()));
    }
}

class FoldCategoryPlugin extends BasePlugin {
    getName() {
        return "FoldCategoryPlugin";
    }
    async initCss() {
        const settingObj = await storageManager.getSetting();
        return `\n            <style>\n                #tags a.tag, .tags a.tag {\n                    position:relative;\n                }\n                .highlight-btn {\n                    position: absolute;\n                    top: -10px;\n                    right: -10px;\n                    background-color: #4CAF50;\n                    color: white;\n                    border: none;\n                    border-radius: 50%;\n                    width: 24px;\n                    height: 24px;\n                    font-size: 14px;\n                    line-height: 24px;\n                    text-align: center;\n                    cursor: pointer;\n                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);\n                    display: none;\n                    z-index: 999;\n                }\n                /* 当父元素被高亮时，按钮变为其他颜色 */\n                .highlighted .highlight-btn {\n                    background-color: #FF5722;\n                }\n                /* 高亮状态下的标签样式 */\n                .highlighted {\n                    /* 浅黄色 */\n                    border: ${settingObj.highlightedTagNumber || 1}px solid ${settingObj.highlightedTagColor || "#ce2222"};\n                }\n            </style>\n        `;
    }
    async handle() {
        if (window.isListPage && !currentHref.includes("search_advanced")) {
            this.highlightTag();
            utils.loopDetector((() => $("#waitCheckBtn").length), (() => {
                this.createFoldBtn();
            }), 1, 1e4, !0);
            $("#tags .tag-category .tag-expand").each(((index, el) => {
                $(el).parent().hasClass("collapse") && el.click();
            }));
        }
    }
    highlightTag() {
        (async () => {
            const tags = await storageManager.getHighlightedTags();
            tags && tags.forEach((text => {
                $(`#tags a.tag:contains(${text})`).addClass("highlighted");
                $(`.tags a.tag:contains(${text})`).addClass("highlighted");
            }));
        })().then();
        $("#tags a.tag, .tags a.tag").hover((function() {
            const $tag = $(this), button = $('<button class="highlight-btn" title="高亮显示">★</button>');
            $tag.append(button);
            button.fadeIn(0);
        }), (function() {
            $(this).find(".highlight-btn").fadeOut(0, (function() {
                $(this).remove();
            }));
        }));
        $(document).on("click", ".highlight-btn", (async function(e) {
            e.stopPropagation();
            e.preventDefault();
            const $tag = $(this).closest("a.tag"), clonedTag = $tag.clone();
            clonedTag.find(".highlight-btn").remove();
            const tagText = clonedTag.text().trim().replace(/\s*\(\d+\)$/, "");
            let highlightedTags = await storageManager.getHighlightedTags();
            if (highlightedTags.includes(tagText)) {
                highlightedTags = highlightedTags.filter((item => item !== tagText));
                $tag.removeClass("highlighted");
            } else {
                highlightedTags.push(tagText);
                $tag.addClass("highlighted");
            }
            await storageManager.setHighlightedTags(highlightedTags);
        }));
    }
    async createFoldBtn() {
        const foldCategoryHotKey = await storageManager.getSetting("foldCategoryHotKey");
        let $subTags = $("#tags"), checkTagStr = $("#tags dl div.tag.is-info").map((function() {
            return $(this).text().replaceAll("\n", "").replaceAll(" ", "");
        })).get().join(" ");
        if (!checkTagStr) return;
        $(".tabs").append(`\n            <div style="display: flex;align-items: center;flex-grow:1;justify-content: flex-end;">\n                <div>已选分类: <span id="jhs-check-tag">${checkTagStr}</span></div>\n                <a class="menu-btn  main-tab-btn" id="foldCategoryBtn" style="background-color:#d23e60 !important;">\n                    <span></span>\n                    ${foldCategoryHotKey ? ` (${foldCategoryHotKey})` : ""}\n                    <i style="margin-left: 10px"></i>\n                </a>\n\n            </div>\n        `);
        let $section = $("h2.section-title");
        if ($section.length > 0) {
            $section.append('\n                <div id="foldCategoryBtn">\n                    <a class="menu-btn" style="background-color:#d23e60 !important;margin-left: 20px;border-bottom:none !important;border-radius:3px;">\n                        <span></span>\n                        <i style="margin-left: 10px"></i>\n                    </a>\n                </div>\n            ');
            $subTags = $("section > div > div.box");
        }
        if (!$subTags) return;
        let $foldCategoryBtn = $("#foldCategoryBtn"), isFolded = localStorage.getItem("jhs_foldCategory") === YES, [newText, newIcon] = isFolded ? [ "展开", "icon-angle-double-down" ] : [ "折叠", "icon-angle-double-up" ];
        $foldCategoryBtn.find("span").text(newText).end().find("i").attr("class", newIcon);
        window.location.href.includes("noFold=1") || $subTags[isFolded ? "hide" : "show"]();
        $foldCategoryBtn.on("click", (async event => {
            event.preventDefault();
            isFolded = !isFolded;
            localStorage.setItem("jhs_foldCategory", isFolded ? YES : NO);
            const [newText2, newIcon2] = isFolded ? [ "展开", "icon-angle-double-down" ] : [ "折叠", "icon-angle-double-up" ];
            $foldCategoryBtn.find("span").text(newText2).end().find("i").attr("class", newIcon2);
            $subTags[isFolded ? "hide" : "show"]();
        }));
    }
}

class ActressInfoPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "apiUrl", "https://ja.wikipedia.org/wiki/");
    }
    getName() {
        return "ActressInfoPlugin";
    }
    async handle() {
        "yes" === await storageManager.getSetting("enableLoadActressInfo", "yes") && this.loadActressInfo();
    }
    loadActressInfo() {
        this.handleDetailPage().then();
        this.handleStarPage().then();
    }
    async initCss() {
        return "\n            <style>\n                .info-tag {\n                    background-color: #ecf5ff;\n                    display: inline-block;\n                    height: 32px;\n                    padding: 0 10px;\n                    line-height: 30px;\n                    font-size: 12px;\n                    color: #409eff;\n                    border: 1px solid #d9ecff;\n                    border-radius: 4px;\n                    box-sizing: border-box;\n                    white-space: nowrap;\n                }\n            </style>\n        ";
    }
    async handleDetailPage() {
        if ($(".actress-info").length > 0) return;
        let nameList = $(".actor-female").map(((i, el) => $(el).text().trim())).get();
        nameList.length || (nameList = $('span[onmouseover*="star_"] a').map(((i, el) => $(el).text().trim())).get());
        if (!nameList.length) return;
        const cacheKey = "jhs_actress_info", cacheData = localStorage.getItem(cacheKey) ? JSON.parse(localStorage.getItem(cacheKey)) : {};
        let result = null, infoHtml = "";
        for (let i = 0; i < nameList.length; i++) {
            let name2 = nameList[i];
            result = cacheData[name2];
            if (!result) try {
                result = await this.searchInfo(name2);
                result && (cacheData[name2] = result);
            } catch (e) {
                console.error("该名称查询失败,尝试其它名称");
            }
            let contentHtml = "";
            contentHtml = result ? `\n                    <div class="panel-block actress-info">\n                        <strong style="margin-right: 5px;"><span style="user-select: all">${name2}</span>: </strong>\n                        <a href="${result.url}" style="margin-left: 5px" target="_blank">\n                            <span class="info-tag">${result.birthday} ${result.age}</span>\n                            <span class="info-tag">${result.height} ${result.weight}</span>\n                            <span class="info-tag">${result.threeSizeText} ${result.braSize}</span>\n                        </a>\n                    </div>\n                ` : `<div class="panel-block actress-info"><strong style="margin-right: 5px;"><span style="user-select: all">${name2}</span>: </strong><a href="${this.apiUrl + name2}" target="_blank">暂无此演员信息</a></div> `;
            infoHtml += contentHtml;
        }
        isJavDb ? $('strong:contains("演員")').parent().after(infoHtml) : $('span[onmouseover*="star_"]:first').parent().after(infoHtml);
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    }
    async handleStarPage() {
        if ($(".actress-info").length > 0) return;
        let nameList = [], $actor = $(".actor-section-name");
        $actor.length && $actor.text().trim().split(",").forEach((name2 => {
            nameList.push(name2.trim());
        }));
        let $sectionMeta = $(".section-meta:not(:contains('影片'))");
        $sectionMeta.length && $sectionMeta.text().trim().split(",").forEach((name2 => {
            nameList.push(name2.trim());
        }));
        if (!nameList.length) return;
        const cacheKey = "jhs_actress_info", cacheData = localStorage.getItem(cacheKey) ? JSON.parse(localStorage.getItem(cacheKey)) : {};
        let result = null;
        for (let i = 0; i < nameList.length; i++) {
            let name2 = nameList[i];
            result = cacheData[name2];
            if (result) break;
            try {
                result = await this.searchInfo(name2);
            } catch (e) {
                console.error("该名称查询失败,尝试其它名称");
            }
            if (result) break;
        }
        result && nameList.forEach((name2 => {
            cacheData[name2] = result;
        }));
        let contentHtml = '<div class="actress-info" style="font-size: 17px; font-weight: normal; margin-top: 5px;">无此相关演员信息</div>';
        result && (contentHtml = `\n                <a class="actress-info" href="${result.url}" target="_blank">\n                    <div style="font-size: 17px; font-weight: normal; margin-top: 5px;">\n                        <div style="display: flex; margin-bottom: 10px;">\n                            <span style="width: 300px;">出生日期: ${result.birthday}</span>\n                            <span style="width: 200px;">年龄: ${result.age}</span>\n                            <span style="width: 200px;">身高: ${result.height}</span>\n                        </div>\n                        <div style="display: flex; margin-bottom: 10px;">\n                            <span style="width: 300px;">体重: ${result.weight}</span>\n                            <span style="width: 200px;">三围: ${result.threeSizeText}</span>\n                            <span style="width: 200px;">罩杯: ${result.braSize}</span>\n                        </div>\n                    </div>\n                </a>\n            `);
        $actor.parent().append(contentHtml);
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    }
    async searchInfo(name2) {
        "三上悠亞" === name2 && (name2 = "三上悠亜");
        let url = this.apiUrl + name2;
        const html = await gmHttp.get(url), parser = new DOMParser, $dom = $(parser.parseFromString(html, "text/html"));
        let birthday = $dom.find('a[title="誕生日"]').parent().parent().find("td").text().trim(), age = $dom.find("th:contains('現年齢')").parent().find("td").text().trim() ? parseInt($dom.find("th:contains('現年齢')").parent().find("td").text().trim()) + "岁" : "", height = $dom.find('tr:has(a[title="身長"]) td').text().trim().split(" ")[0] + "cm", weight = $dom.find('tr:has(a[title="体重"]) td').text().trim().split("/")[1].trim();
        "― kg" === weight && (weight = "");
        return {
            birthday: birthday,
            age: age,
            height: height,
            weight: weight,
            threeSizeText: $dom.find('a[title="スリーサイズ"]').closest("tr").find("td").text().replace("cm", "").trim(),
            braSize: $dom.find('th:contains("ブラサイズ")').next("td").contents().first().text().trim(),
            url: url
        };
    }
}

class HitShowPlugin extends BasePlugin {
    constructor() {
        super();
        __publicField(this, "$contentBox", $(".section .container"));
    }
    getName() {
        return "HitShowPlugin";
    }
    handle() {}
    hookPage() {
        let $h2 = $("h2.section-title");
        $h2.contents().first().replaceWith("热播");
        $h2.css("marginBottom", "0");
        $(".empty-message").remove();
        $(".section .container .box").remove();
        $("#sort-toggle-btn").remove();
        this.$contentBox.append('<div class="tool-box" style="margin-top: 10px"></div>');
        this.$contentBox.append('<div class="movie-list h cols-4 vcols-8" style="margin-top: 10px"></div>');
    }
    async handlePlayback() {
        if (!window.location.href.includes("handlePlayback=1")) return;
        let period = new URLSearchParams(window.location.search).get("period");
        this.toolBar(period);
        this.hookPage();
        let $movieBox = $(".movie-list");
        $movieBox.html("");
        let loadObj = loading();
        try {
            const movies = await javDbApi.playback(period);
            let moviesHtml = javDbApi.markDataListHtml(movies);
            $movieBox.html(moviesHtml);
        } catch (e) {
            clog.error("发生错误:", e);
        } finally {
            loadObj.close();
        }
    }
    toolBar(period) {
        let conditionHtml = `\n            <div class="button-group" style="margin-top:18px">\n                <div class="buttons has-addons" id="conditionBox">\n                    <a style="padding:18px 18px !important;" class="button is-small ${"daily" === period ? "is-info" : ""}" href="/search_advanced?handlePlayback=1&period=daily">日榜</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"weekly" === period ? "is-info" : ""}" href="/search_advanced?handlePlayback=1&period=weekly">周榜</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"monthly" === period ? "is-info" : ""}" href="/search_advanced?handlePlayback=1&period=monthly">月榜</a>\n                </div>\n            </div>\n        `;
        this.$contentBox.append(conditionHtml);
    }
    getStarRating(score) {
        let stars = "";
        const fullStars = Math.floor(score);
        for (let i = 0; i < fullStars; i++) stars += '<i class="icon-star"></i>';
        for (let i = 0; i < 5 - fullStars; i++) stars += '<i class="icon-star gray"></i>';
        return stars;
    }
    loadScore(movies) {
        if (0 === movies.length) return;
        (async () => {
            for (const movie of movies) try {
                const movieId = movie.id;
                if (!$(`#score_${movieId}`).length) return;
                if ($(`#${movieId}`).is(":hidden")) continue;
                const cacheData = localStorage.getItem("jhs_score_info") ? JSON.parse(localStorage.getItem("jhs_score_info")) : {}, cached = cacheData[movieId];
                if (cached) {
                    this.appendScoreHtml(movieId, cached);
                    continue;
                }
                for (;!document.hasFocus(); ) await new Promise((r => setTimeout(r, 500)));
                const res = await javDbApi.getMovieDetail(movieId);
                let score = res.score, watchedCount = res.watchedCount, html = `\n                        <span class="value">\n                            <span class="score-stars">${this.getStarRating(score)}</span> \n                            &nbsp; ${score}分，由${watchedCount}人評價\n                        </span>\n                    `;
                this.appendScoreHtml(movieId, html);
                cacheData[movieId] = html;
                localStorage.setItem("jhs_score_info", JSON.stringify(cacheData));
                await new Promise((r => setTimeout(r, 500)));
            } catch (err) {
                clog.error(`🚨 解析评分数据失败 | 编号: ${movie.number}\n`, `错误详情: ${err.message}\n`, err.stack ? `调用栈:\n${err.stack}` : "");
            }
        })();
    }
    appendScoreHtml(movieId, scoreHtml) {
        let $scoreBox = $(`#score_${movieId}`);
        $scoreBox.length && "" === $scoreBox.html().trim() && $scoreBox.slideUp(0, (function() {
            $(this).html(scoreHtml).slideDown(500);
        }));
    }
}

class TOP250Plugin extends BasePlugin {
    constructor() {
        super();
        __publicField(this, "has_cnsub", "");
        __publicField(this, "$contentBox", $(".section .container"));
        __publicField(this, "movies", []);
    }
    getName() {
        return "TOP250Plugin";
    }
    handle() {}
    hookPage() {
        $("h2.section-title").contents().first().replaceWith("Top250");
        $(".empty-message").remove();
        $(".section .container .box").remove();
        $("#sort-toggle-btn").remove();
        this.$contentBox.append('<div class="tool-box" style="margin-top: 10px"></div>');
        this.$contentBox.append('<div class="movie-list h cols-4 vcols-8" style="margin-top: 10px"></div>');
        this.renderPagination();
    }
    renderPagination() {
        const urlParams = new URLSearchParams(window.location.search);
        let currentPage = parseInt(urlParams.get("page")) || 1;
        this.$contentBox.append((page => {
            const isNextDisabled = page >= 5;
            let paginationListHTML = "";
            for (let i = 1; i <= 5; i++) {
                paginationListHTML += `<li><a class="pagination-link ${page === i ? "is-current" : ""}" data-page="${i}">${i}</a></li>`;
            }
            return `\n                <nav class="pagination">\n                    <a class="pagination-previous ${page <= 1 ? "do-hide" : ""}" data-page="${page - 1}">上一頁</a>\n                    <a class="pagination-next ${isNextDisabled ? "do-hide" : ""}" data-page="${page + 1}">下一頁</a>\n                    \n                    <ul class="pagination-list">\n                        ${paginationListHTML}\n                    </ul>\n                </nav>\n            `;
        })(currentPage));
        this.$contentBox.on("click", ".pagination-link, .pagination-previous, .pagination-next", (event => {
            event.preventDefault();
            const newPage = parseInt($(event.currentTarget).data("page"));
            !isNaN(newPage) && newPage > 0 && (newPage => {
                urlParams.set("page", newPage);
                window.history.pushState({}, "", "?" + urlParams.toString());
                window.location.reload();
            })(newPage);
        }));
    }
    async handleTop() {
        if (!window.location.href.includes("handleTop=1")) return;
        const urlParams = new URLSearchParams(window.location.search);
        let type = urlParams.get("handleType") || "all", type_value = urlParams.get("type_value") || "";
        this.has_cnsub = urlParams.get("has_cnsub") || "";
        let page = urlParams.get("page") || 1;
        this.toolBar(type, type_value, page);
        this.hookPage();
        let $movieBox = $(".movie-list");
        $movieBox.html("");
        let loadObj = loading();
        try {
            const res = await javDbApi.top250(type, type_value, page, 50);
            let successFlag = res.success, message = res.message, action = res.action;
            if (1 === successFlag) {
                let dataList = res.data.movies;
                if (0 === dataList.length) {
                    show.error("无数据");
                    loadObj.close();
                    return;
                }
                this.movies = dataList;
                const filter_movies = dataList.filter((item => "1" === this.has_cnsub ? item.has_cnsub : "0" !== this.has_cnsub || !item.has_cnsub));
                let moviesHtml = javDbApi.markDataListHtml(filter_movies);
                $movieBox.html(moviesHtml);
            } else {
                clog.error(res);
                $movieBox.html(`<h3>${message}</h3>`);
                show.error(message);
                if ("JWTVerificationError" === action) {
                    await localStorage.removeItem("jhs_appAuthorization");
                    await this.checkLogin(null, new URLSearchParams(window.location.search));
                }
            }
        } catch (e) {
            clog.error("发生错误:", e);
        } finally {
            loadObj.close();
        }
    }
    toolBar(type, type_value, currentPage) {
        "5" === currentPage.toString() && $(".pagination-next").remove();
        $(".pagination-ellipsis").closest("li").remove();
        $(".pagination-list li a").each((function() {
            parseInt($(this).text()) > 5 && $(this).closest("li").remove();
        }));
        let yearHtml = "";
        for (let year = (new Date).getFullYear(); year >= 2008; year--) yearHtml += `\n                <a style="padding:18px 18px !important;" \n                   class="button is-small ${type_value === year.toString() ? "is-info" : ""}" \n                   href="/search_advanced?handleTop=1&handleType=year&type_value=${year}&has_cnsub=${this.has_cnsub}">\n                  ${year}\n                </a>\n            `;
        let conditionHtml = `\n            <div class="button-group">\n                <div class="buttons has-addons" id="conditionBox" style="margin-bottom: 0!important;">\n                    <a style="padding:18px 18px !important;" class="button is-small ${"all" === type ? "is-info" : ""}" href="/search_advanced?handleTop=1&handleType=all&type_value=&has_cnsub=${this.has_cnsub}">全部</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"0" === type_value ? "is-info" : ""}" href="/search_advanced?handleTop=1&handleType=video_type&type_value=0&has_cnsub=${this.has_cnsub}">有码</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"1" === type_value ? "is-info" : ""}" href="/search_advanced?handleTop=1&handleType=video_type&type_value=1&has_cnsub=${this.has_cnsub}">无码</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"2" === type_value ? "is-info" : ""}" href="/search_advanced?handleTop=1&handleType=video_type&type_value=2&has_cnsub=${this.has_cnsub}">欧美</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"3" === type_value ? "is-info" : ""}" href="/search_advanced?handleTop=1&handleType=video_type&type_value=3&has_cnsub=${this.has_cnsub}">Fc2</a>\n                    \n                    <a style="padding:18px 18px !important;margin-left: 50px" class="button is-small ${"1" === this.has_cnsub ? "is-info" : ""}" data-cnsub-value="1">含中字磁鏈</a>\n                    <a style="padding:18px 18px !important;" class="button is-small ${"0" === this.has_cnsub ? "is-info" : ""}" data-cnsub-value="0">无字幕</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-cnsub-value="">重置</a>\n                </div>\n                \n                <div class="buttons has-addons" id="conditionBox">\n                    ${yearHtml}\n                </div>\n            </div>\n        `;
        this.$contentBox.append(conditionHtml);
        $("a[data-cnsub-value]").on("click", (event => {
            const cnsubValue = $(event.currentTarget).data("cnsub-value");
            this.has_cnsub = cnsubValue.toString();
            $("a[data-cnsub-value]").removeClass("is-info");
            $(event.currentTarget).addClass("is-info");
            $(".toolbar a.button").not("[data-cnsub-value]").each(((index, element) => {
                const $link = $(element), url = new URL($link.attr("href"), window.location.origin);
                url.searchParams.set("has_cnsub", cnsubValue);
                $link.attr("href", url.toString());
            }));
            const filter_movies = this.movies.filter((item => "1" === this.has_cnsub ? item.has_cnsub : "0" !== this.has_cnsub || !item.has_cnsub));
            let moviesHtml = javDbApi.markDataListHtml(filter_movies);
            $(".movie-list").html(moviesHtml);
        }));
    }
    async checkLogin(event, urlParams) {
        if (!localStorage.getItem("jhs_appAuthorization")) {
            show.error("该类别依赖移动端接口，请先完成登录");
            this.openLoginDialog();
            return;
        }
        let type = "all", type_value = "", t = urlParams.get("t") || "";
        if (/^y\d+$/.test(t)) {
            type = "year";
            type_value = t.substring(1);
        } else if ("" !== t) {
            type = "video_type";
            type_value = t;
        }
        let url = `/search_advanced?handleTop=1&handleType=${type}&type_value=${type_value}`;
        event && (event.ctrlKey || event.metaKey) ? GM_openInTab(window.location.origin + url, {
            insert: 0
        }) : window.location.href = url;
    }
    openLoginDialog() {
        layer.open({
            type: 1,
            title: "JavDB",
            closeBtn: 1,
            area: [ "360px", "auto" ],
            shadeClose: !1,
            content: '\n                <div style="padding: 30px; font-family: \'Helvetica Neue\', Arial, sans-serif;">\n                    <div style="margin-bottom: 25px;">\n                        <input type="text" id="username" name="username" \n                            style="width: 100%; padding: 12px 15px; border: 1px solid #e0e0e0; border-radius: 4px; \n                                   box-sizing: border-box; transition: all 0.3s; font-size: 14px;\n                                   background: #f9f9f9; color: #333;"\n                            placeholder="用户名 | 邮箱"\n                            onfocus="this.style.borderColor=\'#4a8bfc\'; this.style.background=\'#fff\'"\n                            onblur="this.style.borderColor=\'#e0e0e0\'; this.style.background=\'#f9f9f9\'">\n                    </div>\n                    \n                    <div style="margin-bottom: 15px;">\n                        <input type="password" id="password" name="password" \n                            style="width: 100%; padding: 12px 15px; border: 1px solid #e0e0e0; border-radius: 4px; \n                                   box-sizing: border-box; transition: all 0.3s; font-size: 14px;\n                                   background: #f9f9f9; color: #333;"\n                            placeholder="密码"\n                            onfocus="this.style.borderColor=\'#4a8bfc\'; this.style.background=\'#fff\'"\n                            onblur="this.style.borderColor=\'#e0e0e0\'; this.style.background=\'#f9f9f9\'">\n                    </div>\n                    \n                    <button id="loginBtn" \n                            style="width: 100%; padding: 12px; background: #4a8bfc; color: white; \n                                   border: none; border-radius: 4px; font-size: 15px; cursor: pointer;\n                                   transition: background 0.3s;"\n                            onmouseover="this.style.background=\'#3a7be0\'"\n                            onmouseout="this.style.background=\'#4a8bfc\'">\n                        登录\n                    </button>\n                </div>\n            ',
            success: (layero, index) => {
                $("#loginBtn").click((function() {
                    const username = $("#username").val(), password = $("#password").val();
                    if (!username || !password) {
                        show.error("请输入用户名和密码");
                        return;
                    }
                    let loadObj = loading();
                    javDbApi.login(username, password).then((async res => {
                        let success = res.success;
                        if (0 === success) show.error(res.message); else {
                            if (1 !== success) {
                                clog.error("登录失败", res);
                                throw new Error(res.message);
                            }
                            {
                                let token = res.data.token;
                                await localStorage.setItem("jhs_appAuthorization", token);
                                show.ok("登录成功");
                                layer.close(index);
                                window.location.href = "/search_advanced?handleTop=1&period=daily";
                            }
                        }
                    })).catch((err => {
                        clog.error("登录异常:", err);
                        show.error(err.message);
                    })).finally((() => {
                        loadObj.close();
                    }));
                }));
            }
        });
    }
}

class NavBarPlugin extends BasePlugin {
    getName() {
        return "NavBarPlugin";
    }
    async initCss() {
        return "\n            .highlight-red {\n    /* 核心要求：高亮红色文本 */\n    color: red !important; \n    \n    /* 建议：增加字体加粗，效果更明显 */\n    font-weight: bold;\n    \n    /* 建议：增加背景色，效果更突出 */\n    /* background-color: yellow; */ \n}\n        ";
    }
    handle() {
        this.margeNav();
        this.hookSearch();
        this.hookOldSearch();
        this.toggleOtherNavItem();
        $(window).resize(this.toggleOtherNavItem);
        if (window.location.href.includes("/search")) {
            const urlParams = new URLSearchParams(window.location.search);
            let q = urlParams.get("q"), f = urlParams.get("f");
            $("#search-keyword").val(q);
            f && $("#jhs-search-type").val(f);
            q && this.highlightKeyword(q);
        }
    }
    highlightKeyword(keyword) {
        const trimedKeyword = keyword.trim();
        if (!trimedKeyword) return;
        const lowerCaseKeyword = trimedKeyword.toLowerCase();
        $(".video-title strong, .actor-box strong").each((function() {
            const $strongElement = $(this);
            $strongElement.text().toLowerCase().includes(lowerCaseKeyword) && $strongElement.addClass("highlight-red");
        }));
    }
    hookSearch() {
        $("#navbar-menu-hero").after('\n            <div class="navbar-menu" id="search-box">\n                <div class="navbar-start" style="display: flex; align-items: center; gap: 5px;">\n                    <select id="jhs-search-type" style="padding: 8px 12px; border: 1px solid #555; border-radius: 4px; background-color: #333; color: #eee; font-size: 14px; outline: none;">\n                        <option value="all">影片</option>\n                        <option value="actor">演員</option>\n                        <option value="series">系列</option>\n                        <option value="maker">片商</option>\n                        <option value="director">導演</option>\n                        <option value="code">番號</option>\n                        <option value="list">清單</option>\n                    </select>\n                    <input id="search-keyword" type="text" placeholder="輸入影片番號，演員名等關鍵字進行檢索" style="padding: 8px 12px; border: 1px solid #555; border-radius: 4px; flex-grow: 1; font-size: 14px; background-color: #333; color: #eee; outline: none;">\n                    <a href="/search_advanced?noFold=1" title="進階檢索" style="padding: 6px 12px; background-color: #444; border-radius: 4px; text-decoration: none; color: #ddd; font-size: 14px; border: 1px solid #555;"><span>...</span></a>\n                    <a id="search-img-btn" style="padding: 6px 16px; background-color: #444; color: #fff; border-radius: 4px; text-decoration: none; font-weight: 500; cursor: pointer; border: 1px solid #555;">识图</a>\n                    <a id="search-btn" style="padding: 6px 16px; background-color: #444; color: #fff; border-radius: 4px; text-decoration: none; font-weight: 500; cursor: pointer; border: 1px solid #555;">檢索</a>\n                </div>\n            </div>\n        ');
        $("#search-keyword").on("keypress", (event => {
            "Enter" === event.key && setTimeout((() => {
                $("#search-btn").click();
            }), 0);
        }));
        $("#search-btn").on("click", (event => {
            let keyword = $("#search-keyword").val(), searchCurrentType = $("#jhs-search-type option:selected").val();
            "" !== keyword && (window.location.href.includes("/search") ? window.location.href = "/search?q=" + keyword + "&f=" + searchCurrentType : window.open("/search?q=" + keyword + "&f=" + searchCurrentType));
        }));
        $("#search-img-btn").on("click", (() => {
            this.getBean("ImageRecognitionPlugin").open();
        }));
    }
    hookOldSearch() {
        const searchImage = document.querySelector(".search-image");
        if (!searchImage) return;
        const clonedImage = searchImage.cloneNode(!0);
        searchImage.parentNode.replaceChild(clonedImage, searchImage);
        $("#button-search-image").attr("data-tooltip", "以图识图");
        $(".search-image").on("click", (event => {
            this.getBean("ImageRecognitionPlugin").open();
        }));
    }
    margeNav() {
        $('a[href*="/feedbacks/new"]').remove();
        $('a[href*="theporndude.com"]').remove();
        $('a.navbar-link[href="/makers"]').parent().after('\n            <div class="navbar-item has-dropdown is-hoverable">\n                <a class="navbar-link">其它</a>\n                <div class="navbar-dropdown is-boxed">\n                  <a class="navbar-item" href="/feedbacks/new" target="_blank" >反饋</a>\n                  <a class="navbar-item" rel="nofollow noopener" target="_blank" href="https://theporndude.com/zh">ThePornDude</a>\n                </div>\n              </div>\n        ');
    }
    toggleOtherNavItem() {
        let $searchBox = $("#search-box"), $oldSearchBox = $("#search-bar-container");
        if ($(window).width() < 1600 && $(window).width() > 1023) {
            $searchBox.hide();
            $oldSearchBox.show();
        }
        if ($(window).width() > 1600) {
            $searchBox.show();
            $oldSearchBox.hide();
        }
    }
}

class AsyncQueue {
    constructor() {
        this.queue = Promise.resolve();
    }
    addTask(fun) {
        this.queue = this.queue.then((() => fun())).catch((e => {
            clog.error("执行异步队列任务失败:", e);
        }));
    }
    async waitAllFinished() {
        return this.queue;
    }
}

class OtherSitePlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "okBackgroundColor", "#7bc73b");
        __publicField(this, "errorBackgroundColor", "#de3333");
        __publicField(this, "warnBackgroundColor", "#d7a80c");
        __publicField(this, "domainErrorBackgroundColor", "#d7780c");
        __publicField(this, "asyncQueue", new AsyncQueue);
        __publicField(this, "siteConfigs", [ {
            id: "javTrailersBtn",
            getBaseUrl: async () => await this.getJavTrailersUrl(),
            itemSelector: ".videos-list .video-link",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/search/${carNum2}`,
            getDetailPageHref: $box2 => $box2.attr("href"),
            findCarNumOrTitle: $box2 => $box2.find("p.card-text").text()
        }, {
            id: "123AvBtn",
            getBaseUrl: async () => await this.getAv123Url() + "/ja",
            itemSelector: ".box-item",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/search?keyword=${carNum2}`,
            getDetailPageHref: $box2 => $box2.find(".detail a").attr("href"),
            findCarNumOrTitle: $box2 => $box2.find("img").attr("title")
        }, {
            id: "jableBtn",
            getBaseUrl: async () => await this.getjableUrl(),
            itemSelector: "#list_videos_videos_list_search_result .detail .title a",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/search/${carNum2}/`,
            getDetailPageHref: $box2 => $box2.attr("href"),
            findCarNumOrTitle: $box2 => $box2.text()
        }, {
            id: "avgleBtn",
            getBaseUrl: async () => await this.getAvgleUrl(),
            itemSelector: ".text-secondary",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/vod/search.html?wd=${carNum2}`,
            getDetailPageHref: $box2 => $box2.attr("href"),
            findCarNumOrTitle: $box2 => $box2.text()
        }, {
            id: "missAvBtn",
            getBaseUrl: async () => await this.getMissAvUrl(),
            itemSelector: ".text-secondary",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/search/${carNum2}`,
            getDetailPageHref: $box2 => $box2.attr("href"),
            findCarNumOrTitle: $box2 => $box2.text()
        }, {
            id: "supJavBtn",
            getBaseUrl: async () => await this.getSupJavUrl(),
            itemSelector: ".posts post",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/?s=${carNum2}`,
            getDetailPageHref: ($box2, baseUrl, carNum2) => $box2.attr("href"),
            findCarNumOrTitle: $box2 => $box2.attr("title")
        }, {
            id: "javDbBtn",
            getBaseUrl: async () => await this.getJavDbUrl(),
            itemSelector: ".movie-list .item",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/search?q=${carNum2}`,
            getDetailPageHref: $box2 => $box2.find("a").attr("href"),
            findCarNumOrTitle: $box2 => $box2.find(".video-title").text(),
            condition: sourceCarNum => isJavBus
        }, {
            id: "javBusBtn",
            getBaseUrl: async () => await this.getJavBusUrl(),
            itemSelector: ".container h3",
            searchPath: (baseUrl, carNum2) => `${baseUrl}/${carNum2}`,
            getDetailPageHref: ($box2, baseUrl, carNum2) => `${baseUrl}/${carNum2}`,
            findCarNumOrTitle: $box2 => $box2.text(),
            condition: sourceCarNum => isJavDb && sourceCarNum && !sourceCarNum.includes("FC2")
        }, {
            id: "fanzaBtn",
            noHandle: !0,
            initUrl: carNum2 => `https://www.dmm.co.jp/search/=/searchstr=${carNum2}`,
            condition: sourceCarNum => sourceCarNum && !sourceCarNum.includes("FC2")
        } ]);
        __publicField(this, "settingCache", null);
        __publicField(this, "lastFetchTime", 0);
        __publicField(this, "CACHE_DURATION", 1e4);
    }
    getName() {
        return "OtherSitePlugin";
    }
    async initCss() {
        return "\n            <style>\n                .site-btn {\n                    position: relative !important;\n                    min-width: 80px;\n                    display: inline-block;\n                    padding: 5px 10px;\n                    color: white !important;\n                    background-color:#938585;\n                    text-decoration: none;\n                    border-radius: 4px;\n                    text-align: center;\n                    margin-bottom: 5px;\n                }\n                .site-btn:hover {\n                    color: white;\n                    transform: translateY(-2px);\n                    box-shadow: 0 2px 5px rgba(0,0,0,0.1);\n                }\n                .site-tag {\n                    position: absolute; \n                    top: -15px; \n                    right: 0; \n                    background-color: #ffc107; \n                    color: #333; \n                    font-size: 12px; \n                    padding: 2px 6px; \n                    border-radius: 4px;\n                }\n            </style>\n        ";
    }
    async handle() {
        isDetailPage && this.loadOtherSite().then();
    }
    async loadOtherSite(carNum2, sourceCarNum) {
        if ("yes" !== await storageManager.getSetting("enableLoadOtherSite", "yes")) return;
        carNum2 || (carNum2 = this.getPageInfo().carNum);
        const enabledSites = this.getEnabledSites(), html = `\n            <div id="otherSiteBox" class="panel-block" style="${isJavDb ? "margin-top:8px;font-size:13px" : "margin-top:10px;font-size:13px"}; user-select: none; ">\n                <div style="display: flex;gap: 5px;flex-wrap: wrap">\n                    ${this.siteConfigs.map((config => {
            config.sourceCarNum = sourceCarNum;
            if (config.condition && !1 === config.condition(config.sourceCarNum)) return "";
            return `<a target="_blank" class="site-btn" style="${enabledSites.includes(config.id) ? "" : "display:none"}" id="${config.id}"><span>${config.id.replace("Btn", "")}</span></a>`;
        })).join("")}\n                    <a id="settingSiteBtn" class="site-btn"><span>设置</span></a>\n                </div>\n            </div>\n            \n            <div id="settingsArea" class="panel-block"  style="display: none; margin-top:10px; margin-bottom: 10px; user-select: none; ">\n                <div id="siteCheckboxes" style="display: flex;gap: 5px;flex-wrap: wrap">\n                </div>\n            </div>\n        `;
        $(".movie-panel-info").append(html);
        $(".container .info").append(html);
        $("#javTrailersBtn").on("click", (async event => {
            event.preventDefault();
            let settingObj = await storageManager.getSetting();
            const filterHotKey = settingObj.filterHotKey, favoriteHotKey = settingObj.favoriteHotKey, speedVideoHotKey = settingObj.speedVideoHotKey;
            let href = $("#javTrailersBtn").attr("href"), url = href + `?handle=1&filterHotKey=${filterHotKey}&favoriteHotKey=${favoriteHotKey}&speedVideoHotKey=${speedVideoHotKey}`;
            event && (event.ctrlKey || event.metaKey) && (url = href);
            utils.openPage(url, carNum2, !1, event);
        }));
        await Promise.all(this.siteConfigs.map((async config => {
            config.condition && !1 === config.condition(config.sourceCarNum) || await this.handleSite(carNum2, config);
        })));
        this.renderSettingsArea();
        this.setupEventListeners();
    }
    async handleSite(carNum2, config) {
        const $btn = $(`#${config.id}`);
        if (config.initUrl) {
            $btn.attr("href", config.initUrl(carNum2));
            $btn.css("backgroundColor", this.warnBackgroundColor);
        }
        if (config.noHandle && !0 === config.noHandle) {
            const dmmCacheKey = "jhs_other_site_dmm", dmmCachedResult = (localStorage.getItem(dmmCacheKey) ? JSON.parse(localStorage.getItem(dmmCacheKey)) : {})[carNum2];
            if (dmmCachedResult) if ("single" === dmmCachedResult.type) {
                $btn.attr("href", dmmCachedResult.url);
                $btn.css("backgroundColor", this.okBackgroundColor);
            } else if ("multiple" === dmmCachedResult.type) {
                $btn.attr("href", dmmCachedResult.url);
                $btn.append('<span class="site-tag" style="top:-15px">多结果</span>');
                $btn.css("backgroundColor", this.okBackgroundColor);
            }
        } else try {
            if ($btn.attr("href")) return;
            if (utils.isHidden($btn)) return;
            const cacheKey = "jhs_other_site", cacheData = localStorage.getItem(cacheKey) ? JSON.parse(localStorage.getItem(cacheKey)) : {}, siteKey = carNum2 + "_" + config.id.replace("Btn", ""), cachedResult = cacheData[siteKey];
            if (cachedResult) {
                if ("single" === cachedResult.type) {
                    $btn.attr("href", cachedResult.url);
                    $btn.css("backgroundColor", this.okBackgroundColor);
                } else if ("multiple" === cachedResult.type) {
                    $btn.attr("href", cachedResult.url);
                    $btn.append('<span class="site-tag" style="top:-15px">多结果</span>');
                    $btn.css("backgroundColor", this.okBackgroundColor);
                }
                return;
            }
            const baseUrl = await config.getBaseUrl(), searchUrl = config.searchPath(baseUrl, carNum2);
            $btn.attr("href", searchUrl);
            const html = await gmHttp.get(searchUrl, null, config.headers, !0), $dom = utils.htmlTo$dom(html), resultUrlList = [];
            $dom.find(config.itemSelector).each(((index, element) => {
                const $box2 = $(element);
                if (!config.findCarNumOrTitle($box2).toLowerCase().includes(carNum2.toLowerCase())) return;
                let href = config.getDetailPageHref($box2, baseUrl, carNum2);
                if (!href) throw new Error("解析href失败");
                href.includes("http") || (href = baseUrl + (href.startsWith("/") ? href : "/" + href));
                resultUrlList.push(href);
            }));
            let tagHtml = "", insertCacheData = null;
            if (1 === resultUrlList.length) {
                let resultUrl = resultUrlList[0];
                $btn.attr("href", resultUrl);
                $btn.css("backgroundColor", this.okBackgroundColor);
                insertCacheData = {
                    type: "single",
                    url: resultUrl
                };
            } else if (resultUrlList.length > 1) {
                $btn.attr("href", searchUrl);
                tagHtml += '<span class="site-tag" style="top:-15px">多结果</span>';
                $btn.css("backgroundColor", this.okBackgroundColor);
                insertCacheData = {
                    type: "multiple",
                    url: searchUrl
                };
            } else {
                $btn.attr("href", searchUrl);
                $btn.attr("title", "未查询到, 点击前往搜索页");
                $btn.css("backgroundColor", this.errorBackgroundColor);
            }
            insertCacheData && this.asyncQueue.addTask((() => {
                const performWrite = () => {
                    const newCacheData = localStorage.getItem(cacheKey) ? JSON.parse(localStorage.getItem(cacheKey)) : {};
                    newCacheData[siteKey] = insertCacheData;
                    localStorage.setItem(cacheKey, JSON.stringify(newCacheData));
                };
                try {
                    performWrite();
                } catch (error) {
                    if ("QuotaExceededError" === error.name || "NS_ERROR_DOM_QUOTA_REACHED" === error.name || "SecurityError" === error.name) try {
                        clog.warn("【缓存警告】localStorage空间已满，正在清理并尝试重写...");
                        this.getBean("SettingPlugin").cleanAllJhsLocalStorageCache();
                        performWrite();
                        clog.log("【缓存修复】空间清理成功，数据已重新写入");
                    } catch (retryError) {
                        clog.error("【重试失败】清理后仍无法写入数据：", retryError);
                    } else clog.error("【意外错误】写入 localStorage 时发生非容量相关错误：", error);
                }
            }));
            tagHtml && $btn.append(tagHtml);
        } catch (e) {
            const errorString = String(e), siteName = config.id.replace("Btn", "");
            if (errorString.includes("Just a moment")) {
                $btn.attr("title", "请求失败：Cloudflare 安全检查。");
                $btn.css("backgroundColor", this.warnBackgroundColor);
                clog.warn(`检测第三方资源失败, ${siteName} 需Cloudflare安全检查`);
            } else if (errorString.includes("重定向")) {
                $btn.attr("title", "域名失效");
                $btn.css("backgroundColor", this.domainErrorBackgroundColor);
                clog.warn(`检测第三方资源失败, ${siteName} 域名被重定向`);
            } else if (errorString.includes("404 Page Not Found")) {
                $btn.attr("title", "未查询到, 点击前往搜索页");
                $btn.css("backgroundColor", this.errorBackgroundColor);
            } else {
                console.error(e);
                $btn.attr("title", "请求失败。");
                $btn.css("backgroundColor", this.errorBackgroundColor);
                clog.warn(`检测第三方资源失败, ${siteName}`);
            }
        }
    }
    async getSettingCache() {
        const now = Date.now();
        if (!this.settingCache || now - this.lastFetchTime > this.CACHE_DURATION) {
            this.settingCache = await storageManager.getSetting();
            this.lastFetchTime = now;
        }
        return this.settingCache;
    }
    async getMissAvUrl() {
        return (await this.getSettingCache()).missAvUrl || "https://missav.live";
    }
    async getjableUrl() {
        return (await this.getSettingCache()).jableUrl || "https://jable.tv";
    }
    async getAvgleUrl() {
        return (await this.getSettingCache()).avgleUrl || "https://jav.rs";
    }
    async getJavTrailersUrl() {
        return (await this.getSettingCache()).javTrailersUrl || "https://javtrailers.com";
    }
    async getAv123Url() {
        return (await this.getSettingCache()).av123Url || "https://123av.com";
    }
    async getJavDbUrl() {
        return (await this.getSettingCache()).javDbUrl || "https://javdb.com";
    }
    async getJavBusUrl() {
        return (await this.getSettingCache()).javBusUrl || "https://www.javbus.com";
    }
    async getSupJavUrl() {
        return (await this.getSettingCache()).supJavUrl || "https://supjav.com";
    }
    getEnabledSites() {
        const enabledSites = localStorage.getItem("jhs_enabled_sites");
        return enabledSites ? JSON.parse(enabledSites) : this.siteConfigs.map((c => c.id));
    }
    saveEnabledSites(sites) {
        localStorage.setItem("jhs_enabled_sites", JSON.stringify(sites));
    }
    renderSettingsArea() {
        const enabledSites = this.getEnabledSites(), checkboxesDiv = document.getElementById("siteCheckboxes");
        checkboxesDiv && (checkboxesDiv.innerHTML = this.siteConfigs.map((config => {
            const isEnabled = enabledSites.includes(config.id);
            return `\n                <div style="margin-right: 15px; display: flex; align-items: ${isJavDb ? "center" : "flex-start"};">\n                    <input type="checkbox" id="checkbox-${config.id}" data-site-id="${config.id}" ${isEnabled ? "checked" : ""} style="margin-right: 8px; cursor: pointer;">\n                    <label for="checkbox-${config.id}" style="color: #333; font-weight: 500; cursor: pointer;">${config.id.replace("Btn", "")}</label>\n                </div>\n            `;
        })).join(""));
    }
    setupEventListeners() {
        const settingsArea = document.getElementById("settingsArea");
        document.addEventListener("click", (event => {
            if ("settingSiteBtn" === event.target.id || event.target.closest("#settingSiteBtn")) {
                const isHidden = "none" === settingsArea.style.display || "" === settingsArea.style.display;
                settingsArea.style.display = isHidden ? "block" : "none";
            }
        }));
        settingsArea.addEventListener("change", (event => {
            if ("checkbox" === event.target.type) {
                const siteId = event.target.getAttribute("data-site-id");
                if (event.target.checked) {
                    $(`#${siteId}`).show();
                    const carNum2 = this.getPageInfo().carNum, config = this.siteConfigs.find((item => item.id === siteId));
                    this.handleSite(carNum2, config).then();
                } else $(`#${siteId}`).hide();
                const enabledSites = Array.from(settingsArea.querySelectorAll('input[type="checkbox"]:checked')).map((checkbox => checkbox.getAttribute("data-site-id")));
                this.saveEnabledSites(enabledSites);
            }
        }));
    }
}

class BusDetailPagePlugin extends BasePlugin {
    getName() {
        return "BusDetailPagePlugin";
    }
    async initCss() {
        if (!window.isDetailPage) return "";
        $("h4:contains('推薦')").hide();
    }
    async handle() {
        if (window.location.href.includes("/star/")) {
            const $avatarBox = $(".avatar-box");
            if ($avatarBox.length > 0) {
                let parent2 = $avatarBox.parent();
                parent2.css("position", "initial");
                parent2.insertBefore(parent2.parent());
            }
        }
        $(".genre a").each((function() {
            const href2 = $(this).attr("href");
            href2 && (href2.startsWith("http://") || href2.startsWith("https://") || href2.startsWith("/")) && $(this).attr("target", "_blank");
        }));
        this.addCopyCarNumBtn();
        utils.loopDetector((() => void 0 !== window.clog), (() => {
            this.replaceMgsImages();
        }));
    }
    addCopyCarNumBtn() {
        let headerSpan = null;
        const headerSpans = document.querySelectorAll("span.header");
        for (const span of headerSpans) if ("識別碼:" === span.textContent.trim()) {
            headerSpan = span;
            break;
        }
        if (headerSpan) {
            const targetSpan = headerSpan.nextElementSibling;
            if (targetSpan && "SPAN" === targetSpan.tagName) {
                const identifierText = targetSpan.textContent.trim(), copyButton = document.createElement("button");
                copyButton.textContent = "复制";
                copyButton.style.marginLeft = "10px";
                copyButton.style.padding = "0 10px";
                copyButton.style.cursor = "pointer";
                copyButton.style.border = "1px solid #ccc";
                copyButton.style.borderRadius = "5px";
                copyButton.style.backgroundColor = "#f0f0f0";
                copyButton.style.fontSize = "12px";
                copyButton.addEventListener("click", (function(event) {
                    event.preventDefault();
                    const copyAction = text => {
                        this.textContent = "已复制";
                        setTimeout((() => {
                            this.textContent = "复制";
                        }), 1500);
                    };
                    navigator.clipboard && navigator.clipboard.writeText && navigator.clipboard.writeText(identifierText).then((() => copyAction())).catch((err => {
                        console.error("无法通过标准API复制:", err);
                        alert("复制失败，请手动复制: " + identifierText);
                    }));
                }));
                targetSpan.parentNode.insertBefore(copyButton, targetSpan.nextSibling);
            }
        }
    }
    replaceMgsImages() {
        if (!isDetailPage) return;
        const $links = $("#sample-waterfall a.sample-box[href]");
        if (0 === $links.length) {
            clog.error("未找到需要修改 href 的 a.sample-box 元素");
            return;
        }
        let updatedCount = 0;
        $links.each(((index, element) => {
            const $a = $(element), oldHref = $a.attr("href");
            if (oldHref && oldHref.startsWith("https://www.prestige-av.com/images/corner/goods")) {
                const newHref = oldHref.replace("https://www.prestige-av.com/images/corner/goods", "https://image.mgstage.com/images");
                $a.attr("href", newHref);
                clog.log(`成功将 href 从 ${oldHref} 修改为 ${newHref}`);
                updatedCount++;
            }
        }));
        updatedCount > 0 && show.ok("预览图源已失效, 已变更为Mgstage图源");
    }
}

class DetailPageButtonPlugin extends BasePlugin {
    getName() {
        return "DetailPageButtonPlugin";
    }
    constructor() {
        super();
        this.answerCount = 1;
    }
    async handle() {
        let settingObj = await storageManager.getSetting();
        this.filterHotKey = settingObj.filterHotKey;
        this.favoriteHotKey = settingObj.favoriteHotKey;
        this.hasDownHotKey = settingObj.hasDownHotKey;
        this.hasWatchHotKey = settingObj.hasWatchHotKey;
        this.speedVideoHotKey = settingObj.speedVideoHotKey;
        this.bindHotkey().then();
        this.hideVideoControls();
        window.isDetailPage && this.createMenuBtn();
    }
    async createMenuBtn() {
        const pageInfo = this.getPageInfo(), carNum2 = pageInfo.carNum, buttonsHtml = '\n            <div style="margin: 10px auto; display: flex; justify-content: space-between; align-items: center; flex-wrap:wrap;gap: 20px;">\n                <div style="display: flex; gap: 10px; flex-wrap:wrap;">\n                    <a id="filterBtn" class="menu-btn" style="width: 120px; background-color:#de3333; color: white; text-align: center; padding: 8px 0;">\n                        <span>🚫 屏蔽</span>\n                    </a>\n                    <a id="favoriteBtn" class="menu-btn" style="width: 120px; background-color:#25b1dc; color: white; text-align: center; padding: 8px 0;">\n                        <span>⭐ 收藏</span>\n                    </a>\n                    <a id="hasDownBtn" class="menu-btn" style="width: 120px; background-color:#7bc73b; color: white; text-align: center; padding: 8px 0;">\n                        <span>📥️ 已下载</span>\n                    </a>\n                    <a id="hasWatchBtn" class="menu-btn" style="width: 120px; background-color:#d7a80c; color: white; text-align: center; padding: 8px 0;">\n                        <span>🔍 已观看</span>\n                    </a>\n                </div>\n        \n                <div style="display: flex; gap: 10px; flex-wrap:wrap;">\n                    <a id="enable-magnets-filter" class="menu-btn" style="width: 140px; background-color: #c2bd4c; color: white; text-align: center; padding: 8px 0;">\n                        <span id="magnets-span">关闭磁力过滤</span>\n                    </a>\n                    <a id="magnetSearchBtn" class="menu-btn" style="width: 120px; background: linear-gradient(to right, rgb(245,140,1), rgb(84,161,29)); color: white; text-align: center; padding: 8px 0;">\n                        <span>磁力搜索</span>\n                    </a>\n                    <a id="xunLeiSubtitleBtn" class="menu-btn" style="width: 120px; background: linear-gradient(to left, #375f7c, #2196F3); color: white; text-align: center; padding: 8px 0;">\n                        <span>字幕 (迅雷)</span>\n                    </a>\n                    <a id="search-subtitle-btn" class="menu-btn" style="width: 160px; background: linear-gradient(to bottom, #8d5656, rgb(196,159,91)); color: white; text-align: center; padding: 8px 0;">\n                        <span>字幕 (SubTitleCat)</span>\n                    </a>\n                </div>\n            </div>\n        ';
        isJavDb && $(".tabs").after(buttonsHtml);
        isJavBus && $("#mag-submit-show").before(buttonsHtml);
        $("#favoriteBtn").on("click", (() => this.favoriteOne()));
        $("#filterBtn").on("click", (event => this.filterOne(event)));
        $("#hasDownBtn").on("click", (async () => this.hasDownOne()));
        $("#hasWatchBtn").on("click", (async () => this.hasWatchOne()));
        $("#magnetSearchBtn").on("click", (() => {
            let magnetHub = this.getBean("MagnetHubPlugin").createMagnetHub(pageInfo.carNum);
            layer.open({
                type: 1,
                title: "磁力搜索 " + pageInfo.carNum,
                content: '<div id="magnetHubBox"></div>',
                area: utils.getResponsiveArea([ "60%", "80%" ]),
                scrollbar: !1,
                success: () => {
                    $("#magnetHubBox").append(magnetHub);
                }
            });
        }));
        const highlightMagnetPlugin = this.getBean("HighlightMagnetPlugin"), enableMagnetsFilter = await storageManager.getSetting("enableMagnetsFilter", YES);
        $("#magnets-span").text(enableMagnetsFilter === YES ? "关闭磁力过滤" : "开启磁力过滤");
        enableMagnetsFilter === YES && highlightMagnetPlugin.doFilterMagnet();
        $("#enable-magnets-filter").on("click", (event => {
            let $span = $("#magnets-span");
            if ("关闭磁力过滤" === $span.text()) {
                highlightMagnetPlugin.showAll();
                $span.text("开启磁力过滤");
                storageManager.saveSettingItem("enableMagnetsFilter", NO);
            } else {
                highlightMagnetPlugin.doFilterMagnet();
                $span.text("关闭磁力过滤");
                storageManager.saveSettingItem("enableMagnetsFilter", YES);
            }
        }));
        $("#search-subtitle-btn").on("click", (event => utils.openPage(`https://subtitlecat.com/index.php?search=${carNum2}`, carNum2, !1, event)));
        $("#xunLeiSubtitleBtn").on("click", (() => this.searchXunLeiSubtitle(carNum2)));
        this.showStatus(carNum2).then();
    }
    async showStatus(carNum2) {
        const btns = {
            [Status_FILTER]: $("#filterBtn"),
            [Status_FAVORITE]: $("#favoriteBtn"),
            [Status_HAS_DOWN]: $("#hasDownBtn"),
            [Status_HAS_WATCH]: $("#hasWatchBtn")
        }, hotKeyDisplay = hotKey => hotKey ? `(${hotKey})` : "";
        btns[Status_FILTER].find("span").text(`🚫 屏蔽 ${hotKeyDisplay(this.filterHotKey)}`);
        btns[Status_FAVORITE].find("span").text(`⭐ 收藏 ${hotKeyDisplay(this.favoriteHotKey)}`);
        btns[Status_HAS_DOWN].find("span").text(`📥️ 已下载 ${hotKeyDisplay(this.hasDownHotKey)}`);
        btns[Status_HAS_WATCH].find("span").text(`🔍 已观看 ${hotKeyDisplay(this.hasWatchHotKey)}`);
        const car = await storageManager.getCar(carNum2), allBtns = Object.values(btns);
        car && car.status ? allBtns.forEach(($b => {
            const isMatch = btns[car.status] && btns[car.status][0] === $b[0];
            $b.css({
                opacity: isMatch ? "1" : "0.35",
                filter: isMatch ? "brightness(1.2)" : "grayscale(0.6)"
            });
            if (isMatch) {
                const textMap = {
                    [Status_FILTER]: "🚫 已屏蔽",
                    [Status_FAVORITE]: "⭐ 已收藏",
                    [Status_HAS_DOWN]: "📥️ 已标记下载",
                    [Status_HAS_WATCH]: "🔍 已标记观看"
                }, keys = {
                    [Status_FILTER]: this.filterHotKey,
                    [Status_FAVORITE]: this.favoriteHotKey,
                    [Status_HAS_DOWN]: this.hasDownHotKey,
                    [Status_HAS_WATCH]: this.hasWatchHotKey
                };
                $b.find("span").text(`${textMap[car.status]} ${hotKeyDisplay(keys[car.status])}`);
            }
        })) : allBtns.forEach(($b => $b.css({
            opacity: "1",
            filter: "none"
        })));
    }
    async favoriteOne() {
        let pageInfo = this.getPageInfo();
        await storageManager.saveCar({
            carNum: pageInfo.carNum,
            url: pageInfo.url,
            names: pageInfo.actress,
            actionType: Status_FAVORITE,
            publishTime: pageInfo.publishTime
        });
        this.showStatus(pageInfo.carNum).then();
        window.refresh();
        utils.closePage();
    }
    async hasDownOne() {
        let pageInfo = this.getPageInfo();
        await storageManager.saveCar({
            carNum: pageInfo.carNum,
            url: pageInfo.url,
            names: pageInfo.actress,
            actionType: Status_HAS_DOWN,
            publishTime: pageInfo.publishTime
        });
        this.showStatus(pageInfo.carNum).then();
        window.refresh();
        utils.closePage();
    }
    async hasWatchOne() {
        let pageInfo = this.getPageInfo();
        await storageManager.saveCar({
            carNum: pageInfo.carNum,
            url: pageInfo.url,
            names: pageInfo.actress,
            actionType: Status_HAS_WATCH,
            publishTime: pageInfo.publishTime
        });
        this.showStatus(pageInfo.carNum).then();
        window.refresh();
        utils.closePage();
    }
    searchXunLeiSubtitle(carNum2) {
        let loadObj = loading();
        gmHttp.get(`https://api-shoulei-ssl.xunlei.com/oracle/subtitle?gcid=&cid=&name=${carNum2}`).then((res => {
            let dataList = res.data;
            dataList && 0 !== dataList.length ? layer.open({
                type: 1,
                title: "迅雷字幕",
                content: '\n                    <div style="height: 100%;overflow:hidden;"> \n                        <div id="xunlei-table-container" style="height: 100%;padding-bottom: 20px"></div>\n                    </div>\n                ',
                scrollbar: !1,
                area: utils.getResponsiveArea([ "60%", "70%" ]),
                anim: -1,
                success: (layero, index) => {
                    new Tabulator("#xunlei-table-container", {
                        layout: "fitColumns",
                        placeholder: "暂无数据",
                        virtualDom: !0,
                        data: dataList,
                        responsiveLayout: "collapse",
                        responsiveLayoutCollapse: !0,
                        columnDefaults: {
                            headerHozAlign: "center",
                            hozAlign: "center"
                        },
                        columns: [ {
                            title: "文件名",
                            field: "name",
                            headerSort: !1,
                            responsive: 0
                        }, {
                            title: "类型",
                            field: "ext",
                            headerSort: !1,
                            responsive: 0
                        }, {
                            title: "操作",
                            responsive: 0,
                            headerSort: !1,
                            formatter: (cell, formatterParams, onRendered) => {
                                const item = cell.getData();
                                onRendered((() => {
                                    const previewButton = cell.getElement().querySelector(".a-primary"), downButton = cell.getElement().querySelector(".a-success");
                                    previewButton && previewButton.addEventListener("click", (async e => {
                                        let url = item.url, name2 = carNum2 + "." + item.ext;
                                        this.previewSubtitle(url, name2);
                                    }));
                                    downButton && downButton.addEventListener("click", (async e => {
                                        let url = item.url, name2 = carNum2 + "." + item.ext, content = await gmHttp.get(url);
                                        utils.download(content, name2);
                                    }));
                                }));
                                return '\n                                        <a class="a-primary">预览</a>\n                                        <a class="a-success">下载</a>\n                                    ';
                            }
                        } ],
                        locale: "zh-cn",
                        langs: {
                            "zh-cn": {
                                pagination: {
                                    first: "首页",
                                    first_title: "首页",
                                    last: "尾页",
                                    last_title: "尾页",
                                    prev: "上一页",
                                    prev_title: "上一页",
                                    next: "下一页",
                                    next_title: "下一页",
                                    all: "所有",
                                    page_size: "每页行数"
                                }
                            }
                        }
                    });
                    utils.setupEscClose(index);
                }
            }) : show.error("迅雷中找不到相关字幕!");
        })).catch((e => {
            console.error(e);
            show.error(e);
        })).finally((() => {
            loadObj.close();
        }));
    }
    async filterOne(event, noAlert) {
        event && event.preventDefault();
        let pageInfo = this.getPageInfo();
        if (noAlert) {
            await storageManager.saveCar({
                carNum: pageInfo.carNum,
                url: pageInfo.url,
                names: pageInfo.actress,
                actionType: Status_FILTER,
                publishTime: pageInfo.publishTime
            });
            this.showStatus(pageInfo.carNum).then();
            window.refresh();
            utils.closePage();
            layer.closeAll();
            this.answerCount = 1;
        } else utils.q(event, `是否屏蔽${pageInfo.carNum}?`, (async () => {
            await storageManager.saveCar({
                carNum: pageInfo.carNum,
                url: pageInfo.url,
                names: pageInfo.actress,
                actionType: Status_FILTER,
                publishTime: pageInfo.publishTime
            });
            this.showStatus(pageInfo.carNum).then();
            window.refresh();
            utils.closePage();
        }), (() => {
            this.answerCount = 1;
        }));
    }
    speedVideo() {
        if ($("#preview-video").is(":visible")) {
            const videoEl = document.getElementById("preview-video");
            if (videoEl) {
                videoEl.muted = !1;
                videoEl.controls = !1;
                if (videoEl.currentTime + 5 < videoEl.duration) videoEl.currentTime += 5; else {
                    show.info("预览视频结束, 已回到开头");
                    videoEl.currentTime = 1;
                }
            }
            return;
        }
        const iframe = $('iframe[id^="layui-layer-iframe"]');
        if (iframe.length > 0) {
            iframe[0].contentWindow.postMessage("speedVideo", "*");
            return;
        }
        let $videoPlayBtn = $(".preview-video-container");
        if ($videoPlayBtn.length > 0) {
            $videoPlayBtn[0].click();
            const videoEl = document.getElementById("preview-video");
            if (videoEl) {
                videoEl.currentTime += 5;
                videoEl.muted = !1;
            }
        } else $("#javTrailersBtn").click();
    }
    hideVideoControls() {
        $(document).on("mouseenter", "#preview-video", (function() {
            $(this).prop("controls", !0);
        }));
    }
    async bindHotkey() {
        const handlers = {};
        this.filterHotKey && (handlers[this.filterHotKey] = () => {
            this.answerCount >= 2 ? this.filterOne(null, !0) : this.filterOne(null);
            this.answerCount++;
        });
        this.favoriteHotKey && (handlers[this.favoriteHotKey] = () => this.favoriteOne(null));
        this.hasDownHotKey && (handlers[this.hasDownHotKey] = () => this.hasDownOne());
        this.hasWatchHotKey && (handlers[this.hasWatchHotKey] = () => this.hasWatchOne());
        this.speedVideoHotKey && (handlers[this.speedVideoHotKey] = () => this.speedVideo());
        const registerHotkey = (key, handler) => {
            HotkeyManager.registerHotkey(key, (event => {
                const activeElement = document.activeElement;
                "INPUT" === activeElement.tagName || "TEXTAREA" === activeElement.tagName || activeElement.isContentEditable || (window.isDetailPage ? handler() : (message => {
                    const childIframe = $(".layui-layer-content iframe");
                    if (0 === childIframe.length) return !1;
                    childIframe[0].contentWindow.postMessage(message, "*");
                })(key));
            }));
        };
        window.isDetailPage && window.addEventListener("message", (event => {
            handlers[event.data] && handlers[event.data]();
        }));
        Object.entries(handlers).forEach((([key, handler]) => {
            registerHotkey(key, handler);
        }));
    }
    async previewSubtitle(url, name2) {
        if (!url) {
            console.error("未提供文件URL");
            return;
        }
        const fileExt = url.split(".").pop().toLowerCase();
        if ("ass" === fileExt || "srt" === fileExt) try {
            let resText = await gmHttp.get(url), title = "字幕预览";
            "ass" === fileExt ? title = "ASS字幕预览 - " + name2 : "srt" === fileExt && (title = "SRT字幕预览 - " + name2);
            const lines = resText.split("\n");
            let numberedContent = "";
            const maxLineNumberLength = String(lines.length).length;
            lines.forEach(((line, index) => {
                const paddedLineNumber = String(index + 1).padStart(maxLineNumberLength, " ");
                numberedContent += `<span style="color:#AAA;">${paddedLineNumber}. </span>${line}\n`;
            }));
            const finalContent = numberedContent;
            layer.open({
                type: 1,
                title: title,
                area: [ "80%", "80%" ],
                scrollbar: !1,
                content: `<div style="padding:15px 5px;background:#1E1E1E;color:#FFF;font-family:Consolas,Monaco,monospace;white-space:pre-wrap;overflow:auto;height:100%;">${finalContent}</div>`,
                btn: [ "下载", "关闭" ],
                btn1: function(index, layero, that) {
                    utils.download(resText, name2);
                    return !1;
                }
            });
        } catch (error) {
            show.error(`预览失败: ${error.message}`);
            console.error("预览字幕文件出错:", error);
        } else show.error("仅支持预览ASS和SRT字幕文件");
    }
}

class HistoryPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "tableObj", null);
    }
    getName() {
        return "HistoryPlugin";
    }
    async initCss() {
        return "\n            <style>\n                /* 下拉菜单容器（相对定位） */\n                .sub-btns {\n                    position: relative;\n                    display: inline-block;\n                }\n                \n                /* 下拉菜单内容（默认隐藏） */\n                .sub-btns-menu {\n                    display: none;\n                    position: absolute;\n                    right: 80px;\n                    top:-10px;\n                    background: white;\n                    padding:10px;\n                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);\n                    z-index: 100;\n                    border-radius: 4px;\n                    overflow: hidden;\n                }\n                \n                \n                /* 点击后显示菜单（JS 控制） */\n                .sub-btns-menu.show {\n                    display: flex !important;\n                    flex-direction: column;\n                }\n                \n                .table-link-param {\n                    cursor: pointer;\n                }\n            </style\n        ";
    }
    handleResize() {
        if ($(".navbar-search").is(":hidden")) {
            $(".historyBtnBox").show();
            $(".miniHistoryBtnBox").hide();
        } else {
            $(".historyBtnBox").hide();
            $(".miniHistoryBtnBox").show();
        }
    }
    handle() {
        if (isJavDb) {
            $(".navbar-end").prepend('<div class="navbar-item has-sub-btns is-hoverable historyBtnBox">\n                    <a id="historyBtn" class="navbar-link nav-btn" style="color: #aade66 !important;padding-right:15px !important;">\n                        鉴定记录\n                    </a>\n                </div>');
            $(".navbar-search").css("margin-left", "0").before('\n                <div class="navbar-item miniHistoryBtnBox">\n                    <a id="miniHistoryBtn" class="navbar-link nav-btn" style="color: #aade66 !important;padding-left:0 !important;padding-right:0 !important;">\n                        鉴定记录\n                    </a>\n                </div>\n            ');
            this.handleResize();
            $(window).resize((() => {
                this.handleResize();
            }));
            $("#historyBtn,#miniHistoryBtn").on("click", (event => this.openHistory()));
        }
        isJavBus && utils.loopDetector((() => $("#setting-btn").length), (() => {
            $("#top-right-box").append('\n                    <a id="historyBtn" class="menu-btn main-tab-btn" style="background-color:#b68625 !important;">\n                        鉴定记录\n                    </a>\n               ');
            $("#historyBtn,#miniHistoryBtn").on("click", (event => this.openHistory()));
        }), 1, 1e4, !1);
        this.bindClick();
    }
    openHistory() {
        layer.open({
            type: 1,
            title: "鉴定记录",
            content: '\n            <div style="padding: 10px 20px; height: 100%;overflow:hidden;"> \n                 <div id="filterBox" style="display: flex;gap: 5px;">\n                    <select id="dataType" style="text-align: center;min-width: 150px;">\n                        <option value="all" selected>所有</option>\n                        <option value="filter">🚫 已屏蔽</option>\n                        <option value="favorite">⭐ 已收藏</option>\n                        <option value="hasDown">📥️ 已下载</option>\n                        <option value="hasWatch">🔍 已观看</option>\n                    </select>\n                    <input id="searchCarNum" type="text" placeholder="搜索番号|演员" style="padding: 4px 5px;">\n                    <a id="clearSearchbtn" class="a-info" style="margin-left: 0">重置</a>\n                </div>\n                <div id="allSelectBox" style="margin-top: 8px;display: none">\n                    <a class="menu-btn multiple-history-deleteBtn" style="background-color:#8c8080; color:white; margin-bottom: 5px;"> <span>✂️ 移除</span> </a>\n                    <a class="menu-btn multiple-history-hasWatchBtn" style="background-color:#d7a80c;margin-bottom: 5px">🔍 已观看</a>\n                    <a class="menu-btn multiple-history-hasDownBtn" style="background-color:#7bc73b;margin-bottom: 5px">📥️ 已下载</a>\n                    <a class="menu-btn multiple-history-favoriteBtn" style="background-color:#25b1dc;margin-bottom: 5px">⭐ 收藏</a>\n                    <a class="menu-btn multiple-history-filterBtn" style="background-color:#de3333;margin-bottom: 5px">🚫 屏蔽</a>\n                </div>\n                <div id="table-container" style="margin-top:20px !important; height: calc(100% - 50px); overflow-x:hidden;"></div>\n            </div>\n        ',
            scrollbar: !1,
            shadeClose: !0,
            area: utils.getResponsiveArea([ "70%", "90%" ]),
            anim: -1,
            success: async layero => {
                await this.loadTableData();
                $(".layui-layer-content").on("click", "#clearSearchbtn", (async event => {
                    $("#searchCarNum").val("");
                    $("#dataType").val("all");
                    await this.reloadTable();
                    $("#allSelectBox").hide();
                })).on("focusout keydown", "#searchCarNum", (async event => {
                    if ("focusout" === event.type || "Enter" === event.key) {
                        "Enter" === event.key && event.preventDefault();
                        if ("keydown" === event.type && "Enter" !== event.key) return;
                        await this.reloadTable();
                    }
                })).on("click", ".table-link-param", (async event => {
                    let $targetEl = $(event.currentTarget);
                    $("#searchCarNum").val($targetEl.text());
                    await this.reloadTable();
                })).on("change", "#dataType", (async () => {
                    await this.reloadTable();
                }));
            },
            end: () => {
                if (this.tableObj) {
                    this.tableObj.destroy();
                    this.tableObj = null;
                }
                window.refresh();
            }
        });
    }
    async reloadTable() {
        this.tableObj.deselectRow();
        this.tableObj.setPage(1);
    }
    bindClick() {
        document.addEventListener("click", (function(e) {
            if (e.target.closest(".sub-btns-toggle")) {
                const menu = e.target.closest(".sub-btns").querySelector(".sub-btns-menu");
                document.querySelectorAll(".sub-btns-menu.show").forEach((openMenu => {
                    openMenu !== menu && openMenu.classList.remove("show");
                }));
                menu.classList.toggle("show");
            } else document.querySelectorAll(".sub-btns-menu.show").forEach((menu => {
                menu.classList.remove("show");
            }));
        }));
        $(document).on("click", ".history-deleteBtn, .history-filterBtn, .history-favoriteBtn, .history-hasDownBtn, .history-hasWatchBtn, .history-detailBtn", (event => {
            event.preventDefault();
            event.stopPropagation();
            const $btn = $(event.currentTarget), $menuBox = $btn.closest(".action-btns"), carNum2 = $menuBox.attr("data-car-num"), aHref = $menuBox.attr("data-href"), handleAction = async status => {
                await storageManager.saveCar({
                    carNum: carNum2,
                    url: aHref,
                    names: null,
                    actionType: status
                });
                window.refresh();
                await this.reloadTable();
            };
            $btn.hasClass("history-filterBtn") ? utils.q(event, `是否屏蔽${carNum2}?`, (() => handleAction(Status_FILTER))) : $btn.hasClass("history-favoriteBtn") ? handleAction(Status_FAVORITE).then() : $btn.hasClass("history-hasDownBtn") ? handleAction(Status_HAS_DOWN).then() : $btn.hasClass("history-hasWatchBtn") ? handleAction(Status_HAS_WATCH).then() : $btn.hasClass("history-deleteBtn") ? this.handleDelete(event, carNum2) : $btn.hasClass("history-detailBtn") && this.handleClickDetail(event, {
                carNum: carNum2,
                url: aHref
            }).then();
        }));
        $(document).on("click", ".multiple-history-deleteBtn, .multiple-history-filterBtn, .multiple-history-favoriteBtn, .multiple-history-hasDownBtn, .multiple-history-hasWatchBtn", (event => {
            event.preventDefault();
            event.stopPropagation();
            const $btn = $(event.currentTarget);
            let selectedRows = this.tableObj.getSelectedData(), handleText = "", handleStatus = "";
            if ($btn.hasClass("multiple-history-filterBtn")) {
                handleText = "屏蔽";
                handleStatus = Status_FILTER;
            } else if ($btn.hasClass("multiple-history-favoriteBtn")) {
                handleText = "收藏";
                handleStatus = Status_FAVORITE;
            } else if ($btn.hasClass("multiple-history-hasDownBtn")) {
                handleText = "已下载";
                handleStatus = Status_HAS_DOWN;
            } else if ($btn.hasClass("multiple-history-hasWatchBtn")) {
                handleText = "已观看";
                handleStatus = Status_HAS_WATCH;
            } else if ($btn.hasClass("multiple-history-deleteBtn")) {
                handleText = "移除";
                handleStatus = "delete";
            }
            utils.q(event, `当前已勾选${selectedRows.length}条数据, 是否全标记为 ${handleText}?`, (async () => {
                let loadObj = loading();
                try {
                    if ("delete" === handleStatus) {
                        const deleteCarNumList = selectedRows.map((row => row.carNum)), removedCount = await storageManager.batchRemoveCars(deleteCarNumList);
                        removedCount > 0 ? show.ok(`已成功删除 ${removedCount} 个番号`) : !1 === removedCount && show.error("提供的番号中没有一个存在于列表中。");
                    } else {
                        const carRecords = JSON.parse(JSON.stringify(selectedRows));
                        carRecords.forEach((record => {
                            record.actionType = handleStatus;
                        }));
                        await storageManager.saveCarList(carRecords);
                        show.ok("操作成功");
                    }
                    this.tableObj.deselectRow();
                    this.reloadTable().then();
                } catch (e) {
                    console.error(e);
                } finally {
                    loadObj.close();
                }
            }));
        }));
    }
    async getDataList(page, size, sort) {
        let dataList = await storageManager.getCarList();
        this.allCount = dataList.length;
        this.filterCount = 0;
        this.favoriteCount = 0;
        this.hasDownCount = 0;
        this.hasWatchCount = 0;
        dataList.forEach((item => {
            switch (item.status) {
              case Status_FILTER:
                this.filterCount++;
                break;

              case Status_FAVORITE:
                this.favoriteCount++;
                break;

              case Status_HAS_DOWN:
                this.hasDownCount++;
                break;

              case Status_HAS_WATCH:
                this.hasWatchCount++;
            }
        }));
        $('#dataType option[value="all"]').text(`所有 (${this.allCount})`);
        $('#dataType option[value="filter"]').text(`🚫 已屏蔽 (${this.filterCount})`);
        $('#dataType option[value="favorite"]').text(`⭐ 已收藏 (${this.favoriteCount})`);
        $('#dataType option[value="hasDown"]').text(`📥️ 已下载 (${this.hasDownCount})`);
        $('#dataType option[value="hasWatch"]').text(`🔍 已观看 (${this.hasWatchCount})`);
        const dataType = $("#dataType").val();
        let filterDataList = "all" === dataType ? dataList : dataList.filter((item => item.status === dataType));
        const searchCarNum = $("#searchCarNum").val().trim();
        if (searchCarNum) {
            let tempCarNum = searchCarNum.toLowerCase().replace("-c", "").replace("-uc", "").replace("-4k", "");
            filterDataList = filterDataList.filter((item => {
                const result1 = item.carNum.toLowerCase().includes(tempCarNum);
                const result2 = (item.names ? item.names : "").toLowerCase().includes(tempCarNum);
                return result1 || result2;
            }));
        }
        if (sort && sort.length > 0) {
            const sorter = sort[0], field = sorter.field, dir = sorter.dir;
            filterDataList.sort(((a, b) => {
                const valA = a[field], valB = b[field], isValANullish = null == valA || "" === valA, isValBNullish = null == valB || "" === valB;
                return isValANullish && !isValBNullish ? 1 : !isValANullish && isValBNullish ? -1 : isValANullish && isValBNullish ? 0 : valA < valB ? "asc" === dir ? -1 : 1 : valA > valB ? "asc" === dir ? 1 : -1 : 0;
            }));
        }
        const totalCount = filterDataList.length, maxPage = Math.ceil(totalCount / size), startIndex = (page - 1) * size, endIndex = startIndex + size;
        filterDataList = filterDataList.slice(startIndex, endIndex);
        return {
            maxPage: maxPage,
            dataList: filterDataList,
            totalCount: totalCount
        };
    }
    async loadTableData() {
        this.tableObj = new Tabulator("#table-container", {
            layout: "fitColumns",
            placeholder: "暂无数据",
            virtualDom: !0,
            pagination: !0,
            paginationMode: "remote",
            sortMode: "remote",
            ajaxURL: "queryRealm",
            dataLoader: !1,
            ajaxRequestFunc: async (url, ajaxConfig, params) => {
                const page = params.page, size = params.size, sort = params.sort;
                return await this.getDataList(page, size, sort);
            },
            dataReceiveParams: {
                last_page: "maxPage",
                last_row: "totalCount",
                data: "dataList"
            },
            paginationSize: 50,
            paginationSizeSelector: [ 50, 100, 1e3, 99999 ],
            paginationCounter: (pageSize, currentRow, currentPage, totalRows, totalPages) => `共 ${totalRows} 条记录`,
            responsiveLayout: "collapse",
            responsiveLayoutCollapse: !0,
            columnDefaults: {
                headerHozAlign: "center",
                hozAlign: "center"
            },
            selectableRowsPersistence: !1,
            index: "carNum",
            columns: [ {
                formatter: "rowSelection",
                titleFormatter: "rowSelection",
                hozAlign: "center",
                headerSort: !1,
                responsive: 0,
                width: 40,
                titleFormatterParams: {
                    rowRange: "active"
                },
                cellClick: (e, cell) => {
                    cell.getRow().toggleSelect();
                }
            }, {
                title: "番号",
                field: "carNum",
                width: 120,
                sorter: "string",
                responsive: 0,
                formatter: (cell, formatterParams, onRendered) => {
                    const carNumString = cell.getData().carNum, hyphenIndex = carNumString.indexOf("-");
                    if (-1 === hyphenIndex) return carNumString;
                    return `<a class="table-link-param">${carNumString.substring(0, hyphenIndex + 1)}</a>${carNumString.substring(hyphenIndex + 1)}`;
                }
            }, {
                title: "演员",
                field: "names",
                minWidth: 200,
                sorter: "string",
                responsive: 5,
                headerSort: !0,
                formatter: (cell, formatterParams, onRendered) => (cell.getData().names || "").split(" ").filter((name2 => "" !== name2.trim())).map((name2 => `<a class="table-link-param">${name2}</a>`)).join(" ")
            }, {
                title: "创建时间",
                field: "createDate",
                width: 170,
                sorter: "string",
                responsive: 4
            }, {
                title: "修改时间",
                field: "updateDate",
                width: 170,
                sorter: "string",
                responsive: 4
            }, {
                title: "发行时间",
                field: "publishTime",
                width: 170,
                sorter: "string",
                responsive: 4
            }, {
                title: "来源",
                field: "url",
                width: 80,
                sorter: "string",
                responsive: 5,
                hozAlign: "left",
                formatter: (cell, formatterParams, onRendered) => {
                    let url = cell.getData().url;
                    return url ? url.includes("javdb") ? '<span style="color:#d34f9e">Javdb</span>' : url.includes("javbus") ? '<span style="color:#eaa813">JavBus</span>' : url.includes("123av") ? '<span style="color:#eaa813">123Av</span>' : `<span style="color:#050505">${url}</span>` : "";
                }
            }, {
                title: "状态",
                field: "status",
                width: 100,
                sorter: "string",
                responsive: 1,
                headerSort: !1,
                formatter: (cell, formatterParams, onRendered) => {
                    const statusValue = cell.getData().status;
                    let color = "", text = "";
                    switch (statusValue) {
                      case "filter":
                        color = "#de3333";
                        text = "🚫 屏蔽";
                        break;

                      case "favorite":
                        color = "#25b1dc";
                        text = "⭐ 收藏";
                        break;

                      case "hasDown":
                        color = "#7bc73b";
                        text = "📥️ 已下载";
                        break;

                      case "hasWatch":
                        color = "#d7a80c";
                        text = "🔍 已观看";
                        break;

                      default:
                        text = statusValue;
                    }
                    return `<span style="color:${color}">${text}</span>`;
                }
            }, {
                title: "备注",
                field: "remark",
                width: 100,
                sorter: "string",
                responsive: 6
            }, {
                title: "操作",
                sorter: "string",
                minWidth: 150,
                cssClass: "action-cell-dropdown",
                responsive: 0,
                headerSort: !1,
                formatter: (cell, formatterParams, onRendered) => {
                    const item = cell.getData();
                    onRendered((() => {
                        var _a2;
                        null == (_a2 = cell.getElement().querySelector(".history-editBtn")) || _a2.addEventListener("click", (e => {
                            this.editRecord(item);
                        }));
                    }));
                    return `\n                            <div class="action-btns" style="display: flex; gap: 5px;justify-content:center" data-car-num="${item.carNum}" data-href="${item.url ? item.url : ""}">\n                                <div class="sub-btns">\n                                    <a class="menu-btn sub-btns-toggle" style="background-color:#c59d36; color:white; margin-bottom: 5px;">\n                                        <span>✏️ 变更</span>\n                                    </a>\n                                    <div class="sub-btns-menu">\n                                        <a class="menu-btn history-editBtn" style="background-color:#007bff; color:white; margin-bottom: 5px;"> <span>✏️ 编辑</span> </a>\n                                        <a class="menu-btn history-deleteBtn" style="background-color:#8c8080; color:white; margin-bottom: 5px;"> <span>✂️ 移除</span> </a>\n                                        <a class="menu-btn history-hasWatchBtn" style="background-color:#d7a80c;margin-bottom: 5px">🔍 已观看</a>\n                                        <a class="menu-btn history-hasDownBtn" style="background-color:#7bc73b;margin-bottom: 5px">📥️ 已下载</a>\n                                        <a class="menu-btn history-favoriteBtn" style="background-color:#25b1dc;margin-bottom: 5px">⭐ 收藏</a>\n                                        <a class="menu-btn history-filterBtn" style="background-color:#de3333;margin-bottom: 5px">🚫 屏蔽</a>\n                                    </div>\n                                </div>\n                                \n                                <a class="menu-btn history-detailBtn" style="background-color:#3397de; color:white; margin-bottom: 5px;"> <span>📄 详情页</span> </a>\n                                \n                            </div>\n                        `;
                }
            } ],
            initialSort: [ {
                column: "updateDate",
                dir: "desc"
            } ],
            locale: "zh-cn",
            langs: {
                "zh-cn": {
                    pagination: {
                        first: "首页",
                        first_title: "首页",
                        last: "尾页",
                        last_title: "尾页",
                        prev: "上一页",
                        prev_title: "上一页",
                        next: "下一页",
                        next_title: "下一页",
                        all: "所有",
                        page_size: "每页行数"
                    }
                }
            }
        });
        this.tableObj.on("rowSelectionChanged", ((data, rows, selected, deselected) => {
            const $allSelectBox = $("#allSelectBox"), $filterBox = $("#filterBox");
            if (data && data.length > 0) {
                $filterBox.hide();
                $allSelectBox.show();
            } else {
                $filterBox.show();
                $allSelectBox.hide();
            }
        }));
        this.tableObj.on("rowDblClick", (function(e, row) {
            row.toggleSelect();
        }));
        this.tableObj.on("tableBuilt", (async () => {}));
    }
    handleDelete(event, carNum2) {
        utils.q(event, `是否移除${carNum2}?`, (async () => {
            await storageManager.removeCar(carNum2);
            this.reloadTable().then();
        }));
    }
    async handleClickDetail(event, data) {
        if (isJavDb) {
            if (!data.url) {
                window.open("/search?q=" + data.carNum, "_blank");
                return;
            }
            utils.openPage(data.url, data.carNum, !1, event);
        }
        if (isJavBus) {
            let url = data.url;
            if (url.includes("javdb")) if (data.carNum.includes("FC2-")) {
                const movieId = this.parseMovieId(url);
                await this.getBean("Fc2Plugin").openFc2Page(movieId, data.carNum, url);
            } else window.open(url, "_blank"); else utils.openPage(data.url, data.carNum, !1, event);
        }
    }
    async editRecord(item) {
        const initialCarNum = item.carNum, initialNames = item.names || "", initialUrl = item.url || "", initialStatus = item.status, initialRemark = item.remark || "", textareaStyle = "width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; min-height: 60px; overflow-y: hidden;", inputStyle = "width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px;", editFormHtml = `\n            <div style="padding: 20px;">\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">番号:</label>\n                    <input type="text" id="edit-carNum" value="${initialCarNum}" style="${inputStyle} background-color: #f0f0f0;" readonly>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">演员 (用空格隔开):</label>\n                    <textarea id="edit-names" style="${textareaStyle}">${initialNames}</textarea>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">状态:</label>\n                    <select id="edit-status" style="width: 100%; padding: 10px; border: 1px solid #ddd;">\n                        <option value="" ${"" === initialStatus ? "selected" : ""}>-- 请选择 --</option>\n                        ${[ {
            value: Status_FILTER,
            text: "🚫 屏蔽"
        }, {
            value: Status_FAVORITE,
            text: "⭐ 收藏"
        }, {
            value: Status_HAS_DOWN,
            text: "📥️ 已下载"
        }, {
            value: Status_HAS_WATCH,
            text: "🔍 已观看"
        } ].map((option => `\n                            <option value="${option.value}" ${initialStatus === option.value ? "selected" : ""}>${option.text}</option>\n                        `)).join("")}\n                    </select>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">链接:</label>\n                    <input type="text" id="edit-url" value="${initialUrl}" style="${inputStyle}">\n                </div>\n                \n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">备注:</label>\n                    <textarea id="edit-remark" style="${textareaStyle}">${initialRemark}</textarea>\n                </div>\n            </div>\n        `;
        layer.open({
            type: 1,
            title: `编辑记录: ${initialCarNum}`,
            area: [ "500px", "650px" ],
            content: editFormHtml,
            btn: [ "保存", "取消" ],
            success: (layero, index) => {
                const autoResizeTextarea = $textarea => {
                    $textarea.css("height", "auto");
                    $textarea.css("height", $textarea[0].scrollHeight + 15 + "px");
                }, $namesTextarea = $("#edit-names");
                $namesTextarea.on("input", (function() {
                    autoResizeTextarea($(this));
                }));
                autoResizeTextarea($namesTextarea);
                const $remarkTextarea = $("#edit-remark");
                $remarkTextarea.on("input", (function() {
                    autoResizeTextarea($(this));
                }));
                autoResizeTextarea($remarkTextarea);
            },
            yes: async index => {
                const newNames = $("#edit-names").val().trim(), newStatus = $("#edit-status").val(), newUrl = $("#edit-url").val().trim(), newRemark = $("#edit-remark").val().trim(), updatedRecord = {
                    ...item,
                    names: newNames,
                    actionType: newStatus,
                    url: newUrl,
                    remark: newRemark
                };
                await storageManager.updateCarInfo(updatedRecord);
                this.tableObj.setData();
                layer.close(index);
            }
        });
    }
}

class ReviewPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "floorIndex", 1);
        __publicField(this, "isInit", !1);
    }
    getName() {
        return "ReviewPlugin";
    }
    async handle() {
        $(document).on("click", ".down-115", (async event => {
            const magnet = $(event.currentTarget).data("magnet");
            let loadObj = loading();
            try {
                await this.getBean("WangPan115TaskPlugin").handleAddTask(magnet);
            } catch (e) {
                show.error("发生错误:" + e);
                console.error(e);
            } finally {
                loadObj.close();
            }
        }));
        if (window.isDetailPage) {
            if (isJavDb) {
                const movieId = this.parseMovieId(window.location.href);
                await this.showReview(movieId);
                await this.getBean("RelatedPlugin").showRelated($("#magnets-content"), movieId);
            }
            if (isJavBus) {
                let carNum2 = this.getPageInfo().carNum;
                const matchedItem = (await javDbApi.searchMovieId(carNum2)).find((item => item.carNum.toLowerCase() === carNum2.toLowerCase())), movieId = matchedItem ? matchedItem.movieId : null;
                if (!movieId) return;
                this.showReview(movieId, $("#sample-waterfall")).then();
            }
        }
    }
    async showReview(movieId, $eleBox) {
        const enableLoadReview = await storageManager.getSetting("enableLoadReview", YES), $magnets = $eleBox || $("#magnets-content");
        $magnets.append(`\n            <div style="display: flex; align-items: center; margin: 16px 0; color: #666; font-size: 14px;">\n                <span style="flex: 1; height: 1px; background: linear-gradient(to right, transparent, #999, transparent);"></span>\n                <span style="padding: 0 10px;" data-tip="想要发表评论? 滑上去, 点击上面的按钮-看过">❓ 评论区</span>\n                <a id="reviewsFold" style="margin-left: 8px; color: #1890ff; text-decoration: none; display: flex; align-items: center;">\n                    <span class="toggle-text">${enableLoadReview === YES ? "折叠" : "展开"}</span>\n                    <span class="toggle-icon" style="margin-left: 4px;">${enableLoadReview === YES ? "▲" : "▼"}</span>\n                </a>\n                <span style="flex: 1; height: 1px; background: linear-gradient(to right, transparent, #999, transparent);"></span>\n            </div>\n        `);
        $("#reviewsFold").on("click", (event => {
            event.preventDefault();
            event.stopPropagation();
            const $text = $("#reviewsFold .toggle-text"), $icon = $("#reviewsFold .toggle-icon"), isFolded = "展开" === $text.text();
            $text.text(isFolded ? "折叠" : "展开");
            $icon.text(isFolded ? "▲" : "▼");
            if (isFolded) {
                $("#reviewsContainer").show();
                $("#reviewsFooter").show();
                if (!this.isInit) {
                    this.fetchAndDisplayReviews(movieId);
                    this.isInit = !0;
                }
                storageManager.saveSettingItem("enableLoadReview", YES);
            } else {
                $("#reviewsContainer").hide();
                $("#reviewsFooter").hide();
                storageManager.saveSettingItem("enableLoadReview", NO);
            }
        }));
        $magnets.append('<div id="reviewsContainer"></div>');
        $magnets.append('<div id="reviewsFooter"></div>');
        enableLoadReview === YES && await this.fetchAndDisplayReviews(movieId);
    }
    async fetchAndDisplayReviews(movieId) {
        var _a2, _b;
        const $reviewsContainer = $("#reviewsContainer"), $reviewsFooter = $("#reviewsFooter");
        $reviewsContainer.append('<div id="reviewsLoading" style="margin-top:15px;background-color:#ffffff;padding:10px;margin-left: -10px;">获取评论中...</div>');
        const reviewCount = await storageManager.getSetting("reviewCount", 20);
        let dataList = null;
        try {
            dataList = await javDbApi.getReviews(movieId, 1, reviewCount);
        } catch (e) {
            if (((null == (_b = null == (_a2 = e.response) ? void 0 : _a2.data) ? void 0 : _b.error) || e.message || String(e)).includes("簽名已過期")) {
                show.error("生成签名失败, 请检查系统时间及时区是否正确!");
                javDbApi.removeSignature();
            }
            clog.error("获取评论失败:", e);
            console.error("获取评论失败:", e);
        } finally {
            $("#reviewsLoading").remove();
        }
        if (!dataList) {
            $reviewsContainer.append('\n                <div style="margin-top:15px;background-color:#ffffff;padding:10px;margin-left: -10px;">\n                    获取评论失败\n                    <a id="retryFetchReviews" href="javascript:;" style="margin-left: 10px; color: #1890ff; text-decoration: none;">重试</a>\n                </div>\n            ');
            $("#retryFetchReviews").on("click", (async () => {
                $("#retryFetchReviews").parent().remove();
                await this.fetchAndDisplayReviews(movieId);
            }));
            return;
        }
        if (0 === dataList.length) {
            $reviewsContainer.append('<div style="margin-top:15px;background-color:#ffffff;padding:10px;margin-left: -10px;">无评论</div>');
            return;
        }
        const reviewKeywordList = await storageManager.getReviewFilterKeywordList();
        this.displayReviews(dataList, $reviewsContainer, reviewKeywordList);
        if (dataList.length === reviewCount) {
            $reviewsFooter.html('\n                <button id="loadMoreReviews" style="width:100%; background-color: #e1f5fe; border:none; padding:10px; margin-top:10px; cursor:pointer; color:#0277bd; font-weight:bold; border-radius:4px;">\n                    加载更多评论\n                </button>\n                <div id="reviewsEnd" style="display:none; text-align:center; padding:10px; color:#666; margin-top:10px;">已加载全部评论</div>\n            ');
            let currentPage = 1, $loadMoreReviews = $("#loadMoreReviews");
            $loadMoreReviews.on("click", (async () => {
                $loadMoreReviews.text("加载中...").prop("disabled", !0);
                currentPage++;
                let moreData;
                try {
                    moreData = await javDbApi.getReviews(movieId, currentPage, reviewCount);
                } catch (e) {
                    console.error("加载更多评论失败:", e);
                } finally {
                    $loadMoreReviews.text("加载失败, 请点击重试").prop("disabled", !1);
                }
                if (moreData) {
                    this.displayReviews(moreData, $reviewsContainer, reviewKeywordList);
                    if (moreData.length < reviewCount) {
                        $loadMoreReviews.remove();
                        $("#reviewsEnd").show();
                    } else $loadMoreReviews.text("加载更多评论").prop("disabled", !1);
                }
            }));
        } else $reviewsFooter.html('<div style="text-align:center; padding:10px; color:#666; margin-top:10px;">已加载全部评论</div>');
    }
    displayReviews(dataList, $container, reviewKeywordList) {
        if (dataList.length) {
            dataList.forEach((item => {
                if (reviewKeywordList.some((keyword => item.content.includes(keyword)))) return;
                const starsHtml = Array(item.score).fill('<i class="icon-star"></i>').join(""), content = item.content.replace(/ed2k:\/\/\|file\|[^|]+\|\d+\|[a-fA-F0-9]{32}\|\/|magnet:\?[^\s"'<>`\u4e00-\u9fa5，。？！（）【】]+|https?:\/\/[^\s"'<>`\u4e00-\u9fa5，。？！（）【】]+/g, (match => match.startsWith("ed2k://") ? `\n                            <span style="word-break: break-all;background: #e0f2fe;color: #0369a1;">${match}</span>\n                            <button class="button is-info down-115" data-magnet="${match}" style="font-size: 11px">115离线下载</button>\n                        ` : match.startsWith("magnet:") ? `\n                            <a href="${match}" class="a-primary" style="padding:0; word-break: break-all; white-space: pre-wrap;" target="_blank" rel="noopener noreferrer">${match}</a>\n                            <button class="button is-info down-115" data-magnet="${match}" style="font-size: 11px">115离线下载</button>\n                        ` : match.startsWith("http://") || match.startsWith("https://") ? `\n                            <a href="${match}" class="a-primary" style="padding:0; word-break: break-all; white-space: pre-wrap;" target="_blank" rel="noopener noreferrer">${match}</a>\n                        ` : match)), commentHtml = `\n                <div class="item columns is-desktop" style="display:block;margin-top:6px;background-color:#ffffff;padding:10px;margin-left: -10px;word-break: break-word;position:relative;">\n                    <span style="position:absolute;top:5px;right:10px;color:#999;font-size:12px;">#${this.floorIndex++}楼</span>\n                    ${item.username} &nbsp;&nbsp; <span class="score-stars">${starsHtml}</span> \n                    <span class="time">${utils.formatDate(item.created_at)}</span> \n                    &nbsp;&nbsp; 点赞:${item.likes_count}\n                    <p class="review-content" style="margin-top: 5px;"> ${content} </p>\n                </div>\n            `;
                $container.append(commentHtml);
            }));
            this.rightClickFilter();
        }
    }
    async rightClickFilter() {
        await storageManager.getSetting("enableTitleSelectFilter", YES) === YES && utils.rightClick(document.body, ".review-content", (async event => {
            const selectedText = window.getSelection().toString();
            if (selectedText) {
                event.preventDefault();
                await utils.q(event, `是否将 '${selectedText}' 加入评论区关键词?`, (async () => {
                    await storageManager.saveReviewFilterKeyword(selectedText);
                    show.ok("操作成功, 刷新页面后生效");
                }));
            }
        }));
    }
}

class FilterTitleKeywordPlugin extends BasePlugin {
    getName() {
        return "FilterTitleKeywordPlugin";
    }
    async handle() {
        if (!isDetailPage && !isFc2Page) return;
        if (await storageManager.getSetting("enableTitleSelectFilter", YES) !== YES) return;
        let targetSelector;
        isJavDb ? targetSelector = ".title strong, .current-title" : isJavBus && (targetSelector = "h3");
        utils.rightClick(document.body, targetSelector, (event => {
            const selectedText = window.getSelection().toString();
            if (selectedText) {
                event.preventDefault();
                let tempEvent = {
                    clientX: event.clientX,
                    clientY: event.clientY + 80
                };
                utils.q(tempEvent, `是否屏蔽标题关键词 ${selectedText}?`, (async () => {
                    await storageManager.saveTitleFilterKeyword(selectedText);
                    window.refresh();
                    utils.closePage();
                }));
            }
        }));
    }
}

const categoryMap = {
    p: "可播放",
    s: "單體作品",
    d: "含磁鏈",
    c: "含字幕",
    1: "高中女生",
    2: "其他戀物癖",
    3: "眼鏡",
    4: "制服外套",
    5: "美少女",
    6: "白人",
    7: "處女",
    8: "精選綜合",
    9: "國外進口",
    10: "4小時以上作品",
    11: "戲劇",
    12: "成人電影",
    13: "性愛",
    14: "乳交",
    15: "熟女",
    16: "婆婆",
    17: "巨乳",
    18: "中出",
    19: "蘿莉塔",
    20: "已婚婦女",
    21: "凌辱",
    22: "無毛",
    23: "淫亂真實",
    24: "多P",
    25: "69",
    26: "介紹影片",
    27: "藝人",
    28: "單體作品",
    29: "捆綁",
    30: "女大學生",
    31: "緊縛",
    32: "偶像",
    33: "學校作品",
    34: "妄想",
    36: "淫語",
    37: "女上位",
    38: "自慰",
    39: "跳蛋",
    41: "輪姦",
    42: "放尿",
    43: "角色扮演",
    44: "姐姐",
    45: "第一人稱攝影",
    46: "顏射",
    47: "各種職業",
    48: "蕩婦",
    49: "內衣",
    50: "玩具",
    51: "出軌",
    52: "強姦",
    53: "監禁",
    54: "亂倫",
    55: "母親",
    56: "溫泉",
    57: "美臀",
    58: "制服",
    60: "SM",
    61: "足交",
    62: "高挑",
    63: "M男",
    64: "女同性戀",
    65: "苗條",
    66: "戶外",
    67: "辣妹",
    68: "潮吹",
    69: "按摩",
    70: "妓女",
    71: "乳液",
    72: "口交",
    73: "舔陰",
    74: "肛門・肛交",
    75: "跳舞",
    76: "按摩棒",
    77: "手指插入",
    78: "水手服",
    79: "羞恥",
    80: "首次亮相",
    81: "吞精",
    82: "明星臉",
    83: "薄馬賽克",
    84: "泳裝",
    85: "數位馬賽克",
    86: "企畫",
    87: "投稿",
    88: "業餘",
    89: "裸體圍裙",
    90: "女優按摩棒",
    91: "美乳",
    92: "孕婦",
    93: "拘束",
    94: "調教",
    95: "和服，喪服",
    96: "女忍者",
    97: "紀錄片",
    98: "巨大陰莖",
    99: "身體意識",
    100: "母乳",
    101: "新娘，年輕妻子",
    102: "手淫",
    103: "戀物癖",
    104: "胖女人",
    105: "大小姐",
    106: "連褲襪",
    107: "戀腿癖",
    108: "秘書",
    109: "戀乳癖",
    110: "濫交",
    111: "惡作劇",
    112: "獵豔",
    113: "女傭",
    114: "OL",
    115: "護士",
    116: "貓耳女",
    117: "去背影片",
    118: "角色扮演者",
    120: "插入異物",
    121: "獨立製作",
    123: "深喉",
    124: "接吻",
    125: "短裙",
    126: "學校泳裝",
    127: "運動短褲",
    128: "運動",
    129: "迷你裙",
    130: "倒追",
    131: "大屁股",
    132: "女同接吻",
    133: "賽車女郎",
    134: "瘦小身型",
    135: "美容院",
    136: "家教",
    137: "黑人演員",
    138: "灌腸",
    139: "妹妹",
    140: "寡婦",
    141: "拳交",
    142: "女醫生",
    143: "浴衣",
    144: "老闆娘，女主人",
    145: "偷窺",
    146: "平胸",
    147: "變性者",
    148: "主觀視角",
    149: "奴隸",
    150: "戰鬥行動",
    151: "女戰士",
    152: "特效",
    153: "女主播",
    154: "校服",
    155: "藥物",
    156: "猥褻穿著",
    157: "白天出軌",
    158: "女教師",
    159: "露出",
    160: "流汗",
    161: "16小時以上作品",
    162: "性騷擾",
    163: "其他學生",
    164: "故事集",
    165: "洗澡",
    166: "肌肉",
    168: "局部特寫",
    169: "模特兒",
    170: "立即口交",
    171: "汽車性愛",
    172: "格鬥家",
    173: "情侶",
    175: "經典",
    176: "催眠",
    177: "緊身衣",
    178: "戀愛",
    179: "鴨嘴",
    180: "糞便",
    181: "娃娃",
    182: "蘿莉角色扮演",
    184: "爛醉如泥的",
    185: "魔鬼系",
    187: "處男",
    188: "展場女孩",
    189: "重印版",
    190: "禮儀小姐",
    191: "歷史劇",
    192: "女裝人妖",
    194: "寫真偶像",
    195: "飲尿",
    196: "殘忍畫面",
    197: "騎乗位",
    198: "絲襪、過膝襪",
    199: "泡泡襪",
    200: "性感的",
    201: "女檢察官",
    202: "排便",
    203: "空中小姐",
    204: "講師",
    206: "曬黑",
    207: "旗袍",
    209: "食糞",
    211: "雙性人",
    212: "VR",
    213: "感謝祭",
    216: "兔女郎",
    217: "超乳",
    218: "全裸",
    221: "正太控",
    223: "女祭司",
    224: "服務生",
    225: "脫衣",
    227: "3D",
    230: "動畫人物",
    232: "子宮頸",
    233: "伴侶",
    234: "觸手",
    236: "給女性觀眾",
    237: "車掌小姐",
    238: "原作改編",
    242: "訪問",
    243: "正常",
    244: "奇異的",
    245: "女兒",
    246: "年輕女孩",
    248: "迷你裙警察",
    249: "蠻橫嬌羞",
    250: "教學",
    253: "恐怖",
    254: "西洋片",
    258: "性轉換·女體化",
    264: "公主",
    265: "童年朋友",
    266: "科幻",
    267: "行動",
    270: "修女",
    271: "綜合短篇",
    273: "滑稽模仿",
    274: "飛特族",
    277: "男同性戀",
    280: "男性",
    282: "亞洲女演員",
    284: "冒險",
    285: "模擬",
    291: "韓國",
    292: "愛好，文化",
    293: "偷窺",
    296: "懸疑",
    297: "COSPLAY服飾",
    300: "形象俱樂部",
    305: "友誼",
    311: "R-15",
    312: "美少女電影",
    314: "感官作品",
    315: "導尿",
    316: "亞洲",
    318: "暗黑系",
    323: "天賦",
    325: "觸摸打字",
    330: "素人作品",
    335: "HDTV",
    338: "素人",
    339: "美腳",
    340: "剃毛",
    341: "痴漢",
    342: "二穴同入",
    343: "被外國人幹",
    344: "刺青紋身",
    345: "無碼流出",
    346: "蒙面・面罩",
    347: "4K",
    348: "無碼破解",
    349: "黑白配",
    350: "唾液敷面",
    351: "綜藝",
    352: "高跟鞋",
    353: "乳釘、穿孔、乳環",
    354: "兩女一男",
    355: "兩男兩女",
    356: "兩男一女",
    357: "口球",
    358: "靴子",
    360: "絕頂高潮",
    361: "運動",
    362: "純欲",
    363: "御宅族",
    364: "輔助自慰",
    365: "老太婆",
    366: "老年男性",
    367: "心理驚悚",
    368: "打屁股",
    369: "夫妻交換",
    370: "養尊處優",
    371: "拉拉隊",
    372: "假陽具",
    373: "約會",
    374: "不穿內褲",
    375: "不穿胸罩",
    376: "後入",
    377: "媽媽的朋友",
    378: "瑜伽·健身",
    379: "白眼失神",
    380: "鼻鉤",
    381: "共演",
    382: "蠟燭",
    383: "養女",
    384: "女王",
    385: "搔癢",
    386: "經歷告白",
    387: "濕身",
    388: "多毛",
    389: "站立後入",
    2001: "2001",
    2002: "2002",
    2003: "2003",
    2004: "2004",
    2005: "2005",
    2006: "2006",
    2007: "2007",
    2008: "2008",
    2009: "2009",
    2010: "2010",
    2011: "2011",
    2012: "2012",
    2013: "2013",
    2014: "2014",
    2015: "2015",
    2016: "2016",
    2017: "2017",
    2018: "2018",
    2019: "2019",
    2020: "2020",
    2021: "2021",
    2022: "2022",
    2023: "2023",
    2024: "2024",
    2025: "2025",
    "lt-45": "45分鍾以內",
    "45-90": "45-90分鍾",
    "90-120": "90-120分鍾",
    "gt-120": "120分鍾以上"
};

class BlacklistPlugin extends BasePlugin {
    getName() {
        return "BlacklistPlugin";
    }
    async addBlacklist(event) {
        let tempEvent = {
            clientX: event.clientX,
            clientY: event.clientY + 80
        };
        const hasAddBlacklist = $("#addBlacklistBtn span").text().includes("已加入");
        let dataInfo, title;
        if (currentHref.includes("/tags")) {
            const urlObj = new URL(currentHref);
            urlObj.searchParams.delete("page");
            const checkTag = $("#jhs-check-tag").text().trim();
            dataInfo = {
                starId: "no-" + checkTag,
                name: "虚拟演员-" + checkTag,
                allName: [ "虚拟演员" ],
                role: "虚拟演员",
                movieType: "虚拟演员",
                blacklistUrl: urlObj.toString()
            };
            title = `是否将分类 <span style="color: #f40">${checkTag}</span> 加入到黑名单中?`;
            hasAddBlacklist && (title = `分类 <span style="color: #f40">${checkTag}</span> 已在黑名单中, 是否从当前页开始追加屏蔽?`);
        } else {
            dataInfo = this.getActressPageInfo();
            title = `是否将该演员 <span style="color: #f40">${dataInfo.name}</span> 加入到黑名单中?`;
            hasAddBlacklist && (title = `演员 <span style="color: #f40">${dataInfo.name}</span> 已在黑名单中, 是否从当前页开始追加屏蔽?`);
        }
        const {starId: starId, name: name2, allName: allName, role: role, movieType: movieType, blacklistUrl: blacklistUrl} = dataInfo;
        currentHref.includes("page") && !currentHref.includes("page=1") && (title += "<br/> 注意: 当前页面非第一页, 屏蔽数据将从此页面开始");
        if (isJavBus) {
            const afterStarParts = currentHref.split("/star/")[1].split("/");
            if (afterStarParts.length > 1) {
                parseInt(afterStarParts[1]) > 1 && (title += "<br/> 注意: 当前页面非第一页, 屏蔽数据将从此页面开始");
            }
        }
        utils.q(tempEvent, title, (async () => {
            const taskPlugin = this.getBean("TaskPlugin");
            navigator.locks.request(taskPlugin.singleTaskKey, {
                ifAvailable: !0
            }, (async lock => {
                if (lock) {
                    this.loadObj = loading();
                    try {
                        await storageManager.addBlacklistItem({
                            starId: starId,
                            name: name2,
                            allName: allName,
                            role: role,
                            movieType: movieType,
                            url: blacklistUrl
                        });
                        await this.filterActorVideo(name2, starId);
                        const toast = show.ok(`屏蔽结束,是否跳转到最后一页: ${this.lastPageLink || "无"}`, {
                            duration: -1,
                            close: !0,
                            onClick: () => {
                                toast.closeShow();
                                this.lastPageLink && (window.location.href = this.lastPageLink);
                            }
                        });
                    } catch (e) {
                        clog.error(e);
                        const toast = show.error("发生错误, 是否填转到解析失败的那一页? (点击并跳转)", {
                            duration: -1,
                            close: !0,
                            onClick: () => {
                                toast.closeShow();
                                window.location.href = this.nextPageLink;
                            }
                        });
                    } finally {
                        this.loadObj.close();
                    }
                } else show.error("当前有定时任务在后台执行中, 无法发起此操作");
            })).catch((error => {
                console.error("锁任务出现错误:", error);
                clog.error("锁任务出现错误:", error);
            }));
        }));
    }
    async resetBtnTip() {
        const taskPlugin = this.getBean("TaskPlugin"), lastCheckBlacklistTimeStr = localStorage.getItem(taskPlugin.lastCheckBlacklistTimeKey) || "无", checkBlacklist_intervalTime = await storageManager.getSetting("checkBlacklist_intervalTime", 12);
        this.checkBlacklist_ruleTime = await storageManager.getSetting("checkBlacklist_ruleTime", 8760);
        $("#checkBlacklistBtn").attr("data-tip", `上次检测时间: ${lastCheckBlacklistTimeStr}; 检测间隔时间: ${checkBlacklist_intervalTime}小时`);
    }
    async openBlacklistDialog() {
        const taskPlugin = this.getBean("TaskPlugin"), settingObj = await storageManager.getSetting();
        let html = `\n            <div style="padding: 10px 20px; height: 100%;overflow:hidden;"> \n                 <div style="display: flex;justify-content: space-between;">\n                    <div style="display: flex; gap:5px">\n                        <a id="checkBlacklistBtn" class="a-danger" data-tip="上次检测时间: ${localStorage.getItem(taskPlugin.lastCheckBlacklistTimeKey) || "无"}; 检测间隔时间: ${settingObj.checkBlacklist_intervalTime}小时">${this.blacklistSvg} &nbsp;手动检测黑名单</a>\n                        <a class="a-info" id="toSetting">${this.settingSvg} &nbsp;&nbsp; 配置</a>\n                    </div>\n                    <div style="display: flex; gap:5px">\n                        <select id="dataType" style="text-align: center;min-width: 150px;">\n                            <option value="" selected>所有</option>\n                            <option value="actor">男演员</option>\n                            <option value="actress">女演员</option>\n                            <option value="虚拟演员">虚拟演员</option>\n                        </select>\n                        <select id="statusType" style="text-align: center;min-width: 150px;">\n                            <option value="" selected>--检测状态--</option>\n                            <option value="normal">正常检测</option>\n                            <option value="stop">停止检测</option>\n                        </select>\n                        <select id="urlType" data-tip="在演员页屏蔽时,是否选择了分类" style="text-align: center;min-width: 150px; ${isJavDb ? "" : "display: none;"}">\n                            <option value="" selected>--屏蔽类型--</option>\n                            <option value="hasT">按所选分类屏蔽</option>\n                            <option value="noT">所有分类</option>\n                        </select>\n                        <input id="searchValue" type="text" placeholder="搜索演员" style="padding: 4px 5px;">\n                        <a id="cleanQueryBtn" class="a-info" style="margin-left: 0">重置</a>\n                    </div>\n\n                 </div>\n                 <div id="table-container" style="margin-top:20px !important; height: calc(100% - 50px);"></div>\n            </div>\n        `;
        layer.open({
            type: 1,
            title: "演员黑名单",
            content: html,
            scrollbar: !1,
            area: utils.getResponsiveArea([ "80%", "90%" ]),
            anim: -1,
            success: async layero => {
                await this.loadTableData();
                $(".layui-layer-content").on("click", "#cleanQueryBtn", (async event => {
                    $("#searchValue").val("");
                    $("#dataType").val("");
                    $("#statusType").val("");
                    await this.reloadTable();
                })).on("focusout keydown", "#searchValue", (async event => {
                    if ("focusout" === event.type || "Enter" === event.key) {
                        "Enter" === event.key && event.preventDefault();
                        if ("keydown" === event.type && "Enter" !== event.key) return;
                        $("#dataType").val("");
                        await this.reloadTable();
                    }
                })).on("change", "#dataType", (async () => {
                    $("#searchValue").val("");
                    await this.reloadTable();
                })).on("change", "#statusType", (async () => {
                    await this.reloadTable();
                })).on("change", "#urlType", (async () => {
                    await this.reloadTable();
                })).on("click", "#toSetting", (() => {
                    this.getBean("SettingPlugin").openSettingDialog("task-panel", (() => {
                        $("#setting-blacklist").css({
                            border: "1px solid #f40"
                        });
                    }));
                })).on("click", ".open-url", (event => {
                    event.preventDefault();
                    const $el = $(event.currentTarget), url = $el.attr("data-url"), name2 = $el.attr("data-name");
                    utils.openPage(url, name2, !0, event);
                })).on("click", "#checkBlacklistBtn", (event => {
                    utils.q({
                        clientX: event.clientX,
                        clientY: event.clientY + 20
                    }, "是否手动检测黑名单?", (() => {
                        navigator.locks.request(taskPlugin.singleTaskKey, {
                            ifAvailable: !0
                        }, (async lock => {
                            if (lock) {
                                await taskPlugin.loadConfig();
                                await taskPlugin.checkBlacklist(!0);
                            } else show.error("当前有定时任务在后台执行中, 无法发起手动任务");
                        })).catch((error => {
                            console.error("锁任务出现错误:", error);
                            clog.error("锁任务出现错误:", error);
                        }));
                    }));
                }));
            },
            end: () => {
                if (this.tableObj) {
                    this.tableObj.destroy();
                    this.tableObj = null;
                }
                window.refresh();
            }
        });
    }
    async reloadTable() {
        if (!this.tableObj) return;
        const tableData = await this.getTableData();
        this.tableObj.setData(tableData);
    }
    async getTableData() {
        const taskPlugin = this.getBean("TaskPlugin"), blacklist = await storageManager.getBlacklist(), blacklistCarList = await storageManager.getBlacklistCarList(), searchValue = $("#searchValue").val(), statusType = $("#statusType").val(), $dataType = $("#dataType"), dataType = $dataType.val(), urlType = $("#urlType").val(), blacklistCount = blacklist.length;
        let actorCount = 0, actressCount = 0, noStarCount = 0;
        const filteredBlacklist = blacklist.map((item => {
            "actor" === item.role ? actorCount++ : "actress" === item.role ? actressCount++ : "虚拟演员" === item.role && noStarCount++;
            let isUnCheck = !1;
            item.lastPublishTime && (isUnCheck = !taskPlugin.isUnnecessaryCheck(item.lastPublishTime, this.checkBlacklist_ruleTime));
            return {
                ...item,
                isUnCheck: isUnCheck
            };
        })).filter((item => !(searchValue && !item.name.includes(searchValue)) && (("normal" !== statusType || !item.isUnCheck) && (!("stop" === statusType && !item.isUnCheck) && (dataType ? item.role === dataType : !("hasT" === urlType && !item.url.includes("t=") && !item.url.includes("/tags")) && ("noT" !== urlType || !item.url.includes("t=") && !item.url.includes("/tags")))))));
        $dataType.html(`\n            <option value="">所有 (${blacklistCount})</option>\n            <option value="actor">男演员 (${actorCount})</option>\n            <option value="actress">女演员 (${actressCount})</option>\n            <option value="虚拟演员">虚拟演员 (${noStarCount})</option>\n        `);
        $dataType.val(dataType);
        const carListMap = new Map;
        for (const car of blacklistCarList) {
            const starId = car.starId;
            carListMap.has(starId) || carListMap.set(starId, []);
            carListMap.get(starId).push(car);
        }
        const finalResult = filteredBlacklist.map((item => {
            const starId = item.starId, carList = carListMap.get(starId) || [];
            return {
                ...item,
                carList: carList,
                count: carList.length
            };
        }));
        this.currentCarCount = finalResult.reduce(((accumulator, currentObject) => accumulator + (currentObject.count || 0)), 0);
        return finalResult;
    }
    async loadTableData() {
        this.checkBlacklist_ruleTime = await storageManager.getSetting("checkBlacklist_ruleTime") || 8760;
        const tableData = await this.getTableData();
        this.tableObj = new Tabulator("#table-container", {
            layout: "fitColumns",
            placeholder: "暂无数据",
            virtualDom: !0,
            data: tableData,
            pagination: !0,
            paginationMode: "local",
            paginationSize: 20,
            paginationSizeSelector: [ 20, 50, 100, 1e3, 99999 ],
            paginationCounter: (pageSize, currentRow, currentPage, totalRows, totalPages) => `演员: ${totalRows} &nbsp;&nbsp;&nbsp;番号总数: ${this.currentCarCount}  <span id="checkBlacklistMsg" style="margin-left: 10px"></span>`,
            responsiveLayout: "collapse",
            responsiveLayoutCollapse: !0,
            columnDefaults: {
                headerHozAlign: "center",
                hozAlign: "center"
            },
            index: "starId",
            columns: [ {
                title: "演员",
                field: "name",
                sorter: "string",
                minWidth: 100,
                responsive: 0,
                headerSort: !1,
                formatter: (cell, formatterParams, onRendered) => {
                    const item = cell.getData();
                    return `<a class="open-url" data-url="${item.url}" href="${item.url}" data-name="${item.name}" target="_blank">${item.name}</a>`;
                }
            }, {
                title: "性别角色",
                field: "role",
                sorter: "string",
                width: 120,
                responsive: 5,
                formatter: (cell, formatterParams, onRendered) => {
                    const role = cell.getData().role;
                    let content = role;
                    "actor" === role ? content = "男演员" : "actress" === role && (content = "女演员");
                    return content;
                }
            }, {
                title: "影视类别",
                field: "movieType",
                sorter: "string",
                width: 120,
                responsive: 5,
                formatter: (cell, formatterParams, onRendered) => {
                    const movieType = cell.getData().movieType;
                    let content = movieType;
                    "censored" === movieType ? content = "有码" : "uncensored" === movieType && (content = "无码");
                    return content;
                }
            }, {
                title: "屏蔽类型",
                field: "url",
                sorter: "string",
                minWidth: 120,
                responsive: 4,
                visible: isJavDb,
                formatter: (cell, formatterParams, onRendered) => {
                    const item = cell.getData();
                    if ("虚拟演员" === item.role) {
                        const nameSplitList = item.name.split("-");
                        return `<span style="color:#cc4444">${nameSplitList.length > 0 ? nameSplitList[1] : item.name}</span>`;
                    }
                    const tParam = utils.getUrlParam(item.url, "t");
                    if (!tParam) return "<span>所有分类</span>";
                    {
                        const tParamList = tParam.toString().split(",");
                        let selectTypeStr = "";
                        tParamList.forEach((i => {
                            let value = categoryMap[i];
                            selectTypeStr += value ? value + " " : "未知类别:" + i + " ";
                        }));
                        selectTypeStr = selectTypeStr.trim();
                        if (selectTypeStr) return `<span style="color:#cc4444">${selectTypeStr}</span>`;
                    }
                }
            }, {
                title: "番号数量",
                field: "count",
                sorter: "number",
                width: 170,
                responsive: 1
            }, {
                title: "创建时间",
                field: "createTime",
                sorter: "string",
                width: 170,
                responsive: 5
            }, {
                title: "最后发行时间",
                field: "lastPublishTime",
                sorter: "string",
                width: 170,
                responsive: 1
            }, {
                title: "状态",
                field: "isUnCheck",
                sorter: "string",
                width: 120,
                responsive: 1,
                formatter: (cell, formatterParams, onRendered) => {
                    let dataTip = "", content = "正常检测";
                    if (cell.getData().isUnCheck) {
                        dataTip = `停更${this.checkBlacklist_ruleTime / 24 / 365}年以上, 下轮任务不再进行检测`;
                        content = "停止检测";
                    }
                    return `<span data-tip="${dataTip}" style="${dataTip ? "color: #cc4444;" : ""}">${content}</span>`;
                }
            }, {
                title: "操作",
                sorter: "string",
                cssClass: "action-cell-dropdown",
                minWidth: 150,
                responsive: 0,
                headerSort: !1,
                formatter: (cell, formatterParams, onRendered) => {
                    const item = cell.getData();
                    onRendered((() => {
                        var _a2, _b;
                        null == (_a2 = cell.getElement().querySelector(".delete-btn")) || _a2.addEventListener("click", (e => {
                            const name2 = item.name, starId = item.starId;
                            name2 ? starId ? utils.q(e, `是否移除对 ${name2} 的屏蔽?`, (async () => {
                                await storageManager.removeBlacklistCarList(starId);
                                await storageManager.deleteBlacklistItem(starId);
                                show.info("操作成功");
                                this.reloadTable().then();
                            })) : show.error("获取starId失败") : show.error("获取名称失败");
                        }));
                        null == (_b = cell.getElement().querySelector(".keyword-btn")) || _b.addEventListener("click", (e => {
                            const prefixMap = item.carList.reduce(((dataMap, carItem) => {
                                const prefix = carItem.carNum.split("-")[0] + "-";
                                dataMap[prefix] = (dataMap[prefix] || 0) + 1;
                                return dataMap;
                            }), {}), sortedPrefixList = Object.entries(prefixMap).map((([prefix, count]) => ({
                                prefix: prefix,
                                count: count
                            }))).sort(((a, b) => b.count - a.count));
                            console.log(sortedPrefixList);
                        }));
                    }));
                    return '\n                           \x3c!-- <a class="a-normal keyword-btn"> <span>提取屏蔽词</span> </a>--\x3e\n                            <a class="a-danger delete-btn"> <span>✂️ 删除</span> </a>\n                        ';
                }
            } ],
            initialSort: [ {
                column: "createTime",
                dir: "desc"
            } ],
            locale: "zh-cn",
            langs: {
                "zh-cn": {
                    pagination: {
                        first: "首页",
                        first_title: "首页",
                        last: "尾页",
                        last_title: "尾页",
                        prev: "上一页",
                        prev_title: "上一页",
                        next: "下一页",
                        next_title: "下一页",
                        all: "所有",
                        page_size: "每页行数"
                    }
                }
            }
        });
    }
    getCurrentStarUrl() {
        let urlWithoutSortType = window.location.href.replace(/([&?])sort_type=[^&]+(&|$)/, "$1");
        urlWithoutSortType = urlWithoutSortType.replace(/[&?]$/, "");
        urlWithoutSortType = urlWithoutSortType.replace(/\?&/, "?");
        let urlWithoutPageNumber = urlWithoutSortType;
        urlWithoutPageNumber = urlWithoutPageNumber.replace(/([&?])page=\d+(&|$)/, "$1");
        urlWithoutPageNumber = urlWithoutPageNumber.replace(/[&?]$/, "");
        urlWithoutPageNumber = urlWithoutPageNumber.replace(/\?&/, "?");
        urlWithoutPageNumber = urlWithoutPageNumber.replace(/\/(\d+)(?:\/(\d+))?(\?|$)/, ((match, id, page, suffix) => void 0 !== page ? `/${id}${suffix}` : match));
        return urlWithoutPageNumber;
    }
    parseUrlId(url) {
        if (!url) throw new Error("url未传入");
        return new URL(url).pathname.split("/").filter((segment => "" !== segment.trim())).pop();
    }
    async filterAllVideo(actorName, $dom) {
        let movieList, nextPageLink;
        if ($dom) {
            isJavBus && $dom.find(".avatar-box").length > 0 && $dom.find(".avatar-box").parent().remove();
            movieList = $dom.find(this.getSelector().requestDomItemSelector);
            nextPageLink = $dom.find(this.getSelector().nextPageSelector).attr("href");
        } else {
            movieList = $(this.getSelector().itemSelector);
            nextPageLink = $(this.getSelector().nextPageSelector).attr("href");
        }
        if (nextPageLink && 0 === movieList.length) {
            show.error("解析列表失败");
            throw new Error("解析列表失败");
        }
        for (const element of movieList) {
            const $item = $(element), {carNum: carNum2, url: url, publishTime: publishTime} = this.getBoxCarInfo($item);
            if (url && carNum2) try {
                if (await storageManager.getCar(carNum2)) continue;
                await storageManager.saveCar({
                    carNum: carNum2,
                    url: url,
                    names: actorName,
                    actionType: Status_FILTER,
                    publishTime: publishTime
                });
                clog.log("屏蔽演员番号", actorName, carNum2);
            } catch (error) {
                console.error(`保存失败 [${carNum2}]:`, error);
            }
        }
        if (nextPageLink) {
            show.info("请不要关闭窗口, 正在解析下一页:" + nextPageLink);
            await new Promise((resolve => setTimeout(resolve, 500)));
            const html = await gmHttp.get(nextPageLink), parser = new DOMParser, next$dom = $(parser.parseFromString(html, "text/html"));
            await this.filterAllVideo(actorName, next$dom);
        } else {
            show.ok("执行结束!");
            window.refresh();
        }
    }
    async filterActorVideo(actorName, starId, $dom) {
        let {nextPageLink: nextPageLink} = await this.parseAndSaveFilterInfo($dom, actorName, starId);
        this.nextPageLink = nextPageLink;
        if (nextPageLink) {
            this.lastPageLink = nextPageLink;
            show.info("请不要关闭窗口, 正在解析下一页:" + nextPageLink);
            let next$dom;
            const pageNum = utils.getUrlParam(nextPageLink, "page") || 0, beyond60Plugin = this.getBean("Beyond60Plugin");
            if (isJavDb && beyond60Plugin && pageNum > 60) {
                let {html: html, nextUrl: nextUrl, hasMore: hasMore} = await beyond60Plugin.handleBeyond60(nextPageLink), mergeHtml = `\n                    <div class ='movie-list'>${html}</div>\n                    ${nextUrl ? `<a class="pagination-next" href="${nextUrl}"></a>` : ""}\n                `;
                next$dom = utils.htmlTo$dom(mergeHtml);
            } else {
                clog.log("正在请求下一页内容:", nextPageLink);
                const html = await gmHttp.get(nextPageLink);
                next$dom = utils.htmlTo$dom(html);
            }
            await this.filterActorVideo(actorName, starId, next$dom);
        } else {
            show.ok("执行结束!");
            window.refresh();
        }
    }
    async parseAndSaveFilterInfo($dom, actorName, starId) {
        let movieList, nextPageLink;
        if ($dom) {
            let tempIsJavBus = !1, selectorType = "javdb";
            if ($dom.text().includes("javbus")) {
                tempIsJavBus = !0;
                selectorType = "javbus";
            }
            tempIsJavBus && $dom.find(".avatar-box").length > 0 && $dom.find(".avatar-box").parent().remove();
            movieList = $dom.find(this.getSelector(selectorType).requestDomItemSelector);
            nextPageLink = $dom.find(this.getSelector(selectorType).nextPageSelector).attr("href");
        } else {
            movieList = $(this.getSelector().itemSelector);
            nextPageLink = $(this.getSelector().nextPageSelector).attr("href");
        }
        if (nextPageLink && 0 === movieList.length) return {
            nextPageLink: null,
            lastPublishTime: null
        };
        const filterKeywordList = await storageManager.getTitleFilterKeyword();
        let carDataList = [], lastPublishTime = null;
        for (const element of movieList) {
            const $item = $(element), {carNum: carNum2, url: url, publishTime: publishTime, title: title} = this.getBoxCarInfo($item);
            lastPublishTime || (lastPublishTime = publishTime);
            filterKeywordList.find((kw => title.includes(kw) || carNum2.startsWith(kw))) || url && carNum2 && carDataList.push({
                carNum: carNum2,
                url: url,
                names: actorName,
                actionType: Status_FILTER,
                starId: starId,
                publishTime: publishTime
            });
        }
        await storageManager.batchSaveBlacklistCarList(carDataList);
        return {
            nextPageLink: nextPageLink,
            lastPublishTime: lastPublishTime
        };
    }
}

class ListPageButtonPlugin extends BasePlugin {
    getName() {
        return "ListPageButtonPlugin";
    }
    async handle() {
        if (!window.isListPage) return;
        await this.createMenuBtn();
        this.bindEvent();
        await storageManager.getSetting("autoPage") === YES ? $("#sort-toggle-btn").hide() : this.sortItems().then();
    }
    async createMenuBtn() {
        const showWaitCheckBtn = await storageManager.getSetting("showWaitCheckBtn", YES), showWaitDownBtn = await storageManager.getSetting("showWaitDownBtn", YES);
        if (isJavDb) {
            const isStarPage = currentHref.includes("/actors/");
            let $el = $(".main-tabs, .tabs"), addBlacklistBtnText = "加入黑名单", addBlacklistBtnColor = "#d22020", otherCss = "", blacklistItem = null;
            if (isStarPage) {
                $el = $(".toolbar, .section-addition").filter(":last");
                const blacklist = await storageManager.getBlacklist(), actressPageInfo = this.getActressPageInfo();
                if (blacklist.find((item => item.starId === actressPageInfo.starId))) {
                    addBlacklistBtnText = "已加入黑名单";
                    addBlacklistBtnColor = "#885d5d";
                }
            } else currentHref.includes("/tags") && utils.loopDetector((() => $("#jhs-check-tag").text().trim()), (async () => {
                const $addBlacklistBtn = $("#addBlacklistBtn");
                $addBlacklistBtn.attr("data-tip", "将当前分类标签加入到黑名单, 后续有作品更新也会纳入屏蔽中");
                const checkTag = $("#jhs-check-tag").text().trim();
                if (!checkTag) return;
                const tagStarId = "no-" + checkTag, blacklist = await storageManager.getBlacklist();
                blacklistItem = blacklist.find((item => item.starId === tagStarId));
                if (blacklistItem) {
                    $addBlacklistBtn.css("backgroundColor", "#885d5d");
                    $("#addBlacklistBtn span").text("已加入黑名单");
                }
            }));
            const isFc2Page2 = currentHref.includes("search_advanced");
            isFc2Page2 ? $el = $("h2.section-title") : otherCss = "flex-grow:1;";
            const jhs_sortMethod = localStorage.getItem("jhs_sortMethod"), sortText = "当前排序方式: " + ("rateCount" === jhs_sortMethod ? "评价人数" : "date" === jhs_sortMethod ? "时间" : "默认");
            $el.append(`\n                <div style="display: flex;align-items: center; ${otherCss} ">\n                    <a id="waitCheckBtn" class="menu-btn main-tab-btn" data-tip="打开未鉴定的列表项, 并自动播放视频" style="background-color:#56c938 !important; ${showWaitCheckBtn === NO ? "display: none" : ""}"><span>打开待鉴定</span></a>\n                    <a id="waitDownBtn" class="menu-btn main-tab-btn" style="background-color:#2caac0 !important; ${showWaitDownBtn === NO ? "display: none" : ""}"><span>打开已收藏</span></a>\n                    ${isStarPage ? `\n                     <a id="addBlacklistBtn" class="menu-btn main-tab-btn" style="background-color:${addBlacklistBtnColor} !important;" data-tip="将演员加入黑名单, 后续有作品更新也会纳入屏蔽中"><span>${addBlacklistBtnText}</span></a>\n                     <a id="filterAllVideo" class="menu-btn main-tab-btn" style="background-color:#e8ab39 !important;margin-right: 30px!important;" data-tip="一键屏蔽已选分类的视频列表至鉴定记录中"><span>一键屏蔽所有作品</span></a>\n                    ` : ""}\n                    ${currentHref.includes("/tags") ? `\n                      <a id="addBlacklistBtn" class="menu-btn main-tab-btn" style="background-color:${addBlacklistBtnColor} !important;" data-tip="将演员加入黑名单, 后续有作品更新也会纳入屏蔽中"><span>${addBlacklistBtnText}</span></a>\n                    ` : ""}\n                </div>\n                <div style="display: flex;align-items: center;">\n                    <a id="newVideoBtn" class="menu-btn main-tab-btn" style="background-color:#2c6cc0 !important;"><span>新作品检测 (<span id="newVideoCount">0</span>)</span></a>\n                    <a id="blacklistBtn" class="menu-btn main-tab-btn" style="background-color:#34393f !important;"><span>演员黑名单</span></a>\n                    ${isSearchPage || isFc2Page2 ? "" : `<a id="sort-toggle-btn" class="menu-btn main-tab-btn" style="background-color:#8783ab !important;"> ${sortText} </a>`}\n                </div>\n            `);
        }
        if (isJavBus) {
            const isStarPage = currentHref.includes("/star/");
            let addBlacklistBtnText = "加入黑名单", addBlacklistBtnColor = "#d22020";
            if (isStarPage) {
                const blacklist = await storageManager.getBlacklist(), actressPageInfo = this.getActressPageInfo();
                if (blacklist.find((item => item.starId === actressPageInfo.starId))) {
                    addBlacklistBtnText = "已加入黑名单";
                    addBlacklistBtnColor = "#885d5d";
                }
            }
            $(".masonry").parent().prepend(`\n                <div style="margin: 10px; display: flex;">\n                    <a id="waitCheckBtn" class="menu-btn main-tab-btn" style="background-color:#56c938 !important; ${showWaitCheckBtn === NO ? "display: none" : ""}"><span>打开待鉴定</span></a>\n                    <a id="waitDownBtn" class="menu-btn main-tab-btn" style="background-color:#2caac0 !important; ${showWaitDownBtn === NO ? "display: none" : ""}"><span>打开已收藏</span></a>\n                    \n                    ${isStarPage ? `    \n                        <a id="addBlacklistBtn" class="menu-btn main-tab-btn" style="background-color:${addBlacklistBtnColor} !important;" data-tip="将演员加入黑名单, 后续有作品更新也会纳入屏蔽中"><span>${addBlacklistBtnText}</span></a>\n                        <a id="filterAllVideo" class="menu-btn main-tab-btn" style="background-color:#e8ab39 !important;" data-tip="一键屏蔽已选分类的视频列表至鉴定记录中"><span>一键屏蔽所有作品</span></a>\n                    ` : '<a id="blacklistBtn" class="menu-btn main-tab-btn" style="background-color:#34393f !important;"><span>演员黑名单</span></a>'}\n                </div>\n            `);
        }
        const newVideoPlugin = window.pluginManager.getBean("NewVideoPlugin");
        newVideoPlugin && newVideoPlugin.showNewVideoCount().then();
    }
    bindEvent() {
        $("#waitCheckBtn").on("click", (event => {
            this.openWaitCheck(event).then();
        }));
        $("#waitDownBtn").on("click", (event => {
            this.openFavorite(event).then();
        }));
        $("#newVideoBtn").on("click", (event => {
            this.getBean("NewVideoPlugin").openDialog();
        }));
        $("#blacklistBtn").on("click", (event => {
            this.getBean("BlacklistPlugin").openBlacklistDialog();
        }));
        $("#sort-toggle-btn").on("click", (event => {
            const currentMethod = localStorage.getItem("jhs_sortMethod");
            let newMethod;
            newMethod = currentMethod && "default" !== currentMethod ? "rateCount" === currentMethod ? "date" : "default" : "rateCount";
            const methodText = {
                default: "默认",
                rateCount: "评价人数",
                date: "时间"
            }[newMethod];
            $(event.target).text(`当前排序方式: ${methodText}`);
            localStorage.setItem("jhs_sortMethod", newMethod);
            this.sortItems().then();
        }));
        const blacklistPlugin = this.getBean("BlacklistPlugin");
        $("#addBlacklistBtn").on("click", (async event => {
            await blacklistPlugin.addBlacklist(event);
        }));
        $("#filterAllVideo").on("click", (async event => {
            let tempEvent = {
                clientX: event.clientX,
                clientY: event.clientY + 80
            }, $actor = isJavDb ? $(".actor-section-name") : $(".avatar-box .photo-info .pb10");
            if (0 === $actor.length) {
                show.error("获取演员名称失败");
                return;
            }
            let actorName = $actor.text().trim().split(",")[0];
            utils.q(tempEvent, "一键屏蔽已选分类的视频列表至鉴定记录中?", (async () => {
                this.loadObj = loading();
                try {
                    await blacklistPlugin.filterAllVideo(actorName);
                    window.refresh();
                } catch (e) {
                    console.error(e);
                } finally {
                    this.loadObj.close();
                }
            }));
        }));
    }
    async sortItems() {
        if (currentHref.includes("handle") || currentHref.includes("search_advanced")) return;
        const autoPage = await storageManager.getSetting("autoPage");
        if (isSearchPage || autoPage === YES) return;
        const method = localStorage.getItem("jhs_sortMethod");
        if (!method) return;
        $(".movie-list .item").each((function(index) {
            $(this).attr("data-original-index") || $(this).attr("data-original-index", index);
        }));
        const $container = $(".movie-list"), $items = $(".item", $container);
        if ("default" === method) $items.sort((function(a, b) {
            return $(a).data("original-index") - $(b).data("original-index");
        })).appendTo($container); else {
            const items = $items.get();
            items.sort((function(a, b) {
                if ("rateCount" === method) {
                    const getScore = el => {
                        const match = $(el).find(".score .value").text().match(/由(\d+)人/);
                        return match ? parseFloat(match[1]) : 0;
                    };
                    return getScore(b) - getScore(a);
                }
                {
                    const getDate = el => {
                        const dateStr = $(el).find(".meta").text().trim();
                        return new Date(dateStr);
                    };
                    return getDate(b) - getDate(a);
                }
            }));
            $container.empty().append(items);
        }
    }
    async openWaitCheck(event) {
        const maxCount = await storageManager.getSetting("waitCheckCount", 5);
        let count = 0;
        $(`${this.getSelector().itemSelector}:visible`).each(((i, el) => {
            if (count >= maxCount) return !1;
            const $box2 = $(el);
            if ($box2.find(".status-tag").length > 0) return;
            const {carNum: carNum2, aHref: aHref} = this.getBoxCarInfo($box2);
            if (carNum2.includes("FC2-")) {
                const movieId = this.parseMovieId(aHref);
                this.getBean("Fc2Plugin").openFc2Page(movieId, carNum2, aHref);
            } else {
                let url = aHref + (aHref.includes("?") ? "&autoPlay=1" : "?autoPlay=1");
                window.open(url);
            }
            count++;
        }));
        0 === count && show.info("没有需鉴定的视频");
    }
    async openFavorite() {
        let favoriteList, openCount = await storageManager.getSetting("waitCheckCount", 5), randomOpenWaitDown = await storageManager.getSetting("randomOpenWaitDown", NO), dataList = await storageManager.getCarList();
        favoriteList = randomOpenWaitDown === YES ? dataList.filter((item => item.status === Status_FAVORITE)).sort((() => Math.random() - .5)) : dataList.filter((item => item.status === Status_FAVORITE)).sort(((a, b) => b.createDate - a.createDate));
        for (let i = 0; i < openCount; i++) {
            if (i >= favoriteList.length) return;
            let data = favoriteList[i], carNum2 = data.carNum, url = data.url;
            if (carNum2.includes("FC2-")) {
                const movieId = this.parseMovieId(url);
                await this.getBean("Fc2Plugin").openFc2Page(movieId, carNum2, url);
            } else window.open(url);
            clog.debug("打开已收藏", carNum2, url);
        }
    }
}

const translateText = async (text, sourceLang = "ja", targetLang = "zh-CN") => {
    if (!text) throw new Error("翻译文本不能为空");
    const url = "https://translate-pa.googleapis.com/v1/translate?" + new URLSearchParams({
        "params.client": "gtx",
        dataTypes: "TRANSLATION",
        key: "AIzaSyDLEeFI5OtFBwYBIoK_jj5m32rZK5CkCXA",
        "query.sourceLanguage": sourceLang,
        "query.targetLanguage": targetLang,
        "query.text": text
    }), res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()).translation;
}, TAG_STYLES = {
    IS_FILTERED: {
        text: "🚫 已屏蔽",
        color: "#de3333",
        reasonType: "单番号屏蔽",
        isCounted: !0,
        countKey: "currentPageFilterCount"
    },
    IS_FAVORITE: {
        text: "⭐ 已收藏",
        color: "#25b1dc",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageFavoriteCount"
    },
    IS_HAS_DOWN: {
        text: "📥️ 已下载",
        color: "#7bc73b",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageHasDownCount"
    },
    IS_HAS_WATCH: {
        text: "🔍 已观看",
        color: "#d7a80c",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageHasWatchCount"
    },
    IS_KEYWORD_FILTER: {
        text: "❌ 关键词屏蔽",
        color: "#de3333",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageKeywordFilterCount"
    },
    IS_ACTOR_FILTER: {
        text: "♂️ 男演员屏蔽",
        color: "#b22222",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageActorFilterCount"
    },
    IS_ACTRESS_FILTER: {
        text: "♀️ 女演员屏蔽",
        color: "#cd5c5c",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageActorFilterCount"
    },
    IS_WAIT_CHECK: {
        text: "",
        color: "",
        reasonType: "",
        isCounted: !0,
        countKey: "currentPageWaitCheckCount"
    }
};

class ListPagePlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "currentPageFilterCount", 0);
        __publicField(this, "currentPageFavoriteCount", 0);
        __publicField(this, "currentPageHasDownCount", 0);
        __publicField(this, "currentPageHasWatchCount", 0);
        __publicField(this, "currentPageKeywordFilterCount", 0);
        __publicField(this, "currentPageActorFilterCount", 0);
        __publicField(this, "currentPageWaitCheckCount", 0);
        __publicField(this, "currentPageTotalCount", 0);
        __publicField(this, "cache", localStorage.getItem("jhs_translate") ? JSON.parse(localStorage.getItem("jhs_translate")) : {});
        __publicField(this, "writeQueue", Promise.resolve());
    }
    getName() {
        return "ListPagePlugin";
    }
    async handle() {
        const $recommendContainer = $("#recommend-container");
        $recommendContainer.children().prependTo(".movie-list");
        $recommendContainer.removeClass("movie-list").text("重复容器, 内容已移动到下方视频列表").css({
            color: "#999",
            padding: "10px",
            background: "#f5f5f5",
            "text-align": "center"
        });
        this.cleanRepeatId();
        this.fixBusTitleBox();
        this.addJumpPageControl();
        this.replaceHdImg();
        await this.doFilter();
        this.bindClick().then();
        this.bindListPageHotKey().then();
        this.rememberTagExpand();
        $(this.getSelector().itemSelector + " a").attr("target", "_blank");
        this.checkDom();
    }
    rememberTagExpand() {
        if (!window.location.href.includes("actors")) return;
        const $expandButton = $(".tag-expand");
        if (0 === $expandButton.length) return;
        const isExpanded = "true" === localStorage.getItem("jhs_tag_expand"), $actorTagsContent = $(".actor-tags .content");
        isExpanded && $actorTagsContent.hasClass("collapse") && $expandButton[0].click();
        $expandButton.on("click", (function() {
            const newState = !$actorTagsContent.hasClass("collapse");
            localStorage.setItem("jhs_tag_expand", newState.toString());
        }));
    }
    checkDom() {
        if (!window.isListPage) return;
        const selector = this.getSelector(), targetNode = document.querySelector(selector.boxSelector);
        if (!targetNode) {
            console.error("没有找到容器节点!");
            return;
        }
        const observer = new MutationObserver((async mutations => {
            observer.disconnect();
            try {
                this.replaceHdImg();
                this.addJumpPageControl();
                this.fixBusTitleBox();
                await this.doFilter();
                await this.getBean("ListPageButtonPlugin").sortItems();
                this.getBean("CoverButtonPlugin").addSvgBtn().then();
                $(this.getSelector().itemSelector + " a").attr("target", "_blank");
                this.getBean("AutoPagePlugin").checkLoad();
            } finally {
                observer.observe(targetNode, config);
            }
        })), config = {
            childList: !0,
            subtree: !1
        };
        observer.observe(targetNode, config);
    }
    fixBusTitleBox() {
        if (!isJavBus) return;
        $(this.getSelector().itemSelector).toArray().forEach((ele => {
            var _a2;
            let $box2 = $(ele);
            if ($box2.find(".avatar-box").length > 0) return;
            if ($box2.find(".video-title").length) return;
            const title = (null == (_a2 = $box2.find("img").attr("title")) ? void 0 : _a2.trim()) || "", firstChild = $box2.find(".photo-info span:first").contents()[0];
            firstChild && 3 === firstChild.nodeType && $(firstChild).wrap(`<span class="video-title" title="${title}"></span>`);
            $box2.find("br").remove();
        }));
    }
    cleanRepeatId() {
        if (!isJavBus) return;
        $("#waterfall_h").removeAttr("id").attr("id", "no-page");
        const $waterfalls = $('[id="waterfall"]');
        0 !== $waterfalls.length && $waterfalls.each((function() {
            const $current = $(this);
            if (!$current.hasClass("masonry")) {
                $current.children().insertAfter($current);
                $current.remove();
            }
        }));
    }
    async doFilter() {
        if (!window.isListPage) return;
        let movieList = $(this.getSelector().itemSelector).toArray();
        if (movieList.length) {
            await this.filterMovieList(movieList);
            await this.getBean("WangPan115MatchPlugin").matchMovieList(movieList);
            isJavBus && await this.getBean("BusImgPlugin").logImageHeightsByRow();
        }
    }
    async filterMovieList(movieList) {
        utils.time("累计耗费时间");
        utils.time("读取数据耗时");
        const [carList, filterKeywordList, blacklist, blacklistCarList, settingObj] = await Promise.all([ storageManager.getCarList(), storageManager.getTitleFilterKeyword(), storageManager.getBlacklist(), storageManager.getBlacklistCarList(), storageManager.getSetting() ]), t1 = utils.time("读取数据耗时"), carNumSets = carList.reduce(((dataMap, item) => {
            const statusKey = item.status;
            dataMap.hasOwnProperty(statusKey) && dataMap[statusKey].add(item.carNum.toLowerCase());
            return dataMap;
        }), {
            [Status_FILTER]: new Set,
            [Status_FAVORITE]: new Set,
            [Status_HAS_DOWN]: new Set,
            [Status_HAS_WATCH]: new Set
        });
        utils.time("组装数据耗时");
        const starIdToRoleMap = new Map(blacklist.map((item => [ item.starId, item.role ]))), {actorCarNumToNameMap: actorCarNumToNameMap, actressCarNumToNameMap: actressCarNumToNameMap} = blacklistCarList.reduce(((dataMap, carItem) => {
            const role = starIdToRoleMap.get(carItem.starId);
            if (!role) {
                clog.error("黑名单数据源丢失演员信息", carItem);
                return dataMap;
            }
            const targetMap = "actor" === role ? dataMap.actorCarNumToNameMap : dataMap.actressCarNumToNameMap;
            targetMap.has(carItem.carNum) || targetMap.set(carItem.carNum, carItem.names);
            return dataMap;
        }), {
            actorCarNumToNameMap: new Map,
            actressCarNumToNameMap: new Map
        }), t2 = utils.time("组装数据耗时"), settings = {
            showFilterItem: (null == settingObj ? void 0 : settingObj.showFilterItem) ?? NO,
            showFilterActorItem: (null == settingObj ? void 0 : settingObj.showFilterActorItem) ?? NO,
            showFilterKeywordItem: (null == settingObj ? void 0 : settingObj.showFilterKeywordItem) ?? NO,
            showFavoriteItem: (null == settingObj ? void 0 : settingObj.showFavoriteItem) ?? YES,
            showHasDownItem: (null == settingObj ? void 0 : settingObj.showHasDownItem) ?? YES,
            showHasWatchItem: (null == settingObj ? void 0 : settingObj.showHasWatchItem) ?? YES,
            showAllItem: (null == settingObj ? void 0 : settingObj.showAllItem) ?? NO,
            tagPosition: (null == settingObj ? void 0 : settingObj.tagPosition) || "rightTop",
            movieShowType: (null == settingObj ? void 0 : settingObj.movieShowType) || "hide"
        };
        this.currentPageFilterCount = 0;
        this.currentPageFavoriteCount = 0;
        this.currentPageHasDownCount = 0;
        this.currentPageHasWatchCount = 0;
        this.currentPageKeywordFilterCount = 0;
        this.currentPageActorFilterCount = 0;
        this.currentPageWaitCheckCount = 0;
        this.currentPageTotalCount = 0;
        utils.time("处理页面耗时");
        await Promise.all(movieList.map((async ele => {
            let $box2 = $(ele);
            if (isJavBus && $box2.find(".avatar-box").length > 0) return;
            const {carNum: carNum2, title: title} = this.getBoxCarInfo($box2), {filter: filter, favorite: favorite, hasDown: hasDown, hasWatch: hasWatch} = carNumSets, lowerCarNum = carNum2.toLowerCase(), lowerTitle = title.toLowerCase();
            lowerTitle || clog.warn(`${carNum2} 无标题`);
            const isFavorite = favorite.has(lowerCarNum), isHasDown = hasDown.has(lowerCarNum), isHasWatch = hasWatch.has(lowerCarNum), isFiltered = filter.has(lowerCarNum), isFilterActorMale = actorCarNumToNameMap.has(carNum2), isFilterActorFemale = actressCarNumToNameMap.has(carNum2), isFilterActor = isFilterActorMale || isFilterActorFemale, foundKeyword = filterKeywordList.find((kw => lowerTitle.includes(kw.toLowerCase()) || lowerCarNum.startsWith(kw.toLowerCase()))), isFilterKeyword = !!foundKeyword;
            if (!isSearchPage) {
                let shouldHide = settings.showFavoriteItem === NO && isFavorite || settings.showHasDownItem === NO && isHasDown || settings.showHasWatchItem === NO && isHasWatch || settings.showFilterItem === NO && isFiltered && !(isFavorite || isHasDown || isHasWatch) || settings.showFilterActorItem === NO && isFilterActor || settings.showFilterKeywordItem === NO && isFilterKeyword;
                if ($box2.attr("data-movieShowType") !== settings.movieShowType) {
                    $box2.css("border", "");
                    $box2.children().css("visibility", "");
                    $box2.removeAttr("data-hide");
                    $box2.show();
                }
                const isCurrentlyHidden = $box2.attr("data-hide") === YES;
                settings.showAllItem === YES && (shouldHide = !1);
                if (shouldHide !== isCurrentlyHidden) {
                    shouldHide ? $box2.attr("data-hide", YES) : $box2.removeAttr("data-hide");
                    if ("hide" === settings.movieShowType) shouldHide ? $box2.hide() : $box2.show(); else {
                        if ("visibility" !== settings.movieShowType) throw new Error("movieShowType值有误:" + settings.movieShowType);
                        {
                            const $content = $box2.children(), borderStyle = shouldHide ? "1px solid rgb(192 176 176)" : "none", visibilityValue = shouldHide ? "hidden" : "visible";
                            $box2.css("border", borderStyle);
                            $content.css("visibility", visibilityValue);
                        }
                    }
                    $box2.attr("data-movieShowType") !== settings.movieShowType && $box2.attr("data-movieShowType", settings.movieShowType);
                }
            }
            let tag = TAG_STYLES.IS_WAIT_CHECK, filterReason = null;
            if (isFiltered) tag = TAG_STYLES.IS_FILTERED; else if (isFavorite) tag = TAG_STYLES.IS_FAVORITE; else if (isHasDown) tag = TAG_STYLES.IS_HAS_DOWN; else if (isHasWatch) tag = TAG_STYLES.IS_HAS_WATCH; else if (isFilterKeyword) {
                tag = TAG_STYLES.IS_KEYWORD_FILTER;
                filterReason = foundKeyword || "未知";
            } else if (isFilterActorMale) {
                tag = TAG_STYLES.IS_ACTOR_FILTER;
                filterReason = actorCarNumToNameMap.get(carNum2) || "";
            } else if (isFilterActorFemale) {
                tag = TAG_STYLES.IS_ACTRESS_FILTER;
                filterReason = actressCarNumToNameMap.get(carNum2) || "";
            }
            filterReason || (filterReason = tag.reasonType);
            tag.isCounted && this[tag.countKey]++;
            this.currentPageTotalCount++;
            $box2.find(".status-tag").remove();
            const tagPositionCss = "rightTop" === settings.tagPosition ? "right: 0; top:5px;" : "left: 0; top:5px;";
            if (tag.text) {
                const tagHtml = isJavDb ? `<span class="tag is-success status-tag" data-tip="${filterReason}" title=""\n                        style="margin-right: 5px; border-radius:10px; position:absolute; \n                        z-index:10; background-color: ${tag.color} !important; ${tagPositionCss}">\n                        ${tag.text}\n                    </span>` : `<a class="a-primary status-tag" data-tip="${filterReason}"  title=""\n                        style="margin-right: 5px; padding: 0 5px; color: #fff !important; border-radius:10px; position:absolute; \n                        z-index:10; background-color: ${tag.color} !important; ${tagPositionCss}">\n                        <span class="tag" style="color:#fff !important;">${tag.text}</span>\n                    </a>`;
                isJavDb && $box2.find(".tags").append(tagHtml);
                if (isJavBus) {
                    const $itemTag = $box2.find(".item-tag");
                    $itemTag.length ? $itemTag.append(tagHtml) : $box2.find(".photo-info > span > div").append(tagHtml);
                }
            }
            await this.translate($box2);
        })));
        const t3 = utils.time("处理页面耗时"), t4 = utils.time("累计耗费时间");
        $("#waitDownBtn span").text(`打开已收藏 (${carNumSets.favorite.size})`);
        clog.log(`\n            <table class="countTable" style='border-collapse: collapse; width: 100%'>\n                <tr>\n                    <td colspan="2" style='padding: 3px; border: 1px solid #ccc;'>${t1}</td>\n                    <td colspan="2" style='padding: 3px; border: 1px solid #ccc;'>${t2}</td>\n                </tr>\n                \n                <tr>\n                    <td colspan="2" style='padding: 3px; border: 1px solid #ccc;'>${t3}</td>\n                    <td colspan="2" style='padding: 3px; border: 1px solid #ccc;'>${t4}</td>\n                </tr>\n                <tr>\n                    <td style='padding: 3px; border: 1px solid #ccc; font-weight: bold;'>项目</td>\n                    <td style='padding: 3px; border: 1px solid #ccc; font-weight: bold;'>数量</td>\n                    <td style='padding: 3px; border: 1px solid #ccc; font-weight: bold;'>项目</td>\n                    <td style='padding: 3px; border: 1px solid #ccc; font-weight: bold;'>数量</td>\n                </tr>\n                \n                <tr>\n                    <td style='padding: 3px; border: 1px solid #ccc;'>屏蔽单番号</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageFilterCount}</strong></td>\n                     <td style='padding: 3px; border: 1px solid #ccc;'>收藏</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageFavoriteCount}</strong></td>\n                </tr>\n                \n                <tr>\n                    <td style='padding: 3px; border: 1px solid #ccc;'>屏蔽演员</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageActorFilterCount}</strong></td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'>已下载</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageHasDownCount}</strong></td>\n                </tr>\n                \n                <tr>\n                    <td style='padding: 3px; border: 1px solid #ccc;'>屏蔽关键词</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageKeywordFilterCount}</strong></td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'>已观看</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageHasWatchCount}</strong></td>\n                </tr>\n                \n                <tr>\n                    <td style='padding: 3px; border: 1px solid #ccc;'>待鉴定</td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageWaitCheckCount}</strong></td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'></td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'></td>\n                </tr>\n        \n                <tr>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>总数</strong></td>\n                    <td style='padding: 3px; border: 1px solid #ccc;'><strong>${this.currentPageTotalCount}</strong></td>\n                </tr>\n            </table>\n        `);
    }
    async bindClick() {
        let selector = this.getSelector();
        $(selector.boxSelector).on("click", ".item img", (async event => {
            event.preventDefault();
            event.stopPropagation();
            if ($(event.target).closest("div.meta-buttons").length) return;
            const $box2 = $(event.target).closest(".item"), {carNum: carNum2, aHref: aHref} = this.getBoxCarInfo($box2);
            let dialogOpenDetail = await storageManager.getSetting("dialogOpenDetail", YES);
            if (aHref.includes("123av")) this.getBean("Fc2By123AvPlugin").open123AvFc2Dialog(carNum2, aHref); else if (dialogOpenDetail === YES) {
                utils.openPage(aHref, carNum2, !0, event);
                this.$currentImage = null;
            } else window.open(aHref);
        }));
        $(selector.boxSelector).on("click", ".item video", (async event => {
            const video = event.currentTarget;
            video.paused ? video.play().catch((e => console.error("播放失败:", e))) : video.pause();
            event.preventDefault();
            event.stopPropagation();
        }));
        $(selector.boxSelector).on("click", ".item .video-title", (async event => {
            if ($(event.target).closest('[class^="jhs-match-"]').length) return;
            const $box2 = $(event.currentTarget).closest(".item"), {carNum: carNum2, aHref: aHref} = this.getBoxCarInfo($box2);
            if (aHref.includes("123av")) {
                event.preventDefault();
                this.getBean("Fc2By123AvPlugin").open123AvFc2Dialog(carNum2, aHref);
            }
        }));
        $(selector.boxSelector).on("contextmenu", ".item img, .item video", (async event => {
            event.preventDefault();
            const $box2 = $(event.target).closest(".item"), {carNum: carNum2, url: url, publishTime: publishTime} = this.getBoxCarInfo($box2);
            let $actor = isJavDb ? $(".actor-section-name") : $(".avatar-box .photo-info .pb10"), actorName = "";
            $actor.length && (actorName = $actor.text().trim().split(",")[0].replace("(無碼)", ""));
            utils.q(event, `是否屏蔽番号 ${carNum2}?`, (async () => {
                setTimeout((async () => {
                    actorName || (actorName = await this.parseActressName(url));
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: url,
                        names: actorName,
                        actionType: Status_FILTER,
                        publishTime: publishTime
                    });
                    window.refresh();
                    show.ok("操作成功");
                }));
            }));
        }));
    }
    async parseActressName(url) {
        let actorName = null;
        if (await storageManager.getSetting("enableSaveActressCarInfo", NO) === YES) {
            clog.debug("鉴定补录演员信息-已启用, 开始解析详情页");
            clog.debug("开始解析演员详情页", url);
            const html = await gmHttp.get(url), $dom = utils.htmlTo$dom(html);
            isJavDb ? actorName = $dom.find(".female").prev().map(((i, el) => $(el).text())).get().join(" ") : isJavBus && (actorName = $dom.find('span[onmouseover*="star_"] a').map(((i, el) => $(el).text())).get().join(" "));
            clog.debug("解析到名称:", actorName);
        }
        return actorName;
    }
    async bindListPageHotKey() {
        this.$currentImage = null;
        $(document).on("mouseenter", this.getSelector().coverImgSelector, (e => {
            this.$currentImage = $(e.currentTarget);
        })).on("mouseleave", this.getSelector().coverImgSelector, (() => {
            this.$currentImage = null;
        }));
        let settingObj = await storageManager.getSetting();
        this.filterHotKey = settingObj.filterHotKey;
        this.favoriteHotKey = settingObj.favoriteHotKey;
        this.hasDownHotKey = settingObj.hasDownHotKey;
        this.hasWatchHotKey = settingObj.hasWatchHotKey;
        this.enableImageHotKey = settingObj.enableImageHotKey || NO;
        this.clogHotKey = settingObj.clogHotKey;
        this.foldCategoryHotKey = settingObj.foldCategoryHotKey;
        this.showFilterItemHotKey = settingObj.showFilterItemHotKey;
        this.showFilterActorItemHotKey = settingObj.showFilterActorItemHotKey;
        this.showFilterKeywordItemHotKey = settingObj.showFilterKeywordItemHotKey;
        this.showFavoriteItemHotKey = settingObj.showFavoriteItemHotKey;
        this.showHasDownItemHotKey = settingObj.showHasDownItemHotKey;
        this.showHasWatchItemHotKey = settingObj.showHasWatchItemHotKey;
        this.showAllItemHotKey = settingObj.showAllItemHotKey;
        const HOTKEY_REGISTRY = {
            showFilterItemHotKey: "showFilterItem",
            showFilterActorItemHotKey: "showFilterActorItem",
            showFilterKeywordItemHotKey: "showFilterKeywordItem",
            showFavoriteItemHotKey: "showFavoriteItem",
            showHasDownItemHotKey: "showHasDownItem",
            showHasWatchItemHotKey: "showHasWatchItem",
            showAllItemHotKey: "showAllItem"
        }, registerToggleHotkey = (hotkeyName, settingKey) => {
            const hotkeyString = this[hotkeyName];
            hotkeyString && HotkeyManager.registerHotkey(hotkeyString, (async event => {
                const newVal = await storageManager.getSetting(settingKey) === YES ? NO : YES;
                await storageManager.saveSettingItem(settingKey, newVal);
                window.refresh();
            }));
        };
        for (const hotkeyName in HOTKEY_REGISTRY) if (HOTKEY_REGISTRY.hasOwnProperty(hotkeyName)) {
            registerToggleHotkey(hotkeyName, HOTKEY_REGISTRY[hotkeyName]);
        }
        if (this.enableImageHotKey === NO) return;
        const handleAction = async (boxInfo, status) => {
            setTimeout((async () => {
                let actorName = await this.parseActressName(boxInfo.url);
                await storageManager.saveCar({
                    carNum: boxInfo.carNum,
                    url: boxInfo.url,
                    names: actorName,
                    actionType: status,
                    publishTime: boxInfo.publishTime
                });
                window.refresh();
                show.ok("操作成功");
            }));
        }, handlers = {};
        this.filterHotKey && (handlers[this.filterHotKey] = boxInfo => {
            handleAction(boxInfo, Status_FILTER);
        });
        this.favoriteHotKey && (handlers[this.favoriteHotKey] = boxInfo => {
            handleAction(boxInfo, Status_FAVORITE);
        });
        this.hasDownHotKey && (handlers[this.hasDownHotKey] = boxInfo => {
            handleAction(boxInfo, Status_HAS_DOWN);
        });
        this.hasWatchHotKey && (handlers[this.hasWatchHotKey] = boxInfo => {
            handleAction(boxInfo, Status_HAS_WATCH);
        });
        this.clogHotKey && HotkeyManager.registerHotkey(this.clogHotKey, (event => {
            clog.toggleExpandCollapsed();
        }));
        this.foldCategoryHotKey && HotkeyManager.registerHotkey(this.foldCategoryHotKey, (event => {
            const $btn = $("#foldCategoryBtn");
            $btn.length && $btn[0].click();
        }));
        const registerImageHotkey = (key, handler) => {
            HotkeyManager.registerHotkey(key, (event => {
                const activeElement = document.activeElement;
                if (!("INPUT" === activeElement.tagName || "TEXTAREA" === activeElement.tagName || activeElement.isContentEditable) && this.$currentImage) {
                    const $box2 = this.$currentImage.closest(".item"), boxInfo = this.getBoxCarInfo($box2);
                    handler(boxInfo);
                }
            }));
        };
        Object.entries(handlers).forEach((([key, handler]) => {
            registerImageHotkey(key, handler);
        }));
    }
    replaceHdImg(coverImgNodeList) {
        coverImgNodeList && "string" == typeof coverImgNodeList.jquery && (coverImgNodeList = coverImgNodeList.toArray());
        coverImgNodeList || (coverImgNodeList = document.querySelectorAll(this.getSelector().coverImgSelector));
        coverImgNodeList.forEach((img => {
            if (!utils.isHidden(img) && "true" !== img.dataset.hdReplaced) {
                if (isJavDb) {
                    const newSrc = img.src.replace("thumbs", "covers");
                    if (newSrc !== img.src) {
                        img.src = newSrc;
                        img.dataset.hdReplaced = "true";
                    }
                    const itemNode = img.closest(".item");
                    if (itemNode) {
                        const {carNum: carNum2} = this.getBoxCarInfo($(itemNode));
                        if (carNum2) {
                            const newSrc2 = img.src.replace("thumbs", "covers");
                            if (newSrc2 !== img.src) {
                                img.src = newSrc2;
                                img.dataset.hdReplaced = "true";
                            }
                        }
                    }
                }
                if (isJavBus) {
                    const THUMB_PATH_REGEX = /\/(imgs|pics)\/(thumb|thumbs)\//, IMG_EXT_REGEX = /(\.jpg|\.jpeg|\.png)$/i, DMM_THUMB_REGEX = /ps(\.jpg|\.jpeg|\.png)$/i;
                    let newSrc = "";
                    if (THUMB_PATH_REGEX.test(img.src)) {
                        newSrc = img.src.replace(THUMB_PATH_REGEX, "/$1/cover/");
                        img.src.includes("nopic.jpg") || (newSrc = newSrc.replace(IMG_EXT_REGEX, "_b$1"));
                    } else DMM_THUMB_REGEX.test(img.src) && (newSrc = img.src.replace(DMM_THUMB_REGEX, "pl$1"));
                    if (newSrc) {
                        img.dataset.oldSrc = img.src;
                        img.src = newSrc;
                        img.dataset.hdReplaced = "true";
                    }
                }
            }
        }));
        storageManager.getSetting("hoverBigImg", NO).then((hoverBigImg => {
            hoverBigImg === YES && (window.imageHoverPreviewObj ? window.imageHoverPreviewObj.bindEvents() : window.imageHoverPreviewObj = new ImageHoverPreview({
                selector: this.getSelector().coverImgSelector
            }));
        }));
    }
    async translate($box2) {
        if (await storageManager.getSetting("translateTitle", YES) !== YES) return;
        let $title = $box2.find(".video-title");
        if ($title.attr("has-translate")) return;
        const updateTitleDom = ($target, text) => {
            $target.contents().each((function() {
                3 === this.nodeType && "" !== this.textContent.trim() && (this.textContent = " " + text + " ");
            }));
            $target.attr("title", text);
            $target.attr("has-translate", "yes");
        }, {carNum: carNum2, title: title} = this.getBoxCarInfo($box2);
        title ? this.cache[carNum2] ? updateTitleDom($title, this.cache[carNum2]) : translateText(title).then((result => {
            if (result) {
                updateTitleDom($title, result);
                this.cache[carNum2] = result;
                this.writeQueue = this.writeQueue.then((() => {
                    localStorage.setItem("jhs_translate", JSON.stringify(this.cache));
                }));
            }
        })).catch((error => {
            console.error("翻译失败:", error);
        })) : clog.warn(`数据不全,跳过翻译,番号:${carNum2},标题:${title}`);
    }
    async revertTranslation() {
        $(this.getSelector().itemSelector).toArray().forEach((ele => {
            let $box2 = $(ele);
            const originalContent = $box2.find(".box").attr("title") || $box2.find(".video-title").attr("title") || $box2.find("img").attr("data-title");
            let carNum2;
            isJavDb && (carNum2 = $box2.find(".video-title strong").text().trim());
            const $title = $box2.find(".video-title");
            $title.contents().each((function() {
                3 !== this.nodeType || "" === this.textContent.trim() || this.textContent.includes(carNum2) || (this.textContent = " " + originalContent + " ");
            }));
            $title.removeAttr("title");
        }));
    }
    addJumpPageControl() {
        if ($("#gemini-jump-page-control").length > 0) return;
        if (0 === $(".pagination-link.is-current").length) return;
        const currentPageNum = utils.getUrlParam(currentHref, "page") || 1, $input = $("<input>", {
            type: "number",
            id: "jumpPageInput",
            placeholder: "页码",
            min: "1",
            style: "width: 60px; margin-left: 10px; padding: 10px; border: 1px solid #ccc; font-size: 14px;",
            value: currentPageNum + 1
        }), $button = $("<button>", {
            text: "跳转",
            style: "margin-left: 5px; padding: 9px 8px; cursor: pointer; border: 1px solid #ccc; background-color: #f0f0f0; font-size: 14px;"
        }), $jumpLi = $("<li>", {
            id: "gemini-jump-page-control"
        }).append($input).append($button);
        $(".pagination-list").append($jumpLi);
        const jumpToPage = () => {
            const pageNumber = parseInt($input.val(), 10);
            if (isNaN(pageNumber) || pageNumber < 1) {
                $input.focus();
                return;
            }
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.set("page", pageNumber.toString());
            window.location.href = newUrl.toString();
        };
        $button.on("click", jumpToPage);
        $input.on("keypress", (function(e) {
            if (13 === e.which) {
                jumpToPage();
                e.preventDefault();
            }
        }));
    }
}

class AutoPagePlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "preloadDistance", 500);
        __publicField(this, "currentPage", this.getInitialPageNumber());
        __publicField(this, "pageItems", []);
    }
    getName() {
        return "AutoPagePlugin";
    }
    async initCss() {
        return "\n            <style>\n                .jhs-scroll {\n                    text-align: center;\n                    padding-top: 20px;\n                    font-size: 14px;\n                }\n                .jhs-scroll.waterfall-loading { color: #000; }\n                .jhs-scroll.waterfall-error { color: #f44336; cursor: pointer; }\n                .jhs-scroll.waterfall-no-more { color: #4CAF50; }\n            </style>\n        ";
    }
    async handle() {
        this.waterfall().then();
    }
    getInitialPageNumber() {
        if (isJavBus) {
            const match = currentHref.match(/\/(page|star\/[^/]+)\/(\d+)/);
            return match ? parseInt(match[2], 10) : 1;
        }
        if (isJavDb) {
            const match = currentHref.match(/[?&]page=(\d+)/);
            return match ? parseInt(match[1], 10) : 1;
        }
        return 1;
    }
    async waterfall() {
        if (await this.shouldDisablePaging()) return;
        const selector = this.getSelector();
        this.container = document.querySelector(selector.boxSelector);
        if (!this.container) {
            console.error("没有找到容器节点,停止瀑布流!");
            return;
        }
        this.loader = document.createElement("div");
        this.loader.className = "jhs-scroll";
        this.container.parentNode.insertBefore(this.loader, this.container.nextSibling);
        this.pageItems.push({
            page: this.currentPage,
            top: 0,
            url: window.location.href
        });
        this.loader.addEventListener("click", (() => {
            this.loader.classList.contains("waterfall-error") && this.loadNextPage().then();
        }));
        window.addEventListener("scroll", (() => {
            this.checkLoad();
            this.checkScrollPosition();
        }));
        const nextLink = document.querySelector(selector.nextPageSelector);
        this.nextUrl = null == nextLink ? void 0 : nextLink.href;
        this.hasMore = !!this.nextUrl;
        setTimeout((() => {
            this.checkLoad();
        }), 1e3);
        this.hasMore || this.setState("waterfall-no-more", "已经到底了");
    }
    async loadNextPage() {
        var _a2;
        if (await storageManager.getSetting("autoPage", YES) === NO) {
            this.setState("waterfall-loading", "");
            return;
        }
        if (this.isLoading || !this.nextUrl) return;
        this.isLoading = !0;
        this.setState("waterfall-loading", "加载中...");
        const selector = this.getSelector();
        try {
            const pageNum = utils.getUrlParam(this.nextUrl, "page");
            let maxPage = 60;
            currentHref.includes("c11") && (maxPage = 30);
            if (isJavDb && pageNum > maxPage || currentHref.includes("month")) {
                const beyond60Plugin = this.getBean("Beyond60Plugin");
                if (beyond60Plugin) {
                    const {html: html2, nextUrl: nextUrl, hasMore: hasMore} = await beyond60Plugin.handleBeyond60(this.nextUrl);
                    if (html2) {
                        const pageTop2 = this.container.scrollHeight;
                        this.pageItems.push({
                            page: this.currentPage + 1,
                            top: pageTop2,
                            url: this.nextUrl
                        });
                        $(".movie-list").append(html2);
                    }
                    this.hasMore = hasMore;
                    this.nextUrl = nextUrl;
                    const $ul = beyond60Plugin.createPagination(pageNum, hasMore);
                    $(".pagination").html($ul);
                    this.setState("waterfall-loading", "");
                    this.hasMore || this.setState("waterfall-no-more", "已经到底了");
                    return;
                }
            }
            const html = await gmHttp.get(this.nextUrl);
            clog.log("请求下一页内容:", this.nextUrl);
            const $dom = utils.htmlTo$dom(html);
            isJavBus && $dom.find(".avatar-box").length > 0 && $dom.find(".avatar-box").parent().remove();
            let itemList = $dom.find(this.getSelector().requestDomItemSelector);
            const currentBoxCarInfoList = this.getBoxCarInfoList(), nextPageBoxCarInfoList = this.getBoxCarInfoList(itemList);
            if (this.checkDuplicateCarNumbers(currentBoxCarInfoList, nextPageBoxCarInfoList)) {
                this.nextUrl = null;
                this.hasMore = !1;
                this.setState("waterfall-error", "翻页内容出现重复数据, 可能首页已更新了新视频 或 页码受JavDB限制, 停止瀑布流");
                return;
            }
            const pageTop = this.container.scrollHeight;
            this.pageItems.push({
                page: this.currentPage + 1,
                top: pageTop,
                url: this.nextUrl
            });
            const listPagePlugin = this.getBean("ListPagePlugin");
            let coverImgNodeList = $dom.find(this.getSelector().coverImgSelector);
            listPagePlugin.replaceHdImg(coverImgNodeList);
            $(this.getSelector().boxSelector).append(itemList);
            this.nextUrl = null == (_a2 = $dom.find(selector.nextPageSelector)) ? void 0 : _a2.attr("href");
            this.hasMore = !!this.nextUrl;
            let pagination = $dom.find(".pagination");
            $(".pagination").replaceWith(pagination);
            this.setState("waterfall-loading", "");
            this.hasMore || this.setState("waterfall-no-more", "已经到底了");
        } catch (e) {
            clog.error("加载失败:", e);
            this.setState("waterfall-error", "加载失败，点击重试");
        } finally {
            this.isLoading = !1;
        }
    }
    checkScrollPosition() {
        const scrollPosition = window.scrollY;
        for (let i = this.pageItems.length - 1; i >= 0; i--) {
            const page = this.pageItems[i];
            if (scrollPosition >= page.top) {
                if (this.currentPage !== page.page) {
                    this.currentPage = page.page;
                    this.updatePageUrl(page.url);
                }
                break;
            }
        }
    }
    checkLoad() {
        if (!this.loader) return;
        this.loader.getBoundingClientRect().top < window.innerHeight + this.preloadDistance && this.loadNextPage().then();
    }
    async shouldDisablePaging() {
        if (!window.isListPage) return !0;
        await storageManager.getSetting("autoPage", YES);
        return [ "search?q", "handlePlayback=1", "handleTop=1", "/want_watch_videos", "/watched_videos", "/search_advanced?type=100" ].some((path => currentHref.includes(path)));
    }
    updatePageUrl_old(href) {
        window.history.pushState({}, "", href);
        if (isJavBus) {
            const match = href.match(/\/(page|star\/.*?)\/(\d+)/), pageNumber = match ? parseInt(match[2], 10) : null;
            document.title = document.title.replace(/第\d+頁/, "第" + pageNumber + "頁");
        }
    }
    updatePageUrl(url) {
        window.history.replaceState({}, "", url);
        isJavBus && (document.title = document.title.replace(/第\d+頁/, `第${this.currentPage}頁`));
    }
    setState(state, text) {
        this.loader.className = `jhs-scroll ${state}`;
        this.loader.textContent = text;
    }
}

class WebDavApi {
    constructor(davUrl, username, password) {
        this.davUrl = davUrl.endsWith("/") ? davUrl : davUrl + "/";
        this.username = username;
        this.password = password;
        this.folderName = null;
    }
    _getAuthHeaders() {
        return {
            Authorization: `Basic ${btoa(`${this.username}:${this.password}`)}`,
            Depth: "1"
        };
    }
    _sendRequest(method, path, headers = {}, data) {
        return new Promise(((resolve, reject) => {
            const url = this.davUrl + path, allHeaders = {
                ...this._getAuthHeaders(),
                ...headers
            };
            GM_xmlhttpRequest({
                method: method,
                url: url,
                headers: allHeaders,
                data: data,
                onload: response => {
                    if (response.status >= 200 && response.status < 300) resolve(response); else {
                        console.error(response);
                        reject(new Error(`请求失败 ${response.status}: ${response.statusText}`));
                    }
                },
                onerror: response => {
                    console.error("请求WebDav发生错误:", response);
                    reject(new Error("请求WebDav失败, 请检查服务是否启动, 凭证是否正确"));
                }
            });
        }));
    }
    async checkFolderExists(path) {
        const headers = {
            Depth: "0"
        };
        try {
            await this._sendRequest("PROPFIND", path, headers);
            return !0;
        } catch (error) {
            const statusMatch = error.message.match(/请求失败 (\d+):/);
            if (404 === (statusMatch ? parseInt(statusMatch[1]) : 0)) return !1;
            throw error;
        }
    }
    async createFolder(folderName) {
        try {
            if (!(await this.checkFolderExists(folderName))) {
                clog.log(`目录 ${folderName} 不存在，正在创建...`);
                await this._sendRequest("MKCOL", folderName, {
                    Depth: "0"
                });
                clog.log(`目录 ${folderName} 创建成功。`);
            }
        } catch (error) {
            clog.error(`创建目录 ${folderName} 时发生错误:`, error);
            throw error;
        }
    }
    async backup(folderName, fileName, uploadContent) {
        await this.createFolder(folderName);
        const path = folderName + "/" + fileName;
        await this._sendRequest("PUT", path, {
            "Content-Type": "text/plain"
        }, uploadContent);
    }
    async getFileList(folderName) {
        var _a2, _b, _c;
        const xmlResponse = (await this._sendRequest("PROPFIND", folderName, {
            "Content-Type": "application/xml"
        }, '<?xml version="1.0"?>\n                <d:propfind xmlns:d="DAV:">\n                    <d:prop>\n                        <d:displayname />\n                        <d:getcontentlength />\n                        <d:creationdate />\n                        <d:getlastmodified />\n                        <d:iscollection />\n                    </d:prop>\n                </d:propfind>\n            ')).responseText, items = (new DOMParser).parseFromString(xmlResponse, "text/xml").getElementsByTagNameNS("DAV:", "response"), fileList = [];
        for (let i = 0; i < items.length; i++) {
            if (0 === i) continue;
            let item = items[i];
            const name2 = item.getElementsByTagNameNS("DAV:", "displayname")[0].textContent, size = (null == (_a2 = item.getElementsByTagNameNS("DAV:", "getcontentlength")[0]) ? void 0 : _a2.textContent) || "0", createTime = (null == (_b = item.getElementsByTagNameNS("DAV:", "creationdate")[0]) ? void 0 : _b.textContent) || (null == (_c = item.getElementsByTagNameNS("DAV:", "getlastmodified")[0]) ? void 0 : _c.textContent) || "";
            "0" !== size && fileList.push({
                fileId: name2,
                name: name2,
                size: Number(size),
                createTime: createTime
            });
        }
        fileList.reverse();
        return fileList;
    }
    async deleteFile(fileId) {
        let path = this.folderName + "/" + encodeURI(fileId);
        await this._sendRequest("DELETE", path, {
            "Cache-Control": "no-cache"
        });
    }
    async getBackupList(folderName) {
        this.folderName = folderName;
        await this.createFolder(folderName);
        return this.getFileList(folderName);
    }
    async getFileContent(filePath) {
        let path = this.folderName + "/" + filePath;
        return (await this._sendRequest("GET", path, {
            Accept: "application/octet-stream"
        })).responseText;
    }
}

const helpHtml = `\n<style>\n    .help-container {\n        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;\n        color: #333;\n        padding: 15px;\n        max-height: 100%;\n        overflow-y: auto;\n    }\n    \n    .help-section {\n        margin-bottom: 25px;\n    }\n    \n    .help-section summary {\n        font-size: 18px;\n        color: #3498db;\n        margin-bottom: 12px;\n        cursor: pointer;\n    }\n    \n    .help-content {\n        background-color: #f9f9f9;\n        border-radius: 5px;\n        padding: 15px;\n        border-left: 4px solid #3498db;\n    }\n    \n    .help-content p {\n        line-height: 1.6;\n        margin-bottom: 10px;\n    }\n    .help-section img {\n        max-width: 100%;\n        height: auto;\n        border: 1px solid #ddd;\n        border-radius: 4px;\n        box-shadow: 0 2px 4px rgba(0,0,0,0.1);\n    }\n\n    .code-wrapper {\n        position: relative;\n        overflow: hidden;\n        border: 1px solid #d1e3f8;\n    }\n\n    .code-block {\n        background-color: #f5f9ff;\n        color: #24292e;\n        font-family: 'Consolas', 'Monaco', monospace;\n        font-size: 13px;\n        line-height: 1.6;\n        overflow-x: auto;\n        white-space: pre;\n        padding: 10px 0; /* 上下内边距 */\n        counter-reset: line; /* 初始化行号计数器 */\n    }\n\n    /* 每一行的样式 */\n    .code-line {\n        display: block;\n        padding-left: 50px; /* 为行号留出空间 */\n        position: relative;\n    }\n\n    /* 利用伪元素生成行号 */\n    .code-line::before {\n        counter-increment: line; /* 计数器自增 */\n        content: counter(line);  /* 显示计数器内容 */\n        position: absolute;\n        left: 0;\n        top: 0;\n        width: 35px;\n        text-align: right;\n        padding-right: 10px;\n        color: #99abbf;\n        background-color: #eef4fb; /* 行号背景色 */\n        border-right: 1px solid #d1e3f8;\n        user-select: none; /* 防止行号被选中 */\n    }\n\n    .code-line:hover {\n        background-color: #ebf3ff;\n    }\n\n    .copy-btn {\n        position: absolute;\n        top: 8px;\n        right: 8px;\n        padding: 4px 10px;\n        font-size: 12px;\n        background-color: #3498db;\n        color: white;\n        border: none;\n        border-radius: 4px;\n        cursor: pointer;\n        z-index: 10;\n        box-shadow: 0 2px 4px rgba(0,0,0,0.1);\n    }\n\n    .copy-btn:hover { background-color: #2980b9; }\n    .copy-btn.success { background-color: #27ae60; }\n</style>\n\n<div class="help-container">\n    <h1 style="font-size: 22px; margin-bottom: 20px; color: #2c3e50; border-bottom: 1px solid #eee; padding-bottom: 10px;">常见问题</h1>\n    \n    <details class="help-section">\n        <summary>1. 无法查看预览视频，提示分流?</summary>\n        <div class="help-content">\n            <p>JavDB限制日本IP的访问，而预览视频来自DMM，需要日本IP才能访问。导致二者无法同时使用，需要对其一进行代理转发。</p>\n            <p>将 dmm.co 用DOMAIN-KEYWORD模式 分流到日本ip。</p>\n            <p><a href="https://youtu.be/wQUK8z_YeU4?t=121" target="_blank">Clash Verge分流规则设置 </a> (如果你是别的代理软件，自行搜索如何分流)</p>\n            \n            <p><a href="https://cc3001.dmm.co.jp/pv/AXZ9NBoxx14AIU1YgyMyaQeNW9cVXkjnz6sAVZ11g7R1IpkJtAtpjfWonCEVn2/1fsdss352_mhb_w.mp4" target="_blank">打开此链接, 检测是否能够正常访问</a></p>\n            \n            <p>Clash Verge 扩展脚本参考：</p>\n            <div class="code-wrapper">\n                <button class="copy-btn" onclick="copyVergeCode(this)">复制代码</button>\n                <div class="code-block" id="vergeCodeContent">${'\nfunction main(config, profileName) {\n    const japanGroupName = "DMM代理";\n\n    // 1. 筛选所有日本节点 (匹配关键词：日本、Japan、JP、Tokyo、Osaka)\n    const jpProxies = config.proxies\n        .filter(p => /日本|Japan|JP|Tokyo|Osaka/i.test(p.name))\n        .map(p => p.name);\n\n    // 没有日本节点，中断\n    if (jpProxies.length === 0) {\n        return config;\n    }\n\n    // 2. 创建 url-test 类型的代理组\n    const dmmGroup = {\n        name: japanGroupName,\n        type: "url-test",\n        proxies: jpProxies,\n        // 低画质的dmm视频,用于测试\n        url: "https://cc3001.dmm.co.jp/pv/TxMNGyki6TDnzFjUDf_vqH0wloiQbMBdABFyLjVBwf7MQk2x5TZ0WlkKybu2-n/ssni00947_sm_w.mp4",\n        interval: 120, // 每n秒测试一次\n        timeout: 500, // 超时1000毫秒\n        lazy: true, // 懒加载 流量需要使用这个代理组时才开始进行延迟测试\n        "max-failed-times": 5, // 最大失败次数\n        tolerance: 50  // 两次测试结果差异小于 50ms 时不切换节点，保持连接稳定\n    };\n\n    // 3. 将新组插入到代理组列表\n    config["proxy-groups"].unshift(dmmGroup);\n\n    // 4. 插入dmm.co规则插入到列表最顶部,最先匹配\n    const dmmRules = [\n        `DOMAIN-KEYWORD,dmm.co,${japanGroupName}`\n        `DOMAIN-KEYWORD,mgstage.com,${japanGroupName}`,\n    ];\n\n    config.rules = [...dmmRules, ...config.rules];\n\n    return config;\n}'.trim().split("\n").map((line => `<span class="code-line">${line || " "}</span>`)).join("")}</div>\n            </div>\n        </div>\n    </details>\n    \n    <details class="help-section">\n        <summary>2. 如何屏蔽某一系列的番号?</summary>\n        <div class="help-content">\n            <p>方法一：设置中-添加视频标题关键词，如: VENX-</p>\n            <p>方法二：进入详情页，选中标题文字，右键可加入</p>\n            <img src="https://i.imgur.com/lVnhK5A.png" alt="进入详情页，选中标题，进行右键"/>\n        </div>\n    </details>\n\n    <details class="help-section">\n        <summary>3. 屏蔽某演员，如何只屏蔽单体影片?</summary>\n        <div class="help-content">\n            <p>屏蔽演员前，先筛选分类，再点屏蔽</p>\n            <img src="https://imgur.com/Ue7eCAi.png" alt="屏蔽演员前，先筛选分类，再点屏蔽"/>\n        </div>\n    </details>\n</div>\n\n<script>\n    function copyVergeCode(btn) {\n        // 注意：这里需要获取 innerText，innerText 会忽略 CSS 生成的内容（行号）\n        const codeText = document.getElementById('vergeCodeContent').innerText;\n        navigator.clipboard.writeText(codeText).then(() => {\n            btn.innerText = '已复制!';\n            btn.classList.add('success');\n            setTimeout(() => {\n                btn.innerText = '复制代码';\n                btn.classList.remove('success');\n            }, 2000);\n        });\n    }\n<\/script>\n`;

class SettingPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "folderName", "JHS-数据备份");
        __publicField(this, "cacheItems", [ {
            key: "jhs_dmm_video",
            text: "🎥 预览视频缓存",
            title: "预览视频缓存"
        }, {
            key: "jhs_other_site",
            text: "🌍 第三方站点缓存",
            title: "第三方站点资源检测结果, 如missav,123Av等"
        }, {
            key: "jhs_screenShot",
            text: "🖼️ 缩略图缓存",
            title: "缩略图缓存"
        }, {
            key: "jhs_translate",
            text: "🆎 标题翻译",
            title: "标题翻译"
        }, {
            key: "jhs_actress_info",
            text: "👩 演员信息",
            title: "演员的年龄三围等数据信息"
        }, {
            key: "jhs_score_info",
            text: "⭐ Top250|热播 评分数据",
            title: "Top250及热播的评分数据"
        } ]);
    }
    getName() {
        return "SettingPlugin";
    }
    async initCss() {
        const settingObj = await storageManager.getSetting();
        let containerWidth = (null == settingObj ? void 0 : settingObj.containerWidth) ?? "100", containerColumns = utils.isMobile() && window.innerWidth < 1e3 ? 1 : (null == settingObj ? void 0 : settingObj.containerColumns) ?? 5;
        this.applyImageMode().then();
        let containerWidthCss = `\n            section .container{\n                max-width: 1000px !important;\n                min-width: ${containerWidth}%;\n            }\n            .movie-list, .movie-list.v{\n                grid-template-columns: repeat(${containerColumns}, minmax(0, 1fr));\n            }\n        `;
        isJavBus && (containerWidthCss = `\n                .container-fluid .row{\n                    max-width: 1000px !important;\n                    min-width: ${containerWidth}%;\n                    margin: auto auto;\n                }\n                \n                .container {\n                    max-width: 1000px !important;\n                    min-width: 80%;\n                    margin: auto auto;\n                }\n                \n                .masonry {\n                    grid-template-columns: repeat(${containerColumns}, minmax(0, 1fr));\n                }\n            `);
        return `\n            <style>\n                ${containerWidthCss}\n                .nav-btn::after {\n                    content:none !important;\n                }\n                \n                #cache-data-display pre {\n                    font-family: Consolas, Monaco, 'Andale Mono', monospace;\n                    white-space: pre-wrap;\n                    word-wrap: break-word;\n                    line-height: 1.5;\n                    color: #333;\n                    border: 1px solid #ddd;\n                }\n                \n                .cache-item {\n                    transition: all 0.2s ease;\n                }\n                .cache-item:hover {\n                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);\n                    transform: translateY(-2px);\n                }\n\n                .tooltip-icon {\n                    display: inline-block;\n                    width: 16px;\n                    height: 16px;\n                    line-height: 16px;\n                    text-align: center;\n                    border-radius: 50%;\n                    background-color: #ccc;\n                    color: white;\n                    font-size: 12px;\n                    margin-right: 5px;\n                    cursor: help;\n                }\n                .setting-item {\n                    display: flex;\n                    align-items: baseline;\n                    justify-content: space-between;\n                    margin-bottom: 3px;\n                    padding: 3px;\n                    /*border: 1px solid #ddd;\n                    border-radius: 5px;*/\n                }\n                .simple-setting .setting-item{\n                    align-items:center;\n                }\n                .setting-label {\n                    font-size: 14px;\n                    min-width: 160px;\n                    font-weight: bold;\n                    margin-right: 10px;\n                }\n                .form-content{\n                    max-width: 160px;\n                    min-width: 160px;\n                }\n                .form-content * {\n                    width: 100%;\n                    padding: 5px;\n                    margin-right: 10px;\n                    text-align: center;\n                }\n                \n                .keyword-label {\n                    display: inline-flex;\n                    align-items: center;\n                    padding: 4px 8px;\n                    border-radius: 4px;\n                    font-size: 14px;\n                    position: relative;\n                    margin-left: 8px;\n                    margin-bottom: 5px;\n                }\n                .keyword-remove {\n                    margin-left: 6px;\n                    cursor: pointer;\n                    font-size: 12px;\n                    line-height: 1;\n                }\n                .keyword-input {\n                    padding: 6px 12px;\n                    border: 1px solid #ccc;\n                    border-radius: 4px;\n                    font-size: 14px;\n                    float:right;\n                }\n                .add-tag-btn {\n                    padding: 6px 12px;\n                    background-color: #e2e8f0;\n                    color: #334155;\n                    border: none;\n                    border-radius: 4px;\n                    cursor: pointer;\n                    font-size: 14px;\n                    margin-left: 8px;\n                    float:right;\n                }\n                .add-tag-btn:hover {\n                    background-color: #cbd5e1;\n                }\n                .tag-box {\n                    margin-top:15px;\n                }\n                \n                \n                #saveBtn,#moreBtn,#helpBtn,#clean-all {\n                    padding: 8px 20px;\n                    background-color: #4CAF50;\n                    color: white;\n                    border: none;\n                    border-radius: 4px;\n                    cursor: pointer;\n                    font-size: 16px;\n                    margin-top: 10px;\n                }\n                #saveBtn:hover {\n                    background-color: #45a049;\n                }\n                #moreBtn {\n                    background-color: #5cb85c;\n                    color: white;\n                }\n                #moreBtn:hover {\n                    background-color: #4cae4c;\n                }\n                #helpBtn {\n                    background-color: #e67e22;\n                    color: white;\n                }\n                #helpBtn:hover {\n                    background-color: #d35400;\n                }\n                .simple-setting, .mini-simple-setting {\n                    display: none;\n                    background: rgba(255,255,255,1); \n                    position: absolute;\n                    top: ${isJavDb ? "35px" : "25px"};\n                    right: ${isJavDb ? "-300%" : "0"};\n                    z-index: 1000;\n                    border: 1px solid #ddd;\n                    border-radius: 4px;\n                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);\n                    padding: 0;\n                    margin-top: 5px; /* 稍微拉开一点距离 */\n                    color: #333;\n                }\n                \n                .mini-switch {\n                  appearance: none;\n                  -webkit-appearance: none;\n                  width: 40px;\n                  height: 20px;\n                  background: #e0e0e0;\n                  border-radius: 20px;\n                  position: relative;\n                  cursor: pointer;\n                  outline: none;\n                  /*transition: all 0.2s ease;*/\n                }\n                \n                .mini-switch:checked {\n                  background: #4CAF50;\n                }\n                \n                .mini-switch::before {\n                  content: "";\n                  position: absolute;\n                  width: 16px;\n                  height: 16px;\n                  border-radius: 50%;\n                  background: white;\n                  top: 2px;\n                  left: 2px;\n                  box-shadow: 0 1px 3px rgba(0,0,0,0.2);\n                  /*transition: all 0.2s ease;*/\n                }\n                \n                .mini-switch:checked::before {\n                  left: calc(100% - 18px);\n                }\n                \n                .side-menu-item {\n                    padding: 12px 12px;\n                    cursor: pointer;\n                    color: #333;\n                    border-left: 3px solid transparent;\n                    transition: all 0.2s;\n                    display: flex;\n                    gap: 5px;\n                }\n                \n                .side-menu-item .icon {\n                     height: 24px; \n                     width: 24px;\n                }\n                \n                .side-menu-item:hover {\n                    background-color: #e9e9e9;\n                }\n                \n                .side-menu-item.active {\n                    background-color: #e0e0e0;\n                    border-left: 3px solid #5d87c2;\n                    font-weight: bold;\n                }\n                \n                .content-panel {\n                    display: none;\n                    margin-top:20px;\n                    padding: 0 10px 10px 0;\n                    height: 100%;\n                    overflow-x: hidden;\n                    overflow-y: auto;\n                }\n                \n                .content-panel.active {\n                    display: block;\n                }\n                \n                input[type="checkbox"]:disabled {\n                    opacity: 0.6; \n                    cursor: default !important;\n                }\n            </style>\n        `;
    }
    async handle() {
        await storageManager.getSetting("enableClog", YES) === YES && clog.show();
        if (isJavDb) {
            let handleResize2 = function() {
                if ($(".navbar-search").is(":hidden")) {
                    $(".mini-setting-box").hide();
                    $(".setting-box").show();
                } else {
                    $(".mini-setting-box").show();
                    $(".setting-box").hide();
                }
            };
            $("#navbar-menu-user .navbar-end").prepend('<div class="navbar-item has-dropdown is-hoverable setting-box" style="position:relative;">\n                    <a id="setting-btn" class="navbar-link nav-btn" style="color: #ff8400 !important;padding-right:15px !important;">\n                        设置\n                    </a>\n                    <div class="simple-setting"></div>\n                </div>');
            utils.loopDetector((() => $("#miniHistoryBtn").length > 0), (() => {
                $(".miniHistoryBtnBox").before('\n                    <div class="navbar-item mini-setting-box" style="position:relative;margin-left: auto;">\n                        <a id="mini-setting-btn" class="navbar-link nav-btn" style="color: #ff8400 !important;padding-left:0 !important;padding-right:0 !important;">\n                            设置\n                        </a>\n                        <div class="mini-simple-setting"></div>\n                    </div>\n                ');
                handleResize2();
            }));
            $(window).resize(handleResize2);
        }
        if (isJavBus) {
            utils.loopDetector((() => $("#waitCheckBtn").length), (() => {
                $("#waitCheckBtn").parent().append('\n                    <div id="top-right-box" style="position: relative; display: flex; flex-grow: 1;justify-content: flex-end;z-index: 12345679 !important;">\n                        <div class="setting-box">\n                            <a id="setting-btn" class="menu-btn main-tab-btn" style="background-color:#6e685e !important;">\n                                <span>设置</span>\n                            </a>\n                            <div class="simple-setting"></div>\n                        </div>\n                    </div>\n               ');
            }), 1, 1e4, !1);
            isDetailPage && $("h3").before('\n                    <div class="container-fluid" style="margin-top:20px">\n                        <div id="top-right-box" style="position: relative; display: flex; flex-grow: 1;justify-content: flex-end;z-index: 12345679 !important;">\n                            <div class="setting-box">\n                                <a id="setting-btn" class="menu-btn main-tab-btn" style="background-color:#6e685e !important;">\n                                    <span>设置</span>\n                                </a>\n                                <div class="simple-setting"></div>\n                            </div>\n                        </div>\n                    </div>\n               ');
        }
        $(".main-nav, .container-fluid").on("click", "#setting-btn, #mini-setting-btn", (() => {
            clog.lowZIndex();
            this.openSettingDialog();
        }));
        $(".main-nav, .container-fluid").on("mouseenter", ".setting-box", (async () => {
            $(".simple-setting").html(await this.simpleSetting()).show();
            this.initSimpleSettingForm().then();
            clog.lowZIndex();
        })).on("mouseleave", ".setting-box", (() => {
            $(".simple-setting").html("").hide();
        }));
        $(".main-nav, .container-fluid").on("mouseenter", ".mini-setting-box", (async () => {
            $(".mini-simple-setting").html(await this.simpleSetting()).show();
            this.initSimpleSettingForm().then();
            clog.lowZIndex();
        })).on("mouseleave", ".mini-setting-box", (() => {
            $(".mini-simple-setting").html("").hide();
        }));
    }
    async openSettingDialog(defaultActivePanel = "backup-panel", fun) {
        const buttonsHTML = this.cacheItems.map((item => `\n            <div class="cache-item" style="border: 1px solid #eee; border-radius: 8px; padding: 12px;">\n                <div style="font-weight: bold; margin-bottom: 8px;">${item.text}</div>\n                <div style="display: flex; gap: 8px;">\n                    <a class="menu-btn clean-btn" data-key="${item.key}" style="background-color:#448cc2; flex:1; text-align:center;" title="${item.title}">\n                        <span>清理</span>\n                    </a>\n                    <a class="menu-btn view-btn" data-key="${item.key}" style="background-color:#b2bec0; flex:1; text-align:center;" >\n                        <span>查看</span>\n                    </a>\n                </div>\n            </div>\n        `)).join("");
        let videoQualityHtml = "";
        qualityOptions.forEach((option => {
            option.canSelect && (videoQualityHtml += `<option value="${option.quality}">${option.text}</option>`);
        }));
        const coverButtonPlugin = this.getBean("CoverButtonPlugin");
        let settingHtml = `\n            <div style="display: flex; height: 100%;">\n                <div style="width: 140px; flex-shrink: 0; padding: 15px 0; background: #f5f5f5; border-right: 1px solid #ddd;">\n                    <div class="side-menu-item ${"backup-panel" === defaultActivePanel ? "active" : ""}" data-panel="backup-panel">💾 数据备份</div>\n                    <div class="side-menu-item ${"base-panel" === defaultActivePanel ? "active" : ""}" data-panel="base-panel">⚙️ 基础配置</div>\n                    <div class="side-menu-item ${"filter-panel" === defaultActivePanel ? "active" : ""}" data-panel="filter-panel">🚫 屏蔽配置</div>\n                    <div class="side-menu-item ${"task-panel" === defaultActivePanel ? "active" : ""}" data-panel="task-panel">📋 定时任务</div>\n                    <div class="side-menu-item ${"domain-panel" === defaultActivePanel ? "active" : ""}" data-panel="domain-panel" title="第三方视频资源域名配置">🌐 外部网站</div>\n                    <div class="side-menu-item ${"hotkey-panel" === defaultActivePanel ? "active" : ""}" data-panel="hotkey-panel">⌨️ 快捷键配置</div>\n                    <div class="side-menu-item ${"cache-panel" === defaultActivePanel ? "active" : ""}" data-panel="cache-panel">🧹 清理缓存</div>\n                    <div class="side-menu-item ${"tip-author-panel" === defaultActivePanel ? "active" : ""}" data-panel="tip-author-panel">💵 打赏作者</div>\n                </div>\n        \n                <div style="flex: 1; display: flex; flex-direction: column; height: 100%; ">\n                    <div style="flex: 1; margin: 0 10px; padding-bottom: 20px;overflow: hidden">\n                    \n                        <div id="backup-panel" class="content-panel" style="display: ${"backup-panel" === defaultActivePanel ? "block" : "none"};">\n                            <div class="setting-item">\n                                <span class="setting-label">数据管理</span>\n                                <div>\n                                    <a id="importBtn" class="menu-btn" style="background-color:#d25a88"><span>导入数据</span></a>\n                                    <a id="exportBtn" class="menu-btn" style="background-color:#85d0a3"><span>导出数据</span></a>\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">WebDav备份</span>\n                                <div>\n                                    <a id="webdavBackupListBtn" class="menu-btn" style="background-color:#5d87c2"><span>查看备份</span></a>\n                                    <a id="webdavBackupBtn" class="menu-btn" style="background-color:#64bb69"><span>备份数据</span></a>\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">服务地址:</span>\n                                <div class="form-content">\n                                    <input id="webDavUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">用户名:</span>\n                                <div class="form-content">\n                                    <input id="webDavUsername">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">密码:</span>\n                                <div class="form-content">\n                                    <input id="webDavPassword">\n                                </div>\n                            </div>                      \n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            <div class="setting-item">\n                                <span class="setting-label">清空所有数据</span>\n                                <div>\n                                    <a id="cleanJhsDataBtn" class="menu-btn" style="background-color:#d22020"><span>清空数据</span></a>\n                                </div>\n                            </div>\n                        </div>\n                        \n                        \n                        \x3c!-- 基础设置面板 --\x3e\n                        <div id="base-panel" class="content-panel" style="display: ${"base-panel" === defaultActivePanel ? "block" : "none"};">\n                            <div class="setting-item">\n                                <span class="setting-label">已鉴定标签展示位置:</span>\n                                <div class="form-content">\n                                    <select id="tagPosition">\n                                        <option value="rightTop">右上</option>\n                                        <option value="leftTop">左上</option>\n                                    </select>\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">已鉴定内容处理方式:</span>\n                                <div class="form-content">\n                                    <select id="movieShowType">\n                                        <option value="hide">隐藏</option>\n                                        <option value="visibility">透明</option>\n                                    </select>\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label" style="display:flex; align-items:center; gap:5px">\n                                    鉴定补录演员信息 <span data-tip="在列表页进行鉴定是获取不到演员名称的, 开启后, 额外解析详情页补录演员名称, 因发请求解析费时, 会被以往慢1秒左右">❓</span>\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableSaveActressCarInfo" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            \n                            <div class="setting-item" style="margin-top:10px">\n                                <span class="setting-label">\n                                    列表页功能按钮\n                                </span>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">按钮-打开待鉴定:</span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="showWaitCheckBtn" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">按钮-打开已收藏:</span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="showWaitDownBtn" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">打开待鉴定|已收藏 窗口数:</span>\n                                <div class="form-content">\n                                    <input type="number" id="waitCheckCount" min="1" max="20" style="width: 100%;">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">随机打开已收藏:</span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="randomOpenWaitDown" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            \n                            <div class="setting-item" style="margin-top:10px">\n                                <span class="setting-label">\n                                    封面快捷按钮\n                                </span>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label" style="display:flex; align-items:center; gap:5px">\n                                    ${coverButtonPlugin.screenSvg}长缩略图:\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableScreenSvg" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label" style="display:flex; align-items:center; gap:5px">\n                                    ${coverButtonPlugin.videoSvg}预览视频:\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableVideoSvg" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label" style="display:flex; align-items:center; gap:5px">\n                                    ${coverButtonPlugin.handleSvg}鉴定按钮:\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableHandleSvg" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label" style="display:flex; align-items:center; gap:5px">\n                                    ${coverButtonPlugin.siteSvg}第三方跳转:\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableSiteSvg" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label" style="display:flex; align-items:center; gap:5px">\n                                    ${coverButtonPlugin.copySvg}复制按钮:\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableCopySvg" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n\n                            <div class="setting-item">\n                                <span class="setting-label">预览视频默认画质:</span>\n                                <div class="form-content">\n                                    <select id="videoQuality">\n                                        ${videoQualityHtml}\n                                    </select>\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">评论区条数:</span>\n                                <div class="form-content">\n                                    <select id="reviewCount">\n                                        <option value="10">10条</option>\n                                        <option value="20">20条</option>\n                                        <option value="30">30条</option>\n                                        <option value="40">40条</option>\n                                        <option value="50">50条</option>\n                                    </select>\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item ${isJavDb ? "" : "do-hide"}">\n                                <span class="setting-label">\n                                    高亮已收藏演员 <span data-tip="详情页, 对已收藏的演员进行边框高亮提醒">❓</span>\n                                </span>\n                                <div class="form-content">\n                                    <input type="checkbox" id="enableFavoriteActresses" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item ${isJavDb ? "" : "do-hide"}">\n                                <span id="highlightedTagLabel" class="setting-label">\n                                    分类标签|高亮演员-边框样式:\n                                </span>\n                                <div class="form-content" style="display: flex; align-items: center;">\n                                    <input type="number" id="highlightedTagNumber" min="0" max="20">\n                                    <input type="color" id="highlightedTagColor">\n                                </div>\n                            </div>\n\n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">请求超时时间(毫秒):</span>\n                                <div class="form-content">\n                                    <input type="number" id="httpTimeout" min="1000" max="10000" style="width: 100%;">\n                                </div>\n                            </div>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">请求失败重试次数:</span>\n                                <div class="form-content">\n                                    <input type="number" id="httpRetryCount" min="0" max="10" style="width: 100%;">\n                                </div>\n                            </div>\n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            \n                            <div class="setting-item">\n                                <span class="setting-label">\n                                    启用控制台日志:\n                                </span>\n                                <div class="form-content">\n                                    <select id="enableClog">\n                                        <option value="no">禁用</option>\n                                        <option value="yes">开启</option>\n                                    </select>\n                                </div>\n                            </div>\n\n                            <div class="setting-item">\n                                <span class="setting-label">日志最大行数:</span>\n                                <div class="form-content">\n                                    <input type="number" id="clogMsgCount" min="100" max="3000" style="width: 100%;">\n                                </div>\n                            </div>\n                        </div>\n                        \n                        \x3c!-- 定时任务 --\x3e\n                        <div id="task-panel" class="content-panel" style="display: ${"task-panel" === defaultActivePanel ? "block" : "none"};">\n                        \n                            <div class="setting-item">\n                                <span class="setting-label">请求并发数量:</span>\n                                <div class="form-content">\n                                    <input type="number" id="checkConcurrencyCount" min="2" max="5" style="width: 100%;">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">请求间隔时间(毫秒):</span>\n                                <div class="form-content">\n                                    <input type="number" id="checkRequestSleep" min="0" max="3000" style="width: 100%;">\n                                </div>\n                            </div>\n                        \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                        \n                            <div id="setting-blacklist" style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px;">\n                                <span style="font-size: 14px; font-weight: bold; padding:3px">自动检测屏蔽黑名单演员</span>\n                                <div class="setting-item">\n                                    <span class="setting-label">\n                                        任务开关: <span data-tip="变更后, 刷新页面生效">❓</span> \n                                    </span>\n                                    <div class="form-content">\n                                        <select id="enableCheckBlacklist">\n                                            <option value="no">禁用</option>\n                                            <option value="yes">开启</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">任务间隔时间:</span>\n                                    <div class="form-content">\n                                         <select id="checkBlacklist_intervalTime">\n                                            <option value="2">每2小时</option>\n                                            <option value="3">每3小时</option>\n                                            <option value="6">每6小时</option>\n                                            <option value="12">每12小时</option>\n                                            <option value="24">每24小时</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">检测规则:</span>\n                                    <div class="form-content">\n                                         <select id="checkBlacklist_ruleTime">\n                                            <option value="0">全部检测</option>\n                                            <option value="8760">不检测停更1年以上</option>\n                                            <option value="17520">不检测停更2年以上</option>\n                                            <option value="26280">不检测停更3年以上</option>\n                                        </select>\n                                    </div>\n                                </div>\n                            </div>\n                        \n                            <div id="setting-checkFavoriteActress" style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px;" class="${isJavDb ? "" : "do-hide"}">\n                                <span style="font-size: 14px; font-weight: bold; padding:3px">自动同步已收藏的演员</span>\n                                <div class="setting-item">\n                                    <span class="setting-label">\n                                        任务开关: <span data-tip="变更后, 刷新页面生效">❓</span> \n                                    </span>\n                                    <div class="form-content">\n                                        <select id="enableCheckFavoriteActress">\n                                            <option value="no">禁用</option>\n                                            <option value="yes">开启</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">任务间隔时间:</span>\n                                    <div class="form-content">\n                                         <select id="checkFavoriteActress_IntervalTime">\n                                            <option value="12">每12小时</option>\n                                            <option value="24">每24小时</option>\n                                        </select>\n                                    </div>\n                                </div>\n                            </div>\n                        \n                            <div id="setting-checkNewVideo" style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px;" class="${isJavDb ? "" : "do-hide"}">\n                                <span style="font-size: 14px; font-weight: bold; padding:3px">自动检测已收藏演员的最新作品</span>\n                                <div class="setting-item">\n                                    <span class="setting-label">\n                                        任务开关: <span data-tip="变更后, 刷新页面生效">❓</span> \n                                    </span>\n                                    <div class="form-content">\n                                        <select id="enableCheckNewVideo">\n                                            <option value="no">禁用</option>\n                                            <option value="yes">开启</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">任务间隔时间:</span>\n                                    <div class="form-content">\n                                         <select id="checkNewVideo_intervalTime">\n                                            <option value="2">每2小时</option>\n                                            <option value="3">每3小时</option>\n                                            <option value="6">每6小时</option>\n                                            <option value="12">每12小时</option>\n                                            <option value="24">每24小时</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">检测规则:</span>\n                                    <div class="form-content">\n                                         <select id="checkNewVideo_ruleTime">\n                                            <option value="0">全部检测</option>\n                                            <option value="8760">不检测停更1年以上</option>\n                                            <option value="17520">不检测停更2年以上</option>\n                                            <option value="26280">不检测停更3年以上</option>\n                                        </select>\n                                    </div>\n                                </div>\n                            </div>\n                        </div>               \n         \n                        \x3c!-- 域名设置面板 --\x3e\n                        <div id="domain-panel" class="content-panel" style="display: ${"domain-panel" === defaultActivePanel ? "block" : "none"};">\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - MissAv:</span>\n                                <div class="form-content">\n                                    <input id="missAvUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - Jable:</span>\n                                <div class="form-content">\n                                    <input id="jableUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - Avgle:</span>\n                                <div class="form-content">\n                                    <input id="avgleUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - JavTrailer:</span>\n                                <div class="form-content">\n                                    <input id="javTrailersUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - 123Av:</span>\n                                <div class="form-content">\n                                    <input id="av123Url">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - JavDb:</span>\n                                <div class="form-content">\n                                    <input id="javDbUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - JavBus:</span>\n                                <div class="form-content">\n                                    <input id="javBusUrl">\n                                </div>\n                            </div>\n                            <div class="setting-item">\n                                <span class="setting-label">域名 - SupJav:</span>\n                                <div class="form-content">\n                                    <input id="supJavUrl">\n                                </div>\n                            </div>           \n                        </div>\n                         \n                         \x3c!-- 快捷键 --\x3e\n                        <div id="hotkey-panel" class="content-panel" style="display: ${"hotkey-panel" === defaultActivePanel ? "block" : "none"};">\n                            <p style="color: #c62222; font-size: 14px;font-weight: bold;margin-bottom: 10px;">快捷键修改后, 刷新页面生效</p>\n                            <div style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px;">\n                                <div class="setting-item">\n                                    <span class="setting-label">🚫 屏蔽:</span>\n                                    <div class="form-content">\n                                        <input id="filterHotKey" placeholder="录入快捷键" data-default-hotkey="a">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">⭐ 收藏:</span>\n                                    <div class="form-content">\n                                        <input id="favoriteHotKey" placeholder="录入快捷键" data-default-hotkey="s">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">📥️ 已下载:</span>\n                                    <div class="form-content">\n                                        <input id="hasDownHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">🔍 已观看:</span>\n                                    <div class="form-content">\n                                        <input id="hasWatchHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                \n                                <div class="setting-item">\n                                    <span class="setting-label">\n                                        <span data-tip="列表页,鼠标放置图片上时可使用快捷键">❓ </span> 对视频列表页启用快捷键:\n                                    </span>\n                                    <div class="form-content">\n                                        <input type="checkbox" id="enableImageHotKey" class="mini-switch">\n                                    </div>\n                                </div>\n                            </div>\n                            \n                            <div style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px;">\n                                <div class="setting-item">\n                                    <span class="setting-label">⏩ 快进:</span>\n                                    <div class="form-content">\n                                        <input id="speedVideoHotKey" placeholder="录入快捷键" data-default-hotkey="z">\n                                    </div>\n                                </div>\n                                \n                                <div class="setting-item">\n                                    <span class="setting-label">▲ 折叠:</span>\n                                    <div class="form-content">\n                                        <input id="foldCategoryHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                \n                                <div class="setting-item">\n                                    <span class="setting-label">💻 控制台:</span>\n                                    <div class="form-content">\n                                        <input id="clogHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                            </div>\n\n\n                            <div style="border: 1px solid #ccc; padding: 10px; margin-bottom: 15px;">\n                                <span style="font-size: 14px; font-weight: bold; padding:3px">显示已鉴定内容</span>\n                                <div class="setting-item">\n                                    <span class="setting-label">屏蔽单番号:</span>\n                                    <div class="form-content">\n                                        <input id="showFilterItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">屏蔽演员:</span>\n                                    <div class="form-content">\n                                        <input id="showFilterActorItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">屏蔽关键词:</span>\n                                    <div class="form-content">\n                                        <input id="showFilterKeywordItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">收藏:</span>\n                                    <div class="form-content">\n                                        <input id="showFavoriteItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">已下载:</span>\n                                    <div class="form-content">\n                                        <input id="showHasDownItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">已观看:</span>\n                                    <div class="form-content">\n                                        <input id="showHasWatchItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>\n                                <div class="setting-item">\n                                    <span class="setting-label">显示所有:</span>\n                                    <div class="form-content">\n                                        <input id="showAllItemHotKey" placeholder="录入快捷键">\n                                    </div>\n                                </div>                                \n                            </div>\n\n                        </div>\n                        \n                        \x3c!-- 屏蔽设置面板 --\x3e\n                        <div id="filter-panel" class="content-panel" style="display: ${"filter-panel" === defaultActivePanel ? "block" : "none"};">\n                            <div class="setting-item">\n                                <span class="setting-label">\n                                     启用划词屏蔽 <span data-tip="视频详情页中, 标题或评论区选中文字, 按右键可快捷加入屏蔽词">❓ </span>\n                                </span>\n                                <div style="display: flex">\n                                    <input type="checkbox" id="enableTitleSelectFilter" class="mini-switch">\n                                </div>\n                            </div>\n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            \n                            <div id="reviewKeywordContainer">\n                                <div class="setting-item">\n                                    <span class="setting-label">评论区屏蔽词:</span>\n                                    <div style="display: flex">\n                                        <input type="text" class="keyword-input" placeholder="添加屏蔽词">\n                                        <button class="add-tag-btn">添加</button>\n                                    </div>\n                                </div>\n                                <div class="tag-box"> </div>\n                            </div>\n                            \n                            <hr style="border: 0; height: 1px; margin:20px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                            \n                            <div id="filterKeywordContainer">\n                                <div class="setting-item">\n                                    <span class="setting-label">视频标题屏蔽词:</span>\n                                    <div style="display: flex">\n                                        <input type="text" class="keyword-input" placeholder="添加屏蔽词">\n                                        <button class="add-tag-btn">添加</button>\n                                    </div>\n                                </div>\n                                <div class="tag-box"> </div>\n                            </div>\n                        </div>\n                        <div id="cache-panel" class="content-panel" style="display: ${"cache-panel" === defaultActivePanel ? "block" : "none"};">\n                            <h1 style="text-align:center;font-size: 20px;font-weight: bold">以下操作, 不会对核心数据造成影响</h1>\n                            <br/>               \n                            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-top: 20px;">\n                                ${buttonsHTML}\n                            </div>    \n                            <div id="cache-data-display" style="margin-top: 20px; display: none;">\n                                <pre style="background: #f5f5f5; padding: 10px; border-radius: 5px; max-height: 400px; overflow: auto;"></pre>\n                            </div>\n                        </div>                        \n                        <div id="tip-author-panel" class="content-panel" style="display: ${"tip-author-panel" === defaultActivePanel ? "block" : "none"};">\n                            <p style="color: #666; font-size: 0.9em;">如果JAV-JHS给您带来了便捷和价值，请考虑给予一点支持，您的鼓励是我持续创作的最大动力！感谢您的慷慨支持！</p>\n                            <div>\n                                <div style="display: flex; justify-content: space-around; align-items: flex-start; margin-bottom: 20px; flex-wrap: wrap;">\n                                    <div style="text-align: center; margin: 10px; flex: 1 1 30%; min-width: 150px;">\n                                        <img src="https://imgur.com/AvF0r3r.png" alt="TRC20-USDT二维码" style="width: 350px; height: 350px; border: 1px solid #ddd; padding: 5px; display: block; margin: 0 auto 5px;">\n                                        <p>TRC20-USDT</p>\n                                        <input type="text" readonly value="TYphgzpJ2hoDTa3J7kzj5xaHWbcPAyhbd5" onclick="this.select();document.execCommand('copy');alert('地址已复制！');" \n                                            style="width: 90%; padding: 5px; margin-top: 5px; border: 1px solid #a99087; background-color: #fff; text-align: center; font-size: 0.8em; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">\n                                        <p style="font-size: 0.75em; color: #5a504c; margin-top: 4px;">点击地址可复制</p>\n                                    </div>\n                                </div>\n                            </div>\n                        </div>\n                    </div>\n                    \n                    <div style="flex-shrink: 0; padding: 15px 20px; text-align: right; border-top: 1px solid #eee; background: white;display: flex; justify-content: space-between;align-items: baseline;">   \n                        <div>当前版本为3.3.6维护版，往期打赏者，可提供截图，获取最新版本，TG号: <a href="https://t.me/t_19527" target="_blank">https://t.me/t_19527</a></div>\n                        <button id="saveBtn">保存设置</button>\n                        <button id="clean-all" style="display: none">♾️ 清理全部缓存</button>\n                    </div>\n                </div>\n            </div>\n        `;
        layer.open({
            type: 1,
            title: "设置",
            content: settingHtml,
            area: utils.getResponsiveArea([ "55%", "90%" ]),
            scrollbar: !1,
            success: (layero, index) => {
                $(layero).find(".layui-layer-content").css("position", "relative");
                this.loadForm();
                this.bindClick();
                utils.setupEscClose(index);
                fun && fun();
            },
            end: () => {
                this.getBean("CoverButtonPlugin").enableSvgBtn();
            }
        });
    }
    async simpleSetting() {
        let settingObj = await storageManager.getSetting();
        const showFilterItemHotKey = settingObj.showFilterItemHotKey, showFilterActorItemHotKey = settingObj.showFilterActorItemHotKey, showFilterKeywordItemHotKey = settingObj.showFilterKeywordItemHotKey, showFavoriteItemHotKey = settingObj.showFavoriteItemHotKey, showHasDownItemHotKey = settingObj.showHasDownItemHotKey, showHasWatchItemHotKey = settingObj.showHasWatchItemHotKey, showAllItemHotKey = settingObj.showAllItemHotKey;
        return `\n             <div class="jhs-scrollbar" style="margin-top:20px;max-height:90vh; overflow-y:auto;">\n                <div style="margin: 0 10px;">\n                    <div class="setting-item">\n                        <span class="setting-label">\n                            显示已鉴定内容:\n                        </span>\n                        <div class="form-content" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;">\n                            <span style="display:inline-block; width: 100px; font-size:13px; font-weight:bold; text-align: left">屏蔽单番号${showFilterItemHotKey ? `(${showFilterItemHotKey})` : ""}: </span><input type="checkbox" id="showFilterItem" class="mini-switch"><br/>\n                            <span style="display:inline-block; width: 100px; font-size:13px; font-weight:bold; text-align: left">屏蔽演员${showFilterActorItemHotKey ? `(${showFilterActorItemHotKey})` : ""}: </span><input type="checkbox" id="showFilterActorItem" class="mini-switch"><br/>\n                            <span style="display:inline-block; width: 100px; font-size:13px; font-weight:bold; text-align: left">屏蔽关键词${showFilterKeywordItemHotKey ? `(${showFilterKeywordItemHotKey})` : ""}: </span><input type="checkbox" id="showFilterKeywordItem" class="mini-switch"><br/>\n                            <span style="display:inline-block; width: 100px; font-size:13px; font-weight:bold; text-align: left">收藏${showFavoriteItemHotKey ? `(${showFavoriteItemHotKey})` : ""}: </span><input type="checkbox" id="showFavoriteItem" class="mini-switch"><br/>\n                            <span style="display:inline-block; width: 100px; font-size:13px; font-weight:bold; text-align: left">已下载${showHasDownItemHotKey ? `(${showHasDownItemHotKey})` : ""}: </span><input type="checkbox" id="showHasDownItem" class="mini-switch"><br/>\n                            <span style="display:inline-block; width: 100px; font-size:13px; font-weight:bold; text-align: left">已观看${showHasWatchItemHotKey ? `(${showHasWatchItemHotKey})` : ""}: </span><input type="checkbox" id="showHasWatchItem" class="mini-switch"><br/>\n                        </div>\n                    </div>\n                    <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="快速显示所有已鉴定内容,减少对以上开关的频繁操作">❓ </span> 显示所有${showAllItemHotKey ? `(${showAllItemHotKey})` : ""}:\n                        </span>\n                        <div class="form-content" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;">\n                            <input type="checkbox" id="showAllItem" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                    <hr style="border: 0; height: 1px; margin:10px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n                    \n                    <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="点击封面的打开方式,弹窗|新窗口">❓ </span>弹窗方式打开页面:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                             <input type="checkbox" id="dialogOpenDetail" class="mini-switch">\n                        </div>\n                    </div>      \n                    \n                    <div class="setting-item">\n                        <span class="setting-label">鉴定后立即关闭页面:</span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="needClosePage" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                    <hr style="border: 0; height: 1px; margin:10px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n\n                    <div class="setting-item">\n                        <span class="setting-label">\n                             <span data-tip="使用瀑布流模式, 排序方式将调整为默认">❓ </span>瀑布流模式:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="autoPage" class="mini-switch">\n                        </div>\n                    </div>\n       \n                    <div class="setting-item">\n                        <span class="setting-label">启用标题翻译:</span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="translateTitle" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                    <div class="setting-item">\n                        <span class="setting-label">启用悬浮大图:</span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="hoverBigImg" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                                        \n                    <div class="setting-item">\n                        <span class="setting-label">启用115视频匹配: </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="enable115Match" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                    <hr style="border: 0; height: 1px; margin:10px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n\n                    <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="详情页是否展示女优年龄、三围等信息">❓ </span>加载女优信息:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="enableLoadActressInfo" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                    <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="详情页第三方资源检测,如missAv,123AV">❓ </span>加载第三方视频资源:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="enableLoadOtherSite" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                    <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="详情页图片区首列位置加载长缩略图">❓ </span>加载长缩略图:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="enableLoadScreenShot" class="mini-switch">\n                        </div>\n                    </div>\n                    \n                     <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="详情页解析更多更高画质的预览视频">❓ </span>更高画质预览视频:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="enableLoadPreviewVideo" class="mini-switch">\n                        </div>\n                    </div>\n\n                    <hr style="border: 0; height: 1px; margin:10px 0;background-image: linear-gradient(to right, rgba(0,0,0,0), rgba(159,137,137,0.75), rgba(0,0,0,0));"/>\n\n                    <div class="setting-item">\n                        <span class="setting-label">\n                            <span data-tip="列数6以上,建议开启竖图">❓ </span>竖图模式:\n                        </span>\n                        <div class="form-content" style="text-align: right;">\n                            <input type="checkbox" id="enableVerticalModel" class="mini-switch">\n                        </div>\n                    </div>\n                                    \n                    <div class="setting-item">\n                        <span class="setting-label">页面列数: <span id="showContainerColumns"></span></span>\n                        <div class="form-content">\n                            <input type="range" id="containerColumns" min="2" max="10" step="1" style="padding:5px 0">\n                        </div>\n                    </div>\n                    \n                    <div class="setting-item">\n                        <span class="setting-label">页面宽度: <span id="showContainerWidth"></span></span>\n                        <div class="form-content">\n                            <input type="range" id="containerWidth" min="0" max="30" step="1" style="padding:5px 0">\n                        </div>\n                    </div>\n                </div>\n                <div style="padding: 0 20px 15px; text-align: right; border-top: 1px solid #eee;">   \n                    <button id="helpBtn" style="float:left;">常见问题</button>\n                    <button id="moreBtn">更多设置</button>\n                </div>\n            </div>\n        `;
    }
    async loadForm() {
        let settingObj = await storageManager.getSetting();
        $("#videoQuality").val(settingObj.videoQuality);
        $("#reviewCount").val(settingObj.reviewCount || 20);
        $("#tagPosition").val(settingObj.tagPosition || "rightTop");
        $("#movieShowType").val(settingObj.movieShowType || "hide");
        $("#waitCheckCount").val(settingObj.waitCheckCount || 5);
        $("#showWaitCheckBtn").prop("checked", !settingObj.showWaitCheckBtn || settingObj.showWaitCheckBtn === YES);
        $("#showWaitDownBtn").prop("checked", !settingObj.showWaitDownBtn || settingObj.showWaitDownBtn === YES);
        $("#randomOpenWaitDown").prop("checked", !!settingObj.randomOpenWaitDown && settingObj.randomOpenWaitDown === YES);
        $("#checkConcurrencyCount").val(settingObj.checkConcurrencyCount || 2);
        $("#checkRequestSleep").val(settingObj.checkRequestSleep || 100);
        $("#enableCheckBlacklist").val(settingObj.enableCheckBlacklist || YES);
        $("#checkBlacklist_intervalTime").val(settingObj.checkBlacklist_intervalTime || 12);
        $("#checkBlacklist_ruleTime").val(settingObj.checkBlacklist_ruleTime || 8760);
        $("#enableCheckFavoriteActress").val(settingObj.enableCheckFavoriteActress || YES);
        $("#checkFavoriteActress_IntervalTime").val(settingObj.checkFavoriteActress_IntervalTime || 24);
        $("#enableCheckNewVideo").val(settingObj.enableCheckNewVideo || YES);
        $("#checkNewVideo_intervalTime").val(settingObj.checkNewVideo_intervalTime || 12);
        $("#checkNewVideo_ruleTime").val(settingObj.checkNewVideo_ruleTime || 8760);
        const highlightedTagNumber = settingObj.highlightedTagNumber || 1, highlightedTagColor = settingObj.highlightedTagColor || "#ce2222";
        $("#highlightedTagNumber").val(settingObj.highlightedTagNumber || 1);
        $("#highlightedTagColor").val(settingObj.highlightedTagColor || "#ce2222");
        $("#highlightedTagLabel").css("border", `${highlightedTagNumber}px solid ${highlightedTagColor}`);
        $("#enableClog").val(settingObj.enableClog || YES);
        $("#clogMsgCount").val(settingObj.clogMsgCount || 2e3);
        $("#refresh_token").val(settingObj.refresh_token || "");
        $("#httpTimeout").val(settingObj.httpTimeout || 5e3);
        $("#httpRetryCount").val(settingObj.httpRetryCount || 3);
        $("#webDavUrl").val(settingObj.webDavUrl || "");
        $("#webDavUsername").val(settingObj.webDavUsername || "");
        $("#webDavPassword").val(settingObj.webDavPassword || "");
        $("#enableTitleSelectFilter").prop("checked", !settingObj.enableTitleSelectFilter || settingObj.enableTitleSelectFilter === YES);
        $("#enableFavoriteActresses").prop("checked", !settingObj.enableFavoriteActresses || settingObj.enableFavoriteActresses === YES);
        $("#enableSaveActressCarInfo").prop("checked", !!settingObj.enableSaveActressCarInfo && settingObj.enableSaveActressCarInfo === YES);
        $("#enableScreenSvg").prop("checked", !settingObj.enableScreenSvg || settingObj.enableScreenSvg === YES);
        $("#enableVideoSvg").prop("checked", !settingObj.enableVideoSvg || settingObj.enableVideoSvg === YES);
        $("#enableHandleSvg").prop("checked", !settingObj.enableHandleSvg || settingObj.enableHandleSvg === YES);
        $("#enableSiteSvg").prop("checked", !settingObj.enableSiteSvg || settingObj.enableSiteSvg === YES);
        $("#enableCopySvg").prop("checked", !settingObj.enableCopySvg || settingObj.enableCopySvg === YES);
        const otherSitePlugin = this.getBean("OtherSitePlugin"), missAvUrl = await otherSitePlugin.getMissAvUrl(), jableUrl = await otherSitePlugin.getjableUrl(), avgleUrl = await otherSitePlugin.getAvgleUrl(), javTrailersUrl = await otherSitePlugin.getJavTrailersUrl(), av123Url = await otherSitePlugin.getAv123Url(), javDbUrl = await otherSitePlugin.getJavDbUrl(), javBusUrl = await otherSitePlugin.getJavBusUrl(), supJavUrl = await otherSitePlugin.getSupJavUrl();
        $("#missAvUrl").val(missAvUrl);
        $("#jableUrl").val(jableUrl);
        $("#avgleUrl").val(avgleUrl);
        $("#javTrailersUrl").val(javTrailersUrl);
        $("#av123Url").val(av123Url);
        $("#javDbUrl").val(javDbUrl);
        $("#javBusUrl").val(javBusUrl);
        $("#supJavUrl").val(supJavUrl);
        let reviewKeywordList = await storageManager.getReviewFilterKeywordList(), filterKeywordList = await storageManager.getTitleFilterKeyword();
        reviewKeywordList && reviewKeywordList.forEach((reviewKeyword => {
            this.addLabelTag("#reviewKeywordContainer", reviewKeyword);
        }));
        filterKeywordList && filterKeywordList.forEach((reviewKeyword => {
            this.addLabelTag("#filterKeywordContainer", reviewKeyword);
        }));
        [ "#reviewKeywordContainer", "#filterKeywordContainer" ].forEach((containerId => {
            $(`${containerId} .add-tag-btn`).on("click", (event => this.addKeyword(event, containerId)));
            $(`${containerId} .keyword-input`).on("keypress", (event => {
                "Enter" === event.key && this.addKeyword(event, containerId);
            }));
        }));
        $("#hotkey-panel [id]").map(((i, el) => el.id)).get().forEach((containerId => {
            const $element = $(`#${containerId}`), defaultValue = void 0 !== settingObj[containerId] ? settingObj[containerId] : $element.attr("data-default-hotkey") || "";
            $element.val(defaultValue).on("input", (event => {
                let value = $(event.target).val();
                if (/[\u4e00-\u9fa5]/.test(value) || /^Shift[a-zA-Z0-9]+$/.test(value)) {
                    $(event.target).val("");
                    show.error("非法输入：不能输入中文或输入法转换错误");
                }
            })).on("keydown", (event => this.handleHotkeyInput(event, $element)));
        }));
        $("#enableImageHotKey").prop("checked", !!settingObj.enableImageHotKey && settingObj.enableImageHotKey === YES);
    }
    handleHotkeyInput(event, $input) {
        event.preventDefault();
        const hotkey = this.parseHotkey(event);
        "" !== hotkey ? this.isDuplicateHotkey(hotkey, $input.attr("id")) ? show.error("该快捷键已被其他功能使用！") : $input.val(hotkey) : $input.val("");
    }
    parseHotkey(event) {
        if ("Backspace" === event.key || "Process" === event.key) return "";
        const keys = [];
        event.ctrlKey && keys.push("Ctrl");
        event.shiftKey && keys.push("Shift");
        event.altKey && keys.push("Alt");
        event.metaKey && keys.push("Cmd");
        const key = {
            " ": "Space",
            Control: "Ctrl",
            Meta: "Cmd",
            ArrowUp: "Up",
            ArrowDown: "Down",
            ArrowLeft: "Left",
            ArrowRight: "Right"
        }[event.key] || (event.key.length > 1 ? event.key.replace("Arrow", "") : event.key);
        [ "Control", "Shift", "Alt", "Meta" ].includes(event.key) || keys.push(key);
        return keys.length > 0 ? keys.join("+") : "";
    }
    isDuplicateHotkey(hotkey, currentInputId) {
        let isDuplicate = !1;
        $("#hotkey-panel [id]").each(((i, el) => {
            if (el.id !== currentInputId && hotkey && hotkey === $(el).val()) {
                isDuplicate = !0;
                return !1;
            }
        }));
        return isDuplicate;
    }
    async initSimpleSettingForm() {
        let settingObj = await storageManager.getSetting();
        $("#containerColumns").val(settingObj.containerColumns || 5);
        $("#showContainerColumns").text(settingObj.containerColumns || 5);
        $("#containerWidth").val((settingObj.containerWidth || 100) - 70);
        $("#showContainerWidth").text((settingObj.containerWidth || 100) + "%");
        $("#dialogOpenDetail").prop("checked", !settingObj.dialogOpenDetail || settingObj.dialogOpenDetail === YES);
        $("#needClosePage").prop("checked", !settingObj.needClosePage || settingObj.needClosePage === YES);
        $("#autoPage").prop("checked", !settingObj.autoPage || settingObj.autoPage === YES);
        $("#translateTitle").prop("checked", !settingObj.translateTitle || settingObj.translateTitle === YES);
        $("#enableLoadActressInfo").prop("checked", !settingObj.enableLoadActressInfo || settingObj.enableLoadActressInfo === YES);
        $("#enableLoadOtherSite").prop("checked", !settingObj.enableLoadOtherSite || settingObj.enableLoadOtherSite === YES);
        $("#containerColumns").on("input", (async event => {
            let columns = $("#containerColumns").val();
            $("#showContainerColumns").text(columns);
            if (isJavDb) {
                document.querySelector(".movie-list").style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
            }
            if (isJavBus) {
                document.querySelector(".masonry").style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
            }
            await storageManager.saveSettingItem("containerColumns", columns);
            this.applyImageMode();
        }));
        $("#containerWidth").on("input", (async event => {
            let containerWidth = parseInt($(event.target).val());
            const value = containerWidth + 70 + "%";
            $("#showContainerWidth").text(value);
            if (isJavDb) {
                document.querySelector("section .container").style.minWidth = value;
            }
            if (isJavBus) {
                document.querySelector(".container-fluid .row").style.minWidth = value;
            }
            storageManager.saveSettingItem("containerWidth", containerWidth + 70);
        }));
        $("#dialogOpenDetail").on("change", (event => {
            let dialogOpenDetail = $("#dialogOpenDetail").is(":checked") ? YES : NO;
            storageManager.saveSettingItem("dialogOpenDetail", dialogOpenDetail);
        }));
        $("#showFilterItem").prop("checked", !!settingObj.showFilterItem && settingObj.showFilterItem === YES);
        $("#showFilterActorItem").prop("checked", !!settingObj.showFilterActorItem && settingObj.showFilterActorItem === YES);
        $("#showFilterKeywordItem").prop("checked", !!settingObj.showFilterKeywordItem && settingObj.showFilterKeywordItem === YES);
        $("#showFavoriteItem").prop("checked", !settingObj.showFavoriteItem || settingObj.showFavoriteItem === YES);
        $("#showHasDownItem").prop("checked", !settingObj.showHasDownItem || settingObj.showHasDownItem === YES);
        $("#showHasWatchItem").prop("checked", !settingObj.showHasWatchItem || settingObj.showHasWatchItem === YES);
        $("#showFilterItem").on("change", (async event => {
            let showFilterItem = $("#showFilterItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showFilterItem", showFilterItem);
            window.refresh();
        }));
        $("#showFilterActorItem").on("change", (async event => {
            let showFilterActorItem = $("#showFilterActorItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showFilterActorItem", showFilterActorItem);
            window.refresh();
        }));
        $("#showFilterKeywordItem").on("change", (async event => {
            let showFilterKeywordItem = $("#showFilterKeywordItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showFilterKeywordItem", showFilterKeywordItem);
            window.refresh();
        }));
        $("#showFavoriteItem").on("change", (async event => {
            let showFavoriteItem = $("#showFavoriteItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showFavoriteItem", showFavoriteItem);
            window.refresh();
        }));
        $("#showHasDownItem").on("change", (async event => {
            let showHasDownItem = $("#showHasDownItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showHasDownItem", showHasDownItem);
            window.refresh();
        }));
        $("#showHasWatchItem").on("change", (async event => {
            let showHasWatchItem = $("#showHasWatchItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showHasWatchItem", showHasWatchItem);
            window.refresh();
        }));
        const $otherCheckboxes = $("#showFilterItem, #showFilterActorItem, #showFilterKeywordItem, #showFavoriteItem, #showHasDownItem, #showHasWatchItem"), updateOtherCheckboxesState = () => {
            const isShowAllChecked = $("#showAllItem").is(":checked");
            $otherCheckboxes.prop("disabled", isShowAllChecked);
            isShowAllChecked ? $otherCheckboxes.attr("data-tip", "请先关闭显示所有才可点击") : $otherCheckboxes.removeAttr("data-tip");
        };
        $("#showAllItem").prop("checked", !!settingObj.showAllItem && settingObj.showAllItem === YES);
        $("#showAllItem").on("change", (async event => {
            let showAllItem = $("#showAllItem").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("showAllItem", showAllItem);
            updateOtherCheckboxesState();
            window.refresh();
        }));
        updateOtherCheckboxesState();
        $("#needClosePage").on("change", (async event => {
            await storageManager.saveSettingItem("needClosePage", $("#needClosePage").is(":checked") ? YES : NO);
            window.refresh();
        }));
        $("#autoPage").on("change", (async event => {
            const autoPage = $("#autoPage").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("autoPage", autoPage);
            autoPage === YES ? $("#sort-toggle-btn").hide() : $("#sort-toggle-btn").show();
        }));
        $("#translateTitle").on("change", (async event => {
            const translateTitle = $("#translateTitle").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("translateTitle", translateTitle);
            if (translateTitle === YES) {
                await this.getBean("ListPagePlugin").doFilter();
                isDetailPage && await this.getBean("TranslatePlugin").translate();
            } else {
                await this.getBean("ListPagePlugin").revertTranslation();
                $(".translated-title").remove();
            }
        }));
        $("#hoverBigImg").prop("checked", !!settingObj.hoverBigImg && settingObj.hoverBigImg === YES);
        $("#hoverBigImg").on("change", (async event => {
            const hoverBigImg = $("#hoverBigImg").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("hoverBigImg", hoverBigImg);
            hoverBigImg === YES ? window.imageHoverPreviewObj = new ImageHoverPreview({
                selector: this.getSelector().coverImgSelector
            }) : window.imageHoverPreviewObj && window.imageHoverPreviewObj.destroy();
        }));
        $("#enableLoadActressInfo").on("change", (async event => {
            const enableLoadActressInfo = $("#enableLoadActressInfo").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("enableLoadActressInfo", enableLoadActressInfo);
            enableLoadActressInfo === YES ? this.getBean("ActressInfoPlugin").loadActressInfo() : $(".actress-info").remove();
        }));
        $("#enableLoadOtherSite").on("change", (async event => {
            const enableLoadOtherSite = $("#enableLoadOtherSite").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("enableLoadOtherSite", enableLoadOtherSite);
            enableLoadOtherSite === YES ? this.getBean("OtherSitePlugin").loadOtherSite().then() : $("#otherSiteBox").remove();
        }));
        $("#enableLoadScreenShot").prop("checked", !settingObj.enableLoadScreenShot || settingObj.enableLoadScreenShot === YES);
        $("#enableLoadScreenShot").on("change", (async event => {
            const enableLoadScreenShot = $("#enableLoadScreenShot").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("enableLoadScreenShot", enableLoadScreenShot);
            enableLoadScreenShot === YES ? this.getBean("ScreenShotPlugin").loadScreenShot().then() : $(".screen-container").remove();
        }));
        $("#enableLoadPreviewVideo").prop("checked", !settingObj.enableLoadPreviewVideo || settingObj.enableLoadPreviewVideo === YES);
        $("#enableLoadPreviewVideo").on("change", (async event => {
            const enableLoadPreviewVideo = $("#enableLoadPreviewVideo").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("enableLoadPreviewVideo", enableLoadPreviewVideo);
        }));
        $("#enable115Match").prop("checked", !!settingObj.enable115Match && settingObj.enable115Match === YES);
        $("#enable115Match").on("change", (async event => {
            const enable115Match = $("#enable115Match").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("enable115Match", enable115Match);
            let movieList = $(this.getSelector().itemSelector).toArray();
            await this.getBean("WangPan115MatchPlugin").matchMovieList(movieList);
        }));
        $("#enableVerticalModel").prop("checked", !!settingObj.enableVerticalModel && settingObj.enableVerticalModel === YES);
        $("#enableVerticalModel").on("change", (async event => {
            const enableVerticalModel = $("#enableVerticalModel").is(":checked") ? YES : NO;
            await storageManager.saveSettingItem("enableVerticalModel", enableVerticalModel);
            this.applyImageMode();
        }));
        $("#moreBtn").on("click", (() => {
            $(".simple-setting").html("").hide();
            this.openSettingDialog();
        }));
        $("#helpBtn").on("click", (() => {
            layer.open({
                type: 1,
                title: "",
                shadeClose: !0,
                scrollbar: !1,
                content: helpHtml,
                area: utils.getResponsiveArea([ "50%", "90%" ])
            });
        }));
    }
    async applyImageMode() {
        $("#verticalImgStyle").remove();
        if (await storageManager.getSetting("enableVerticalModel", NO) === YES) {
            let imgPosition = "100% 50% !important";
            window.location.href.includes("/search_advanced?type=100") && (imgPosition = "50% 50% !important");
            const verticalStyle = `\n                .cover {\n                    min-height: 350px !important;\n                    overflow: hidden !important;\n                    padding-top: 142% !important;\n                }\n                \n                .cover img {\n                    object-fit: cover !important;\n                    object-position: ${imgPosition};\n                }\n                \n                /* bus的 */\n                .masonry .movie-box img {\n                    min-height: 500px !important;\n                    object-fit: cover !important;\n                    object-position: top right;\n                }\n            `;
            $("<style>").attr("id", "verticalImgStyle").text(verticalStyle).appendTo("head");
        } else {
            const horizontalStyle = "\n                .cover {\n                    min-height:auto !important;\n                    padding-top: 67% !important;\n                }\n                .cover img {\n                    object-fit: contain !important;\n                    object-position: 50% 50% !important\n                }\n                \n                /* bus的 */\n                 .masonry .movie-box img {\n                    min-height:auto !important;\n                    object-fit: contain !important;\n                    object-position: top;\n                }\n            ";
            $("<style>").attr("id", "verticalImgStyle").text(horizontalStyle).appendTo("head");
        }
        isJavBus && this.getBean("BusImgPlugin").logImageHeightsByRow();
    }
    bindClick() {
        $(".side-menu-item").on("click", (function() {
            $(".side-menu-item").removeClass("active");
            $(this).addClass("active");
            $(".content-panel").hide();
            const panelId = $(this).data("panel");
            $("#" + panelId).show();
            if ("cache-panel" === panelId) {
                $("#saveBtn").hide();
                $("#clean-all").show();
            } else {
                $("#saveBtn").show();
                $("#clean-all").hide();
            }
        }));
        $("#importBtn").on("click", (event => this.importData(event)));
        $("#exportBtn").on("click", (event => this.exportData(event)));
        $("#cleanJhsDataBtn").on("click", (event => {
            utils.q(null, "是否清空所有数据? 即鉴定记录、黑名单数据、配置等...<br/><span style='color: #f40'>此操作不可逆, 请备份好数据</span>", (async () => {
                await storageManager.importData([]);
                show.ok("已清空数据, 即将刷新页面...");
                await utils.sleep(200);
                window.location.reload();
            }));
        }));
        $("#webdavBackupBtn").on("click", (event => this.backupDataByWebDav(event)));
        $("#webdavBackupListBtn").on("click", (event => this.backupListBtnByWebDav(event)));
        $("#saveBtn").on("click", (() => this.saveForm()));
        $(".clean-btn").on("click", (event => {
            const key = $(event.currentTarget).data("key"), cacheItem = this.cacheItems.find((item => item.key === key));
            localStorage.removeItem(key);
            show.ok(`${cacheItem.text} 清理成功`);
            $("#cache-data-display").hide();
            "jhs_dmm_video" === key && localStorage.removeItem("jhs_other_site_dmm");
        }));
        $("#clean-all").on("click", (() => {
            this.cleanAllJhsLocalStorageCache();
            show.ok("全部缓存已清理");
            $("#cache-data-display").hide();
        }));
        $(".view-btn").on("click", (event => {
            const key = $(event.currentTarget).data("key"), data = localStorage.getItem(key), displayDiv = $("#cache-data-display"), pre = displayDiv.find("pre");
            displayDiv.show();
            if (data) try {
                const parsedData = JSON.parse(data);
                pre.text(JSON.stringify(parsedData, null, 2));
            } catch {
                pre.text(data);
            } else pre.text("无数据");
        }));
        const $widthInput = $("#highlightedTagNumber"), $colorPicker = $("#highlightedTagColor"), $previewBox = $("#highlightedTagLabel");
        function updateBorder() {
            const currentWidth = $widthInput.val(), currentColor = $colorPicker.val();
            $previewBox.css("border", `${currentWidth}px solid ${currentColor}`);
        }
        $widthInput.on("input", updateBorder);
        $colorPicker.on("input", updateBorder);
    }
    async saveForm() {
        let settingObj = await storageManager.getSetting();
        settingObj.videoQuality = $("#videoQuality").val();
        settingObj.reviewCount = $("#reviewCount").val();
        settingObj.tagPosition = $("#tagPosition").val();
        settingObj.movieShowType = $("#movieShowType").val();
        settingObj.waitCheckCount = $("#waitCheckCount").val();
        settingObj.refresh_token = $("#refresh_token").val();
        settingObj.highlightedTagNumber = $("#highlightedTagNumber").val();
        settingObj.highlightedTagColor = $("#highlightedTagColor").val();
        settingObj.showWaitCheckBtn = $("#showWaitCheckBtn").is(":checked") ? YES : NO;
        settingObj.showWaitCheckBtn === YES ? $("#waitCheckBtn").show() : $("#waitCheckBtn").hide();
        settingObj.showWaitDownBtn = $("#showWaitDownBtn").is(":checked") ? YES : NO;
        settingObj.showWaitDownBtn === YES ? $("#waitDownBtn").show() : $("#waitDownBtn").hide();
        settingObj.randomOpenWaitDown = $("#randomOpenWaitDown").is(":checked") ? YES : NO;
        settingObj.checkConcurrencyCount = $("#checkConcurrencyCount").val();
        settingObj.checkRequestSleep = $("#checkRequestSleep").val();
        settingObj.enableCheckBlacklist = $("#enableCheckBlacklist").val();
        settingObj.checkBlacklist_intervalTime = $("#checkBlacklist_intervalTime").val();
        settingObj.checkBlacklist_ruleTime = $("#checkBlacklist_ruleTime").val();
        settingObj.enableCheckFavoriteActress = $("#enableCheckFavoriteActress").val();
        settingObj.checkFavoriteActress_IntervalTime = $("#checkFavoriteActress_IntervalTime").val();
        settingObj.enableCheckNewVideo = $("#enableCheckNewVideo").val();
        settingObj.checkNewVideo_intervalTime = $("#checkNewVideo_intervalTime").val();
        settingObj.checkNewVideo_ruleTime = $("#checkNewVideo_ruleTime").val();
        settingObj.httpTimeout = $("#httpTimeout").val();
        settingObj.httpRetryCount = $("#httpRetryCount").val();
        settingObj.enableClog = $("#enableClog").val();
        settingObj.enableClog === YES ? clog.show() : clog.hide();
        settingObj.clogMsgCount = $("#clogMsgCount").val();
        settingObj.webDavUrl = $("#webDavUrl").val();
        settingObj.webDavUsername = $("#webDavUsername").val();
        settingObj.webDavPassword = $("#webDavPassword").val();
        settingObj.missAvUrl = $("#missAvUrl").val().replace(/\/$/, "");
        settingObj.jableUrl = $("#jableUrl").val().replace(/\/$/, "");
        settingObj.avgleUrl = $("#avgleUrl").val().replace(/\/$/, "");
        settingObj.javTrailersUrl = $("#javTrailersUrl").val().replace(/\/$/, "");
        settingObj.av123Url = $("#av123Url").val().replace(/\/$/, "");
        settingObj.javDbUrl = $("#javDbUrl").val().replace(/\/$/, "");
        settingObj.javBusUrl = $("#javBusUrl").val().replace(/\/$/, "");
        settingObj.supJavUrl = $("#supJavUrl").val().replace(/\/$/, "");
        settingObj.enableTitleSelectFilter = $("#enableTitleSelectFilter").is(":checked") ? YES : NO;
        settingObj.enableFavoriteActresses = $("#enableFavoriteActresses").is(":checked") ? YES : NO;
        settingObj.enableSaveActressCarInfo = $("#enableSaveActressCarInfo").is(":checked") ? YES : NO;
        settingObj.enableScreenSvg = $("#enableScreenSvg").is(":checked") ? YES : NO;
        settingObj.enableVideoSvg = $("#enableVideoSvg").is(":checked") ? YES : NO;
        settingObj.enableHandleSvg = $("#enableHandleSvg").is(":checked") ? YES : NO;
        settingObj.enableSiteSvg = $("#enableSiteSvg").is(":checked") ? YES : NO;
        settingObj.enableCopySvg = $("#enableCopySvg").is(":checked") ? YES : NO;
        $("#hotkey-panel [id]").map(((i, el) => el.id)).get().forEach((containerId => {
            settingObj[containerId] = $(`#${containerId}`).val();
        }));
        settingObj.enableImageHotKey = $("#enableImageHotKey").is(":checked") ? YES : NO;
        await storageManager.saveSetting(settingObj);
        let reviewKeywordList = [];
        $("#reviewKeywordContainer .keyword-label").toArray().forEach((item => {
            let keyword = $(item).text().replace("×", "").replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
            reviewKeywordList.push(keyword);
        }));
        await storageManager.saveReviewFilterKeyword(reviewKeywordList);
        let filterKeywordList = [];
        $("#filterKeywordContainer .keyword-label").toArray().forEach((item => {
            let keyword = $(item).text().replace("×", "").replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
            filterKeywordList.push(keyword);
        }));
        await storageManager.saveTitleFilterKeyword(filterKeywordList);
        show.ok("保存成功");
        window.refresh();
        const newVideoPlugin = this.getBean("NewVideoPlugin");
        newVideoPlugin && newVideoPlugin.resetBtnTip();
        this.getBean("BlacklistPlugin").resetBtnTip();
        this.getBean("BlacklistPlugin").reloadTable();
    }
    addLabelTag(containerId, keyword) {
        const $tagBox = $(`${containerId} .tag-box`);
        let $label, color = "#333";
        if (/^[a-z]{2,}-/i.test(keyword) && isJavDb) {
            color = "#3477ad";
            $label = $(`\n                <a class="keyword-label" data-keyword="${keyword}" style="background-color: #cbd5e1; color: ${color}" href="/video_codes/${keyword.replace("-", "")}" target="_blank">\n                    ${keyword}\n                    <span class="keyword-remove">×</span>\n                </a>\n            `);
        } else $label = $(`\n                <div class="keyword-label" data-keyword="${keyword}" style="background-color: #cbd5e1; color: ${color}">\n                    ${keyword}\n                    <span class="keyword-remove">×</span>\n                </div>\n            `);
        $label.find(".keyword-remove").click((event => {
            event.stopPropagation();
            event.preventDefault();
            const $targetEl = $(event.currentTarget);
            const dataKeyword = $targetEl.closest(".keyword-label").attr("data-keyword").split(" ")[0];
            utils.q(event, `是否移除屏蔽词  ${dataKeyword}?`, (async () => {
                $targetEl.parent().remove();
            }));
        }));
        $tagBox.append($label);
    }
    addKeyword(event, containerId) {
        let $keywordInput = $(`${containerId} .keyword-input`);
        const keyword = $keywordInput.val().trim();
        if (keyword) {
            this.addLabelTag(containerId, keyword);
            $keywordInput.val("");
        }
    }
    importData() {
        try {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".json";
            input.onchange = e => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader;
                reader.onload = event => {
                    try {
                        const content = event.target.result.toString(), updateJsonData = JSON.parse(content);
                        layer.confirm("确定是否要覆盖导入？", {
                            icon: 3,
                            title: "确认覆盖",
                            btn: [ "确定", "取消" ]
                        }, (async function(index) {
                            await storageManager.importData(updateJsonData);
                            show.ok("数据导入成功");
                            layer.close(index);
                            location.reload();
                        }));
                    } catch (err) {
                        console.error(err);
                        show.error("导入失败：文件内容不是有效的JSON格式 " + err);
                    }
                };
                reader.onerror = () => {
                    show.error("读取文件时出错");
                };
                reader.readAsText(file);
            };
            document.body.appendChild(input);
            input.click();
            setTimeout((() => document.body.removeChild(input)), 1e3);
        } catch (err) {
            console.error(err);
            show.error("导入数据时出错: " + err.message);
        }
    }
    async backupDataByWebDav(event) {
        const settingObj = await storageManager.getSetting(), webDavUrl = settingObj.webDavUrl;
        if (!webDavUrl) {
            show.error("请填写webDav服务地址并保存后, 再试此功能");
            return;
        }
        const webDavUsername = settingObj.webDavUsername;
        if (!webDavUsername) {
            show.error("请填写webDav用户名并保存后, 再试此功能");
            return;
        }
        const webDavPassword = settingObj.webDavPassword;
        if (!webDavPassword) {
            show.error("请填写webDav密码并保存后, 再试此功能");
            return;
        }
        let fileName = utils.getNowStr("_", "_") + ".json", uploadContent = JSON.stringify(await storageManager.exportData()), loadObj = loading();
        try {
            const webDavApi = new WebDavApi(webDavUrl, webDavUsername, webDavPassword);
            await webDavApi.backup(this.folderName, fileName, uploadContent);
            show.ok("备份完成");
        } catch (e) {
            console.error(e);
            show.error(e.toString());
        } finally {
            loadObj.close();
        }
    }
    async backupListBtnByWebDav(event) {
        const settingObj = await storageManager.getSetting(), webDavUrl = settingObj.webDavUrl;
        if (!webDavUrl) {
            show.error("请填写webDav服务地址并保存后, 再试此功能");
            return;
        }
        const webDavUsername = settingObj.webDavUsername;
        if (!webDavUsername) {
            show.error("请填写webDav用户名并保存后, 再试此功能");
            return;
        }
        const webDavPassword = settingObj.webDavPassword;
        if (!webDavPassword) {
            show.error("请填写webDav密码并保存后, 再试此功能");
            return;
        }
        let loadObj = loading();
        try {
            const webDavApi = new WebDavApi(webDavUrl, webDavUsername, webDavPassword), fileList = await webDavApi.getBackupList(this.folderName);
            this.openFileListDialog(fileList, webDavApi, "WebDav");
        } catch (e) {
            console.error(e);
            show.error(`发生错误: ${e ? e.message : e}`);
        } finally {
            loadObj.close();
        }
    }
    openFileListDialog(fileList, api, apiType) {
        layer.open({
            type: 1,
            title: apiType + "备份文件",
            content: '\n                <div style="height: 100%;overflow:hidden;"> \n                    <div id="table-container" style="height: calc(100%);"></div>\n                </div>\n            ',
            area: [ "800px", "70%" ],
            anim: -1,
            success: layero => {
                const tableObj = new Tabulator("#table-container", {
                    layout: "fitColumns",
                    placeholder: "暂无数据",
                    virtualDom: !0,
                    data: fileList,
                    responsiveLayout: "collapse",
                    responsiveLayoutCollapse: !0,
                    columnDefaults: {
                        headerHozAlign: "center",
                        hozAlign: "center"
                    },
                    columns: [ {
                        title: "文件名",
                        field: "name",
                        width: 200,
                        headerSort: !1,
                        responsive: 0
                    }, {
                        title: "文件大小",
                        field: "size",
                        responsive: 1,
                        headerSort: !1,
                        formatter: (cell, formatterParams, onRendered) => {
                            const units = [ "B", "KB", "MB", "GB", "TB", "PB" ];
                            let unitIndex = 0, adjustedSize = cell.getData().size;
                            for (;adjustedSize >= 1024 && unitIndex < units.length - 1; ) {
                                adjustedSize /= 1024;
                                unitIndex++;
                            }
                            return `${adjustedSize % 1 == 0 ? adjustedSize.toFixed(0) : adjustedSize.toFixed(2)} ${units[unitIndex]}`;
                        }
                    }, {
                        title: "备份日期",
                        field: "createTime",
                        responsive: 2,
                        headerSort: !1,
                        formatter: (cell, formatterParams, onRendered) => {
                            const item = cell.getData();
                            return `${utils.getNowStr("-", ":", item.createTime)}`;
                        }
                    }, {
                        title: "操作",
                        minWidth: 250,
                        responsive: 0,
                        headerSort: !1,
                        formatter: (cell, formatterParams, onRendered) => {
                            const item = cell.getData();
                            onRendered((() => {
                                const deleteButton = cell.getElement().querySelector(".a-danger"), downButton = cell.getElement().querySelector(".a-primary"), importButton = cell.getElement().querySelector(".a-success");
                                deleteButton && deleteButton.addEventListener("click", (e => {
                                    utils.q(e, `是否删除 ${item.name} ?`, (async index => {
                                        let loadObj = loading();
                                        try {
                                            await api.deleteFile(item.fileId);
                                            let newFileList = await api.getBackupList(this.folderName);
                                            tableObj.replaceData(newFileList);
                                            utils.alert(e, "删除成功");
                                        } catch (e2) {
                                            console.error(e2);
                                            show.error(`发生错误: ${e2 ? e2.message : e2}`);
                                        } finally {
                                            loadObj.close();
                                        }
                                    }));
                                }));
                                downButton && downButton.addEventListener("click", (async e => {
                                    let loadObj = loading();
                                    try {
                                        const content = await api.getFileContent(item.fileId);
                                        utils.download(content, item.name);
                                    } catch (e2) {
                                        clog.error(e2);
                                        show.error("下载失败: " + e2);
                                    } finally {
                                        loadObj.close();
                                    }
                                }));
                                importButton && importButton.addEventListener("click", (async e => {
                                    layer.confirm(`是否将该云备份数据 ${item.name} 导入?`, {
                                        icon: 3,
                                        title: "提示",
                                        btn: [ "确定", "取消" ]
                                    }, (async index => {
                                        layer.close(index);
                                        let loadObj = loading();
                                        try {
                                            const content = await api.getFileContent(item.fileId);
                                            show.info("开始导入...");
                                            const updateJsonData = JSON.parse(content);
                                            await storageManager.importData(updateJsonData);
                                            show.ok("导入成功!");
                                            window.location.reload();
                                        } catch (err) {
                                            console.error(err);
                                            show.error(err);
                                        } finally {
                                            loadObj.close();
                                        }
                                    }));
                                }));
                            }));
                            return '\n                                    <a class="a-danger">删除</a>\n                                    <a class="a-primary">下载</a>\n                                    <a class="a-success">导入</a>\n                                ';
                        }
                    } ],
                    locale: "zh-cn",
                    langs: {
                        "zh-cn": {
                            pagination: {
                                first: "首页",
                                first_title: "首页",
                                last: "尾页",
                                last_title: "尾页",
                                prev: "上一页",
                                prev_title: "上一页",
                                next: "下一页",
                                next_title: "下一页",
                                all: "所有",
                                page_size: "每页行数"
                            }
                        }
                    }
                });
            }
        });
    }
    async exportData(event) {
        try {
            const backupData = JSON.stringify(await storageManager.exportData()), fileName = `${utils.getNowStr("_", "_")}.json`;
            utils.download(backupData, fileName);
            show.ok("数据导出成功");
        } catch (err) {
            console.error(err);
            show.error("导出数据时出错: " + err.message);
        }
    }
    cleanAllJhsLocalStorageCache() {
        this.cacheItems.forEach((item => localStorage.removeItem(item.key)));
        localStorage.removeItem("jhs_other_site_dmm");
    }
}

class BusPreviewVideoPlugin extends BasePlugin {
    getName() {
        return "BusPreviewVideoPlugin";
    }
    async initCss() {
        return "\n            /* 弹窗/Modal 样式 */\n            .bus-preview-modal {\n                position: fixed;\n                top: 0;\n                left: 0;\n                width: 100%;\n                height: 100%;\n                background-color: rgba(0, 0, 0, 0.95); \n                /* 关键修改：更新 z-index */\n                z-index: 12345699; \n                display: flex;\n                justify-content: center;\n                align-items: center;\n                opacity: 0; \n                visibility: hidden; \n                transition: opacity 0.2s ease;\n            }\n            .bus-preview-modal.is-open {\n                opacity: 1;\n                visibility: visible;\n            }\n            /* 垂直排列视频和按钮，并居中 */\n            .bus-preview-modal-content {\n                position: relative;\n                max-width: 95%; \n                max-height: 95%;\n                display: flex; \n                flex-direction: column; \n                align-items: center; \n                gap: 15px; \n            }\n            \n            /* 移除 .bus-preview-close-btn 的样式 */\n\n            /* 视频播放器容器 */\n            .video-player-wrapper {\n                /* 关键修改：更新 width 和 max-height */\n                width: 80vw; \n                max-height: 85vh; \n                aspect-ratio: 16 / 9; \n                position: relative; \n                background-color: black; \n                max-width: 100%; \n            }\n            /* 视频元素 */\n            .video-player-wrapper #preview-video {\n                position: absolute; \n                top: 0;\n                left: 0;\n                width: 100%;\n                height: 100%;\n                display: block;\n            }\n\n            /* 画质控制盒 (底部按钮) */\n            .video-control-box {\n                display: flex;\n                flex-direction: row; \n                justify-content: center; \n                flex-wrap: wrap; \n                gap: 10px;\n                padding: 10px 0; \n            }\n\n            /* 按钮样式 (保留) */\n            .video-control-btn {\n                min-width:80px;\n                padding: 6px 12px;\n                background: rgba(255,255,255,0.2);\n                color: white;\n                border: 1px solid rgba(255,255,255,0.5);\n                border-radius: 4px;\n                cursor: pointer;\n                text-align: center;\n                font-size: 14px;\n                transition: background-color 0.2s, border-color 0.2s;\n            }\n            .video-control-btn:hover {\n                background: rgba(255,255,255,0.4);\n            }\n            .video-control-btn.active {\n                background-color: #1890ff; \n                color: white;\n                font-weight: bold;\n                border: 1px solid #096dd9;\n            }\n        ";
    }
    initModal() {
        if (0 === $("#bus-preview-modal").length) {
            $("body").append('\n                <div id="bus-preview-modal" class="bus-preview-modal">\n                    <div class="bus-preview-modal-content">\n                        </div>\n                </div>\n            ');
            const $modal = $("#bus-preview-modal");
            $modal.on("click", (e => {
                "bus-preview-modal" === e.target.id && this.closeVideoModal();
            }));
            $(document).on("keydown", (e => {
                "Escape" === e.key && $modal.hasClass("is-open") && this.closeVideoModal();
            }));
        }
    }
    closeVideoModal() {
        const $previewVideo = $("#preview-video");
        $previewVideo.length > 0 && $previewVideo[0].pause();
        $("#bus-preview-modal").removeClass("is-open");
    }
    async handle() {
        if (!isDetailPage) return;
        this.initModal();
        const firstImageSrc = $("#sample-waterfall .sample-box .photo-frame img:first").attr("src"), videoPreview = $(`\n            <a class="preview-video-container sample-box" style="cursor: pointer">\n                <div class="photo-frame" style="position:relative;">\n                    <img src="${firstImageSrc}" class="video-cover" alt="">\n                    <div class="play-icon" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); \n                                color:white; font-size:40px; text-shadow:0 0 10px rgba(0,0,0,0.5);">\n                        ▶\n                    </div>\n                </div>\n            </a>`);
        $("#sample-waterfall").prepend(videoPreview);
        "yes" === await storageManager.getSetting("enableLoadPreviewVideo", "yes") && getDmmVideo(this.getPageInfo().carNum, !1).then();
        let isHandlingVideo = !1, $preview = $(".preview-video-container");
        $preview.on("click", (async event => {
            event.preventDefault();
            event.stopPropagation();
            if (isHandlingVideo) show.info("正在加载中, 勿重复点击"); else {
                isHandlingVideo = !0;
                try {
                    await this.handleVideo();
                } finally {
                    isHandlingVideo = !1;
                }
            }
        }));
        window.location.href.includes("autoPlay=1") && $preview.trigger("click");
    }
    async handleVideo() {
        const $modal = $("#bus-preview-modal"), $modalContent = $modal.find(".bus-preview-modal-content");
        let $previewVideo = $("#preview-video");
        if ($previewVideo.length > 0) {
            $modal.addClass("is-open");
            $previewVideo[0].play().catch((e => console.warn("尝试播放失败 (可能被浏览器阻止):", e)));
            return;
        }
        let carNum2 = this.getPageInfo().carNum;
        const dmmVideoMap = await getDmmVideo(carNum2);
        if (dmmVideoMap && 0 !== Object.keys(dmmVideoMap).length) {
            await this.createVideoPlayerAndControls(dmmVideoMap, $modalContent);
            $previewVideo = $("#preview-video");
            if ($previewVideo.length > 0) {
                $modal.addClass("is-open");
                $previewVideo[0].play().catch((e => console.warn("尝试播放失败 (可能被浏览器阻止):", e)));
            } else show.error("视频播放器创建失败。");
        } else show.error("未找到可用的视频源。");
    }
    async createVideoPlayerAndControls(dmmVideoMap, $container) {
        let defaultVideoQuality = await storageManager.getSetting("videoQuality");
        defaultVideoQuality = selectDefaultQuality(Object.keys(dmmVideoMap), defaultVideoQuality);
        let defaultVideoUrl = dmmVideoMap[defaultVideoQuality];
        $container.html(`\n            <div class="video-player-wrapper">\n                <video id="preview-video" controls playsinline>\n                    <source src="${defaultVideoUrl}" />\n                </video>\n            </div>\n            <div class="video-control-box">\n                </div>\n        `);
        const $videoEl = $("#preview-video"), $previewSource = $videoEl.find("source"), $qualityControlsBox = $container.find(".video-control-box");
        if (!$videoEl.length || !$previewSource.length) return;
        const videoEl = $videoEl[0], jhs_videoMuted = localStorage.getItem("jhs_videoMuted");
        videoEl.muted = !jhs_videoMuted || "yes" === jhs_videoMuted;
        videoEl.addEventListener("volumechange", (function() {
            localStorage.setItem("jhs_videoMuted", videoEl.muted ? "yes" : "no");
        }));
        let buttonsHtml = "";
        qualityOptions.forEach((option => {
            let dmmVideoUrl = dmmVideoMap[option.quality];
            if (dmmVideoUrl) {
                const isActive = defaultVideoQuality === option.quality;
                buttonsHtml += `\n                    <button class="video-control-btn${isActive ? " active" : ""}" \n                            data-quality="${option.quality}"\n                            data-video-src="${dmmVideoUrl}">\n                        ${option.text}\n                    </button>\n                `;
            }
        }));
        $qualityControlsBox.html(buttonsHtml);
        const $buttons = $qualityControlsBox.find(".video-control-btn");
        $qualityControlsBox.off("click").on("click", ".video-control-btn", (async e => {
            try {
                const $button = $(e.currentTarget);
                if ($button.hasClass("active")) return;
                let videoSrc = $button.attr("data-video-src");
                $previewSource.attr("src", videoSrc);
                const currentTime = videoEl.currentTime;
                videoEl.load();
                videoEl.currentTime = currentTime;
                await videoEl.play();
                $buttons.removeClass("active");
                $button.addClass("active");
            } catch (error) {
                console.error("切换画质失败:", error);
            }
        }));
    }
}

class ImageRecognitionPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "siteList", [ {
            name: "Google旧版",
            url: "https://www.google.com/searchbyimage?image_url={占位符}&client=firefox-b-d",
            ico: "https://www.google.com/favicon.ico"
        }, {
            name: "Google",
            url: "https://lens.google.com/uploadbyurl?url={占位符}",
            ico: "https://www.google.com/favicon.ico"
        }, {
            name: "Yandex",
            url: "https://yandex.ru/images/search?rpt=imageview&url={占位符}",
            ico: "https://yandex.ru/favicon.ico"
        } ]);
        __publicField(this, "isUploading", !1);
    }
    getName() {
        return "ImageRecognitionPlugin";
    }
    async initCss() {
        return "\n            <style>\n                #upload-area {\n                    border: 2px dashed #85af68;\n                    border-radius: 8px;\n                    padding: 40px;\n                    text-align: center;\n                    margin-bottom: 20px;\n                    transition: all 0.3s;\n                    background-color: #f9f9f9;\n                }\n                #upload-area:hover {\n                    border-color: #76b947;\n                    background-color: #f0f0f0;\n                }\n                /* 拖拽进入 */\n                #upload-area.highlight {\n                    border-color: #2196F3;\n                    background-color: #e3f2fd;\n                }\n                \n                \n                #select-image-btn {\n                    background-color: #4CAF50;\n                    color: white;\n                    border: none;\n                    padding: 10px 20px;\n                    border-radius: 4px;\n                    cursor: pointer;\n                    font-size: 16px;\n                    transition: background-color 0.3s;\n                }\n                #select-image-btn:hover {\n                    background-color: #45a049;\n                }\n                \n                \n                #handle-btn, #cancel-btn {\n                    padding: 8px 16px;\n                    border-radius: 4px;\n                    cursor: pointer;\n                    font-size: 14px;\n                    border: none;\n                    transition: opacity 0.3s;\n                }\n                #handle-btn {\n                    background-color: #2196F3;\n                    color: white;\n                }\n                #handle-btn:hover {\n                    opacity: 0.9;\n                }\n                #cancel-btn {\n                    background-color: #f44336;\n                    color: white;\n                }\n                #cancel-btn:hover {\n                    opacity: 0.9;\n                }\n                \n                .search-img-site-btns-container {\n                    display: flex;\n                    flex-wrap: wrap;\n                    gap: 10px;\n                    margin-top: 15px;\n                }\n                .search-img-site-btn {\n                    display: flex;\n                    align-items: center;\n                    padding: 8px 12px;\n                    background-color: #f5f5f5;\n                    border-radius: 4px;\n                    text-decoration: none;\n                    color: #333;\n                    transition: all 0.2s;\n                    font-size: 14px;\n                    border: 1px solid #ddd;\n                }\n                .search-img-site-btn:hover {\n                    background-color: #e0e0e0;\n                    transform: translateY(-2px);\n                    box-shadow: 0 2px 5px rgba(0,0,0,0.1);\n                }\n                .search-img-site-btn img {\n                    width: 16px;\n                    height: 16px;\n                    margin-right: 6px;\n                }\n                .search-img-site-btn span {\n                    white-space: nowrap;\n                }\n            </style>\n        ";
    }
    open(onOpenFun) {
        layer.open({
            type: 1,
            title: "以图识图",
            content: '\n            <div style="padding: 20px">\n                <div id="upload-area">\n                    <div style="color: #555;margin-bottom: 15px;">\n                        <p>拖拽图片到此处 或 点击按钮选择图片</p>\n                        <p>也可以直接 Ctrl+V 粘贴图片或 图片URL</p>\n                    </div>\n                    <button id="select-image-btn">选择图片</button>\n                    <input type="file" style="display: none" id="image-file" accept="image/*">\n                </div>\n                \n                <div id="url-input-container" style="margin-top: 15px;display: none;">\n                    <input type="text" id="image-url" placeholder="粘贴图片URL地址..." style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">\n                </div>\n                \n                <div id="preview-area" style="margin-bottom: 20px; text-align: center; display: none;">\n                    <img id="preview-image" alt="" src="" style="max-width: 100%; max-height: 300px; border-radius: 4px; box-shadow: 0 2px 5px rgba(0,0,0,0.1);">\n                    <div style="margin-top: 15px; display: flex; justify-content: center; gap: 10px;" id="action-btns">\n                        <button id="handle-btn">搜索图片</button>\n                        <button id="cancel-btn">取消</button>\n                    </div>\n                    \n                    <div id="search-results" style="display: none;">\n                        <p style="margin: 20px auto">请选择识图网站：<a id="openAll" style="cursor: pointer">全部打开</a></p>\n                        <div class="search-img-site-btns-container" id="search-img-site-btns-container"></div>\n                    </div>\n                </div>\n                \n            </div>\n        ',
            area: utils.isMobile() ? utils.getResponsiveArea() : [ "40%", "80%" ],
            success: async layero => {
                this.initEventListeners();
                onOpenFun && onOpenFun();
            },
            end: () => {
                $(document).off("paste.searchImg");
            }
        });
    }
    initEventListeners() {
        const $uploadArea = $("#upload-area"), $fileInput = $("#image-file"), $selectBtn = $("#select-image-btn"), $previewArea = $("#preview-area"), $previewImage = $("#preview-image"), $actionBtns = $("#action-btns"), $searchImage = $("#handle-btn"), $cancelBtn = $("#cancel-btn"), $urlInputContainer = $("#url-input-container"), $imageUrlInput = $("#image-url"), $searchResults = $("#search-results"), $siteBtnsContainer = $("#search-img-site-btns-container");
        $uploadArea.on("dragover", (e => {
            e.preventDefault();
            $uploadArea.addClass("highlight");
        })).on("dragleave", (() => {
            $uploadArea.removeClass("highlight");
        })).on("drop", (e => {
            e.preventDefault();
            $uploadArea.removeClass("highlight");
            if (e.originalEvent.dataTransfer.files && e.originalEvent.dataTransfer.files[0]) {
                this.handleImageFile(e.originalEvent.dataTransfer.files[0]);
                this.resetSearchUI();
            }
        }));
        $selectBtn.on("click", (() => {
            $fileInput.trigger("click");
        }));
        $fileInput.on("change", (e => {
            if (e.target.files && e.target.files[0]) {
                this.handleImageFile(e.target.files[0]);
                this.resetSearchUI();
            }
        }));
        $(document).on("paste.searchImg", (async e => {
            const items = e.originalEvent.clipboardData.items;
            for (let i = 0; i < items.length; i++) if (-1 !== items[i].type.indexOf("image")) {
                const blob = items[i].getAsFile();
                this.handleImageFile(blob);
                this.resetSearchUI();
                return;
            }
            const text = e.originalEvent.clipboardData.getData("text");
            if (text && utils.isUrl(text)) {
                $urlInputContainer.show();
                $imageUrlInput.val(text);
                $previewImage.attr("src", text);
                $previewArea.show();
                this.resetSearchUI();
            }
        }));
        $searchImage.on("click", (async () => {
            const imageSrc = $previewImage.attr("src");
            if (imageSrc) {
                if (!this.isUploading) {
                    this.isUploading = !0;
                    try {
                        const imgUrl = await this.searchByImage(imageSrc);
                        $actionBtns.hide();
                        $searchResults.show();
                        $siteBtnsContainer.empty();
                        const key = "jhs_selectedSites", selectedSites = JSON.parse(localStorage.getItem(key) || "{}");
                        this.siteList.forEach((site => {
                            const siteUrl = site.url.replace("{占位符}", encodeURIComponent(imgUrl)), isChecked = !1 !== selectedSites[site.name];
                            $siteBtnsContainer.append(`\n                        <a href="${siteUrl}" class="search-img-site-btn" target="_blank" title="${site.name}">\n                        <input type="checkbox" \n                               class="site-checkbox" \n                               data-site-name="${site.name}" \n                               style="margin-right: 5px"\n                               ${isChecked ? "checked" : ""}>\n                            <img src="${site.ico}" alt="${site.name}">\n                            <span>${site.name}</span>\n                        </a>\n                    `);
                        }));
                        $siteBtnsContainer.on("change", ".site-checkbox", (function() {
                            const siteName = $(this).data("site-name");
                            selectedSites[siteName] = $(this).is(":checked");
                            localStorage.setItem(key, JSON.stringify(selectedSites));
                        }));
                        $siteBtnsContainer.show();
                    } finally {
                        this.isUploading = !1;
                    }
                }
            } else show.info("请粘贴或上传图片");
        }));
        $cancelBtn.on("click", (() => {
            $previewArea.hide();
            $urlInputContainer.hide();
            $fileInput.val("");
            $imageUrlInput.val("");
        }));
        $imageUrlInput.on("change", (() => {
            if (utils.isUrl($imageUrlInput.val())) {
                $previewImage.attr("src", $imageUrlInput.val());
                $previewArea.show();
            }
        }));
        $("#openAll").on("click", (() => {
            $(".search-img-site-btn").each((function() {
                $(this).find(".site-checkbox").is(":checked") && window.open($(this).attr("href"));
            }));
        }));
    }
    resetSearchUI() {
        $("#action-btns").show();
        $("#search-results").hide();
        $("#search-img-site-btns-container").hide().empty();
    }
    handleImageFile(file) {
        const previewImage = document.getElementById("preview-image"), previewArea = document.getElementById("preview-area"), urlInputContainer = document.getElementById("url-input-container");
        if (!file.type.match("image.*")) {
            show.info("请选择图片文件");
            return;
        }
        const reader = new FileReader;
        reader.onload = e => {
            previewImage.src = e.target.result;
            previewArea.style.display = "block";
            urlInputContainer.style.display = "none";
            $("#handle-btn")[0].click();
        };
        reader.readAsDataURL(file);
    }
    async searchByImage(imageSrc) {
        let loadObj = loading();
        try {
            let imageUrl = imageSrc;
            if (imageSrc.startsWith("data:")) {
                show.info("开始上传图片...");
                const imgurUrl = await async function(base64Data) {
                    var _a2;
                    const matches = base64Data.match(/^data:(.+);base64,(.+)$/);
                    if (!matches || matches.length < 3) throw new Error("无效的Base64图片数据");
                    const mimeType = matches[1], imageData = matches[2], byteCharacters = atob(imageData), byteNumbers = new Array(byteCharacters.length);
                    for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
                    const byteArray = new Uint8Array(byteNumbers), blob = new Blob([ byteArray ], {
                        type: mimeType
                    }), formData = new FormData;
                    formData.append("image", blob);
                    const response = await fetch("https://api.imgur.com/3/image", {
                        method: "POST",
                        headers: {
                            Authorization: "Client-ID d70305e7c3ac5c6"
                        },
                        body: formData
                    }), data = await response.json();
                    if (data.success && data.data && data.data.link) return data.data.link;
                    throw new Error((null == (_a2 = data.data) ? void 0 : _a2.error) || "上传到Imgur失败");
                }(imageSrc);
                if (!imgurUrl) {
                    show.error("上传到失败");
                    return;
                }
                imageUrl = imgurUrl;
            }
            return imageUrl;
        } catch (error) {
            show.error(`搜索失败: ${error.message}`);
            console.error("搜索失败:", error);
        } finally {
            loadObj.close();
        }
    }
}

class BusNavBarPlugin extends BasePlugin {
    getName() {
        return "BusNavBarPlugin";
    }
    handle() {
        $("#navbar > div > div > span").append('\n            <button class="btn btn-default" style="color: #0d9488" id="search-img-btn">识图</button>\n       ');
        $("#search-img-btn").on("click", (() => {
            this.getBean("ImageRecognitionPlugin").open();
        }));
    }
}

class RelatedPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "floorIndex", 1);
        __publicField(this, "isInit", !1);
    }
    getName() {
        return "RelatedPlugin";
    }
    async showRelated($eleBox, movieId) {
        const enableLoadRelated = await storageManager.getSetting("enableLoadRelated", NO), $magnets = $eleBox;
        if (movieId) {
            $magnets.append(`\n            <div style="display: flex; align-items: center; margin: 16px 0; color: #666; font-size: 14px;">\n                <span style="flex: 1; height: 1px; background: linear-gradient(to right, transparent, #999, transparent);"></span>\n                <span style="padding: 0 10px;">相关清单</span>\n                <a id="relatedFold" style="margin-left: 8px; color: #1890ff; text-decoration: none; display: flex; align-items: center;">\n                    <span class="toggle-text">${enableLoadRelated === YES ? "折叠" : "展开"}</span>\n                    <span class="toggle-icon" style="margin-left: 4px;">${enableLoadRelated === YES ? "▲" : "▼"}</span>\n                </a>\n                <span style="flex: 1; height: 1px; background: linear-gradient(to right, transparent, #999, transparent);"></span>\n            </div>\n        `);
            $("#relatedFold").on("click", (event => {
                event.preventDefault();
                event.stopPropagation();
                const $text = $("#relatedFold .toggle-text"), $icon = $("#relatedFold .toggle-icon"), isFolded = "展开" === $text.text();
                $text.text(isFolded ? "折叠" : "展开");
                $icon.text(isFolded ? "▲" : "▼");
                if (isFolded) {
                    $("#relatedContainer").show();
                    $("#relatedFooter").show();
                    if (!this.isInit) {
                        this.fetchAndDisplayRelateds(movieId);
                        this.isInit = !0;
                    }
                    storageManager.saveSettingItem("enableLoadRelated", YES);
                } else {
                    $("#relatedContainer").hide();
                    $("#relatedFooter").hide();
                    storageManager.saveSettingItem("enableLoadRelated", NO);
                }
            }));
            $magnets.append('<div id="relatedContainer"></div>');
            $magnets.append('<div id="relatedFooter"></div>');
            enableLoadRelated === YES && await this.fetchAndDisplayRelateds(movieId);
        } else show.error("未传入movieId");
    }
    async fetchAndDisplayRelateds(movieId) {
        const $relatedContainer = $("#relatedContainer"), $relatedFooter = $("#relatedFooter");
        $relatedContainer.append('<div id="relatedLoading" style="margin-top:15px;background-color:#ffffff;padding:10px;margin-left: -10px;">获取清单中...</div>');
        let dataList = null;
        try {
            dataList = await javDbApi.related(movieId, 1, 20);
        } catch (e) {
            console.error("获取清单失败:", e);
        } finally {
            $("#relatedLoading").remove();
        }
        if (dataList) if (0 !== dataList.length) {
            this.displayRelateds(dataList, $relatedContainer);
            if (20 === dataList.length) {
                $relatedFooter.html('\n                <button id="loadMoreRelateds" style="width:100%; background-color: #e1f5fe; border:none; padding:10px; margin-top:10px; cursor:pointer; color:#0277bd; font-weight:bold; border-radius:4px;">\n                    加载更多清单\n                </button>\n                <div id="relatedEnd" style="display:none; text-align:center; padding:10px; color:#666; margin-top:10px;">已加载全部清单</div>\n            ');
                let currentPage = 1, $loadMoreRelateds = $("#loadMoreRelateds");
                $loadMoreRelateds.on("click", (async () => {
                    $loadMoreRelateds.text("加载中...").prop("disabled", !0);
                    currentPage++;
                    let moreData;
                    try {
                        moreData = await javDbApi.related(movieId, currentPage, 20);
                    } catch (e) {
                        console.error("加载更多清单失败:", e);
                    } finally {
                        $loadMoreRelateds.text("加载失败, 请点击重试").prop("disabled", !1);
                    }
                    if (moreData) {
                        this.displayRelateds(moreData, $relatedContainer);
                        if (moreData.length < 20) {
                            $loadMoreRelateds.remove();
                            $("#relatedEnd").show();
                        } else $loadMoreRelateds.text("加载更多清单").prop("disabled", !1);
                    }
                }));
            } else $relatedFooter.html('<div style="text-align:center; padding:10px; color:#666; margin-top:10px;">已加载全部清单</div>');
        } else $relatedContainer.append('<div style="margin-top:15px;background-color:#ffffff;padding:10px;margin-left: -10px;">无清单</div>'); else {
            $relatedContainer.append('\n                <div style="margin-top:15px;background-color:#ffffff;padding:10px;margin-left: -10px;">\n                    获取清单失败\n                    <a id="retryFetchRelateds" href="javascript:;" style="margin-left: 10px; color: #1890ff; text-decoration: none;">重试</a>\n                </div>\n            ');
            $("#retryFetchRelateds").on("click", (async () => {
                $("#retryFetchRelateds").parent().remove();
                await this.fetchAndDisplayRelateds(movieId);
            }));
        }
    }
    displayRelateds(dataList, $container) {
        dataList.length && dataList.forEach((item => {
            let commentHtml = `\n                <div class="item columns is-desktop" style="display:block;margin-top:6px;background-color:#ffffff;padding:10px;margin-left: -10px;word-break: break-word;position:relative;">\n                   <span style="position:absolute;top:5px;right:10px;color:#999;font-size:12px;">#${this.floorIndex++}</span>\n                   <span style="position:absolute;bottom:5px;right:10px;color:#999;font-size:12px;">创建时间: ${item.createTime}</span>\n                   <p><a href="/lists/${item.relatedId}" target="_blank" style="color:#2e8abb">${item.name}</a></p>\n                   <p style="margin-top: 5px;">视频个数: ${item.movieCount}</p>\n                   <p style="margin-top: 5px;">收藏次数: ${item.collectionCount} 被查看次数: ${item.viewCount}</p>\n                </div>\n            `;
            $container.append(commentHtml);
        }));
    }
}

class WantAndWatchedVideosPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "currentPage", 1);
    }
    getName() {
        return "WantAndWatchedVideosPlugin";
    }
    async handle() {
        if (window.location.href.includes("/want_watch_videos")) {
            $("h3").append('<a class="a-primary" id="wantWatchBtn" style="padding:10px;">导入至 JHS</a>');
            $("#wantWatchBtn").on("click", (event => {
                this.importWantWatchVideos(event, "是否将 想看的影片 导入到 鉴定记录-收藏?", Status_FAVORITE);
            }));
        }
        if (window.location.href.includes("/watched_videos")) {
            $("h3").append('<a class="a-success" id="wantWatchBtn" style="padding:10px;">导入至 JHS</a>');
            $("#wantWatchBtn").on("click", (event => {
                this.importWantWatchVideos(event, "是否将 看过的影片 导入到 鉴定记录-已观看?", Status_HAS_WATCH);
            }));
        }
    }
    importWantWatchVideos(event, title, statusType) {
        this.currentPage = utils.getUrlParam(currentHref, "page") || 1;
        let confirmMsg = `${title} <br/> <span style='color: #f40'>执行此功能前请记得备份数据</span>`;
        this.currentPage > 1 && (confirmMsg += `<br/><br/><strong style="color: #2196F3;">是否从当前页面 (第${this.currentPage}页) 开始追加导入？</strong>`);
        utils.q(null, confirmMsg, (async () => {
            let loadObj = loading();
            try {
                await this.parseMovieList(statusType);
            } catch (e) {
                clog.error(e);
            } finally {
                loadObj.close();
            }
        }));
    }
    async parseMovieList(statusType, $dom) {
        const container = $dom || $("body"), movieList = container.find(this.getSelector().itemSelector), nextPageLink = container.find(".pagination-next").attr("href");
        if (0 === movieList.length) {
            show.success("导入结束!");
            return;
        }
        show.info(`正在处理第 ${this.currentPage} 页...`);
        const allLocalCars = await storageManager.getCarList(), carNumCache = new Set(allLocalCars.map((c => c.carNum))), currentPageRecords = [];
        movieList.each(((i, element) => {
            const item = $(element), href = item.find("a").attr("href"), publishTime = item.find(".meta").text().trim();
            let carNum2 = item.find(".video-title strong").text().trim();
            carNum2 = this._formatWesternCar(carNum2, publishTime);
            carNum2 && href && !carNumCache.has(carNum2) && currentPageRecords.push({
                carNum: carNum2,
                url: href,
                names: null,
                actionType: statusType,
                publishTime: publishTime
            });
        }));
        if (currentPageRecords.length > 0) try {
            await storageManager.saveCarList(currentPageRecords);
            clog.log(`第 ${this.currentPage} 页：成功写入 ${currentPageRecords.length} 条`);
        } catch (e) {
            clog.error("批量保存失败:", e);
        }
        this.currentPage++;
        let nextUrl = nextPageLink || utils.setUrlParam(currentHref, "page", this.currentPage);
        clog.log(nextUrl);
        await new Promise((resolve => setTimeout(resolve, 200)));
        try {
            const html = await gmHttp.get(nextUrl), next$dom = utils.htmlTo$dom(html);
            await this.parseMovieList(statusType, next$dom);
        } catch (e) {
            clog.error("请求下一页失败", e);
        }
    }
}

class CoverButtonPlugin extends BasePlugin {
    getName() {
        return "CoverButtonPlugin";
    }
    async initCss() {
        return `\n            <style>\n                .box .tags {\n                    justify-content: space-between;\n                }\n                .tool-box span{\n                    opacity:.3\n                }\n                .tool-box span:hover{\n                    opacity:1\n                }\n                ${isJavBus ? ".tool-box .icon, .setting-label .icon{ height: 24px; width: 24px; }" : ""}\n                .tool-box svg path {\n                  fill: blue;\n                }\n                [data-theme="dark"] .tool-box svg path {\n                  fill: white;\n                }\n                \n                [data-theme="dark"] .tool-box .copySvg .more-tools svg path {\n                  fill: black;\n                }\n                \n                \n                /* 鼠标移入时的弹性动画 */\n                .elastic-in {\n                    animation: elasticIn 0.2s ease-out forwards;  /* 动画名称 | 时长 | 缓动函数 | 保持最终状态 */\n                }\n                \n                /* 鼠标移出时的弹性动画 */\n                .elastic-out {\n                    animation: elasticOut 0.2s ease-in forwards;\n                }\n                /* 弹性进入动画（像果冻弹入） */\n                @keyframes elasticIn {\n                    0% {\n                        opacity: 0;\n                        transform: scale(0.8);  /* 起始状态：80% 大小 */\n                    }\n                    50% {\n                        opacity: 1;\n                        transform: scale(1.1);  /* 弹到 110%（超调一点） */\n                    }\n                    70% {\n                        transform: scale(0.95); /* 回弹到 95%（模拟弹性阻尼） */\n                    }\n                    100% {\n                        opacity: 1;\n                        transform: scale(1);    /* 最终恢复正常大小 */\n                    }\n                }\n                /* 弹性离开动画（像果冻弹出） */\n                @keyframes elasticOut {\n                    0% {\n                        opacity: 1;\n                        transform: scale(1);    /* 起始状态：正常大小 */\n                    }\n                    30% {\n                        transform: scale(1.05); /* 先弹大一点（105%） */\n                    }\n                    100% {\n                        opacity: 0;\n                        transform: scale(0.8);  /* 最终缩小并消失 */\n                    }\n                }\n                \n                \n                .loading {\n                    opacity: 0.7;\n                    filter: blur(1px);\n                }\n                .loading-spinner {\n                    position: absolute;\n                    top: 50%;\n                    left: 50%;\n                    transform: translate(-50%, -50%);\n                    width: 40px;\n                    height: 40px;\n                    border: 3px solid rgba(255,255,255,.3);\n                    border-radius: 50%;\n                    border-top-color: #fff;\n                    animation: spin 1s ease-in-out infinite;\n                    z-index: 20;\n                }\n                @keyframes spin {\n                    to { transform: translate(-50%, -50%) rotate(360deg); }\n                }\n            </style>\n        `;
    }
    handle() {
        if (window.isListPage) {
            this.addSvgBtn();
            this.bindClick().then();
        }
    }
    async addSvgBtn() {
        $(this.getSelector().itemSelector).toArray().forEach((ele => {
            let $box2 = $(ele);
            if (!($box2.find(".tool-box").length > 0)) {
                isJavDb && $box2.find(".tags").append(`\n                    <div class="tool-box" style="margin-left: auto; display: flex; align-items: center">\n                        <span class="screenSvg" title="长缩略图" style="margin-right: 15px;">${this.screenSvg}</span>\n                        \n                        <span class="videoSvg" title="播放视频" style="margin-right: 15px;">${this.videoSvg}</span>\n                        \n                        <div class="more-tools-container handleSvg" style="position: relative; margin-right: 15px;">\n                            <div title="鉴定处理" style="padding: 5px; margin: -5px;opacity:.3">${this.handleSvg}</div>\n                            \n                            <div class="more-tools" style=" position: absolute; bottom: 33px; right: -30px; display: none;\n                                background-color: rgba(255, 255, 255, 0);z-index: 10;">\n                                <a class="menu-btn hasWatchBtn" style="background-color:#d7a80c;color:white !important;margin-bottom: 5px"><span style="opacity: 1;">🔍 已观看</span></a>\n                                <a class="menu-btn hasDownBtn" style="background-color:#7bc73b; color:white !important;margin-bottom: 5px"><span style="opacity: 1;">📥️ 已下载</span></a>\n                                <a class="menu-btn favoriteBtn" style="background-color:#25b1dc; color:white !important;margin-bottom: 5px"><span style="opacity: 1;">⭐ 收藏</span></a>\n                                <a class="menu-btn filterBtn" style="background-color:#de3333;   color:white !important;margin-bottom: 5px"><span style="opacity: 1;">🚫 屏蔽</span></a>\n                            </div>\n                        </div>\n                        \n                        <div class="more-tools-container siteSvg"  style="position: relative; margin-right: 15px;">\n                            <div title="第三方网站" style="padding: 5px; margin: -5px;opacity:.3">${this.siteSvg}</div>\n                            \n                             <div class="more-tools" style=" position: absolute; bottom: 33px; right: -30px; display: none;\n                                background-color: rgba(255, 255, 255, 0);z-index: 10;">\n                                <a class="site-btn site-jable" style="color:white !important;margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;">Jable</span>\n                                </a>\n                                <a class="site-btn site-avgle" style="margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;">Avgle</span>\n                                </a>\n                                <a class="site-btn site-miss-av" style="color:white !important;margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;">MissAv</span>\n                                </a>\n                                <a class="site-btn site-123-av" style="color:white !important;margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;">123Av</span>\n                                </a>\n                            </div>\n                        </div>\n                        \n                        <div class="more-tools-container copySvg" style="position: relative; margin-right: 15px;">\n                            <div title="复制按钮" style="padding: 5px; margin: -5px;opacity:.3">${this.copySvg}</div>\n                            \n                            <div class="more-tools" style="\n                                position: absolute;\n                                bottom: 20px;\n                                right: -10px;\n                                display: none;\n                                background: white;\n                                box-shadow: 0 2px 8px rgba(0,0,0,0.15);\n                                border-radius: 20px;\n                                padding: 10px 0;\n                                margin-bottom: 15px;\n                                z-index: 10;\n                            ">\n                                <span class="carNumSvg" title="复制番号" style="padding: 5px 10px; white-space: nowrap;">${this.carNumSvg}</span>\n                                <span class="titleSvg" title="复制标题" style="padding: 5px 10px; white-space: nowrap;">${this.titleSvg}</span>\n                                <span class="downSvg" title="下载封面" style="padding: 5px 10px; white-space: nowrap;">${this.downSvg}</span>\n                            </div>\n                        </div>\n                    </div>\n                `);
                if (isJavBus) {
                    if ($box2.find(".avatar-box").length > 0) return;
                    $box2.find(".photo-info").append(`\n                    <div class="tool-box" style="display: flex; align-items: center;justify-content: flex-end">\n                        <span class="screenSvg" title="长缩略图" style="margin-right: 15px;">${this.screenSvg}</span>\n\n                        <span class="videoSvg" title="播放视频" style="margin-right: 15px;">${this.videoSvg}</span>\n                        \n                        <div class="more-tools-container handleSvg" style="position: relative; margin-right: 15px;">\n                            <div title="鉴定处理" style="padding: 5px; margin: -5px;opacity:.3">${this.handleSvg}</div>\n                            \n                            <div class="more-tools" style=" position: absolute; bottom: 33px; right: -30px; display: none;\n                                background-color: rgba(255, 255, 255, 0);z-index: 10;">\n                                <a class="menu-btn hasWatchBtn" style="background-color:#d7a80c;color:white;margin-bottom: 5px"><span style="opacity: 1;display: inline; color:white !important">🔍 已观看</span></a>\n                                <a class="menu-btn hasDownBtn" style="background-color:#7bc73b; color:white;margin-bottom: 5px"><span style="opacity: 1;display: inline; color:white !important">📥️ 已下载</span></a>\n                                <a class="menu-btn favoriteBtn" style="background-color:#25b1dc; color:white;margin-bottom: 5px"><span style="opacity: 1;display: inline; color:white !important">⭐ 收藏</span></a>\n                                <a class="menu-btn filterBtn" style="background-color:#de3333;   color:white;margin-bottom: 5px"><span style="opacity: 1;display: inline; color:white !important">🚫 屏蔽</span></a>\n                            </div>\n                        </div>\n                        \n                        <div class="more-tools-container siteSvg" style="position: relative; margin-right: 15px;">\n                            <div title="第三方网站" style="padding: 5px; margin: -5px;opacity:.3">${this.siteSvg}</div>\n                            \n                             <div class="more-tools" style=" position: absolute; bottom: 33px; right: -30px; display: none;\n                                background-color: rgba(255, 255, 255, 0);z-index: 10;">\n                                <a class="site-btn site-jable" style="color:white;margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;display: inline; color:white !important">Jable</span>\n                                </a>\n                                <a class="site-btn site-avgle" style="margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;display: inline; color:white !important">Avgle</span>\n                                </a>\n                                <a class="site-btn site-miss-av" style="color:white;margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;display: inline; color:white !important">MissAv</span>\n                                </a>\n                                <a class="site-btn site-123-av" style="color:white;margin-bottom: 5px;background-color:#71bb59;">\n                                    <span style="opacity: 1;display: inline; color:white !important">123Av</span>\n                                </a>\n                            </div>\n                        </div>\n                      \n                        <div class="more-tools-container copySvg" style="position: relative;">\n                            <div title="复制按钮" style="padding: 5px; margin: -5px;opacity:.3">${this.copySvg}</div>\n                            \n                            <div class="more-tools" style="\n                                max-width: 44px;\n                                position: absolute;\n                                bottom: 20px;\n                                right: -10px;\n                                display: none;\n                                background: white;\n                                box-shadow: 0 2px 8px rgba(0,0,0,0.15);\n                                border-radius: 20px;\n                                padding: 10px 0;\n                                margin-bottom: 15px;\n                                z-index: 10;\n                                text-align: center;\n                            ">\n                                <span class="carNumSvg" title="复制番号" style="padding: 5px 10px; white-space: nowrap;display: inline">${this.carNumSvg}</span>\n                                <span class="titleSvg" title="复制标题"  style="padding: 5px 10px; white-space: nowrap;display: inline">${this.titleSvg}</span>\n                                <span class="downSvg" title="下载封面"   style="padding: 5px 10px; white-space: nowrap;display: inline">${this.downSvg}</span>\n                            </div>\n                        </div>\n                    </div>\n                `);
                }
            }
        }));
        this.enableSvgBtn();
    }
    async enableSvgBtn() {
        const settingObj = await storageManager.getSetting(), {enableScreenSvg: enableScreenSvg = YES, enableVideoSvg: enableVideoSvg = YES, enableHandleSvg: enableHandleSvg = YES, enableSiteSvg: enableSiteSvg = YES, enableCopySvg: enableCopySvg = YES} = settingObj;
        [ {
            selector: ".screenSvg",
            enabled: enableScreenSvg
        }, {
            selector: ".videoSvg",
            enabled: enableVideoSvg
        }, {
            selector: ".handleSvg",
            enabled: enableHandleSvg
        }, {
            selector: ".siteSvg",
            enabled: enableSiteSvg
        }, {
            selector: ".copySvg",
            enabled: enableCopySvg
        } ].forEach((({selector: selector, enabled: enabled}) => {
            $(selector).toggle(enabled === YES);
        }));
    }
    async bindClick() {
        this.getSelector();
        const listPagePlugin = this.getBean("ListPagePlugin");
        $(document).on("click", ".more-tools-container", (event => {
            event.preventDefault();
            var $currentTools = $(event.target).closest(".more-tools-container").find(".more-tools");
            $(".more-tools").not($currentTools).stop(!0, !0).removeClass("elastic-in").addClass("elastic-out").hide();
            $currentTools.is(":visible") ? $currentTools.stop(!0, !0).removeClass("elastic-in").addClass("elastic-out").hide() : $currentTools.stop(!0, !0).removeClass("elastic-out").addClass("elastic-in").show();
        }));
        $(document).on("click", (function(event) {
            $(event.target).closest(".more-tools-container").length || $(".more-tools").stop(!0, !0).removeClass("elastic-in").addClass("elastic-out").hide();
        }));
        $(document).on("click", ".videoSvg", (event => {
            event.preventDefault();
            $('.videoSvg[title!="播放视频"]').each(((index, element) => {
                const $otherSvgElement = $(element);
                let $otherBox = $otherSvgElement.closest(".item"), $otherImg = $otherBox.find("img"), {carNum: carNum2} = this.getBoxCarInfo($otherBox);
                this.showImg($otherSvgElement, $otherImg, carNum2);
                $otherSvgElement.html(this.videoSvg).attr("title", "播放视频");
            }));
            const $currentBox = $(event.target).closest(".item"), $svgElement = $currentBox.find(".videoSvg");
            if ("播放视频" === $svgElement.attr("title")) {
                $svgElement.html(this.recoveryVideoSvg).attr("title", "切回封面");
                const {carNum: carNum2} = this.getBoxCarInfo($currentBox);
                let $img = $currentBox.find("img");
                if (!$img.length) {
                    show.error("没有找到图片");
                    return;
                }
                this.showVideo($svgElement, $img, carNum2).then();
            }
        }));
        $(document).on("click", ".screenSvg", (async event => {
            event.preventDefault();
            let loadObj = loading();
            try {
                const $box2 = $(event.currentTarget).closest(".item");
                let {carNum: carNum2} = this.getBoxCarInfo($box2);
                carNum2 = carNum2.replace("FC2-", "");
                const imgUrl = await this.getBean("ScreenShotPlugin").getScreenshot(carNum2);
                loadObj.close();
                showImageViewer(imgUrl);
            } catch (error) {
                console.error("图片预览出错:", error);
                show.error("图片预览出错:" + error);
            } finally {
                loadObj.close();
            }
        }));
        $(document).on("click", ".filterBtn, .favoriteBtn, .hasDownBtn, .hasWatchBtn", (event => {
            event.preventDefault();
            event.stopPropagation();
            const $btn = $(event.target).closest(".menu-btn"), $box2 = $btn.closest(".item"), {carNum: carNum2, url: url, publishTime: publishTime} = this.getBoxCarInfo($box2), handleAction = async status => {
                let actress = await listPagePlugin.parseActressName(url);
                await storageManager.saveCar({
                    carNum: carNum2,
                    url: url,
                    names: actress,
                    actionType: status,
                    publishTime: publishTime
                });
                window.refresh();
                show.ok("操作成功");
            };
            $btn.hasClass("filterBtn") ? utils.q(event, `是否屏蔽${carNum2}?`, (() => handleAction(Status_FILTER))) : $btn.hasClass("favoriteBtn") ? handleAction(Status_FAVORITE).then() : $btn.hasClass("hasDownBtn") ? handleAction(Status_HAS_DOWN).then() : $btn.hasClass("hasWatchBtn") && handleAction(Status_HAS_WATCH).then();
            $(".more-tools").stop(!0, !0).removeClass("elastic-in").addClass("elastic-out").hide();
        }));
        const otherSitePlugin = this.getBean("OtherSitePlugin"), missAvUrl = await otherSitePlugin.getMissAvUrl(), jableUrl = await otherSitePlugin.getjableUrl(), avgleUrl = await otherSitePlugin.getAvgleUrl(), av123Url = await otherSitePlugin.getAv123Url();
        $(document).on("click", ".site-jable, .site-avgle, .site-miss-av, .site-123-av", (event => {
            event.preventDefault();
            event.stopPropagation();
            const $currentTarget = $(event.currentTarget), $box2 = $currentTarget.closest(".item"), {carNum: carNum2} = this.getBoxCarInfo($box2);
            let url = null;
            $currentTarget.hasClass("site-jable") ? url = `${jableUrl}/search/${carNum2}/` : $currentTarget.hasClass("site-avgle") ? url = `${avgleUrl}/vod/search.html?wd=${carNum2}` : $currentTarget.hasClass("site-miss-av") ? url = `${missAvUrl}/search/${carNum2}` : $currentTarget.hasClass("site-123-av") && (url = `${av123Url}/ja/search?keyword=${carNum2}`);
            event && (event.ctrlKey || event.metaKey) ? GM_openInTab(url, {
                insert: 0
            }) : window.open(url);
        }));
        $(document).on("click", ".titleSvg, .carNumSvg, .downSvg", (event => {
            event.preventDefault();
            event.stopPropagation();
            const $box2 = $(event.currentTarget).closest(".item"), {carNum: carNum2, title: title} = this.getBoxCarInfo($box2), $img = $box2.find(isJavBus ? ".photo-frame img" : ".cover img");
            $(event.currentTarget).hasClass("titleSvg") ? utils.copyToClipboard("标题", title) : $(event.currentTarget).hasClass("carNumSvg") ? utils.copyToClipboard("番号", carNum2) : $(event.currentTarget).hasClass("downSvg") && fetch($img.attr("src")).then((response => response.blob())).then((blob => {
                utils.download(blob, carNum2 + " " + title + ".jpg");
            }));
        }));
    }
    showImg($svgElement, $img, carNum2) {
        $svgElement.html(this.videoSvg).attr("title", "播放视频");
        let $video = $(`#${`${carNum2}_preview_video`}`);
        if ($video.length > 0) {
            $video[0].pause();
            $video.parent().hide();
        }
        $img.show();
        $img.removeClass("loading");
        $img.next(".loading-spinner").remove();
    }
    async showVideo($svgElement, $img, carNum2) {
        const id = `${carNum2}_preview_video`;
        let $video = $(`#${id}`);
        if ($video.length > 0) {
            $video.parent().show();
            $video[0].play();
            $img.hide();
            return;
        }
        $img.addClass("loading");
        $img.after('<div class="loading-spinner"></div>');
        const poster = $img.attr("src"), dmmVideoMap = await getDmmVideo(carNum2);
        if (!dmmVideoMap) {
            show.error("未解析到视频");
            this.showImg($svgElement, $img, carNum2);
            return;
        }
        let defaultVideoQuality = await storageManager.getSetting("videoQuality");
        defaultVideoQuality = selectDefaultQuality(Object.keys(dmmVideoMap), defaultVideoQuality);
        let videoUrl = dmmVideoMap[defaultVideoQuality], videoHtml = `\n            <div style="display: flex; justify-content: center; align-items: center; position: absolute; top:0; left:0; height: 100%; width: 100%; z-index: 10; overflow: hidden">\n                <video \n                    src="${videoUrl}" \n                    poster="${poster}" \n                    id="${id}" \n                    controls \n                    loop \n                    muted \n                    playsinline\n                    style="max-height: 100%; max-width: 100%; object-fit: contain"\n                ></video>\n            </div>\n        `;
        isJavBus && (videoHtml = `\n                <div>\n                    <video \n                        src="${videoUrl}" \n                        poster="${poster}" \n                        id="${id}" \n                        controls \n                        loop \n                        muted \n                        playsinline\n                        style="max-height: 100%; max-width: 100%; object-fit: contain"\n                    ></video>\n                </div>\n            `);
        $img.parent().append(videoHtml);
        $img.hide();
        $img.removeClass("loading");
        $img.next(".loading-spinner").remove();
        $video = $(`#${id}`);
        let videoElement = $video[0];
        videoElement.load();
        videoElement.muted = !1;
        videoElement.play();
        $video.trigger("focus");
    }
}

class Fc2By123AvPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "$contentBox", $(".section .container"));
        __publicField(this, "urlParams", new URLSearchParams(window.location.search));
        __publicField(this, "sortVal", this.urlParams.get("sort") || "release_date");
        __publicField(this, "currentPage", this.urlParams.get("page") ? parseInt(this.urlParams.get("page")) : 1);
        __publicField(this, "maxPage", null);
        __publicField(this, "keyword", this.urlParams.get("keyword") || null);
    }
    getName() {
        return "Fc2By123AvPlugin";
    }
    async getBaseUrl() {
        const otherSitePlugin = this.getBean("OtherSitePlugin");
        return await otherSitePlugin.getAv123Url() + "/ja";
    }
    handle() {
        $("#navbar-menu-hero > div > div:nth-child(1) > div > a:nth-child(4)").after('<a class="navbar-item" href="/search_advanced?type=100&released_start=2099-09">123Av-Fc2</a>');
        $('.tabs li:contains("FC2")').after('<li><a href="/search_advanced?type=100&released_start=2099-09"><span>123Av-Fc2</span></a></li>');
        if (currentHref.includes("/search_advanced?type=100")) {
            this.hookPage();
            this.handleQuery().then();
        }
    }
    hookPage() {
        let $h2 = $("h2.section-title");
        $h2.contents().first().replaceWith("123Av");
        $h2.css("marginBottom", "0");
        $h2.append('\n            <div style="margin-left: 100px; width: 400px;">\n                <input id="search-123av-keyword" type="text" placeholder="搜索123Av Fc2ppv内容" style="padding: 4px 5px;margin-right: 0">\n                <a id="search-123av-btn" class="a-primary" style="margin-left: 0">搜索</a>\n                <a id="clear-123av-btn" class="a-info" style="margin-left: 0">重置</a>\n            </div>\n        ');
        $("#search-123av-keyword").val(this.keyword);
        $("#search-123av-btn").on("click", (async () => {
            let keyword = $("#search-123av-keyword").val().trim();
            if (keyword) {
                this.keyword = keyword;
                utils.setHrefParam("keyword", keyword);
                await this.handleQuery();
            }
        }));
        $("#clear-123av-btn").on("click", (async () => {
            $("#search-123av-keyword").val("");
            this.keyword = "";
            utils.setHrefParam("keyword", "");
            $(".page-box").show();
            $(".tool-box").show();
            await this.handleQuery();
        }));
        $(".empty-message").remove();
        $("#foldCategoryBtn").remove();
        $(".section .container .box").remove();
        $("#sort-toggle-btn").remove();
        this.$contentBox.append('<div class="tool-box" style="margin-top: 10px"></div>');
        this.$contentBox.append('<div class="movie-list h cols-4 vcols-8" style="margin-top: 10px"></div>');
        this.$contentBox.append('<div class="page-box"></div>');
        $(".tool-box").append('\n            <div class="button-group">\n                <div class="buttons has-addons" id="conditionBox">\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="release_date">发布日期</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="recent_update">最近更新</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="trending">热门</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="most_viewed_today">今天最多观看</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="most_viewed_week">本周最多观看</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="most_viewed_month">本月最多观看</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="most_viewed">最多观看</a>\n                    <a style="padding:18px 18px !important;" class="button is-small" data-sort="most_favourited">最受欢迎</a>\n                </div>\n            </div>\n        ');
        $(`#conditionBox a[data-sort="${this.sortVal}"]`).addClass("is-info");
        utils.setHrefParam("sort", this.sortVal);
        utils.setHrefParam("page", this.currentPage);
        $("#conditionBox").on("click", "a.button", (e => {
            let $target = $(e.target);
            this.sortVal = $target.data("sort");
            utils.setHrefParam("sort", this.sortVal);
            $target.siblings().removeClass("is-info");
            $target.addClass("is-info");
            this.handleQuery();
        }));
        $(".page-box").append('\n            <nav class="pagination">\n                <a class="pagination-previous">上一页</a>\n                <ul class="pagination-list"></ul>\n                <a class="pagination-next">下一页</a>\n            </nav>\n        ');
        $(document).on("click", ".pagination-link", (e => {
            e.preventDefault();
            this.currentPage = parseInt($(e.target).data("page"));
            utils.setHrefParam("page", this.currentPage);
            this.renderPagination();
            this.handleQuery();
        }));
        $(".pagination-previous").on("click", (e => {
            e.preventDefault();
            if (this.currentPage > 1) {
                this.currentPage--;
                utils.setHrefParam("page", this.currentPage);
                this.renderPagination();
                this.handleQuery();
            }
        }));
        $(".pagination-next").on("click", (e => {
            e.preventDefault();
            if (this.currentPage < this.maxPage) {
                this.currentPage++;
                utils.setHrefParam("page", this.currentPage);
                this.renderPagination();
                this.handleQuery();
            }
        }));
    }
    renderPagination() {
        const $paginationList = $(".pagination-list");
        $paginationList.empty();
        let startPage = Math.max(1, this.currentPage - 2), endPage = Math.min(this.maxPage, this.currentPage + 2);
        this.currentPage <= 3 ? endPage = Math.min(6, this.maxPage) : this.currentPage >= this.maxPage - 2 && (startPage = Math.max(this.maxPage - 5, 1));
        if (startPage > 1) {
            $paginationList.append('<li><a class="pagination-link" data-page="1">1</a></li>');
            startPage > 2 && $paginationList.append('<li><span class="pagination-ellipsis">…</span></li>');
        }
        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === this.currentPage ? " is-current" : "";
            $paginationList.append(`<li><a class="pagination-link${activeClass}" data-page="${i}">${i}</a></li>`);
        }
        if (endPage < this.maxPage) {
            endPage < this.maxPage - 1 && $paginationList.append('<li><span class="pagination-ellipsis">…</span></li>');
            $paginationList.append(`<li><a class="pagination-link" data-page="${this.maxPage}">${this.maxPage}</a></li>`);
        }
    }
    async handleQuery() {
        let loadObj = loading();
        try {
            let pagesToFetch = [];
            pagesToFetch = 1 === this.currentPage ? [ 1, 2 ] : [ 2 * this.currentPage - 1, 2 * this.currentPage ];
            if (this.keyword) {
                pagesToFetch = [ 1 ];
                $(".page-box").hide();
                $(".tool-box").hide();
            }
            const baseUrl = await this.getBaseUrl(), fetchPromises = pagesToFetch.map((page => {
                let url = `${baseUrl}/makers/fc2?sort=${this.sortVal}&page=${page}`;
                this.keyword && (url = `${baseUrl}/search?keyword=${this.keyword}`);
                return gmHttp.get(url);
            })), htmlResults = await Promise.all(fetchPromises);
            let dataList = [];
            for (const html of htmlResults) {
                let $dom = $(html);
                $dom.find("main .grid .card").each(((index, element) => {
                    var _a2, _b, _c;
                    const $item = $(element), imgSrc = $item.find(".card__img").attr("src"), $cardLink = $item.find(".card__link"), link = $cardLink.attr("href"), safeLink = link.startsWith("/ja") ? link.replace("/ja", "") : link, href = baseUrl + (safeLink.startsWith("/") ? safeLink : "/" + safeLink), carNum2 = null == (_b = null == (_a2 = $cardLink.text().trim().split(" — ")) ? void 0 : _a2[0]) ? void 0 : _b.replace("FC2-PPV", "FC2"), title = null == (_c = $cardLink.text().trim().split(" — ")) ? void 0 : _c[1];
                    dataList.push({
                        imgSrc: imgSrc,
                        carNum: carNum2,
                        href: href,
                        title: title
                    });
                }));
                if (!this.maxPage) {
                    let rawMaxPage, lastPageItem = $dom.find(".page-item:not(.disabled)").last();
                    if (lastPageItem.find("a.page-link").length) {
                        let href = lastPageItem.find("a.page-link").attr("href");
                        rawMaxPage = parseInt(href.split("page=")[1]);
                    } else rawMaxPage = parseInt(lastPageItem.find("span.page-link").text());
                    this.maxPage = Math.ceil(rawMaxPage / 2);
                    this.renderPagination();
                }
            }
            if (0 === dataList.length) {
                console.log(dataList);
                show.error("无结果");
                let errorUrl = `${baseUrl}/makers/fc2?sort=${this.sortVal}`;
                this.keyword && (errorUrl = `${baseUrl}/search?keyword=${this.keyword}`);
                console.error("获取数据失败!", errorUrl);
            }
            let movieHtml = this.markDataListHtml(dataList);
            $(".movie-list").html(movieHtml);
            await utils.smoothScrollToTop();
        } catch (e) {
            console.error(e);
        } finally {
            loadObj.close();
        }
    }
    async open123AvFc2Dialog(carNum2, href) {
        let otherHtml = "";
        await storageManager.getSetting("enableLoadOtherSite", YES) === YES && (otherHtml = '<div class="movie-panel-info fc2-movie-panel-info" style="margin-top:20px"><strong>第三方站点: </strong></div>');
        let pageHtml = `\n            <div class="movie-detail-container">\n               \x3c!-- <div class="movie-poster-container">\n                    <iframe class="movie-trailer" frameborder="0" allowfullscreen scrolling="no"></iframe>\n                </div>\n                <div class="right-box">--\x3e\n                    <div class="movie-info-container">\n                        <div class="search-loading">加载中...</div>\n                    </div>\n                    \n                    ${otherHtml}\n                    \n                    <div style="margin: 10px 0">\n                        <a id="filterBtn" class="menu-btn" style="background-color:#de3333"><span>🚫 屏蔽</span></a>\n                        <a id="favoriteBtn" class="menu-btn" style="background-color:#25b1dc"><span>⭐ 收藏</span></a>\n                        <a id="hasDownBtn" class="menu-btn" style="background-color:#7bc73b"><span>📥️ 已下载</span></a>\n                        <a id="hasWatchBtn" class="menu-btn" style="background-color:#d7a80c;"><span>🔍 已观看</span></a>\n                        \n                        <a id="search-subtitle-btn" class="menu-btn fr-btn" style="background:linear-gradient(to bottom, #8d5656, rgb(196,159,91))">\n                            <span>字幕 (SubTitleCat)</span>\n                        </a>\n                        <a id="xunLeiSubtitleBtn" class="menu-btn fr-btn" style="background:linear-gradient(to left, #375f7c, #2196F3)">\n                            <span>字幕 (迅雷)</span>\n                        </a>\n                    </div>\n                    <div class="message video-panel" style="margin-top:20px">\n                        <div id="magnets-content" class="magnet-links">\n                        </div>\n                    </div>\n                    <div id="related-content">\n                    </div>\n                    <span id="data-actress" style="display: none"></span>\n               \x3c!-- </div>--\x3e\n            </div>\n        `;
        layer.open({
            type: 1,
            title: carNum2,
            content: pageHtml,
            area: utils.getDefaultArea(),
            skin: "movie-detail-layer",
            scrollbar: !1,
            success: (layero, index) => {
                utils.setupEscClose(index);
                this.loadData(carNum2, href);
                let keyword = carNum2.replace("FC2-", "");
                $("#magnets-content").append(this.getBean("MagnetHubPlugin").createMagnetHub(keyword));
                $("#favoriteBtn").on("click", (async event => {
                    const actress = $("#data-actress").text(), publishTime = $("#data-publishTime").text();
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: href,
                        names: actress,
                        actionType: Status_FAVORITE,
                        publishTime: publishTime
                    });
                    window.refresh();
                    layer.closeAll();
                }));
                $("#filterBtn").on("click", (event => {
                    utils.q(event, `是否屏蔽${carNum2}?`, (async () => {
                        const actress = $("#data-actress").text(), publishTime = $("#data-publishTime").text();
                        await storageManager.saveCar({
                            carNum: carNum2,
                            url: href,
                            names: actress,
                            actionType: Status_FILTER,
                            publishTime: publishTime
                        });
                        window.refresh();
                        layer.closeAll();
                        window.location.href.includes("collection_codes?movieId") && utils.closePage();
                    }));
                }));
                $("#hasDownBtn").on("click", (async event => {
                    const actress = $("#data-actress").text(), publishTime = $("#data-publishTime").text();
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: href,
                        names: actress,
                        actionType: Status_HAS_DOWN,
                        publishTime: publishTime
                    });
                    window.refresh();
                    layer.closeAll();
                }));
                $("#hasWatchBtn").on("click", (async event => {
                    const actress = $("#data-actress").text(), publishTime = $("#data-publishTime").text();
                    await storageManager.saveCar({
                        carNum: carNum2,
                        url: href,
                        names: actress,
                        actionType: Status_HAS_WATCH,
                        publishTime: publishTime
                    });
                    window.refresh();
                    layer.closeAll();
                }));
                $("#search-subtitle-btn").on("click", (event => utils.openPage(`https://subtitlecat.com/index.php?search=${carNum2}`, carNum2, !1, event)));
                $("#xunLeiSubtitleBtn").on("click", (() => this.getBean("DetailPageButtonPlugin").searchXunLeiSubtitle(carNum2)));
                let tempCarNum = carNum2.replace("FC2-", "");
                this.getBean("OtherSitePlugin").loadOtherSite(tempCarNum, carNum2).then();
            }
        });
    }
    async loadData(carNum2, href) {
        let loadObj = loading();
        try {
            const {id: id, publishDate: publishDate, title: title, moviePoster: moviePoster} = await this.get123AvVideoInfo(href);
            $(".movie-info-container").html(`\n                    <h3 class="movie-title" style="margin-bottom: 10px"><strong class="current-title">${title || "无标题"}</strong></h3>\n                    <div class="movie-meta" style="margin-bottom: 10px">\n                        <span><strong>番号: </strong>${carNum2 || "未知"}</span>\n                        <span><strong>年份: </strong>${publishDate || "未知"}</span>\n                        <span>\n                            <strong>站点: </strong>\n                            <a href="https://fc2ppvdb.com/articles/${carNum2.replace("FC2-", "")}" target="_blank">fc2ppvdb</a>\n                            <a style="margin-left: 5px;" href="https://adult.contents.fc2.com/article/${carNum2.replace("FC2-", "")}/" target="_blank">fc2电子市场</a>\n                        </span>\n                    </div>\n                    <div class="movie-actors" style="margin-bottom: 10px">\n                        <div class="actor-list"><strong>主演: </strong></div>\n                    </div>\n                    <div class="movie-seller" style="margin-bottom: 10px">\n                        <span><strong>販売者: </strong></span>\n                    </div>\n                    <div class="movie-gallery" style="margin-bottom: 10px">\n                        <strong>剧照: </strong>\n                        <div class="image-list"></div>\n                    </div>\n                    \n                    <div id="data-publishTime" style="display: none">${publishDate || ""}</div>\n\n                `);
            this.getImgList(carNum2).then();
            this.getActressInfo(carNum2).then();
            this.getBean("TranslatePlugin").translate(carNum2, !1).then();
        } catch (e) {
            console.error(e);
        } finally {
            loadObj.close();
        }
    }
    handleLongImg(carNum2) {
        utils.loopDetector((() => $(".movie-gallery .image-list").length > 0), (async () => {
            $(".movie-gallery .image-list").prepend(' <a class="tile-item screen-container" style="overflow:hidden;max-height: 150px;max-width:150px; text-align:center;"><div style="margin-top: 50px;color: #000;cursor: auto">正在加载缩略图</div></a> ');
            const imgUrl = await this.getBean("ScreenShotPlugin").getScreenshot(carNum2);
            if (imgUrl) {
                $(".screen-container").html(`<img src="${imgUrl}" alt="" loading="lazy" style="width: 100%;">`);
                $(".screen-container").on("click", (event => {
                    event.stopPropagation();
                    event.preventDefault();
                    showImageViewer(event.currentTarget);
                }));
            }
        }));
    }
    async get123AvVideoInfo(href) {
        const html = await gmHttp.get(href), match = html.match(/v-scope="Movie\({id:\s*(\d+),/), id = match ? match[1] : null, $dom = utils.htmlTo$dom(html);
        return {
            id: id,
            publishDate: $dom.find('span:contains("リリース日:")').next("span").text(),
            title: $dom.find("h1").text().trim(),
            moviePoster: $dom.find("#player").attr("data-poster")
        };
    }
    async getActressInfo(fc2Num) {
        let url = `https://fc2ppvdb.com/articles/${fc2Num.replace("FC2-", "")}`;
        const html = await gmHttp.get(url), $dom = $(html), actressNodeList = $dom.find("div").filter((function() {
            return 0 === $(this).text().trim().indexOf("女優：");
        }));
        if (0 === actressNodeList.length || actressNodeList.length > 1) {
            show.error("解析女优信息失败");
            return;
        }
        const $actress = $(actressNodeList[0]).find("a");
        let actorsHtml = "<strong>主演: </strong>";
        if ($actress.length > 0) {
            let actress = "";
            $actress.each(((index, ele) => {
                let $actor = $(ele), name2 = $actor.text(), actressHref = $actor.attr("href");
                actorsHtml += `<span class="actor-tag"><a href="https://fc2ppvdb.com${actressHref}" target="_blank">${name2}</a></span>`;
                actress += name2 + " ";
            }));
            $("#data-actress").text(actress);
        } else actorsHtml += "<span>暂无演员信息</span>";
        $(".actor-list").html(actorsHtml);
        const sellerNodeList = $dom.find("div").filter((function() {
            return 0 === $(this).text().trim().indexOf("販売者：");
        }));
        if (sellerNodeList.length > 0) {
            const $sellerA = $(sellerNodeList[0]).find("a");
            if ($sellerA.length > 0) {
                const $seller = $($sellerA[0]);
                let name2 = $seller.text(), sellerHref = $seller.attr("href");
                $(".movie-seller").html(`<span><strong>販売者: </strong><a href="https://fc2ppvdb.com${sellerHref}" target="_blank">${name2}</a></span>`);
            }
        }
    }
    async getImgList(fc2Num) {
        let tempCarNum = fc2Num.replace("FC2-", ""), url = `https://adult.contents.fc2.com/article/${fc2Num.replace("FC2-", "")}/`;
        const html = await gmHttp.get(url, null, {
            referer: url
        });
        let imgList = $(html).find(".items_article_SampleImagesArea img").map((function() {
            return $(this).attr("src");
        })).get(), imagesHtml = "";
        Array.isArray(imgList) && imgList.length > 0 ? imagesHtml = imgList.map(((img, index) => `\n                <a href="${img}" data-fancybox="movie-gallery" data-caption="剧照 ${index + 1}">\n                    <img src="${img}" class="movie-image-thumb"  alt=""/>\n                </a>\n            `)).join("") : $(".movie-gallery").html("<h4>剧照: 暂无剧照</h4>");
        $(".image-list").html(imagesHtml);
        this.handleLongImg(tempCarNum);
    }
    async getMovie(id, moviePoster) {
        let url = `${await this.getBaseUrl()}/ajax/v/${id}/videos`, loadObj = loading();
        try {
            let movieList = (await gmHttp.get(url)).result.watch;
            if (movieList.length > 0) {
                movieList.forEach((movieItem => {
                    movieItem.url = movieItem.url + "?poster=" + moviePoster;
                }));
                return movieList;
            }
            return null;
        } catch (e) {
            console.error(e);
        } finally {
            loadObj.close();
        }
    }
    markDataListHtml(movies) {
        let moviesHtml = "";
        movies.forEach((movie => {
            moviesHtml += `\n                <div class="item">\n                    <a href="${movie.href}" class="box" title="${movie.title}">\n                        <div class="cover ">\n                            <img loading="lazy" src="${movie.imgSrc.replace("/s360", "")}" alt="">\n                        </div>\n                        <div class="video-title"><strong>${movie.carNum}</strong> ${movie.title}</div>\n                        <div class="score">\n                        </div>\n                        <div class="meta">\n                        </div>\n                        <div class="tags has-addons">\n                        </div>\n                    </a>\n                </div>\n            `;
        }));
        return moviesHtml;
    }
}

class MagnetHubPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "currentEngine", null);
        __publicField(this, "searchEngines", [ {
            name: "U9A9",
            id: "u9a9",
            url: "https://u9a9.com/?type=2&search={keyword}",
            targetPage: "https://u9a9.com/?type=2&search={keyword}",
            parseHtml: this.parseU3C3
        }, {
            name: "U3C3",
            id: "u3c3",
            url: "https://u3c3.com/?search2=a8lr16lo&search={keyword}",
            targetPage: "https://u3c3.com/?search2=a8lr16lo&search={keyword}",
            parseHtml: this.parseU3C3
        }, {
            name: "Sukebei",
            id: "Sukebei",
            url: "https://sukebei.nyaa.si/?f=0&c=0_0&q={keyword}",
            targetPage: "https://sukebei.nyaa.si/?f=0&c=0_0&q={keyword}",
            parseHtml: this.parseSukebei
        } ]);
    }
    getName() {
        return "MagnetHubPlugin";
    }
    async initCss() {
        return "\n            <style>\n                .magnet-container {\n                    margin: 20px auto;\n                    width: 100%;\n                    font-family: Arial, sans-serif;\n                }\n                .magnet-tabs {\n                    display: flex;\n                    border-bottom: 1px solid #ddd;\n                    margin-bottom: 15px;\n                    justify-content: space-between;\n                }\n                .magnet-tab {\n                    padding: 5px 12px;\n                    cursor: pointer;\n                    border: 1px solid transparent;\n                    border-bottom: none;\n                    margin-right: 5px;\n                    background: #f5f5f5;\n                    border-radius: 5px 5px 0 0;\n                }\n                .magnet-tab.active {\n                    background: #fff;\n                    border-color: #ddd;\n                    border-bottom: 1px solid #fff;\n                    margin-bottom: -1px;\n                    font-weight: bold;\n                }\n                .magnet-tab:hover:not(.active) {\n                    background: #e9e9e9;\n                }\n                \n                .magnet-results {\n                    min-height: 200px;\n                }\n                .magnet-result {\n                    padding: 15px;\n                    border-bottom: 1px solid #eee;\n                    position: relative; \n                }\n                .magnet-result:hover {\n                    background-color: #f9f9f9;\n                }\n                .magnet-title {\n                    font-weight: bold;\n                    margin-bottom: 5px;\n                    white-space: nowrap;\n                    overflow: hidden; \n                    text-overflow: ellipsis;\n                    padding-right: 80px; \n                }\n                .magnet-info {\n                    display: flex;\n                    justify-content: space-between;\n                    font-size: 12px;\n                    color: #666;\n                    margin-bottom: 5px;\n                }\n                .magnet-loading {\n                    text-align: center;\n                    padding: 20px;\n                }\n                .magnet-error {\n                    color: #f44336;\n                    padding: 10px;\n                }\n                \n                .magnet-copy {\n                    position: absolute;\n                    right: 15px;\n                    top: 12px;\n                }\n                .magnet-hub-btn {\n                    background-color: #f0f0f0;\n                    color: #555;\n                    border: 1px solid #ddd;\n                    padding: 3px 8px;\n                    border-radius: 3px;\n                    cursor: pointer;\n                    font-size: 12px;\n                    transition: all 0.2s;\n                    margin-left: 10px;\n                }\n                .magnet-hub-btn:hover {\n                    background-color: #e0e0e0;\n                    border-color: #ccc;\n                }\n                .magnet-hub-btn.copied {\n                    background-color: #4CAF50;\n                    color: white;\n                    border-color: #4CAF50;\n                }\n            </style>\n        ";
    }
    createMagnetHub(keyword) {
        keyword = keyword.replace("FC2-", "");
        const $container = $('<div class="magnet-container"></div>'), $tabs = $('<div class="magnet-tabs"></div>'), key = "jhs_magnetHub_selectedEngine", savedEngineId = localStorage.getItem(key);
        let defaultEngineIndex = 0;
        const $tabBox = $('<div style="display: flex;"></div>');
        this.searchEngines.forEach(((engine, index) => {
            const $tab = $(`<div class="magnet-tab" data-engine="${engine.id}">${engine.name}</div>`);
            if (savedEngineId && engine.id === savedEngineId) {
                $tab.addClass("active");
                this.currentEngine = engine;
                defaultEngineIndex = index;
            } else if (0 === index && !savedEngineId) {
                $tab.addClass("active");
                this.currentEngine = engine;
            }
            $tabBox.append($tab);
        }));
        $tabs.append($tabBox);
        $tabs.append(`<a style="margin-right: 20px;margin-top:3px" id="targetBox" href="${this.currentEngine.targetPage.replace("{keyword}", encodeURIComponent(keyword))}" target="_blank">原网页</a>`);
        $container.append($tabs);
        const $resultsContainer = $('<div class="magnet-results"></div>');
        $container.append($resultsContainer);
        $container.on("click", ".magnet-tab", (e => {
            const engineId = $(e.target).data("engine");
            this.currentEngine = this.searchEngines.find((engine => engine.id === engineId));
            $("#targetBox").attr("href", this.currentEngine.targetPage.replace("{keyword}", encodeURIComponent(keyword)));
            localStorage.setItem(key, engineId);
            $container.find(".magnet-tab").removeClass("active");
            $(e.target).addClass("active");
            this.searchEngine($resultsContainer, this.currentEngine, keyword);
        }));
        this.searchEngine($resultsContainer, this.currentEngine || this.searchEngines[defaultEngineIndex], keyword);
        return $container;
    }
    searchEngine($container, engine, keyword) {
        $container.html(`<div class="magnet-loading">正在从 ${engine.name} 搜索 "${keyword}"...</div>`);
        const cacheKey = `${engine.name}_${keyword}`;
        sessionStorage.getItem(cacheKey);
        const url = engine.url.replace("{keyword}", encodeURIComponent(keyword));
        engine.parseHtml && GM_xmlhttpRequest({
            method: "GET",
            url: url,
            onload: response => {
                try {
                    const results = engine.parseHtml.call(this, response.responseText, keyword);
                    results.length > 0 && sessionStorage.setItem(cacheKey, JSON.stringify(results));
                    this.displayResults($container, results, engine.name);
                } catch (e) {
                    $container.html(`<div class="magnet-error">解析 ${engine.name} 结果失败: ${e.message}</div>`);
                }
            },
            onerror: error => {
                $container.html(`<div class="magnet-error">从 ${engine.name} 获取数据失败: ${error.statusText}</div>`);
            }
        });
        engine.parseJson && engine.parseJson.call(this, $container, engine, keyword, cacheKey);
    }
    displayResults($container, results, engineName) {
        $container.empty();
        if (0 !== results.length) {
            results.forEach((result => {
                const $result = $(`\n                <div class="magnet-result">\n                    <div class="magnet-title"><a href="${result.magnet}">${result.title}</a></div>\n                    <div class="magnet-info">\n                        <span>大小: ${result.size || "未知"}</span>\n                        <span>日期: ${result.date || "未知"}</span>\n                    </div>\n                    <div class="magnet-copy">\n                        <button class="magnet-hub-btn copy-btn" data-magnet="${result.magnet}">复制链接</button>\n                        <button class="magnet-hub-btn down-115" data-magnet="${result.magnet}">115离线下载</button>\n                    </div>\n                </div>\n            `);
                $container.append($result);
            }));
            $container.on("click", ".copy-btn", (function() {
                const $btn = $(this), magnet = $btn.data("magnet");
                navigator.clipboard ? navigator.clipboard.writeText(magnet).then((() => {
                    showCopiedFeedback($btn);
                })).catch((err => {
                    fallbackCopy(magnet, $btn);
                })) : fallbackCopy(magnet, $btn);
            }));
            $container.on("click", ".down-115", (async event => {
                const magnet = $(event.currentTarget).data("magnet");
                let loadObj = loading();
                try {
                    await this.getBean("WangPan115TaskPlugin").handleAddTask(magnet);
                } catch (e) {
                    show.error("发生错误:" + e);
                    console.error(e);
                } finally {
                    loadObj.close();
                }
            }));
        } else $container.append('<div class="magnet-error">没有找到相关结果</div>');
        function showCopiedFeedback($btn) {
            const originalText = $btn.text();
            $btn.addClass("copied").text("已复制");
            setTimeout((() => {
                $btn.removeClass("copied").text(originalText);
            }), 2e3);
        }
        function fallbackCopy(text, $btn) {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.style.position = "fixed";
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand("copy");
                showCopiedFeedback($btn);
            } catch (err) {
                console.error("复制失败:", err);
                alert("复制失败，请手动复制链接");
            }
            document.body.removeChild(textarea);
        }
    }
    parseBTSOW($container, engine, keyword, cacheKey) {
        const _this = this;
        GM_xmlhttpRequest({
            method: "POST",
            url: engine.url,
            headers: {
                "Content-Type": "application/json"
            },
            data: `[{"search":"${keyword}"},50,1]`,
            onload: response => {
                try {
                    const dataList = JSON.parse(response.responseText).data, results = [];
                    for (let i = 0; i < dataList.length; i++) {
                        let item = dataList[i];
                        results.push({
                            title: item.name,
                            magnet: "magnet:?xt=urn:btih:" + item.hash,
                            size: (item.size / 1073741824).toFixed(2) + " GB",
                            date: utils.formatDate(new Date(1e3 * item.lastUpdateTime))
                        });
                    }
                    results.length > 0 && sessionStorage.setItem(cacheKey, JSON.stringify(results));
                    _this.displayResults($container, results, engine.name);
                } catch (e) {
                    $container.html(`<div class="magnet-error">解析 ${engine.name} 结果失败: ${e.message}</div>`);
                }
            },
            onerror: error => {
                $container.html(`<div class="magnet-error">从 ${engine.name} 获取数据失败: ${error.statusText}</div>`);
            }
        });
    }
    parseU3C3(html, keyword) {
        const $dom = utils.htmlTo$dom(html), results = [];
        $dom.find(".torrent-list tbody tr").each(((i, el) => {
            const $el = $(el);
            if ($el.text().includes("置顶")) return;
            const title = $el.find("td:nth-child(2) a").attr("title") || $el.find("td:nth-child(2) a").text().trim();
            if (!title.toLowerCase().includes(keyword.toLowerCase())) return;
            const magnet = $el.find("td:nth-child(3) a[href^='magnet:']").attr("href"), size = $el.find("td:nth-child(4)").text().trim(), date = $el.find("td:nth-child(5)").text().trim();
            magnet && results.push({
                title: title,
                magnet: magnet,
                size: size,
                date: date
            });
        }));
        return results;
    }
    parseSukebei(html, keyword) {
        const $dom = utils.htmlTo$dom(html), results = [];
        $dom.find(".torrent-list tbody tr").each(((i, el) => {
            const $el = $(el);
            if ($el.text().includes("置顶")) return;
            const title = $el.find("td:nth-child(2) a").attr("title") || $el.find("td:nth-child(2) a").text().trim();
            if (!title.toLowerCase().includes(keyword.toLowerCase())) return;
            const magnet = $el.find("td:nth-child(3) a[href^='magnet:']").attr("href"), size = $el.find("td:nth-child(4)").text().trim(), date = $el.find("td:nth-child(5)").text().trim();
            magnet && results.push({
                title: title,
                magnet: magnet,
                size: size,
                date: date
            });
        }));
        return results;
    }
}

class ScreenShotPlugin extends BasePlugin {
    getName() {
        return "ScreenShotPlugin";
    }
    async handle() {
        this.loadScreenShot().then();
    }
    async loadScreenShot() {
        if (!isDetailPage) return;
        if ("yes" !== await storageManager.getSetting("enableLoadScreenShot", "yes")) return;
        let carNum2 = this.getPageInfo().carNum;
        isJavDb && $(".preview-images .tile-item").first().before(' <a class="tile-item screen-container" style="overflow:hidden;max-height: 215px;text-align:center;"><div style="margin-top: 50px;color: #000;cursor: auto">正在加载缩略图</div></a> ');
        isJavBus && $("#sample-waterfall .sample-box:first").after(' <a class="sample-box screen-container" style="overflow:hidden; height: 110px; text-align:center;"><div style="margin-top: 30px;color: #000;cursor: auto">正在加载缩略图</div></a> ');
        try {
            const imgUrl = await this.getScreenshot(carNum2);
            this.addImg("缩略图", imgUrl);
            clog.log("加载缩略图:", imgUrl);
        } catch (e) {
            this.showErrorFallback(carNum2, e);
        }
    }
    async getScreenshot(carNum2) {
        const cacheData = localStorage.getItem("jhs_screenShot") ? JSON.parse(localStorage.getItem("jhs_screenShot")) : {};
        if (cacheData[carNum2]) {
            clog.debug("缓存中存在缩略图:", carNum2, cacheData[carNum2]);
            return cacheData[carNum2];
        }
        let imgUrl;
        try {
            imgUrl = await Promise.any([ this.getJavStoreScreenShot(carNum2) ]);
        } catch (e) {
            clog.error("获取缩略图资源失败:", imgUrl, e);
            throw e;
        }
        if (!imgUrl) {
            this.showErrorFallback(carNum2, null);
            return null;
        }
        const httpsIndex = imgUrl.indexOf("https://");
        -1 !== httpsIndex && (imgUrl = imgUrl.substring(httpsIndex));
        cacheData[carNum2] = imgUrl;
        clog.log("缩略图获取成功:", imgUrl);
        localStorage.setItem("jhs_screenShot", JSON.stringify(cacheData));
        return imgUrl;
    }
    async getJavStoreScreenShot(carNum2) {
        let url = `https://javstore.net/search?q=${carNum2.toLowerCase().replace("fc2-", "")}`;
        clog.log("正在解析缩略图:", url);
        let html = await gmHttp.get(url);
        const $dom = utils.htmlTo$dom(html), tempCarNum = carNum2.toLowerCase().replace(/fc2-(ppv-)?/g, "").replace(/-/g, "");
        let detailPageUrl = null;
        const $itemList = $dom.find("main .grid a");
        for (let i = 0; i < $itemList.length; i++) {
            const href = $($itemList[i]).attr("href") || "";
            if (href.toLowerCase().replace(/fc2-(ppv-)?/g, "").replaceAll("-", "").includes(tempCarNum)) {
                detailPageUrl = new URL(href, "https://javstore.net").href;
                break;
            }
        }
        if (!detailPageUrl) {
            clog.error("JavStore, 查询番号失败:", url);
            return null;
        }
        let detailPageHtml = await gmHttp.get(detailPageUrl);
        const $detailPageDom = utils.htmlTo$dom(detailPageHtml);
        let imgUrl = $detailPageDom.find("a:contains('CLICK HERE')").attr("href") || $detailPageDom.find("img[src*='_s.jpg']").attr("src");
        if (!imgUrl) {
            clog.error("JavStore, 解析预览图失败:", url);
            return null;
        }
        return imgUrl.replace(".th", "");
    }
    addImg(title, imgUrl) {
        if (imgUrl) {
            isJavDb && $(".screen-container").html(`<img src="${imgUrl}" alt="${title}" loading="lazy" style="width: 100%;">`);
            isJavBus && $(".screen-container").html(`<div class="photo-frame"><img src="${imgUrl}" style="height: inherit;width: 100%;" title="${title}" alt="${title}"></div>`);
            $(".screen-container").on("click", (event => {
                event.stopPropagation();
                event.preventDefault();
                showImageViewer(event.currentTarget);
            }));
        }
    }
    showErrorFallback(carNum2, error) {
        var _a2;
        console.error("获取缩略图失败:", null == (_a2 = null == error ? void 0 : error.message) ? void 0 : _a2.substring(0, 100));
        let differentCss = isJavBus ? "margin-top: 30px" : "margin-top: 50px";
        $(".screen-container").html(`<div style="${differentCss}; cursor:auto;color:#000;">获取缩略图失败</div><br/><a href='#' class='retry-link'>点击重试</a> 或 <a class="check-link" href='https://javstore.net/search?q=${carNum2}' target='_blank'>前往确认</a>`).off("click", ".retry-link").off("click", ".check-link").on("click", ".retry-link", (async e => {
            e.stopPropagation();
            e.preventDefault();
            $(".screen-container").html(`<div style="${differentCss};cursor:auto;color:#000;">正在重新加载...</div>`);
            try {
                const imgUrl = await this.getScreenshot(carNum2);
                this.addImg("缩略图", imgUrl);
            } catch (err) {
                this.showErrorFallback(carNum2, err);
            }
        })).on("click", ".check-link", (async e => {
            e.stopPropagation();
            e.preventDefault();
            window.open(`https://javstore.net/search?q=${carNum2}`, "_blank");
        }));
    }
}

const getDownPathList = async () => {
    const res = await gmHttp.get("https://webapi.115.com/offine/downpath");
    return "object" == typeof res ? res.data : null;
}, searchFiles = async (search_value, offset = 0, limit = 30) => {
    const url = `https://webapi.115.com/files/search?search_value=${encodeURIComponent(search_value)}&offset=${offset}&limit=${limit}`;
    return await gmHttp.get(url);
};

class WangPan115TaskPlugin extends BasePlugin {
    getName() {
        return "WangPan115TaskPlugin";
    }
    async handle() {
        $(".buttons button[data-clipboard-text*='magnet:']").each(((i, el) => {
            $(el).parent().append($("<button>").text("115离线下载").addClass("button is-info is-small").click((async event => {
                event.stopPropagation();
                event.preventDefault();
                let loadObj = loading();
                try {
                    await this.handleAddTask($(el).attr("data-clipboard-text"));
                } catch (e) {
                    show.error("发生错误:" + e);
                    console.error(e);
                } finally {
                    loadObj.close();
                }
            })));
        }));
        isJavBus && isDetailPage && utils.loopDetector((() => $("#magnet-table td a").length > 0), (() => {
            this.bus115Down();
        }));
    }
    async bus115Down() {
        $("#magnet-table tr").each(((i, row) => {
            const magnetLink = $(row).find("td:nth-child(1) a").attr("href");
            if (magnetLink && magnetLink.includes("magnet:")) {
                const actionCell = $("<td>").addClass("action-cell");
                $("<button>").text("115离线下载").addClass("button is-info is-small").click((async event => {
                    event.stopPropagation();
                    event.preventDefault();
                    let loadObj = loading();
                    try {
                        await this.handleAddTask(magnetLink);
                    } catch (e) {
                        show.error("发生错误:" + e);
                        console.error(e);
                    } finally {
                        loadObj.close();
                    }
                })).appendTo(actionCell);
                $(row).append(actionCell);
            }
        }));
        $("#magnet-table tbody").length > 0 && $("#magnet-table tbody tr").append($("<td>").text("操作"));
    }
    async getSavePathId(nyName) {
        let savePath115 = await storageManager.getSetting("savePath115", "云下载");
        nyName && (savePath115 = savePath115.replaceAll("{ny}", nyName));
        savePath115 = savePath115.replaceAll("{date}", utils.formatDate(new Date));
    }
    async handleAddTask(magnetLink, savePath) {
        const singInfo = await (async () => {
            const res = await gmHttp.get("https://115.com/?ct=offline&ac=space&_=" + (new Date).getTime());
            return "object" == typeof res ? res : null;
        })();
        if (!singInfo) {
            show.error("未登录115网盘", {
                close: !0,
                duration: -1,
                callback: async () => {
                    window.open("https://115.com");
                }
            });
            return;
        }
        const sign = singInfo.sign, time = singInfo.time, userId = this.getUserId(), result = await (async (magnet, uid, sign, time, wp_path_id = "") => {
            const data = {
                url: encodeURIComponent(magnet),
                wp_path_id: wp_path_id,
                uid: uid,
                sign: sign,
                time: time
            };
            return await gmHttp.postForm("https://115.com/web/lixian/?ct=lixian&ac=add_task_url", data);
        })(magnetLink, userId, sign, time);
        console.log("离线下载返回值:", result);
        let infoHash = result.info_hash, fileId = await this.getFileId(userId, sign, time, infoHash), openUrl = "https://115.com/?tab=offline&mode=wangpan";
        fileId && (openUrl = `https://115.com/?cid=${fileId}&offset=0&mode=wangpan`);
        let title = "添加成功, 是否前往查看?";
        !1 === result.state && (title = result.error_msg + " 是否前往查看?");
        utils.q(null, title, (async () => {
            let fileId2 = await this.getFileId(userId, sign, time, infoHash);
            fileId2 && (openUrl = `https://115.com/?cid=${fileId2}&offset=0&mode=wangpan`);
            window.open(openUrl);
        }));
    }
    async getUserId() {
        let downPathList = await getDownPathList();
        if (downPathList && downPathList.length > 0) return downPathList[0].id;
        {
            show.info("没有默认离线目录, 正在创建中...");
            const dirId = (await (async (dirName, pid = 0) => {
                const data = {
                    pid: pid,
                    cname: dirName
                };
                return await gmHttp.postFileFormData("https://webapi.115.com/files/add", data);
            })("云下载")).file_id;
            await (async dirId => {
                const data = {
                    file_id: dirId
                };
                return await gmHttp.postFileFormData("https://webapi.115.com/offine/downpath", data);
            })(dirId);
            show.info("创建完成, 开始执行离线下载");
            downPathList = await getDownPathList();
            if (downPathList && downPathList.length > 0) return downPathList[0].id;
            throw new Error("获取115用户Id失败");
        }
    }
    async getFileId(userId, sign, time, infoHash) {
        const taskList = await (async (uid, sign, time) => {
            const data = {
                page: 1,
                uid: uid,
                sign: sign,
                time: time
            };
            return (await gmHttp.postForm("https://115.com/web/lixian/?ct=lixian&ac=task_lists", data)).tasks;
        })(userId, sign, time);
        console.log("云离线列表:", taskList);
        let fileId = null;
        for (let i = 0; i < taskList.length; i++) {
            let task = taskList[i];
            if (task.info_hash === infoHash) {
                fileId = task.file_id;
                break;
            }
        }
        return fileId;
    }
}

const _WangPan115MatchPlugin = class _WangPan115MatchPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "loginStatus", _WangPan115MatchPlugin.LoginStatus.UNCHECKED);
    }
    getName() {
        return "WangPan115MatchPlugin";
    }
    async initCss() {
        return "\n            <style>\n                [class^='jhs-match-'] {\n                    padding: 1px 2px;\n                    margin-left: 0;\n                    margin-right: 5px;\n                }\n                \n                .jhs-match-detail {\n                    display: inline-block;\n                    width: 50%;\n                    z-index: 1000;\n                    background: #fff;\n                    border: 1px solid #ddd;\n                    border-radius: 4px;\n                    padding: 10px;\n                    overflow-y: auto;\n                }\n                .jhs-match-detail.isListPage{\n                    position: absolute;\n                    box-shadow: 0 2px 10px rgba(0,0,0,0.2);\n                }\n                .jhs-match-detail table {\n                    width: 100%;\n                    border-collapse: collapse;\n                }\n                .jhs-match-detail th, .jhs-match-detail td {\n                    padding: 4px 8px;\n                    border: 1px solid #eee;\n                    text-align: left;\n                }\n                .jhs-match-detail th {\n                    background-color: #f5f5f5;\n                }\n                .jhs-match-detail tr:hover {\n                    background-color: #f9f9f9;\n                }\n            </style>\n        ";
    }
    async handle() {
        $(document).on("click", ".jhs-match-no-login-btn", (async event => {
            event.preventDefault();
            event.stopPropagation();
            await this.handleLoginRedirect();
        }));
        $(document).on("click", ".jhs-match-btn", (event => {
            event.preventDefault();
            event.stopImmediatePropagation();
            this.showMatchDetail(event.currentTarget);
        }));
        $(document).on("click", ".jhs-match-error-btn", (async event => {
            event.preventDefault();
            event.stopPropagation();
            await this.retryMatch(event.currentTarget);
        }));
        await this.matchDetailPage();
        $(document).on("click", ".jhs-match-detail-error-btn", (async event => {
            event.preventDefault();
            event.stopPropagation();
            $(event.currentTarget).replaceWith("<a class='jhs-match-btn' title=\"匹配中...\">匹配中...</a>");
            try {
                const carNum2 = this.getPageInfo().carNum, matchList = await this.searchFiles(carNum2);
                $(".jhs-115-match-detail").remove();
                await this.matchDetailPage(matchList);
            } catch (error) {
                console.error(`重新匹配失败 [${carNum}]:`, error);
                this.showMatchError($box, carNum, error);
            }
        }));
    }
    async matchDetailPage(matchList) {
        if (!isDetailPage) return;
        if (await storageManager.getSetting("enable115Match", NO) === NO) return;
        const $detail = $('\n            <div class="jhs-match-detail jhs-115-match-detail" id="115-match-table">\n                <table>\n                    <thead>\n                        <tr style="text-align: center">\n                            <th colspan="4">115匹配</th>\n                        </tr>\n                        <tr>\n                            <th>名称</th>\n                            <th>大小</th>\n                            <th>时间</th>\n                            <th>播放</th>\n                        </tr>\n                    </thead>\n                    <tbody>\n                    </tbody>\n                </table>\n            </div>\n        '), $tbody = $detail.find("tbody");
        try {
            const carNum2 = this.getPageInfo().carNum;
            matchList || (matchList = await this.searchFiles(carNum2));
            await this.checkLoginStatus();
            if (this.loginStatus === _WangPan115MatchPlugin.LoginStatus.LOGGED_OUT) $tbody.append(`<tr><td colspan="4">\n                     <a class='jhs-match-no-login-btn a-info'\n                        data-keyword="${carNum2}"\n                        title="未登录115网盘">未登录</a>\n                 </td></tr>`); else if (matchList.length > 0) {
                const rowsHtml = matchList.map((match => `\n                <tr>\n                    <td>${match.name}</td>\n                    <td>${this.formatSize(match.size)}</td>\n                    <td>${match.createTime}</td>\n                    <td>\n                        <a href="https://115vod.com/?pickcode=${match.videoId}&share_id=0"\n                           target="_blank"\n                           class="a-success"\n                           title="播放">播放</a>\n                    </td>\n                </tr>\n            `)).join("");
                $tbody.append(rowsHtml);
            } else $tbody.append(`<tr><td colspan="4">\n                     <a class='jhs-match-detail-error-btn a-info'\n                        data-keyword="${carNum2}"\n                        title="未匹配,点击重试">未匹配</a>\n                 </td></tr>`);
        } catch (error) {
            $tbody.append(`<tr><td colspan="4">\n                 <a class="a-danger jhs-match-detail-error-btn" title="${error.message || "加载失败"}">加载失败，请重试</a>\n             </td></tr>`);
            console.error("加载文件列表时发生错误:", error);
        }
        if (isJavDb) if ($("#all-match-box").length) $("#all-match-box").append($detail); else {
            $("#tabs-container").before("<div style='display: flex' id='all-match-box'></div>");
            $("#all-match-box").append($detail);
        } else $("#mag-submit-show").before($detail);
    }
    async matchMovieList(movieListElement) {
        if (await storageManager.getSetting("enable115Match", NO) !== NO) {
            await this.checkLoginStatus();
            await this.processMovieElements(movieListElement);
        } else $(".video-title [class^='jhs-match-']").remove();
    }
    showMatchDetail(buttonElement) {
        const $el = $(buttonElement), matchData = $el.attr("data-match");
        $(".jhs-match-detail").remove();
        const matches = this.parseMatchData(matchData);
        if (0 === matches.length) return;
        if (1 === matches.length) {
            const pickcode = matches[0].videoId;
            window.open(`https://115vod.com/?pickcode=${pickcode}&share_id=0`, "_blank");
            return;
        }
        const $detail = this.createMatchDetailElement(matches);
        this.positionDetailElement($detail, $el);
        this.addOutsideClickHandler($detail);
        $detail.on("click", (e => {
            e.stopPropagation();
        }));
    }
    parseMatchData(matchData) {
        try {
            return JSON.parse(matchData) || [];
        } catch (e) {
            console.error("解析匹配数据失败:", e);
            return [];
        }
    }
    createMatchDetailElement(matches) {
        const $detail = $(`\n            <div class="jhs-match-detail isListPage">\n                <table>\n                    <thead>\n                        <tr>\n                            <th>名称</th>\n                            <th>大小</th>\n                            <th>时间</th>\n                            <th>播放</th>\n                        </tr>\n                    </thead>\n                    <tbody>\n                        ${matches.map((match => `\n                            <tr>\n                                <td>${match.name}</td>\n                                <td>${this.formatSize(match.size)}</td>\n                                <td>${match.createTime}</td>\n                                <td>\n                                    <a href="https://115vod.com/?pickcode=${match.videoId}&share_id=0" \n                                       target="_blank" \n                                       class="a-success"\n                                       title="播放">播放</a>\n                                </td>\n                            </tr>\n                        `)).join("")}\n                    </tbody>\n                </table>\n            </div>\n        `);
        $("body").append($detail);
        return $detail;
    }
    positionDetailElement($detail, $trigger) {
        const offset = $trigger.offset();
        $detail.css({
            top: offset.top - $detail.outerHeight() + 20,
            left: offset.left
        });
    }
    addOutsideClickHandler($detail) {
        setTimeout((() => {
            $(document).on("click.jhs-match-detail", (e => {
                if (!$detail.is(e.target) && 0 === $detail.has(e.target).length) {
                    $detail.remove();
                    $(document).off("click.jhs-match-detail");
                }
            }));
        }), 100);
    }
    async retryMatch(buttonElement) {
        const $el = $(buttonElement), $box2 = $el.closest(".movie-box, .item"), carNum2 = $el.attr("data-keyword");
        $el.replaceWith("<a class='jhs-match-btn' title=\"匹配中...\">匹配中...</a>");
        try {
            const matchList = await this.searchFiles(carNum2);
            this.updateMatchStatus($box2, carNum2, matchList);
        } catch (error) {
            console.error(`重新匹配失败 [${carNum2}]:`, error);
            this.showMatchError($box2, carNum2, error);
        }
    }
    updateMatchStatus($box2, carNum2, matchList) {
        matchList.length > 0 ? $box2.find(".jhs-match-btn").replaceWith(`<a class='jhs-match-btn a-success' \n                   data-keyword="${carNum2}"\n                   data-match='${JSON.stringify(matchList)}'\n                   title="点击查看匹配详情">匹配${matchList.length}个</a>`) : $box2.find(".jhs-match-btn").replaceWith(`<a class='jhs-match-error-btn a-info' data-keyword="${carNum2}" \n                  title="点击重新尝试匹配">未匹配</a>`);
    }
    async handleLoginRedirect() {
        window.open("https://115.com");
    }
    async searchFiles(carNum2) {
        var _a2;
        let searchKeyword = carNum2.toLowerCase().replace("fc2-", "");
        return (null == (_a2 = (await searchFiles(searchKeyword)).data) ? void 0 : _a2.map((data => ({
            folderId: data.fid,
            videoId: data.pc,
            name: data.n,
            createTime: utils.formatDate(new Date(1e3 * data.te)),
            size: data.s,
            isVideo: [ ".mp4", ".avi", ".mov", ".mkv", ".flv", ".wmv" ].some((ext => {
                var _a3;
                return null == (_a3 = data.n) ? void 0 : _a3.toLowerCase().endsWith(ext);
            }))
        }))).filter((x => x.folderId && x.isVideo && x.name.toLowerCase().includes(searchKeyword)))) || [];
    }
    showMatchError($box2, carNum2, error) {
        $box2.find(".jhs-match-btn").replaceWith(`<a class='jhs-match-error-btn' data-keyword="${carNum2}" \n              title="匹配失败，点击重试">匹配失败</a>`);
        show.error(`${carNum2} 匹配失败: ${error.message || "网络错误"}`);
    }
    async checkLoginStatus() {
        var _a2;
        if (this.loginStatus === _WangPan115MatchPlugin.LoginStatus.UNCHECKED) try {
            const testResult = await searchFiles("test");
            this.loginStatus = (null == (_a2 = testResult.error) ? void 0 : _a2.includes("登录")) ? _WangPan115MatchPlugin.LoginStatus.LOGGED_OUT : _WangPan115MatchPlugin.LoginStatus.LOGGED_IN;
        } catch {
            this.loginStatus = _WangPan115MatchPlugin.LoginStatus.LOGGED_OUT;
        }
    }
    async processMovieElements(movieListElement) {
        const promises = Array.from(movieListElement).filter((ele => !utils.isHidden(ele))).filter((ele => !(isJavBus && $(ele).find(".avatar-box").length > 0))).map((ele => this.processSingleMovieElement(ele)));
        await Promise.all(promises);
    }
    async processSingleMovieElement(element) {
        const $box2 = $(element), {carNum: carNum2} = this.getBoxCarInfo($box2);
        if (!($box2.find("[class^='jhs-match-']").length > 0)) if (this.loginStatus !== _WangPan115MatchPlugin.LoginStatus.LOGGED_OUT) try {
            const matchList = await this.searchFiles(carNum2);
            this.addTag($box2, carNum2, matchList);
        } catch (error) {
            console.error(`搜索失败 [${carNum2}]:`, error);
            this.addTag($box2, carNum2, []);
        } else this.addTag($box2, carNum2, []);
    }
    addTag($box2, carNum2, matchList) {
        if (!($box2.find("[class^='jhs-match-']").length > 0)) if (this.loginStatus === _WangPan115MatchPlugin.LoginStatus.LOGGED_OUT) $box2.find(".video-title").prepend(`<a class='jhs-match-no-login-btn a-info' \n                   data-keyword="${carNum2}" \n                   title="未登录115网盘">未登录</a>`); else if (matchList.length > 0) {
            const title = 1 === matchList.length ? "点击直接播放" : `点击查看${matchList.length}个匹配结果`;
            $box2.find(".video-title").prepend(`<a class='jhs-match-btn a-success' \n                       data-keyword="${carNum2}"\n                       data-match='${JSON.stringify(matchList)}'\n                       title="${title}">匹配${matchList.length}个</a>`);
        } else $box2.find(".video-title").prepend(`<a class='jhs-match-error-btn a-info' \n                   data-keyword="${carNum2}" \n                   title="未匹配,点击重试">未匹配</a>`);
    }
    formatSize(bytes) {
        if (!bytes) return "-";
        const units = [ "B", "KB", "MB", "GB", "TB" ];
        let size = parseFloat(bytes), unit = 0;
        for (;size >= 1024 && unit < units.length - 1; ) {
            size /= 1024;
            unit++;
        }
        return `${size.toFixed(2)} ${units[unit]}`;
    }
};

__publicField(_WangPan115MatchPlugin, "LoginStatus", {
    UNCHECKED: -1,
    LOGGED_OUT: 0,
    LOGGED_IN: 1
});

let WangPan115MatchPlugin = _WangPan115MatchPlugin;

class FavoriteActressesPlugin extends BasePlugin {
    getName() {
        return "FavoriteActressesPlugin";
    }
    async handle() {
        this.bindEvent();
        await this.highlightActress();
        this.replaceActressAvatar();
    }
    async highlightActress() {
        if (!isDetailPage) return;
        if (await storageManager.getSetting("enableFavoriteActresses", YES) !== YES) return;
        const favoriteActressesInfoList = await storageManager.getFavoriteActressList();
        if (!favoriteActressesInfoList || 0 === favoriteActressesInfoList.length) return;
        const favoriteStarIdSet = new Set;
        favoriteActressesInfoList.forEach((actress => {
            actress.starId && favoriteStarIdSet.add(String(actress.starId).trim());
        }));
        0 !== favoriteStarIdSet.size && $(".actor-female").each(((index, element) => {
            const $element = $(element), href = $element.attr("href");
            let elementStarId = null;
            if (href) {
                const parts = (href.endsWith("/") ? href.slice(0, -1) : href).split("/"), lastPart = parts[parts.length - 1];
                lastPart && (elementStarId = lastPart.trim());
            }
            let isFavorite = !1;
            elementStarId && (isFavorite = favoriteStarIdSet.has(elementStarId));
            if (isFavorite) {
                $element.addClass("highlighted");
                $element.attr("title", "高亮已收藏演员, 可在设置-基础配置中关闭");
            }
        }));
    }
    async removeActorFromStorage(actorId) {
        await storageManager.removeFavoriteActress(actorId) && clog.log("移除演员成功");
    }
    bindEvent() {
        const listIdRegex = /\/actors\/(\w+)\/(collect|uncollect)/;
        $(document).on("confirm:complete", 'a[href*="/actors/"][href*="/uncollect"]', (async event => {
            const [userConfirmed] = event.detail;
            if (!userConfirmed) return;
            const match = $(event.currentTarget).attr("href").match(listIdRegex), actorId = match ? match[1] : null;
            actorId && await this.removeActorFromStorage(actorId);
        }));
        $("#button-collect-actor").click((async event => {
            const match = $("#button-collect-actor").attr("href").match(listIdRegex), actorId = match ? match[1] : null;
            let nameList = [], $actor = $(".actor-section-name");
            $actor.length && $actor.text().trim().split(",").forEach((name2 => {
                nameList.push(name2.trim());
            }));
            let $sectionMeta = $(".section-meta:not(:contains('影片'))");
            $sectionMeta.length && $sectionMeta.text().trim().split(",").forEach((name2 => {
                nameList.push(name2.trim());
            }));
            if (!nameList) {
                clog.error("获取演员名称失败");
                return;
            }
            const actorName = nameList[0];
            if (!actorId) {
                clog.error("无法获取演员ID进行收藏操作。");
                return;
            }
            const avatar = ($(".avatar").first().css("background-image") || "").replace(/^url\(["']?|["']?\)$/g, ""), actressInfo = {
                starId: actorId,
                name: actorName,
                allName: nameList,
                avatar: avatar
            };
            1 === await storageManager.addFavoriteActressList([ actressInfo ]) ? clog.log(`收藏演员成功: ${actorName} (ID: ${actorId})`) : clog.log(`收藏演员失败: ${actorName} (ID: ${actorId})`);
        }));
        $("#button-uncollect-actor").click((async event => {
            const match = $("#button-uncollect-actor").attr("href").match(listIdRegex), actorId = match ? match[1] : null;
            actorId ? await this.removeActorFromStorage(actorId) : clog.error("无法获取演员ID进行取消收藏操作。");
        }));
    }
    async replaceActressAvatar() {
        const actressId = this.getActressId();
        if (!actressId) return;
        const actress = (await storageManager.getFavoriteActressList()).find((item => item.starId === actressId));
        if (actress && actress.avatar) {
            const newAvatarUrl = `url('${actress.avatar}')`;
            let $avatarElement = $(".avatar").first();
            if (0 === $avatarElement.length) {
                const newAvatarHtml = '<div class="column actor-avatar"> <div class="image"> <span class="avatar"></span> </div> </div>';
                $(".section-columns").prepend(newAvatarHtml);
                $avatarElement = $(".avatar").first();
            }
            if (0 === $avatarElement.length) return;
            if ($avatarElement.css("background-image").trim().toLowerCase() !== newAvatarUrl.trim().toLowerCase()) {
                $avatarElement.css("background-image", newAvatarUrl);
                $avatarElement.css("background-size", "cover");
                $avatarElement.css("background-position", "top center");
                $avatarElement.css("background-repeat", "no-repeat");
            }
        }
    }
}

class BusImgPlugin extends BasePlugin {
    getName() {
        return "BusImgPlugin";
    }
    handle() {}
    async getVisibleImageItems(itemSelector, imgSelector) {
        let itemList = [];
        const allItems = document.querySelectorAll(itemSelector);
        for (const item of allItems) {
            if (!utils.isHidden(item)) {
                const imgElement = item.querySelector(imgSelector);
                if (!(imgElement instanceof HTMLImageElement)) continue;
                imgElement.style.removeProperty("height");
                let imageHeight = imgElement.offsetHeight;
                imageHeight > 0 && itemList.push({
                    element: item,
                    imgElement: imgElement,
                    height: imageHeight
                });
            }
        }
        return itemList;
    }
    async logImageHeightsByRow() {
        if (await storageManager.getSetting("enableVerticalModel", NO) === YES) return;
        const itemSelector = this.getSelector().itemSelector, containerColumns = await storageManager.getSetting("containerColumns", 5), itemList = await this.getVisibleImageItems(itemSelector, "img");
        if (0 === itemList.length) return;
        const groupedItems = [];
        for (let i = 0; i < itemList.length; i++) {
            const rowIndex = Math.floor(i / containerColumns);
            groupedItems[rowIndex] || (groupedItems[rowIndex] = []);
            groupedItems[rowIndex].push(itemList[i]);
        }
        groupedItems.forEach(((row, rowIndex) => {
            const originalHeights = row.map((item => item.height));
            if (originalHeights.length < 2) return;
            const minHeight = Math.min(...originalHeights), maxHeight = Math.max(...originalHeights);
            let targetHeight = 0;
            if (maxHeight - minHeight > 50) {
                targetHeight = minHeight;
                row.forEach((item => {
                    if (item.height !== targetHeight) {
                        const heightValue = `${targetHeight}px`;
                        item.imgElement.style.setProperty("height", heightValue, "important");
                    }
                }));
            }
        }));
    }
}

class TranslatePlugin extends BasePlugin {
    getName() {
        return "TranslatePlugin";
    }
    async initCss() {
        return "\n            <style> \n                .translated-title {\n                    margin-top: 8px; \n                    padding: 12px; \n                    border-radius: 5px; \n                    border-left: 4px solid rgb(76, 175, 80);\n                    background: linear-gradient(135deg, rgb(255, 255, 255) 0%, rgb(245, 245, 245) 100%); \n                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);\n                    font-size: 20px;\n                }\n            </style>\n        ";
    }
    handle() {
        isDetailPage && this.translate();
    }
    async translate(carNum2, showCarNum = !0) {
        if (await storageManager.getSetting("translateTitle", YES) !== YES) return;
        isJavBus && (showCarNum = !1);
        let $titleElement = $(".origin-title");
        $titleElement.length || ($titleElement = $(".current-title"));
        $titleElement.length || ($titleElement = $("h3"));
        if (!$titleElement.length) return;
        const originalText = $titleElement.text().trim();
        if (!originalText) {
            show.error("获取标题失败, 无法进行翻译");
            return;
        }
        $titleElement.after('<div class="translated-title">翻译中...</div>');
        const $loadingElement = $titleElement.next(".translated-title");
        carNum2 || (carNum2 = this.getPageInfo().carNum);
        const cache = localStorage.getItem("jhs_translate") ? JSON.parse(localStorage.getItem("jhs_translate")) : {};
        cache[carNum2] ? $loadingElement.html(showCarNum ? carNum2 + "&nbsp;&nbsp;&nbsp;" + cache[carNum2] : cache[carNum2]) : translateText(originalText, "ja", "zh-CN").then((translatedText => {
            $loadingElement.html(showCarNum ? carNum2 + "&nbsp;&nbsp;&nbsp;" + translatedText : translatedText);
        })).catch((error => {
            console.error("翻译失败:", error);
            $loadingElement.replaceWith(`<div class="translated-title" style="color: red;">翻译失败: ${error.message}</div>`);
        }));
    }
}

class TaskPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "singleTaskKey", "checkNewActressActorFilterCar");
        __publicField(this, "taskConfig", null);
        __publicField(this, "storageQueue", new AsyncQueue);
        __publicField(this, "lastCheckFavoriteActressTimeKey", "jhs_time_checkFavoriteActress");
        __publicField(this, "lastCheckBlacklistTimeKey", "jhs_time_checkBlacklist");
        __publicField(this, "lastCheckNewVideoTimeKey", "jhs_time_checkNewVideo");
    }
    getName() {
        return "TaskPlugin";
    }
    async limitConcurrency(taskParamList, checkConcurrencyCount, checkRequestSleep, taskFn) {
        this.showIsRun();
        const activePromises = [], totalItems = taskParamList.length;
        let processedCount = 0;
        for (const taskParam of taskParamList) {
            const p = taskFn(taskParam).finally((() => {
                activePromises.splice(activePromises.indexOf(p), 1);
            }));
            activePromises.push(p);
            processedCount++;
            if (activePromises.length >= checkConcurrencyCount) {
                const remainingToStart = totalItems - processedCount;
                clog.debug(`剩余任务数: <span style="color: #f40">${remainingToStart}</span>`);
                await Promise.race(activePromises);
                await utils.sleep(checkRequestSleep);
            }
        }
        await Promise.all(activePromises);
    }
    isUnnecessaryCheck(lastCheckTimeStr, checkIntervalTime) {
        if (!checkIntervalTime) throw new Error("未传入checkIntervalTime");
        checkIntervalTime = parseInt(checkIntervalTime);
        return utils.getHourDifference(new Date(lastCheckTimeStr), new Date) < checkIntervalTime;
    }
    handle() {
        this.doTask().then();
    }
    showIsRun() {
        show.info("正在执行检测任务中, 请勿关闭当前窗口", {
            duration: 3e3
        });
    }
    async doTask() {
        if (isListPage) {
            await this.loadConfig();
            this.javDbUrl = await this.getBean("OtherSitePlugin").getJavDbUrl();
            return navigator.locks.request(this.singleTaskKey, {
                ifAvailable: !0
            }, (async lock => {
                if (lock) {
                    if (isListPage) {
                        this.taskConfig.enableCheckBlacklist === YES ? await this.checkBlacklist() : clog.warn("自动检测屏蔽黑名单-禁用");
                        if (!isJavBus) {
                            if (this.taskConfig.enableCheckFavoriteActress === YES) {
                                const lastCheckFavoriteActressTimeStr = localStorage.getItem(this.lastCheckFavoriteActressTimeKey), checkFavoriteActress_IntervalTime = this.taskConfig.checkFavoriteActress_IntervalTime, isUnCheck = lastCheckFavoriteActressTimeStr && this.isUnnecessaryCheck(lastCheckFavoriteActressTimeStr, checkFavoriteActress_IntervalTime), isLogin = $('a[href*="/users/profile"]').length > 0;
                                isUnCheck && clog.debug(`检测同步演员, 上次检测时间: ${lastCheckFavoriteActressTimeStr} 检测间隔时间: ${checkFavoriteActress_IntervalTime}小时 未到时间`);
                                !isUnCheck && isLogin && await this.checkFavoriteActress();
                            } else clog.warn("自动同步已收藏的演员-禁用");
                            this.taskConfig.enableCheckNewVideo === YES ? await this.checkNewVideo() : clog.warn("自动检测已收藏演员的最新作品-禁用");
                        }
                    }
                } else clog.debug("争夺任务锁失败, 跳过执行");
            })).catch((error => {
                console.error("锁任务出现错误:", error);
                clog.error("锁任务出现错误:", error);
            })).finally((() => {
                setTimeout((() => {
                    this.doTask();
                }), 3e5);
            }));
        }
    }
    async loadConfig() {
        const settingObj = await storageManager.getSetting();
        this.taskConfig = {
            checkConcurrencyCount: settingObj.checkConcurrencyCount ? Number(settingObj.checkConcurrencyCount) : 2,
            checkRequestSleep: settingObj.checkRequestSleep ? Number(settingObj.checkRequestSleep) : 100,
            enableCheckBlacklist: settingObj.enableCheckBlacklist || YES,
            checkBlacklist_intervalTime: settingObj.checkBlacklist_intervalTime ? Number(settingObj.checkBlacklist_intervalTime) : 12,
            checkBlacklist_ruleTime: settingObj.checkBlacklist_ruleTime ? Number(settingObj.checkBlacklist_ruleTime) : 8760,
            enableCheckFavoriteActress: settingObj.enableCheckFavoriteActress || YES,
            checkFavoriteActress_IntervalTime: settingObj.checkFavoriteActress_IntervalTime ? Number(settingObj.checkFavoriteActress_IntervalTime) : 24,
            enableCheckNewVideo: settingObj.enableCheckNewVideo || YES,
            checkNewVideo_intervalTime: settingObj.checkNewVideo_intervalTime ? Number(settingObj.checkNewVideo_intervalTime) : 12,
            checkNewVideo_ruleTime: settingObj.checkNewVideo_ruleTime ? Number(settingObj.checkNewVideo_ruleTime) : 8760
        };
    }
    async checkBlacklist(isManual) {
        let blacklist = await storageManager.getBlacklist();
        if (0 === blacklist.length) return;
        blacklist = blacklist.sort(((a, b) => a.createTime < b.createTime ? 1 : a.createTime > b.createTime ? -1 : 0));
        const checkConcurrencyCount = this.taskConfig.checkConcurrencyCount, checkRequestSleep = this.taskConfig.checkRequestSleep, checkBlacklist_intervalTime = this.taskConfig.checkBlacklist_intervalTime, checkBlacklist_ruleTime = this.taskConfig.checkBlacklist_ruleTime, lastCheckBlacklistTimeStr = localStorage.getItem(this.lastCheckBlacklistTimeKey);
        if (!isManual && lastCheckBlacklistTimeStr && this.isUnnecessaryCheck(lastCheckBlacklistTimeStr, checkBlacklist_intervalTime)) {
            clog.debug(`检测黑名单, 上次检测时间: ${lastCheckBlacklistTimeStr} 检测间隔时间: ${checkBlacklist_intervalTime}小时 未到时间`);
            return;
        }
        const taskParamList = [], msgList = [];
        for (const blacklistItem of blacklist) {
            let name2 = blacklistItem.name, checkTime = blacklistItem.checkTime, lastPublishTime = blacklistItem.lastPublishTime, url = blacklistItem.url;
            if (new URL(window.location.href).hostname === new URL(url).hostname) {
                if (isManual || !checkTime || !this.isUnnecessaryCheck(checkTime, checkBlacklist_intervalTime)) if (!lastPublishTime || 0 === checkBlacklist_ruleTime || this.isUnnecessaryCheck(lastPublishTime, checkBlacklist_ruleTime)) taskParamList.push(blacklistItem); else {
                    let msg = `检测黑名单: ${name2} ${lastPublishTime} 停更超过${checkBlacklist_ruleTime / 24 / 365}年,跳过检测`;
                    msgList.push(msg);
                    $("#checkBlacklistMsg").text(msg);
                }
            } else clog.log("黑名单地址非同域名,跳过", url);
        }
        if (0 === taskParamList.length) return;
        msgList.forEach((msg => {
            clog.log(msg);
        }));
        clog.log(`<span style='color: #f40'>检测屏蔽黑名单, 总任务数: ${taskParamList.length}, 并发限制:${checkConcurrencyCount}, 请求间隔时间:${checkRequestSleep}ms</span>`);
        const blacklistPlugin = this.getBean("BlacklistPlugin");
        await this.limitConcurrency(taskParamList, checkConcurrencyCount, checkRequestSleep, (async task => {
            let {starId: starId, name: name2, url: url} = task;
            try {
                clog.log("正在检屏黑名单演员:", name2, url);
                $("#checkBlacklistMsg").text(`正在检屏黑名单演员: ${name2} ${url}`);
                const html = await gmHttp.get(url), $dom = utils.htmlTo$dom(html);
                this.storageQueue.addTask((async () => {
                    let {lastPublishTime: lastPublishTime} = await blacklistPlugin.parseAndSaveFilterInfo($dom, name2, starId);
                    await storageManager.updateBlacklistItem({
                        starId: starId,
                        name: name2,
                        checkTime: utils.getNowStr(),
                        lastPublishTime: lastPublishTime
                    });
                }));
            } catch (e) {
                $("#checkBlacklistMsg").text(`检测屏蔽演员信息, 发生错误: ${url}`);
                clog.error("检测屏蔽演员信息, 发生错误:", url, e);
                show.error("检测屏蔽演员信息, 发生错误:" + e, "bottom", "right");
            }
        }));
        await this.storageQueue.waitAllFinished();
        const updateLastCheckBlacklistTimeStr = utils.getNowStr();
        localStorage.setItem(this.lastCheckBlacklistTimeKey, updateLastCheckBlacklistTimeStr);
        clog.log('<span style="color: #f40">-------- END 检测屏蔽黑名单 END --------</span>');
        $("#checkBlacklistMsg").text("检测屏蔽黑名单, 结束");
        this.getBean("BlacklistPlugin").resetBtnTip().then();
    }
    async checkFavoriteActress() {
        const checkUrl = `${this.javDbUrl}/users/collection_actors`, actorInfoList = [];
        await this.scrapeActorInfo(checkUrl, actorInfoList);
        clog.log("所有演员信息已收集, 总计数量:", actorInfoList.length);
        $("#checkNewVideoMsg").text("同步完成");
        if (actorInfoList.length > 0) {
            await storageManager.addFavoriteActressList(actorInfoList);
            this.getBean("NewVideoPlugin").resetBtnTip().then();
        }
        localStorage.setItem(this.lastCheckFavoriteActressTimeKey, utils.getNowStr());
    }
    async scrapeActorInfo(currentUrl, actorInfoList) {
        clog.log(`正在抓取页面: ${currentUrl}`);
        $("#checkNewVideoMsg").text(`正在解析已收藏的演员: ${currentUrl}`);
        try {
            const html = await gmHttp.get(currentUrl), $dom = utils.htmlTo$dom(html);
            $dom.find("#actors .actor-box a").each(((i, element) => {
                const $a = $(element), title = $a.attr("title"), href = $a.attr("href");
                if (title && href) {
                    const allName = title.split(",").map((name3 => name3.trim())).filter((name3 => name3.length > 0)), name2 = allName[0] || "", segments = new URL(href, this.javDbUrl).pathname.split("/").filter((s => s.length > 0));
                    let starId = "";
                    segments.length > 0 && (starId = segments[segments.length - 1]);
                    let actressType = "censored";
                    const avatar = $a.find("img").attr("src"), $infoSpan = $a.find(".info");
                    $infoSpan.length && $infoSpan.text().trim().includes("無碼") && (actressType = "uncensored");
                    actorInfoList.push({
                        starId: starId,
                        name: name2,
                        allName: allName,
                        avatar: avatar,
                        actressType: actressType,
                        lastCheckTime: null,
                        lastUpdateTime: null
                    });
                }
            }));
            const nextRelativeUrl = $dom.find(".pagination-next").attr("href");
            if (nextRelativeUrl) {
                const nextAbsoluteUrl = new URL(nextRelativeUrl, this.javDbUrl).href;
                await this.scrapeActorInfo(nextAbsoluteUrl, actorInfoList);
            }
        } catch (error) {
            clog.error(`抓取 ${currentUrl} 时发生错误:`, error);
        }
    }
    async checkNewVideo(isManual) {
        const dataActressInfoList = await storageManager.getFavoriteActressList(), actressInfoList = utils.genericSort(dataActressInfoList, [ {
            key: item => {
                var _a2;
                return (null == (_a2 = item.newVideoList) ? void 0 : _a2.length) ?? 0;
            },
            order: "desc"
        }, {
            key: "lastPublishTime",
            order: "desc"
        } ]), checkConcurrencyCount = this.taskConfig.checkConcurrencyCount, checkRequestSleep = this.taskConfig.checkRequestSleep, checkNewVideo_intervalTime = this.taskConfig.checkNewVideo_intervalTime, checkNewVideo_ruleTime = this.taskConfig.checkNewVideo_ruleTime, lastCheckNewVideoTimeStr = localStorage.getItem(this.lastCheckNewVideoTimeKey);
        if (!isManual && lastCheckNewVideoTimeStr && this.isUnnecessaryCheck(lastCheckNewVideoTimeStr, checkNewVideo_intervalTime)) {
            clog.debug(`检测新作品, 上次检测时间: ${lastCheckNewVideoTimeStr} 检测间隔时间: ${checkNewVideo_intervalTime}小时 未到时间`);
            return;
        }
        const taskParamList = [], msgList = [];
        for (const actress of actressInfoList) {
            const {lastCheckTime: lastCheckTime, lastPublishTime: lastPublishTime, name: name2} = actress;
            !isManual && lastCheckTime && this.isUnnecessaryCheck(lastCheckTime, checkNewVideo_intervalTime) || (!lastPublishTime || 0 === checkNewVideo_ruleTime || this.isUnnecessaryCheck(lastPublishTime, checkNewVideo_ruleTime) ? taskParamList.push(actress) : msgList.push(`检测新作品: ${name2} ${lastPublishTime} 停更超过${checkNewVideo_ruleTime / 24 / 365}年,跳过检测`));
        }
        if (0 === taskParamList.length) return;
        msgList.forEach((msg => {
            clog.log(msg);
        }));
        clog.log(`<span style='color: #f40'>检测最新作品, 总任务数: ${taskParamList.length}, 并发限制:${checkConcurrencyCount}, 请求间隔时间:${checkRequestSleep}ms</span>`);
        const filterKeywordList = await storageManager.getTitleFilterKeyword(), filterActorActressCarList = await storageManager.getBlacklistCarList(), filterActorActressCarNumList = new Set(filterActorActressCarList.map((car => car.carNum)));
        await this.limitConcurrency(taskParamList, checkConcurrencyCount, checkRequestSleep, (async task => {
            const {lastCheckTime: lastCheckTime, name: name2, starId: starId} = task;
            let url = `${this.javDbUrl}/actors/${starId}?t=d`;
            try {
                clog.log("正在检测最新作品, 演员:", name2, url);
                $("#checkNewVideoMsg").text(`正在检测最新作品, 演员: ${name2}`);
                const html = await gmHttp.get(url), $dom = utils.htmlTo$dom(html);
                this.storageQueue.addTask((async () => {
                    await this.parsePage($dom, starId, name2, filterKeywordList, filterActorActressCarNumList);
                }));
            } catch (e) {
                clog.error("检测屏蔽演员信息, 发生错误:", url, e);
                console.error("检测屏蔽演员信息, 发生错误:", url, e);
                show.error("检测屏蔽演员信息, 发生错误:" + e, "bottom", "right");
            }
        }));
        await this.storageQueue.waitAllFinished();
        localStorage.setItem(this.lastCheckNewVideoTimeKey, utils.getNowStr());
        clog.log('<span style="color: #f40">检测最新作品---结束</span>');
        $("#checkNewVideoMsg").text("检测完毕");
        const newVideoPlugin = this.getBean("NewVideoPlugin");
        newVideoPlugin.loadData();
        newVideoPlugin.resetBtnTip().then();
    }
    async parsePage($dom, starId, name2, filterKeywordList, filterActorActressCarNumList) {
        let movieList, nextPageLink, tempIsJavBus = !1, selectorType = "javdb";
        if ($dom.text().includes("javbus")) {
            tempIsJavBus = !0;
            selectorType = "javbus";
        }
        tempIsJavBus && $dom.find(".avatar-box").length > 0 && $dom.find(".avatar-box").parent().remove();
        movieList = $dom.find(this.getSelector(selectorType).requestDomItemSelector);
        nextPageLink = $dom.find(this.getSelector(selectorType).nextPageSelector).attr("href");
        if (nextPageLink && 0 === movieList.length) {
            clog.error("新作品检测-解析列表失败");
            show.error("新作品检测-解析列表失败");
            throw new Error("新作品检测-解析列表失败");
        }
        let carNumList = [], lastPublishTime = null;
        for (const element of movieList) {
            const $item = $(element), {carNum: carNum2, url: url, title: title, publishTime: publishTime} = this.getBoxCarInfo($item);
            if (!carNum2) continue;
            if (!filterKeywordList.find((kw => title.includes(kw) || carNum2.startsWith(kw))) && !filterActorActressCarNumList.has(carNum2)) {
                lastPublishTime || (lastPublishTime = publishTime);
                carNumList.push(carNum2);
            }
        }
        const carList = await storageManager.getCarList(), storageCarNumList = new Set(carList.map((car => car.carNum))), nonExistingCarNumList = carNumList.filter((carNum2 => !storageCarNumList.has(carNum2)));
        nonExistingCarNumList.length > 0 && clog.log(`<span style='color: #f40'>检测出新作品, ${name2}, 共${nonExistingCarNumList.length}部</span>`);
        await storageManager.updateFavoriteActress({
            starId: starId,
            lastCheckTime: utils.getNowStr(),
            newVideoList: nonExistingCarNumList,
            lastPublishTime: lastPublishTime
        });
    }
    async checkOneNewVideo(actress) {
        const filterKeywordList = await storageManager.getTitleFilterKeyword(), filterActorActressCarList = await storageManager.getBlacklistCarList(), filterActorActressCarNumList = new Set(filterActorActressCarList.map((car => car.carNum))), {lastCheckTime: lastCheckTime, name: name2, starId: starId} = actress;
        let url = `${this.javDbUrl}/actors/${starId}?t=d`;
        const $checkNewVideoMsg = $("#checkNewVideoMsg");
        try {
            clog.log("正在检测最新作品, 演员:", name2, url);
            $checkNewVideoMsg.text(`正在检测最新作品, 演员: ${name2}`);
            const html = await gmHttp.get(url), $dom = utils.htmlTo$dom(html);
            await this.parsePage($dom, starId, name2, filterKeywordList, filterActorActressCarNumList);
            clog.log('<span style="color: #f40">检测最新作品---结束</span>');
            $checkNewVideoMsg.text("检测完毕");
            this.getBean("NewVideoPlugin").loadData();
        } catch (e) {
            clog.error("检测屏蔽演员信息, 发生错误:", url, e);
            show.error("检测屏蔽演员信息, 发生错误:" + e, "bottom", "right");
            $checkNewVideoMsg.text(`检测屏蔽演员信息, 发生错误: ${url}`);
        }
    }
}

const CDN_SOURCES = [ {
    name: "jsDelivr (全球CDN)",
    json: "https://cdn.jsdelivr.net/gh/gfriends/gfriends/Filetree.json",
    base: "https://cdn.jsdelivr.net/gh/gfriends/gfriends/Content/"
}, {
    name: "GitHub Raw (备用)",
    json: "https://raw.githubusercontent.com/gfriends/gfriends/master/Filetree.json",
    base: "https://raw.githubusercontent.com/gfriends/gfriends/master/Content/"
} ];

let currentCdnIndex = parseInt(localStorage.getItem("jhs_img_cdn_index") || "0", 10);

(currentCdnIndex >= CDN_SOURCES.length || currentCdnIndex < 0) && (currentCdnIndex = 0);

let G_FRIENDS_JSON_URL = CDN_SOURCES[currentCdnIndex].json, CDN_BASE_URL = CDN_SOURCES[currentCdnIndex].base;

const STORE_NAME = "filetreeStore", dbHelper = {
    db: null,
    async open() {
        return this.db ? this.db : new Promise(((resolve, reject) => {
            const request = indexedDB.open("GfriendsAvatarDB", 1);
            request.onupgradeneeded = event => {
                this.db = event.target.result;
                this.db.objectStoreNames.contains(STORE_NAME) || this.db.createObjectStore(STORE_NAME);
            };
            request.onsuccess = event => {
                this.db = event.target.result;
                resolve(this.db);
            };
            request.onerror = event => {
                console.error("IndexedDB open error:", event.target.errorCode);
                reject(new Error("Failed to open IndexedDB"));
            };
        }));
    },
    async get(key) {
        await this.open();
        return new Promise((resolve => {
            const request = this.db.transaction([ STORE_NAME ], "readonly").objectStore(STORE_NAME).get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve(null);
        }));
    },
    async set(key, value) {
        await this.open();
        return new Promise(((resolve, reject) => {
            const request = this.db.transaction([ STORE_NAME ], "readwrite").objectStore(STORE_NAME).put(value, key);
            request.onsuccess = () => resolve();
            request.onerror = event => {
                console.error("IndexedDB set error:", event.target.errorCode);
                reject(new Error("Failed to write to IndexedDB"));
            };
        }));
    }
};

let G_FRIENDS_DATA_CACHE = null, G_FRIENDS_AVATAR_MAP = null;

function buildAvatarMap(rawData) {
    if (!rawData || !rawData.Content) return null;
    const map = {}, contentData = rawData.Content;
    for (const companyName in contentData) {
        const encodedCompany = encodeURIComponent(companyName);
        for (const fileName in contentData[companyName]) {
            let cleanNamePart = fileName.replace(/\.jpg$/i, "").split("-")[0];
            cleanNamePart.startsWith("AI-Fix-") && (cleanNamePart = cleanNamePart.substring(7));
            const actorNameKey = cleanNamePart.toLowerCase().trim();
            if (actorNameKey.length > 0) {
                const actualResourcePath = contentData[companyName][fileName], queryIndex = actualResourcePath.indexOf("?");
                let encodedFileNamePart, queryString = "";
                if (queryIndex > -1) {
                    encodedFileNamePart = encodeURIComponent(actualResourcePath.substring(0, queryIndex));
                    queryString = actualResourcePath.substring(queryIndex);
                } else encodedFileNamePart = encodeURIComponent(actualResourcePath);
                const fullUrl = `${CDN_BASE_URL}${encodedCompany}/${encodedFileNamePart}${queryString}`;
                map[actorNameKey] || (map[actorNameKey] = []);
                map[actorNameKey].includes(fullUrl) || map[actorNameKey].push(fullUrl);
            }
        }
    }
    return map;
}

async function searchActorAvatars(searchNames) {
    let loadObj = loading();
    try {
        await async function() {
            if (G_FRIENDS_DATA_CACHE && G_FRIENDS_AVATAR_MAP) return G_FRIENDS_DATA_CACHE;
            let cachedData = null;
            try {
                cachedData = await dbHelper.get("filetree_data");
            } catch (e) {
                console.error("读取 IndexedDB 失败:", e);
            }
            if (cachedData && cachedData.Content) {
                G_FRIENDS_DATA_CACHE = cachedData;
                G_FRIENDS_AVATAR_MAP = buildAvatarMap(cachedData);
                if (G_FRIENDS_AVATAR_MAP) return G_FRIENDS_DATA_CACHE;
            }
            show.info("正在载入头像数据源...");
            const response = await fetch(G_FRIENDS_JSON_URL);
            if (!response.ok) throw new Error(`请求头像源失败: ${response.status}`);
            const data = await response.json();
            if (data && data.Content) {
                G_FRIENDS_DATA_CACHE = data;
                G_FRIENDS_AVATAR_MAP = buildAvatarMap(data);
                try {
                    await dbHelper.set("filetree_data", data);
                    clog.debug("载入头像数据源并写入缓存成功!");
                } catch (e) {
                    clog.error(e);
                    show.error("头像数据源写入缓存失败，可能磁盘已满或其他权限问题。");
                }
                return G_FRIENDS_DATA_CACHE;
            }
            console.log(data);
            throw new Error("解析头像数据源失败");
        }();
    } catch (e) {
        show.error(e);
        return [];
    } finally {
        loadObj.close();
    }
    if (!G_FRIENDS_AVATAR_MAP) return [];
    const foundLinks = new Set, searchKeys = searchNames.map((name2 => name2.toLowerCase().trim())).filter((n => n.length > 0));
    if (0 === searchKeys.length) return [];
    for (const searchKey of searchKeys) {
        const links = G_FRIENDS_AVATAR_MAP[searchKey];
        links && links.forEach((link => foundLinks.add(link)));
    }
    return Array.from(foundLinks);
}

class NewVideoPlugin extends BasePlugin {
    constructor() {
        super(...arguments);
        __publicField(this, "currentPage", 1);
        __publicField(this, "pageSize", 30);
    }
    getName() {
        return "NewVideoPlugin";
    }
    async initCss() {
        return "\n            <style>\n                #actress-card-container {\n                    display: grid;\n                    grid-template-columns: repeat(auto-fill, minmax(243px, 1fr)); /* 响应式3-5列 */\n                    gap: 20px;\n                    padding-bottom: 20px;\n                    padding-right: 10px;\n                    background: #f9f9f9;\n                    border-radius: 5px;\n                    overflow-y: auto;\n                }\n                .actress-card {\n                    background: #fff;\n                    border: 1px solid #e0e0e0;\n                    border-radius: 8px;\n                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);\n                    padding: 15px;\n                    text-align: center;\n                    display: flex;\n                    flex-direction: column;\n                    justify-content: space-between;\n                    position: relative;\n                    overflow: hidden;\n                }\n                .actress-card:hover {\n                    box-shadow: 0 8px 15px rgba(0, 0, 0, 0.15);\n                }\n                .actress-card-name {\n                    font-size: 1.2em;\n                    font-weight: bold;\n                    color: #007bff;\n                    margin-top: 10px;\n                }\n                .actress-card-allname {\n                    font-size: 0.9em;\n                    color: #999;\n                    margin-top: 5px;\n                    height: 30px; /* 保证高度一致性 */\n                    overflow: hidden;\n                    white-space: nowrap;      /* 防止文字换行 */\n                    text-overflow: ellipsis;  /* 当文本溢出时，显示省略号 */\n                }\n                .actress-card-avatar {\n                    width: 100px;\n                    height: 100px;\n                    border-radius: 50%;\n                    object-fit: contain;\n                    margin: 0 auto;\n                    border: 4px solid #f0f0f0;\n                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);\n                }\n                \n                .card-tag {\n                    position: absolute;\n                    top: 15px; /* 调整标签距离顶部的距离 */\n                    right: -50px; /* 调整标签距离右侧的距离，负值让它移到外面一点 */\n                    \n                    width: 150px; /* 标签的宽度，影响斜角长度 */\n                    padding: 5px 0; /* 上下内边距 */\n                    text-align: center;\n                    \n                    background-color: #ff4757; /* 标签颜色 */\n                    color: white; /* 文字颜色 */\n                    font-size: 14px;\n                    font-weight: bold;\n                    z-index: 10; /* 确保标签在其他内容之上 */\n                \n                    /* 3. 核心：旋转标签，使其倾斜 */\n                    transform: rotate(45deg); /* 45度斜角 */\n                    \n                    /* 可选：添加一些阴影或边框效果 */\n                    box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);\n                }\n                \n                .card-new-count-tag {\n                    position: absolute;\n                    top: 5px;\n                    text-align: center;\n                    font-size: 14px;\n                    font-weight: bold;\n                    z-index: 10;\n                }\n                \n                #actress-pagination {\n                    padding-top: 10px;\n                    text-align: center;\n                    border-top: 1px solid #ddd;\n                }\n                @media (max-width: 600px) {\n                    .page-number-btn {\n                        display: none !important;\n                    }\n                }\n                \n                \n                .card-btn {\n                    width: 44px;\n                    height: 44px;\n                    border-radius: 50%;\n                    display: flex;\n                    justify-content: center;\n                    align-items: center;\n                    text-decoration: none;\n                    border: none;\n                    cursor: pointer;\n                    background: linear-gradient(145deg, #e0e0e0 0%, #f7f7f7 100%);\n                    box-shadow: 8px 8px 16px rgba(0, 0, 0, 0.08),\n                                -8px -8px 16px rgba(255, 255, 255, 1.0);\n                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);\n                }\n                \n                .card-btn svg,\n                .card-btn svg path {\n                    transition: fill 0.3s ease;\n                }\n                \n                .card-btn:hover {\n                    box-shadow: inset 5px 5px 10px rgba(0, 0, 0, 0.1),\n                                inset -5px -5px 10px rgba(255, 255, 255, 0.9);\n                    transform: scale(0.97);\n                    background: #e0e0e0;\n                }\n                \n                .btn-check-actress svg path {\n                    fill: #4CAF50;\n                }\n                .btn-check-actress:hover svg path {\n                    fill: #388E3C;\n                }\n                \n                .btn-edit-actress svg path {\n                    fill: #FFC107;\n                }\n                .btn-edit-actress:hover svg path {\n                    fill: #FFB300;\n                }\n                \n                .btn-delete-actress svg path {\n                    fill: #F44336;\n                }\n                .btn-delete-actress:hover svg path {\n                    fill: #D32F2F;\n                }\n            </style>\n        ";
    }
    async showNewVideoCount() {
        const totalNewVideoCount = (await storageManager.getFavoriteActressList()).reduce(((accumulator, actress) => {
            var _a2;
            return accumulator + ((null == (_a2 = actress.newVideoList) ? void 0 : _a2.length) ?? 0);
        }), 0);
        $("#newVideoCount").text(`${totalNewVideoCount}`);
    }
    async resetBtnTip() {
        const taskPlugin = this.getBean("TaskPlugin"), settingObj = await storageManager.getSetting(), lastCheckTimeStr = localStorage.getItem(taskPlugin.lastCheckFavoriteActressTimeKey) || "无", checkFavoriteActress_IntervalTime = settingObj.checkFavoriteActress_IntervalTime, lastCheckNewVideoTimeStr = localStorage.getItem(taskPlugin.lastCheckNewVideoTimeKey) || "无", checkNewVideo_intervalTime = settingObj.checkNewVideo_intervalTime;
        $("#checkFavoriteActress").attr("data-tip", `上次同步时间: ${lastCheckTimeStr}; 检测间隔时间: ${checkFavoriteActress_IntervalTime}小时`);
        $("#checkNewVideo").attr("data-tip", `上次检测时间: ${lastCheckNewVideoTimeStr}; 检测间隔时间: ${checkNewVideo_intervalTime}小时`);
    }
    async openDialog() {
        const taskPlugin = this.getBean("TaskPlugin"), settingObj = await storageManager.getSetting(), lastCheckTimeStr = localStorage.getItem(taskPlugin.lastCheckFavoriteActressTimeKey) || "无", checkFavoriteActress_IntervalTime = settingObj.checkFavoriteActress_IntervalTime, lastCheckNewVideoTimeStr = localStorage.getItem(taskPlugin.lastCheckNewVideoTimeKey) || "无", checkNewVideo_intervalTime = settingObj.checkNewVideo_intervalTime;
        let html = `\n            <div class="newVideoToolBox" style="display: flex; flex-direction: column; height: 100%; overflow: hidden; padding:10px">\n                <div style="margin-bottom: 15px;display: flex; justify-content: space-between;">\n                    <div>\n                        <a class="a-danger" id="checkFavoriteActress" data-tip="上次同步时间: ${lastCheckTimeStr}; 检测间隔时间: ${checkFavoriteActress_IntervalTime}小时">${this.actressSvg} &nbsp;&nbsp; 手动同步演员</a>\n                        <a class="a-warning" id="checkNewVideo" data-tip="上次检测时间: ${lastCheckNewVideoTimeStr}; 检测间隔时间: ${checkNewVideo_intervalTime}小时">${this.newSvg} &nbsp;&nbsp; 手动检测最新作品</a>\n                        <a class="a-info" id="toSetting">${this.settingSvg} &nbsp;&nbsp; 配置</a>\n                        <span id="checkNewVideoMsg"></span>\n                    </div>\n                    <div style="display: flex; align-items: flex-start;">\n                        <select id="paramActressType" style="text-align: center; height: 100%; min-width: 150px; border: 1px solid #ddd; margin-right: 10px">\n                            <option value="all" selected>所有</option>\n                            <option value="uncensored">无码</option>\n                            <option value="censored">有码</option>\n                            <option value="">未知</option>\n                        </select>\n                        \n                        <a class="a-normal" id="reLoad">${this.refreshSvg} &nbsp;&nbsp; 刷新</a>\n                    </div>\n\n                </div>\n                <div id="actress-card-container" class="jhs-scrollbar"></div>\n                <div id="actress-pagination"></div>\n            </div>\n        `;
        layer.open({
            type: 1,
            title: '<span style="padding: 0 10px;" data-tip="数据来源: 女优页面首页,含磁链分类">新作品检测 ❓</span>',
            content: html,
            scrollbar: !1,
            area: utils.getResponsiveArea([ "80%", "90%" ]),
            anim: -1,
            success: async (layero, index) => {
                this.loadData();
                this.bindClick();
                utils.setupEscClose(index);
            }
        });
    }
    bindClick() {
        const taskPlugin = this.getBean("TaskPlugin");
        $("#reLoad").on("click", (event => {
            this.loadData();
            $("#checkNewVideoMsg").text("");
        }));
        $("#toSetting").on("click", (event => {
            this.getBean("SettingPlugin").openSettingDialog("task-panel", (() => {
                $("#setting-checkFavoriteActress").css({
                    border: "1px solid #f40"
                });
                $("#setting-checkNewVideo").css({
                    border: "1px solid #f40"
                });
            }));
        }));
        $("#checkFavoriteActress").on("click", (event => {
            utils.q({
                clientX: event.clientX,
                clientY: event.clientY + 20
            }, "是否手动同步演员?", (() => {
                navigator.locks.request(taskPlugin.singleTaskKey, {
                    ifAvailable: !0
                }, (async lock => {
                    if (!lock) {
                        show.error("当前有定时任务在后台执行中, 无法发起手动任务");
                        return;
                    }
                    if ($('a[href*="/users/profile"]').length > 0) {
                        await taskPlugin.checkFavoriteActress();
                        this.loadData();
                    } else show.error("未登录JavDb, 同步失败");
                })).catch((error => {
                    console.error("锁任务出现错误:", error);
                    clog.error("锁任务出现错误:", error);
                }));
            }));
        }));
        $("#checkNewVideo").on("click", (event => {
            utils.q({
                clientX: event.clientX,
                clientY: event.clientY + 20
            }, "是否手动检测最新作品?", (() => {
                navigator.locks.request(taskPlugin.singleTaskKey, {
                    ifAvailable: !0
                }, (async lock => {
                    lock ? await taskPlugin.checkNewVideo(!0) : show.error("当前有定时任务在后台执行中, 无法发起手动任务");
                })).catch((error => {
                    console.error("锁任务出现错误:", error);
                    clog.error("锁任务出现错误:", error);
                }));
            }));
        }));
        $("#paramActressType").on("change", (event => {
            this.loadData();
        }));
    }
    loadData() {
        this.currentPage = 1;
        this.renderActressCards().then();
    }
    async renderActressCards() {
        const $actressCardContainer = $("#actress-card-container");
        if (!$actressCardContainer.length) return;
        let favoriteActressesList = await storageManager.getFavoriteActressList();
        const paramActressType = $("#paramActressType").val();
        "all" !== paramActressType && (favoriteActressesList = favoriteActressesList.filter((actress => actress.actressType === paramActressType)));
        const fullActressList = utils.genericSort(favoriteActressesList, [ {
            key: item => {
                var _a2;
                return (null == (_a2 = item.newVideoList) ? void 0 : _a2.length) ?? 0;
            },
            order: "desc"
        }, {
            key: "lastPublishTime",
            order: "desc"
        } ]), totalCount = fullActressList.length, totalPages = Math.ceil(totalCount / this.pageSize), startIndex = (this.currentPage - 1) * this.pageSize, endIndex = startIndex + this.pageSize, pagedData = fullActressList.slice(startIndex, endIndex), javDbUrl = await this.getBean("OtherSitePlugin").getJavDbUrl(), taskPlugin = this.getBean("TaskPlugin"), checkNewVideo_ruleTime = await storageManager.getSetting("checkNewVideo_ruleTime") || 8760, cardsHtml = pagedData.map((data => {
            var _a2, _b, _c;
            const allNamesStr = Array.isArray(data.allName) ? data.allName.join("，") : "";
            Array.isArray(data.newVideoList) && data.newVideoList.join("，");
            const detailLink = `${javDbUrl}/actors/${data.starId}?t=d`;
            let isUnCheck = !1;
            data.lastPublishTime && (isUnCheck = !taskPlugin.isUnnecessaryCheck(data.lastPublishTime, checkNewVideo_ruleTime));
            let actressTypeText = "未知", actressTypeBgc = "#9E9E9E";
            if ("uncensored" === data.actressType) {
                actressTypeText = "无码";
                actressTypeBgc = "#4CAF50";
            } else if ("censored" === data.actressType) {
                actressTypeText = "有码";
                actressTypeBgc = "#FF9800";
            }
            let cardUnnecessaryBtnCss = "";
            isUnCheck && (cardUnnecessaryBtnCss = "background: linear-gradient(145deg, #e0e0e0 0%, #cabdbd 100%);box-shadow: none");
            return `\n                <div class="actress-card" data-starId="${data.starId}" style="${isUnCheck ? "background: #d4cece;" : ""} min-height: 370px;">\n                    <a href="${detailLink}" target="_blank" style="text-decoration: none; color: inherit; display: block; flex-grow: 1;">\n                        <img src="${data.avatar || "https://c0.jdbstatic.com/images/actor_unknow.jpg"}" alt="${allNamesStr}" class="actress-card-avatar">\n                    </a>\n\n                    <div>\n                        <a href="${detailLink}" target="_blank" style="text-decoration: none; color: inherit; display: block; flex-grow: 1;">\n                            <div class="actress-card-name">${data.name}</div>\n                        </a>\n                        <div class="actress-card-allname" title="${allNamesStr}">${allNamesStr}</div>\n                    </div>\n                    \n                    <div style="font-size: 0.8em; margin-top: 5px;">\n                         <span>上次检测: ${data.lastCheckTime || ""}</span>\n                    </div>\n                    <div style="font-size: 0.8em; margin-top: 5px;">\n                         <span>最后发行作品: ${data.lastPublishTime || ""}</span>\n                    </div>\n\n                    <div style="font-size: 0.7em; color: #cc4444; margin-top: 5px; min-height: 18px">\n                         <span>${isUnCheck ? "停更" + checkNewVideo_ruleTime / 24 / 365 + "年以上, 下轮任务不再进行检测" : ""}</span>\n                    </div>\n                    \n                    <div style="font-size: 0.8em; margin-top: 5px; color: #3765c5; min-height: 10px">\n                         <span>${data.remark || ""}</span>\n                    </div>\n                    \n                    <div style="margin-top: 10px;display: flex; justify-content:center; gap: 10px;">\n                        <a title="编辑" class="card-btn btn-edit-actress" style="${cardUnnecessaryBtnCss}" data-starId="${data.starId}">${this.editSvg}</a>\n                        <a title="取消收藏" class="card-btn btn-delete-actress" style="${cardUnnecessaryBtnCss}" data-starId="${data.starId}">${this.deleteSvg}</a>\n                        <a title="重新检测该演员" class="card-btn btn-check-actress" style="${cardUnnecessaryBtnCss}" data-starId="${data.starId}">${this.checkSvg}</a>\n                    </div>\n                    \n                    <div class="card-tag" style="background-color:${actressTypeBgc}">${actressTypeText}</div>\n                    <div class="card-new-count-tag" data-tip="最新作品数量: ${(null == (_a2 = data.newVideoList) ? void 0 : _a2.length) || 0}"\n                        style="${(null == (_b = data.newVideoList) ? void 0 : _b.length) > 0 ? "color: #4CAF50;" : ""}"> \n                        🔔 ${(null == (_c = data.newVideoList) ? void 0 : _c.length) || 0} \n                    </div>\n                </div>\n            `;
        })).join("");
        $actressCardContainer.html(cardsHtml);
        $(".btn-delete-actress").off("click").on("click", (e => {
            e.preventDefault();
            const starId = $(e.currentTarget).attr("data-starId"), actress = fullActressList.find((item => item.starId === starId));
            utils.q(e, `是否取消收藏 ${actress.name}?`, (async () => {
                let deleteActressUrl = `${await this.getBean("OtherSitePlugin").getJavDbUrl()}/actors/${starId}/uncollect`;
                const csrfToken = document.querySelector("meta[name=csrf-token]").content, res = await gmHttp.post(deleteActressUrl, null, {
                    "x-csrf-token": csrfToken
                });
                if (res.includes("removeClass")) {
                    await storageManager.removeFavoriteActress(starId);
                    this.loadData();
                } else {
                    show.error("移除失败");
                    clog.error("移除失败,返回值:", res);
                }
            }));
        }));
        $(".btn-edit-actress").off("click").on("click", (e => {
            e.preventDefault();
            const starId = $(e.currentTarget).attr("data-starId"), actress = fullActressList.find((item => item.starId === starId));
            actress ? this.editActress(actress) : show.error(`未找到 starId 为 ${starId} 的女优记录。`);
        }));
        $(".btn-check-actress").off("click").on("click", (e => {
            e.preventDefault();
            navigator.locks.request(taskPlugin.singleTaskKey, {
                ifAvailable: !0
            }, (async lock => {
                if (!lock) {
                    show.error("当前有定时任务在后台执行中, 无法发起手动任务");
                    return;
                }
                const starId = $(e.currentTarget).attr("data-starId"), actress = fullActressList.find((item => item.starId === starId));
                await taskPlugin.checkOneNewVideo(actress);
            })).catch((error => {
                console.error("锁任务出现错误:", error);
                clog.error("锁任务出现错误:", error);
            }));
        }));
        this.renderPagination(totalCount, totalPages);
        show.ok("加载完成");
    }
    async editActress(actress) {
        const initialName = actress.name, initialAvatar = actress.avatar, initialRemark = actress.remark || "", initialAllName = Array.isArray(actress.allName) ? actress.allName.join("，") : "", initialNewVideoList = Array.isArray(actress.newVideoList) ? actress.newVideoList.join("，") : "", starId = actress.starId, textareaStyle = "width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; min-height: 60px; overflow-y: hidden;", initActressType = actress.actressType || "", editFormHtml = `\n            <div style="padding: 20px;">\n                <div style="margin-bottom: 15px; text-align: center;">\n                    <img id="edit-avatar-preview" src="${initialAvatar}" alt="Avatar Preview" \n                         style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; margin-bottom: 10px; border: 2px solid #ddd;">\n                    <div style="text-align: left">\n                        <label style="display: block; margin-bottom: 5px; font-weight: bold;">头像链接:</label>\n                        <input type="text" id="edit-actress-avatar" value="${initialAvatar}" \n                               style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px;">\n                       <div style="display: flex; gap: 5px; margin-top: 5px;">\n                            <button type="button" id="search-avatar-btn" \n                                style="flex-grow: 1; padding: 8px; background-color: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">\n                                搜索头像\n                            </button>\n                            <button type="button" id="select-cdn-btn" \n                                style="width: 100px; padding: 8px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">\n                                选择 CDN 源\n                            </button>\n                        </div>\n                    </div>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">主名称:</label>\n                    <input type="text" id="edit-actress-name" value="${initialName}" \n                           style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px;">\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">所有别名(用逗号隔开):</label>\n                    <textarea id="edit-actress-allname" style="${textareaStyle}">${initialAllName}</textarea>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">演员类别:</label>\n                    <select id="actressType" style="width: 100%; padding: 10px; border: 1px solid #ddd;">\n                        <option value="" ${"" === initActressType ? "selected" : ""}>未知</option>\n                        <option value="censored" ${"censored" === initActressType ? "selected" : ""}>有码</option>\n                        <option value="uncensored" ${"uncensored" === initActressType ? "selected" : ""}>无码</option>\n                    </select>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">最新作品(用逗号隔开):</label>\n                    <textarea id="edit-actress-newvideolist" style="${textareaStyle}">${initialNewVideoList}</textarea>\n                </div>\n                <div style="margin-bottom: 15px;">\n                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">备注:</label>\n                   <textarea id="edit-remark" style="${textareaStyle}">${initialRemark}</textarea>\n                </div>\n            </div>\n        `;
        layer.open({
            type: 1,
            title: `编辑女优: ${initialName} (${starId})`,
            area: [ "500px", "750px" ],
            content: editFormHtml,
            btn: [ "保存", "取消" ],
            success: (layero, index) => {
                const autoResizeTextarea = $textarea => {
                    $textarea.css("height", "auto");
                    $textarea.css("height", $textarea[0].scrollHeight + 15 + "px");
                };
                $("#edit-actress-avatar").on("input", (function() {
                    const newUrl = $(this).val();
                    $("#edit-avatar-preview").attr("src", newUrl);
                }));
                const $allNameTextarea = $("#edit-actress-allname");
                $allNameTextarea.on("input", (function() {
                    autoResizeTextarea($(this));
                }));
                autoResizeTextarea($allNameTextarea);
                const $videoListTextarea = $("#edit-actress-newvideolist");
                $videoListTextarea.on("input", (function() {
                    autoResizeTextarea($(this));
                }));
                autoResizeTextarea($videoListTextarea);
                $("#search-avatar-btn").on("click", (async () => {
                    await this.searchAvatar();
                }));
                $("#select-cdn-btn").on("click", (async () => {
                    await async function() {
                        const initialIndex = currentCdnIndex, radioOptions = CDN_SOURCES.map(((source, index) => `\n        <div style="margin-bottom: 10px;">\n            <input type="radio" id="cdn-${index}" name="cdn-source" value="${index}" ${index === initialIndex ? "checked" : ""} style="margin-right: 10px;">\n            <label for="cdn-${index}">${source.name} ${source.json.includes("jsdelivr") ? "(推荐)" : ""}</label>\n        </div>\n    `)).join(""), cdnSelectHtml = `\n        <div style="padding: 20px;">\n            <p style="margin-bottom: 15px; font-weight: bold; color: #333;">请选择头像数据源 (当前: ${CDN_SOURCES[initialIndex].name}):</p>\n            ${radioOptions}\n            <p style="margin-top: 20px; color: #555; font-size: 12px;">切换源会清除本地缓存的数据，并在下次搜索时重新加载。</p>\n        </div>\n    `;
                        layer.open({
                            type: 1,
                            title: "选择 CDN 源",
                            area: [ "400px", "auto" ],
                            content: cdnSelectHtml,
                            btn: [ "确定", "取消" ],
                            success: (layero, index) => {
                                utils.setupEscClose(index);
                            },
                            yes: async index => {
                                const newIndexStr = $('input[name="cdn-source"]:checked').val(), newIndex = parseInt(newIndexStr, 10);
                                if (newIndex !== currentCdnIndex) {
                                    currentCdnIndex = newIndex;
                                    localStorage.setItem("jhs_img_cdn_index", newIndex.toString());
                                    G_FRIENDS_JSON_URL = CDN_SOURCES[newIndex].json;
                                    CDN_BASE_URL = CDN_SOURCES[newIndex].base;
                                    G_FRIENDS_DATA_CACHE = null;
                                    G_FRIENDS_AVATAR_MAP = null;
                                    try {
                                        await dbHelper.set("filetree_data", null);
                                    } catch (e) {
                                        clog.error("清除 IndexedDB 缓存失败:", e);
                                    }
                                    show.ok(`CDN 源已切换为: ${CDN_SOURCES[newIndex].name}`);
                                    layer.close(index);
                                } else layer.close(index);
                            }
                        });
                    }();
                }));
                utils.setupEscClose(index);
            },
            yes: async index => {
                const newAvatar = $("#edit-actress-avatar").val().trim(), newName = $("#edit-actress-name").val().trim(), newAllNameStr = $("#edit-actress-allname").val().trim(), newVideoListStr = $("#edit-actress-newvideolist").val().trim(), newRemark = $("#edit-remark").val().trim(), newActressType = $("#actressType").val();
                if (!newName) {
                    show.error("主名称不能为空");
                    return !1;
                }
                const newAllName = newAllNameStr.split(/[\uff0c,]/).map((n => n.trim())).filter((n => n.length > 0)), newVideoList = newVideoListStr.split(/[\uff0c,]/).map((n => n.trim())).filter((n => n.length > 0));
                actress.avatar = newAvatar;
                actress.name = newName;
                actress.allName = newAllName;
                actress.newVideoList = newVideoList;
                actress.actressType = newActressType;
                actress.remark = newRemark;
                if (await storageManager.updateFavoriteActress(actress)) show.error("修改失败"); else {
                    show.ok(`女优 ${newName} 信息已更新`);
                    await this.renderActressCards();
                    layer.close(index);
                }
            }
        });
    }
    renderPagination(totalCount, totalPages) {
        const currentPage = this.currentPage;
        let paginationHtml = "";
        const $actressPagination = $("#actress-pagination");
        if (0 === totalPages) {
            paginationHtml = '<span style="color: #666;">共 0 条记录</span>';
            $actressPagination.html(paginationHtml);
            return;
        }
        currentPage > 1 && totalPages > 5 && (paginationHtml += '<button class="pagination-btn" data-page="1" style="padding: 8px 12px; margin: 0 5px; background: #f0f0f0; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">首页</button>');
        currentPage > 1 && (paginationHtml += `<button class="pagination-btn" data-page="${currentPage - 1}" style="padding: 8px 12px; margin: 0 5px; background: #f0f0f0; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">上一页</button>`);
        let startPage = Math.max(1, currentPage - Math.floor(2.5)), endPage = Math.min(totalPages, startPage + 5 - 1);
        endPage - startPage < 4 && (startPage = Math.max(1, endPage - 5 + 1));
        for (let i = startPage; i <= endPage; i++) {
            paginationHtml += `<button class="pagination-btn page-number-btn ${i === currentPage ? "active" : ""}" data-page="${i}" style="padding: 8px 12px; margin: 0 3px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; ${i === currentPage ? "background: #007bff; color: white; border-color: #007bff;" : ""}">${i}</button>`;
        }
        currentPage < totalPages && (paginationHtml += `<button class="pagination-btn" data-page="${currentPage + 1}" style="padding: 8px 12px; margin: 0 5px; background: #f0f0f0; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">下一页</button>`);
        currentPage < totalPages && totalPages > 5 && (paginationHtml += `<button class="pagination-btn" data-page="${totalPages}" style="padding: 8px 12px; margin: 0 5px; background: #f0f0f0; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">尾页</button>`);
        paginationHtml += `<span style="margin-left: 20px; color: #666;">共 ${totalCount} 条记录 (第 ${currentPage}/${totalPages} 页)</span>`;
        $actressPagination.html(paginationHtml);
        $(".pagination-btn").off("click").on("click", (e => {
            if ($(e.currentTarget).is("[disabled]")) return;
            const newPage = parseInt($(e.currentTarget).data("page"));
            if (newPage >= 1 && newPage <= totalPages && newPage !== this.currentPage) {
                this.currentPage = newPage;
                this.renderActressCards();
            }
        }));
    }
    async searchAvatar() {
        const $mainNameInput = $("#edit-actress-name"), $aliasInput = $("#edit-actress-allname"), currentName = $mainNameInput.val().trim(), searchNames = $aliasInput.val().trim().split(/[\uff0c,]/).map((n => n.trim())).filter((n => n.length > 0));
        currentName && searchNames.unshift(currentName);
        if (0 === searchNames.length) {
            show.error("请先填写女优主名称或别名进行搜索。");
            return;
        }
        const loadObj = loading("正在搜索头像...");
        let imageLinks = [];
        try {
            imageLinks = await searchActorAvatars(searchNames);
        } catch (e) {
            show.error(`头像数据加载或搜索失败: ${e.message || e}`);
            return;
        } finally {
            loadObj.close();
        }
        if (0 === imageLinks.length) {
            show.error(`未找到与 '${searchNames.join("、")}' 相关的头像。请检查名称。`);
            return;
        }
        const imageItems = imageLinks.map(((url, index) => `\n        <div id="wrapper-${index}" class="gfriends-image-item-wrapper">\n            <img alt="" src="${url}" data-url="${url}" class="gfriends-selectable-img" data-wrapper-id="wrapper-${index}" >\n            <div class="gfriends-size-tag" data-size-for="wrapper-${index}">...</div> \n        </div>\n    `)).join(""), imageListHtml = `\n        <style>\n            /* 保持上一个回答的美化样式 */\n            #gfriends-image-list-container { padding: 15px; height: 100%; box-sizing: border-box; background-color: #f8f9fa; }\n            #gfriends-prompt { color: #555; font-weight: 500; border-bottom: 1px solid #eee; padding-bottom: 10px; }\n            #gfriends-image-list { display: flex; flex-wrap: wrap; gap: 15px; justify-content: center; }\n            .gfriends-image-item-wrapper {\n                width: 160px; height: 225px; /* 增加高度以容纳尺寸标签 */\n                overflow: hidden; border-radius: 6px;\n                box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1); transition: transform 0.2s ease, box-shadow 0.2s ease;\n                cursor: pointer; position: relative; \n                padding-bottom: 25px; /* 为尺寸标签留出空间 */\n            }\n            .gfriends-selectable-img {\n                width: 100%; height: 200px; /* 固定图片高度 */\n                object-fit: cover; border: 3px solid transparent; \n                border-radius: 6px; transition: border 0.2s ease;\n            }\n            .gfriends-image-item-wrapper:hover {\n                transform: translateY(-4px) scale(1.02);\n                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);\n            }\n            .gfriends-selectable-img.is-selected {\n                border-color: #ff6347;\n                box-shadow: 0 0 0 3px #ff6347;\n            }\n            /* 新增：尺寸标签样式 */\n            .gfriends-size-tag {\n                position: absolute;\n                bottom: 0; /* 定位到图片容器底部 */\n                left: 0;\n                right: 0;\n                height: 25px;\n                line-height: 25px;\n                text-align: center;\n                background-color: rgba(0, 0, 0, 0.7); /* 半透明背景 */\n                color: #fff;\n                font-size: 11px;\n                font-weight: bold;\n                border-bottom-left-radius: 6px;\n                border-bottom-right-radius: 6px;\n                user-select: none;\n            }\n        </style>\n        \n        <div id="gfriends-image-list-container">\n            <p id="gfriends-prompt" style="text-align: center; font-size: 15px; margin-bottom: 15px;">\n                点击图片即可选择（初始共 ${imageLinks.length} 张）\n            </p>\n            <div style="overflow-y: auto; height: calc(100% - 40px);">\n                <div id="gfriends-image-list">\n                    ${imageItems}\n                </div>\n            </div>\n        </div>\n    `;
        let errorCount = 0;
        layer.open({
            type: 1,
            title: `选择女优头像 (${imageLinks.length} 张)`,
            area: utils.getResponsiveArea([ "900px", "85%" ]),
            content: imageListHtml,
            btn: [ "关闭" ],
            success: (selectionLayero, selectionIndex) => {
                const $container = $(selectionLayero), $images = $container.find(".gfriends-selectable-img"), $prompt = $container.find("#gfriends-prompt");
                $images.each((function() {
                    const $img = $(this), wrapperId = $img.data("wrapper-id"), $wrapper = $container.find(`#${wrapperId}`), $sizeTag = $container.find(`.gfriends-size-tag[data-size-for="${wrapperId}"]`);
                    $img.on("load", (function() {
                        const width = this.naturalWidth, height = this.naturalHeight;
                        $sizeTag.text(`${width} x ${height}`);
                    }));
                    $img.on("error", (function() {
                        $wrapper.remove();
                        errorCount++;
                        const validCount = imageLinks.length - errorCount;
                        $prompt.text(`点击图片即可选择（已移除 ${errorCount} 张错误图片，剩余 ${validCount} 张）`);
                        if (0 === validCount) {
                            show.error("所有搜索到的头像链接均已失效，无法选择。");
                            layer.close(selectionIndex);
                        }
                    }));
                    this.complete && (this.naturalWidth > 0 ? $img.trigger("load") : $img.trigger("error"));
                }));
                $images.on("click", (function() {
                    const $clickedImg = $(this), selectedUrl = $clickedImg.data("url");
                    $("#edit-actress-avatar").val(selectedUrl);
                    $("#edit-avatar-preview").attr("src", selectedUrl);
                    $images.removeClass("is-selected");
                    $clickedImg.addClass("is-selected");
                    setTimeout((() => {
                        layer.close(selectionIndex);
                    }), 150);
                }));
                utils.setupEscClose(selectionIndex);
            }
        });
    }
}

const originalLayerClose = layer.close;

layer.close = function(index) {
    const result = originalLayerClose.call(this, index);
    !function(waitTime = 10) {
        setTimeout((() => {
            const openLayerCount = document.querySelectorAll(".layui-layer-shade").length;
            document.documentElement.style.overflow = openLayerCount > 0 ? "hidden" : "";
        }), waitTime);
    }();
    return result;
};

const originalLayerOpen = layer.open;

layer.open = function(options) {
    const originalSuccess = (options = options || {}).success;
    options.success = function(layero, index) {
        "function" == typeof originalSuccess && originalSuccess.call(this, layero, index);
        utils.setupEscClose(index);
    };
    return originalLayerOpen.call(this, options);
};

utils.importResource("https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.css");

if (isJavDb || isJavBus) {
    utils.importResource("https://cdn.jsdelivr.net/npm/viewerjs@1.11.1/dist/viewer.min.css");
    utils.importResource("https://cdn.jsdelivr.net/npm/tabulator-tables@6.3.1/dist/css/tabulator_semanticui.min.css");
}

const pluginManager = function() {
    const pluginManager2 = new PluginManager;
    unsafeWindow.pluginManager = window.pluginManager = pluginManager2;
    let hostname = window.location.hostname.toLowerCase();
    if (isJavDb) {
        pluginManager2.register(ListPagePlugin);
        pluginManager2.register(AutoPagePlugin);
        pluginManager2.register(Fc2Plugin);
        pluginManager2.register(FoldCategoryPlugin);
        pluginManager2.register(ListPageButtonPlugin);
        pluginManager2.register(HistoryPlugin);
        pluginManager2.register(SettingPlugin);
        pluginManager2.register(NavBarPlugin);
        pluginManager2.register(HitShowPlugin);
        pluginManager2.register(TOP250Plugin);
        pluginManager2.register(CoverButtonPlugin);
        pluginManager2.register(ImageRecognitionPlugin);
        pluginManager2.register(Fc2By123AvPlugin);
        pluginManager2.register(WangPan115MatchPlugin);
        pluginManager2.register(DetailPagePlugin);
        pluginManager2.register(ReviewPlugin);
        pluginManager2.register(RelatedPlugin);
        pluginManager2.register(DetailPageButtonPlugin);
        pluginManager2.register(HighlightMagnetPlugin);
        pluginManager2.register(PreviewVideoPlugin);
        pluginManager2.register(FilterTitleKeywordPlugin);
        pluginManager2.register(ActressInfoPlugin);
        pluginManager2.register(OtherSitePlugin);
        pluginManager2.register(WangPan115TaskPlugin);
        pluginManager2.register(TranslatePlugin);
        pluginManager2.register(WantAndWatchedVideosPlugin);
        pluginManager2.register(MagnetHubPlugin);
        pluginManager2.register(ScreenShotPlugin);
        pluginManager2.register(BlacklistPlugin);
        pluginManager2.register(FavoriteActressesPlugin);
        pluginManager2.register(NewVideoPlugin);
        pluginManager2.register(TaskPlugin);
    }
    if (isJavBus) {
        pluginManager2.register(ListPagePlugin);
        pluginManager2.register(ListPageButtonPlugin);
        pluginManager2.register(SettingPlugin);
        pluginManager2.register(HistoryPlugin);
        pluginManager2.register(AutoPagePlugin);
        pluginManager2.register(ImageRecognitionPlugin);
        pluginManager2.register(BusNavBarPlugin);
        pluginManager2.register(CoverButtonPlugin);
        pluginManager2.register(WangPan115MatchPlugin);
        pluginManager2.register(BusImgPlugin);
        pluginManager2.register(BusDetailPagePlugin);
        pluginManager2.register(DetailPageButtonPlugin);
        pluginManager2.register(ReviewPlugin);
        pluginManager2.register(FilterTitleKeywordPlugin);
        pluginManager2.register(ActressInfoPlugin);
        pluginManager2.register(HighlightMagnetPlugin);
        pluginManager2.register(BusPreviewVideoPlugin);
        pluginManager2.register(MagnetHubPlugin);
        pluginManager2.register(ScreenShotPlugin);
        pluginManager2.register(OtherSitePlugin);
        pluginManager2.register(WangPan115TaskPlugin);
        pluginManager2.register(TranslatePlugin);
        pluginManager2.register(BlacklistPlugin);
        pluginManager2.register(TaskPlugin);
    }
    hostname.includes("javtrailers") && pluginManager2.register(JavTrailersPlugin);
    hostname.includes("subtitlecat") && pluginManager2.register(SubTitleCatPlugin);
    return pluginManager2;
}();

pluginManager.processCss().then();

!async function() {
    window.isDetailPage = function() {
        let href = window.location.href;
        return isJavDb ? href.split("?")[0].includes("/v/") : !!isJavBus && $("#magnet-table").length > 0;
    }();
    window.isListPage = function() {
        let href = window.location.href;
        return isJavDb ? $(".movie-list").length > 0 || href.includes("search_advanced") : !!isJavBus && $(".masonry > div .item").length > 0;
    }();
    window.isFc2Page = function() {
        let href = window.location.href;
        return href.includes("search_advanced?type=3") || href.includes("search_advanced?type=100");
    }();
    isJavDb && /(^|;)\s*locale\s*=\s*en\s*($|;)/i.test(document.cookie) && show.error("请切换到中文语言下才可正常使用本脚本", {
        duration: -1
    });
    pluginManager.processPlugins().then();
}();

})();
