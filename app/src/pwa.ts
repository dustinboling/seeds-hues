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
