/**
 * Safari 13.1 compatibility snippet, inlined in <head> by the root layout
 * before any bundle loads. Mirrors app/src/pwa.ts `buildSafari13Script`:
 * guarded polyfills for runtime APIs Safari 13.1 lacks that shipped code
 * may call (String.prototype.replaceAll, Array/String.prototype.at,
 * Object.hasOwn, Promise.any, AbortSignal.timeout, structuredClone), plus
 * flexbox-gap detection that tags <html> with `.no-flex-gap` only where
 * flex gap is missing (the PostCSS fallbacks in scripts/safari13-postcss.mjs
 * key off it). ES5 on purpose: inline scripts bypass the bundler, and the
 * browserslist pin ("safari 13.1" in package.json) lowers syntax instead.
 * The gap measurement runs against document.body, deferred to
 * DOMContentLoaded while this <head> script runs before <body> exists:
 * a <head> subtree is never laid out, so measuring there always reads
 * scrollHeight 0 and would tag every browser (the PR #156 gate F1
 * defect). Both jobs are no-ops in modern browsers.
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
