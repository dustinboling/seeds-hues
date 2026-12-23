import { sysValue } from "./design-system/tokens.js";

/**
 * PWA registration snippet. The shell inlines this exact script (production
 * builds only); the PWA assertion matches it in the built HTML, so the
 * registration code and its proof cannot drift apart.
 */
export const SW_URL = "/sw.js";

/**
 * Idempotent registration: no-ops where service workers are unsupported.
 * The one-time controllerchange reload is only a complement to the service
 * worker's network-first navigations (src/sw/sw.ts): it rescues a tab that
 * was already open, uncontrolled-by-the-new-worker, when a deploy's worker
 * took over — guarded to pages that already had a controller, so a first
 * install never reloads, and one-shot so it cannot loop.
 */
export function buildRegistrationScript(): string {
  return (
    `if("serviceWorker" in navigator){` +
    `var hadController=!!navigator.serviceWorker.controller;var reloading=false;` +
    `navigator.serviceWorker.addEventListener("controllerchange",function(){` +
    `if(hadController&&!reloading){reloading=true;window.location.reload();}});` +
    `window.addEventListener("load",function(){` +
    `navigator.serviceWorker.register("${SW_URL}").catch(function(){})` +
    `})}`
  );
}

/** "#f7f1de" → "rgb(247, 241, 222)" — the serialization getComputedStyle returns. */
function hexToComputedRgb(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/**
 * Self-healing shell snippet, inlined in <head> (production builds only,
 * asserted in the built HTML like the registration snippet above).
 *
 * The failure it heals (2026-12-18, again 2026-12-23): a browser renders a
 * STALE shell — an older build's HTML, served from a precache, an HTTP
 * cache, or an in-app browser's own store — whose hashed CSS/JS the live
 * deployment no longer serves (404 + nosniff), so the page renders
 * completely unstyled and its bundles never run. This inline script is
 * the only code guaranteed present in that shell, so it does the rescue:
 * on window load (stylesheets settled: a failed one still completes the
 * load event) it probes whether the shell stylesheet actually applied —
 * shell.css paints <html> with the sys.color.bg ground, so a computed
 * background other than that ground means the stylesheet never landed —
 * and, if not, performs ONE hard reload against the live deployment via a
 * cache-busting query (`__shell_css_heal=<ts>` changes the URL, so no
 * cache layer can answer it with the stale shell again).
 *
 * Loop safety, two independent guards: a sessionStorage flag set before
 * the reload (and cleared by the next styled load, so a later deploy in
 * the same session can heal again), and the bust parameter itself, for
 * browsers where sessionStorage throws (old Safari private mode). A page
 * that is STILL unstyled after the heal reload is left alone — the
 * service worker's /offline-only navigation fallback is the remaining
 * line of defence, not a reload loop. /offline itself is skipped:
 * reloading the fallback the worker just served cannot help.
 *
 * ES5 on purpose, like the Safari 13 snippet below: inline scripts
 * bypass the bundler, and a stale shell may be rendered by exactly the
 * old browsers this site still supports.
 */
export function buildSelfHealScript(): string {
  const ground = hexToComputedRgb(sysValue("sys.color.bg"));
  return (
    `(function(){` +
    `var KEY="shell-css-heal",PARAM="__shell_css_heal";` +
    `function stored(){try{return window.sessionStorage.getItem(KEY);}catch(e){return null;}}` +
    `function store(){try{window.sessionStorage.setItem(KEY,"1");}catch(e){}}` +
    `function clear(){try{window.sessionStorage.removeItem(KEY);}catch(e){}}` +
    `function busted(){return window.location.search.indexOf(PARAM+"=")!==-1;}` +
    `function strip(){` +
    `var parts=window.location.search.replace(/^\\?/,"").split("&");var kept=[];` +
    `for(var i=0;i<parts.length;i++){if(parts[i]&&parts[i].indexOf(PARAM+"=")!==0)kept.push(parts[i]);}` +
    `try{window.history.replaceState(window.history.state,"",window.location.pathname+(kept.length?"?"+kept.join("&"):"")+window.location.hash);}catch(e){}` +
    `}` +
    `function check(){` +
    `if(window.location.pathname.indexOf("/offline")===0)return;` +
    `var bg="";try{bg=window.getComputedStyle(document.documentElement).backgroundColor;}catch(e){}` +
    `if(bg==="${ground}"){clear();if(busted())strip();return;}` +
    `if(stored()||busted())return;` +
    `store();` +
    `var sep=window.location.search?"&":"?";` +
    `window.location.replace(window.location.pathname+window.location.search+sep+PARAM+"="+new Date().getTime()+window.location.hash);` +
    `}` +
    `if(document.readyState==="complete"){check();}else{window.addEventListener("load",check);}` +
    `})()`
  );
}

/**
 * Safari 13.1 compatibility snippet, inlined in <head> before any bundle
 * loads. Two jobs, both no-ops in modern browsers:
 *
 * 1. Polyfill the runtime APIs Safari 13.1 lacks that shipped code (ours
 *    rewritten in source; deps like Vike/React internals) may call:
 *    String.prototype.replaceAll, Array/String.prototype.at,
 *    Object.hasOwn, Promise.any, AbortSignal.timeout, structuredClone.
 *    Syntax-level gaps (logical assignment) are lowered by the
 *    safari13.1 esbuild target instead — this is ES5 on purpose, since
 *    inline scripts bypass the bundler.
 * 2. Feature-detect flexbox `gap` (unsupported until Safari 14.5; no
 *    @supports query distinguishes it) and tag <html> with `.no-flex-gap`
 *    so the PostCSS-generated margin fallbacks engage only there. The
 *    test element is measured in a laid-out tree — appended to <body>,
 *    deferred to DOMContentLoaded while this <head> script runs before
 *    <body> exists. A <head> subtree is never laid out, so measuring
 *    there always reads scrollHeight 0 and tags every browser (the
 *    PR #156 gate F1 defect).
 *
 * The regression guard (tests/build/safari13-compat.test.ts) asserts these
 * markers in the built HTML.
 */
export function buildSafari13Script(): string {
  return (
    `(function(){` +
    `if(!String.prototype.replaceAll){String.prototype.replaceAll=function(s,r){` +
    `if(s instanceof RegExp){if(!s.global)throw new TypeError("String.prototype.replaceAll called with a non-global RegExp argument");return String(this).replace(s,r);}` +
    `return String(this).split(String(s)).join(String(r));};}` +
    `if(!Array.prototype.at){Array.prototype.at=function(n){var len=this.length;var i=Math.trunc(Number(n))||0;if(i<0)i+=len;return i<0||i>=len?undefined:this[i];};}` +
    `if(!String.prototype.at){String.prototype.at=function(n){var len=this.length;var i=Math.trunc(Number(n))||0;if(i<0)i+=len;return i<0||i>=len?undefined:this[i];};}` +
    `if(!Object.hasOwn){Object.hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k);};}` +
    `if(typeof Promise!=="undefined"&&!Promise.any){Promise.any=function(ps){return new Promise(function(resolve,reject){var list=Array.from(ps);if(list.length===0){var e0=new Error("All promises were rejected");e0.name="AggregateError";e0.errors=[];reject(e0);return;}var left=list.length;var errs=new Array(list.length);list.forEach(function(p,idx){Promise.resolve(p).then(resolve,function(err){errs[idx]=err;left--;if(left===0){var e1=new Error("All promises were rejected");e1.name="AggregateError";e1.errors=errs;reject(e1);}});});});};}` +
    `if(typeof AbortSignal!=="undefined"&&!AbortSignal.timeout&&typeof AbortController!=="undefined"){AbortSignal.timeout=function(ms){var c=new AbortController();setTimeout(function(){c.abort();},ms);return c.signal;};}` +
    `if(typeof structuredClone==="undefined"&&typeof window!=="undefined"){window.structuredClone=function(v){return JSON.parse(JSON.stringify(v));};}` +
    `var detectFlexGap=function(){` +
    `try{var d=document.createElement("div");d.style.cssText="display:flex;flex-direction:column;gap:1px;padding:0;margin:0;border:0";` +
    `d.innerHTML="<div style=\\"height:0px\\"></div><div style=\\"height:0px\\"></div>";` +
    `document.body.appendChild(d);var ok=d.scrollHeight===1;document.body.removeChild(d);` +
    `if(!ok)document.documentElement.className+=" no-flex-gap";}` +
    `catch(e){document.documentElement.className+=" no-flex-gap";}};` +
    `if(document.body){detectFlexGap();}else{document.addEventListener("DOMContentLoaded",detectFlexGap);}` +
    `})()`
  );
}
