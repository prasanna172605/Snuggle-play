/* SPDX-License-Identifier: AGPL-3.0-or-later */
/* Snuggle Play presentation overlay. No access-control, media, or playback code. */
(function () {
  'use strict';
  if (window.__SP_UI_REVISION393__) return;
  window.__SP_UI_REVISION393__ = true;
  const cfg = window.SnugglePlayUI || {};
  const STYLE_ID = 'sp-ui-revision393-style';
  const SOCIAL = {
    instagram: 'https://www.instagram.com/__prasannaaah__?knvt=cnljeGJ6aXdmNTh5',
    github: 'https://github.com/prasanna172605',
    project: 'https://github.com/prasanna172605/Snuggle-play'
  };
  const PROVIDERS = [
    { key: 'nf', name: 'Netflix', color: '#e50914', mark: 'N' },
    { key: 'pv', name: 'Prime Video', color: '#00a8e1', mark: 'P' },
    { key: 'hs', name: 'Hotstar', color: '#38bdf8', mark: '✦' },
    { key: 'zee5', name: 'Zee5', color: '#9d62e9', mark: 'Z5' },
    { key: 'sonyliv', name: 'SonyLIV', color: '#564bca', mark: 'S' }
  ];
  const SVG_SEARCH = '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4 4"/></svg>';
  let selected = 'nf';
  let modal = null;
  let lastFocus = null;
  let booted = false;
  let timer = 0;
  let scrollFrame = 0;
  let lastScrollTop = 0;
  let compact = false;
  function mode(){
    const h=document.documentElement;
    const u=(h.getAttribute('data-nm-ui')||'').toLowerCase();
    if(u==='nothing'||u==='material')return u;
    if(u==='default'||u==='liquid'||h.classList.contains('nm-liquid-glass'))return 'glass';
    return 'material';
  }
  function syncNavMode(){const h=document.documentElement,m=mode();if(h.dataset.spNavMode!==m)h.dataset.spNavMode=m;return m;}

  const GENRES=['Bollywood','Hollywood','Korean','Kollywood','Action','Comedy','Horror','Thriller','Romance','Animation','Crime'];

  const sheetCSS = `
html { --sp-fg:#f8f7fb; --sp-dim:#c6bdca; --sp-surface:#211b26; --sp-border:rgba(255,255,255,.14); --sp-accent:#ec5379; }
html.nm-theme-light {--sp-fg:#211c28;--sp-dim:#665e70;--sp-surface:#fff;--sp-border:rgba(20,14,25,.13);--sp-accent:#b4144c}
html.nm-theme-amoled {--sp-surface:#101012}
.account,.profile-icon,#nm-profile-pop,.telemsg,.telegram-btn2222222,.telegram-msg,
a[href*="t.me/"],a[href*="telegram.me/"],a[href*="telegram.org/"],
img[alt*="counter hit" i],img[alt*="xanga" i],.nm-dock-n-wrap {display:none!important}
.sp-hidden-old{display:none!important}
#nm-floating-dock .nm-dock-center{display:flex!important;pointer-events:auto!important}
#nm-floating-dock .nm-dock-center-halo{display:none!important}
#sp-nav-search{display:flex!important; flex-direction:column;align-items:center;justify-content:center;gap:4px; width:100%;height:100%;border:0;background:none;color:inherit;cursor:pointer;touch-action:manipulation}
#sp-nav-search svg{display:block}
#sp-nav-search .nm-dock-icon {margin:0}
#sp-nav-search:focus-visible,#sp-provider-button:focus-visible,.sp-action:focus-visible{outline:2px solid var(--sp-accent);outline-offset:3px}
#sp-provider-button{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:5px 10px;border:1px solid var(--sp-border);border-radius:999px;color:var(--sp-fg);font:600 12px/1.15 system-ui,sans-serif;background:rgba(22,20,26,.68);-webkit-backdrop-filter:blur(13px);backdrop-filter:blur(13px);white-space:nowrap;cursor:pointer}
html.nm-theme-light #sp-provider-button{background:rgba(255,255,255,.8)}
.sp-provider-mark{display:inline-flex;align-items:center;justify-content:center;flex:0 0 24px;height:24px;border-radius:8px;color:#fff;font:bold 17px/1 system-ui,sans-serif;background:var(--brand-color)}
.sp-provider-mark[data-provider="nf"]{background:#191919;color:#e50914}
.sp-provider-mark[data-provider="pv"]{background:#00a8e1;font-size:15px}
.sp-provider-mark[data-provider="hs"]{background:#192d59;color:#38bdf8}
#sp-provider-button .sp-caret{font-size:13px;opacity:.74}
#sp-ui-modal{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.60);font-family:system-ui,sans-serif;color:var(--sp-fg)}
#sp-ui-modal[hidden]{display:none!important}
.sp-modal-panel{position:relative;box-sizing:border-box;width:min(100%,400px);max-height:calc(100dvh - 40px);overflow:auto;padding:24px;border:1px solid var(--sp-border);border-radius:28px;background:var(--sp-surface);box-shadow:0 24px 60px rgba(0,0,0,.42)}
.sp-modal-close{position:absolute;right:12px;top:12px;width:38px;height:38px;border:1px solid var(--sp-border);border-radius:50%;color:var(--sp-fg);background:transparent;font:20px/1 system-ui;cursor:pointer}
.sp-brand-icon{display:block;width:76px;height:76px;border-radius:20px;object-fit:contain;margin:4px auto 14px}
.sp-about-kicker{margin:4px 0;color:var(--sp-accent);font-size:11px;letter-spacing:.19em;text-transform:uppercase;font-weight:800;text-align:center}
.sp-title{font:700 26px/1.12 system-ui,sans-serif;color:var(--sp-fg);margin:4px 0 10px}
.sp-about .sp-title,.sp-about .sp-subtitle{text-align:center}
.sp-subtitle{color:var(--sp-dim);font-size:13px;line-height:1.5;margin:0 0 20px}
.sp-meta{display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-top:1px solid var(--sp-border);font-size:13px;color:var(--sp-dim)}
.sp-meta strong{font-size:14px;color:var(--sp-fg)}
.sp-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.sp-action{box-sizing:border-box;display:flex;gap:8px;align-items:center;justify-content:center;text-decoration:none!important;background:rgba(127,127,127,.10);border:1px solid var(--sp-border);border-radius:16px;min-height:48px;padding:10px;color:var(--sp-fg)!important;font-weight:650;font-size:13px;cursor:pointer}
.sp-provider-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;justify-content:flex-start;margin:9px 0;padding:13px}
.sp-provider-row .sp-provider-name{flex:1;font-size:14px}.sp-provider-row .sp-provider-availability{font-size:11px;color:var(--sp-dim)}
.sp-provider-row[aria-disabled="true"]{opacity:.56;cursor:not-allowed}
.sp-provider-row .sp-provider-mark{width:36px;height:36px;flex-basis:36px;font-size:23px;border-radius:11px}
.sp-note{font-size:12px;line-height:1.5;color:var(--sp-dim);margin-top:16px}
#search{color:var(--sp-fg)!important;background:var(--sp-surface)!important}
#search .sp-search-heading{box-sizing:border-box;padding:10px 20px 4px;font:800 clamp(27px,7vw,34px)/1.1 system-ui;color:var(--sp-fg);letter-spacing:-.04em}
#search .search-box{margin:10px 16px 16px!important;border-radius:22px!important;background:rgba(128,128,128,.13)!important;border:1px solid var(--sp-border)!important;box-shadow:none!important;min-height:52px!important;display:flex;align-items:center;gap:8px}
#search .search-box input{min-height:50px!important;font:600 16px/1.2 system-ui!important;color:var(--sp-fg)!important}
#search .search-box input::placeholder{color:var(--sp-dim)!important}
#search .btn-search-close{background:rgba(128,128,128,.15)!important;border-color:var(--sp-border)!important}
#search .top-search-solo{box-sizing:border-box;display:flex!important;align-items:center;gap:12px;margin:8px 14px!important;padding:9px!important;min-height:90px;border-radius:18px!important;border:1px solid var(--sp-border)!important;background:rgba(128,128,128,.08)!important;color:var(--sp-fg)!important;overflow:hidden}
#search .top-search-solo img{object-fit:cover!important;border-radius:12px!important;width:54px!important;max-width:54px!important;height:76px!important;flex-shrink:0}
#search .top-search-poster{flex:0 0 auto}
#search .top-search-solo .top-search-play{flex:0 0 38px;border:1px solid var(--sp-border)!important;border-radius:50%!important}
#search .search-p{margin:12px 16px!important;background:transparent!important;color:var(--sp-dim)!important;font-weight:700!important}
html[data-nm-ui="nothing"] #search .sp-search-heading{font-family:var(--nt-dot-font),system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}
html[data-nm-ui="nothing"] .sp-title,html[data-nm-ui="nothing"] #sp-provider-button{font-family:var(--nt-dot-font),system-ui,sans-serif}
/* Layered translucent glass highlight; this is a WebView effect, not shader refraction. */
html.nm-liquid-glass:not([data-nm-ui="nothing"]) #nm-floating-dock:not(.nm-dock-hidden) {
  background:linear-gradient(154deg,rgba(255,255,255,.17) 0%,rgba(255,255,255,.04) 35%,rgba(0,0,0,.26) 77%),rgba(20,12,24,.25)!important;
  -webkit-backdrop-filter:blur(20px) saturate(165%) contrast(108%)!important;
  backdrop-filter:blur(20px) saturate(165%) contrast(108%)!important;
  border:1px solid rgba(255,255,255,.31)!important;
  box-shadow: inset 0 1.5px 1px rgba(255,255,255,.48),inset 0 -1px 1px rgba(255,255,255,.12),0 9px 26px rgba(0,0,0,.34)!important;
}
html.nm-liquid-glass.nm-theme-light:not([data-nm-ui="nothing"]) #nm-floating-dock:not(.nm-dock-hidden) {
  background:linear-gradient(154deg,rgba(255,255,255,.65),rgba(255,255,255,.20) 72%),rgba(240,227,235,.15)!important;
  border-color:rgba(255,255,255,.78)!important;
  box-shadow:inset 0 1.5px 1px rgba(255,255,255,.9),0 9px 26px rgba(43,22,46,.13)!important;
}
#nm-floating-dock[data-sp-nav="1"]{
  transition: width 300ms cubic-bezier(.2,.85,.22,1),height 300ms cubic-bezier(.2,.85,.22,1),padding 300ms ease,transform 620ms cubic-bezier(.16,1,.3,1),opacity 380ms ease,visibility 0s linear 0s!important;
}
#nm-floating-dock[data-sp-nav="1"].sp-dock-compact:not(.nm-dock-hidden){
  width: min(calc(100% - 36px), 310px)!important;
  height:52px!important; padding:0 6px!important;
}
#nm-floating-dock[data-sp-nav="1"].sp-dock-compact .nm-dock-icon {margin-bottom:0!important}
#nm-floating-dock[data-sp-nav="1"] .nm-dock-label{transition:opacity 180ms ease,transform 220ms ease,color 220ms ease,max-height 220ms ease!important;max-height:22px;overflow:hidden}
#nm-floating-dock[data-sp-nav="1"].sp-dock-compact .nm-dock-label{opacity:0!important;transform:translateY(5px);max-height:0!important;margin:0!important}
@media(prefers-reduced-motion:reduce){#nm-floating-dock[data-sp-nav="1"]{transition:none!important}#sp-ui-modal,#sp-nav-search,#sp-provider-button{transition:none!important;animation:none!important}}

/* Revision: legacy search stays callable but is never shown. */
html body .sp-hidden-old{display:none!important;visibility:hidden!important}
html body .search-container .searchIcon.sp-callable-search,html body #header .search-container .searchIcon.sp-callable-search,html body header .search-container .searchIcon.sp-callable-search{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;clip-path:inset(50%)!important;overflow:hidden!important;opacity:0!important;pointer-events:none!important;border:0!important}
html body .search-container #sp-header-settings{
  display:inline-flex!important;align-items:center;justify-content:center;width:42px;height:42px;flex:0 0 42px;min-width:42px;border:1px solid var(--sp-border);border-radius:50%;background:rgba(127,127,127,.15);color:var(--sp-fg);cursor:pointer;
}
#sp-provider-strip{display:block!important;box-sizing:border-box;width:100%;padding:8px 12px}
#sp-provider-strip .sp-provider-rail{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 0;scroll-snap-type:x proximity;overscroll-behavior-x:contain}
#sp-provider-strip .sp-provider-rail::-webkit-scrollbar{display:none}
.sp-provider-chip{display:inline-flex;align-items:center;gap:7px;flex-shrink:0;scroll-snap-align:start;min-height:40px;padding:6px 12px 6px 7px;border:1px solid var(--sp-border);border-radius:999px;background:rgba(127,127,127,.13);color:var(--sp-fg);font:650 12px/1.2 system-ui;cursor:pointer}
.sp-provider-chip[aria-pressed="true"]{border-color:var(--sp-accent);background:color-mix(in srgb,var(--sp-accent) 24%,transparent)}
.sp-provider-tag{font:500 9px/1 system-ui;color:var(--sp-dim);white-space:nowrap}
.sp-provider-status{font:500 11px/1.35 system-ui;margin:6px 0;color:var(--sp-dim)}
.sp-provider-status[hidden]{display:none!important}
#sp-footer-links{box-sizing:border-box;margin:32px 12px 110px;padding:24px 18px;background:var(--sp-surface);border:1px solid var(--sp-border);border-radius:24px;color:var(--sp-fg)}
.sp-footer-title{font:750 23px/1.15 system-ui;margin:0;text-align:center}
.sp-footer-desc{font:400 13px/1.5 system-ui;color:var(--sp-dim);margin:9px 0 18px;text-align:center}
#sp-footer-links .sp-actions{margin:0}
.sp-dock-glass-bg{display:none;pointer-events:none}
#nm-floating-dock[data-sp-nav="2"] .sp-dock-selector{position:absolute;z-index:0;left:0;top:7px;bottom:7px;width:0;border-radius:28px;background:color-mix(in srgb,var(--sp-accent) 17%,rgba(127,127,127,.10));border:1px solid rgba(127,127,127,.15);pointer-events:none;transition:transform 360ms cubic-bezier(.18,.8,.22,1),width 260ms cubic-bezier(.18,.8,.22,1);box-sizing:border-box}
#nm-floating-dock[data-sp-nav="2"] .sp-dock-selector[hidden]{display:none!important}
#nm-floating-dock[data-sp-nav="2"] .nm-dock-follower,#nm-floating-dock[data-sp-nav="2"] #nm-dock-bar,#nm-floating-dock[data-sp-nav="2"] #nm-dock-ambient,#nm-floating-dock[data-sp-nav="2"] #nm-dock-top-ref,#nm-floating-dock[data-sp-nav="2"] .nm-dock-item.active:before{display:none!important}

#nm-floating-dock[data-sp-nav="2"] [data-section="3"]{display:none!important}
#nm-floating-dock[data-sp-nav="2"] [data-section="0"]{grid-column:1;grid-row:1}
#nm-floating-dock[data-sp-nav="2"] [data-section="2"]{grid-column:2;grid-row:1}
#nm-floating-dock[data-sp-nav="2"] [data-section="1"]{grid-column:3;grid-row:1}
#nm-floating-dock[data-sp-nav="2"] .nm-dock-center{grid-column:4;grid-row:1}
#nm-floating-dock[data-sp-nav="2"] .nm-dock-item.active .nm-dock-icon,#nm-floating-dock[data-sp-nav="2"] .nm-dock-item.active .nm-dock-label{color:var(--sp-accent)!important;filter:none!important;text-shadow:none!important}
html[data-nm-ui="material"]{--sp-accent:var(--sp-material-primary,#d0bcff)}
html[data-nm-ui="nothing"]{--sp-accent:#d71921}
html:not(.nm-liquid-glass) #nm-floating-dock[data-sp-nav="2"],html[data-nm-ui="none"] #nm-floating-dock[data-sp-nav="2"],html[data-nm-ui="material"] #nm-floating-dock[data-sp-nav="2"],html[data-nm-ui="nothing"] #nm-floating-dock[data-sp-nav="2"]{
  left:0!important;bottom:0!important;transform:none;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:1fr!important;width:100%!important;max-width:none!important;height:70px!important;padding:0 10px!important;gap:0!important;border-radius:0!important;box-sizing:border-box;overflow:hidden;background:var(--sp-surface)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;border:none!important;border-top:1px solid var(--sp-border)!important;
}
html[data-nm-ui="material"] #nm-floating-dock[data-sp-nav="2"] .nm-dock-icon{padding:5px 12px;border-radius:999px}
html[data-nm-ui="material"] #nm-floating-dock[data-sp-nav="2"] .nm-dock-item.active .nm-dock-icon{background:transparent!important;box-shadow:none!important}
html[data-nm-ui="nothing"] #nm-floating-dock[data-sp-nav="2"] .nm-dock-label{font-family:NdotNM,var(--nt-dot-font),monospace!important;text-transform:uppercase}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"]:not(.nm-dock-hidden){
  --sp-main-gap:8px;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr)) 60px!important;column-gap:0;grid-template-rows:1fr;isolation:auto;width:min(calc(100% - 24px),390px)!important;height:62px!important;padding:0!important;overflow:visible!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-sizing:border-box;
  transition:width 320ms cubic-bezier(.2,.85,.22,1),height 300ms cubic-bezier(.2,.85,.22,1),transform 620ms cubic-bezier(.16,1,.3,1),opacity 380ms ease,visibility 0s linear 0s!important;
}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"] .sp-dock-glass-bg{
  display:block;position:absolute;z-index:-1;inset:0 calc(60px + var(--sp-main-gap)) 0 0;border-radius:999px;border:1px solid rgba(255,255,255,.32);background:linear-gradient(150deg,rgba(255,255,255,.18),rgba(255,255,255,.03) 38%,rgba(0,0,0,.24)),rgba(20,12,24,.25);backdrop-filter:blur(20px) saturate(165%);-webkit-backdrop-filter:blur(20px) saturate(165%);box-shadow:inset 0 1px 1px rgba(255,255,255,.50),0 9px 24px rgba(0,0,0,.24);pointer-events:none;
}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"] #sp-nav-search{
  width:58px;height:58px;border-radius:50%;border:1px solid rgba(255,255,255,.32);background:linear-gradient(150deg,rgba(255,255,255,.18),rgba(255,255,255,.03) 38%,rgba(0,0,0,.24)),rgba(20,12,24,.25);backdrop-filter:blur(20px) saturate(165%);-webkit-backdrop-filter:blur(20px) saturate(165%);box-shadow:inset 0 1px 1px rgba(255,255,255,.50),0 9px 24px rgba(0,0,0,.24);
}
html.nm-liquid-glass.nm-theme-light:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"] .sp-dock-glass-bg,html.nm-liquid-glass.nm-theme-light:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"] #sp-nav-search{background:linear-gradient(150deg,rgba(255,255,255,.8),rgba(255,255,255,.32)),rgba(245,235,242,.16)}

html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"] .nm-dock-follower,#nm-floating-dock[data-sp-nav="2"] #nm-dock-bar,#nm-floating-dock[data-sp-nav="2"] #nm-dock-ambient,#nm-floating-dock[data-sp-nav="2"] #nm-dock-top-ref,#nm-floating-dock[data-sp-nav="2"] .nm-dock-item.active:before{display:none!important}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"].sp-dock-compact:not(.nm-dock-hidden){grid-template-columns:1fr 60px!important;width:164px!important;height:56px!important}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"].sp-dock-compact [data-section="1"],html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"].sp-dock-compact [data-section="2"]{display:none!important}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"].sp-dock-compact .nm-dock-center{grid-column:2;grid-row:1}
html.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"].sp-dock-compact #sp-nav-search{width:54px;height:54px}
#nm-floating-dock[data-sp-nav="2"].sp-search-active #sp-nav-search .nm-dock-icon,#nm-floating-dock[data-sp-nav="2"].sp-search-active #sp-nav-search .nm-dock-label{color:var(--sp-accent)!important}
#search .hd-onoff-1{box-sizing:border-box;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:16px;min-height:52px;margin:8px 16px 18px!important;padding:12px 15px!important;border-radius:18px!important;border:1px solid var(--sp-border)!important;background:rgba(128,128,128,.10)!important;color:var(--sp-fg)!important;font:650 14px/1.3 system-ui}
#search .hd-onoff-1 p,#search .hd-onoff-1 label{margin:0!important;color:var(--sp-fg)!important;font-size:14px!important}
#search .hd-onoff-1.sp-plain-toggle input[type="checkbox"]{appearance:none!important;-webkit-appearance:none!important;display:block!important;width:44px!important;height:26px!important;min-width:44px;flex:0 0 44px;position:relative!important;border-radius:999px!important;border:1px solid var(--sp-border)!important;background:#655b68!important;margin:0!important;cursor:pointer}
#search .hd-onoff-1.sp-plain-toggle input[type="checkbox"]:before{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform 180ms ease}
#search .hd-onoff-1.sp-plain-toggle input[type="checkbox"]:checked{background:var(--sp-accent)!important}
#search .hd-onoff-1.sp-plain-toggle input[type="checkbox"]:checked:before{transform:translateX(18px)}
#search .hd-onoff-1 .hd-onoff-slider,#search .hd-onoff-1 .slider{border-radius:999px!important}
#search #sp-search-genres{padding:6px 16px 18px;box-sizing:border-box}
#search #sp-search-genres[hidden]{display:none!important}
.sp-search-section-heading{font:750 19px/1.2 system-ui;margin:10px 0 12px;color:var(--sp-fg)}
.sp-genre-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
 .sp-genre-tile{position:relative;isolation:isolate;text-align:left;min-height:74px;padding:14px 13px;border:0;border-radius:12px;color:#fff;overflow:hidden;font:750 clamp(14px,4.2vw,18px)/1.2 system-ui;background:linear-gradient(120deg,#d73d4d,#772235);cursor:pointer}
.sp-genre-tile[data-color="1"]{background:linear-gradient(120deg,#397ed3,#18446e)}
.sp-genre-tile[data-color="2"]{background:linear-gradient(120deg,#d95f9d,#713569)}
.sp-genre-tile[data-color="3"]{background:linear-gradient(120deg,#219fa6,#17565e)}
.sp-genre-tile[data-color="4"]{background:linear-gradient(120deg,#d77537,#834326)}
.sp-genre-tile[data-color="5"]{background:linear-gradient(120deg,#408e66,#1d5c46)}
.sp-genre-tile[data-color="6"]{background:linear-gradient(120deg,#9158ca,#492c79)}
.sp-genre-tile[data-color="7"]{background:linear-gradient(120deg,#3989a3,#254d79)}
.sp-genre-tile[data-color="8"]{background:linear-gradient(120deg,#d66c82,#903a59)}
.sp-genre-tile[data-color="9"]{background:linear-gradient(120deg,#b98a2a,#715625)}
.sp-genre-tile[data-color="10"]{background:linear-gradient(120deg,#66788c,#354456)}
html[data-nm-ui="nothing"] #search .sp-genre-tile{background:#121212!important;border-radius:10px!important;font-family:NdotNM,var(--nt-dot-font),monospace!important}
html[data-nm-ui="material"] #search .sp-genre-tile{background:var(--sp-material-card,#49454f)!important;color:var(--sp-material-primary,#d0bcff)!important}
#search .top-search-solo{display:flex!important;flex-direction:row!important;align-items:center;min-height:86px;margin:8px 16px!important;padding:8px 10px!important;border:0!important;background:rgba(128,128,128,.09)!important;border-radius:12px!important}
#search .top-search-solo img{width:120px!important;max-width:40%!important;height:70px!important;object-fit:cover!important;border-radius:9px!important}
#search .top-search-solo .top-search-play{margin-left:auto;min-width:34px;min-height:34px}


/* Revision 2: floating bars in all three UI modes. */
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"]:not(.nm-dock-hidden){
 position:fixed!important;left:50%!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;width:min(calc(100% - 24px),390px)!important;max-width:none!important;height:62px!important;padding:0!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:1fr!important;gap:0!important;border-radius:999px!important;transform:translateX(-50%)!important;overflow:visible!important;isolation:auto;box-sizing:border-box;touch-action:pan-y!important;
}
html[data-sp-nav-mode="material"] #nm-floating-dock[data-sp-nav="2"]:not(.nm-dock-hidden){background:var(--sp-material-card,#49454f)!important;border:1px solid var(--sp-border)!important;box-shadow:0 6px 22px #0003!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html[data-sp-nav-mode="nothing"] #nm-floating-dock[data-sp-nav="2"]:not(.nm-dock-hidden){background:#111!important;border:1px solid #3a373e!important;box-shadow:0 6px 22px #0005!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"]:not(.nm-dock-hidden){grid-template-columns:repeat(3,minmax(0,1fr)) 60px!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;--sp-main-gap:8px}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"] .sp-dock-glass-bg{display:block!important;position:absolute;z-index:-1;inset:0 calc(60px + var(--sp-main-gap)) 0 0!important;border-radius:999px!important;border:1px solid rgba(255,255,255,.32);background:linear-gradient(150deg,rgba(255,255,255,.18),rgba(255,255,255,.03) 38%,rgba(0,0,0,.24)),rgba(20,12,24,.25);backdrop-filter:blur(20px) saturate(165%);-webkit-backdrop-filter:blur(20px) saturate(165%);box-shadow:inset 0 1px 1px rgba(255,255,255,.50),0 9px 24px rgba(0,0,0,.24);pointer-events:none!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"] #sp-nav-search{width:58px!important;height:58px!important;border-radius:50%!important;border:1px solid rgba(255,255,255,.32)!important;background:linear-gradient(150deg,rgba(255,255,255,.18),rgba(255,255,255,.03) 38%,rgba(0,0,0,.24)),rgba(20,12,24,.25)!important;backdrop-filter:blur(20px) saturate(165%);-webkit-backdrop-filter:blur(20px) saturate(165%);box-shadow:inset 0 1px 1px rgba(255,255,255,.50),0 9px 24px rgba(0,0,0,.24)}
html[data-sp-nav-mode="glass"].nm-theme-light #nm-floating-dock[data-sp-nav="2"] .sp-dock-glass-bg,html[data-sp-nav-mode="glass"].nm-theme-light #nm-floating-dock[data-sp-nav="2"] #sp-nav-search{background:linear-gradient(150deg,rgba(255,255,255,.8),rgba(255,255,255,.32)),rgba(245,235,242,.16)!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .nm-dock-item,html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .nm-dock-center{touch-action:pan-y!important;min-width:0!important;overflow:hidden!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .nm-dock-icon,html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .nm-dock-label{color:var(--sp-dim)!important;background:transparent!important;box-shadow:none!important;text-shadow:none!important;filter:none!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item.active,#sp-nav-search[aria-pressed="true"]) .nm-dock-icon,html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item.active,#sp-nav-search[aria-pressed="true"]) .nm-dock-label{color:var(--sp-accent)!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"].sp-search-active .nm-dock-item .nm-dock-icon{color:var(--sp-dim)!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .nm-dock-label{display:none!important;max-height:0!important;opacity:0!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item.active,#sp-nav-search[aria-pressed="true"]) .nm-dock-label{display:block!important;max-height:18px!important;opacity:1!important;line-height:1.1!important;font-size:10px!important;transform:none!important;white-space:nowrap}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"].sp-search-active .nm-dock-item .nm-dock-label{display:none!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact:not(.nm-dock-hidden){grid-template-columns:1fr 60px!important;width:136px!important;height:56px!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact :is([data-section="1"],[data-section="2"]){display:none!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact .nm-dock-center{grid-column:2;grid-row:1}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact .nm-dock-label,html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact #sp-nav-search .nm-dock-label{display:none!important;max-height:0!important;opacity:0!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact #sp-nav-search{width:54px!important;height:54px!important}
#nm-floating-dock[data-sp-nav="2"].sp-dock-dragging .sp-dock-selector{transition:none!important;pointer-events:none!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .sp-dock-selector{pointer-events:none!important}
html[data-sp-nav-mode] #search .sp-original-close{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;opacity:0!important;overflow:hidden!important;clip-path:inset(50%)!important;pointer-events:none!important}
#sp-search-toolbar{position:relative;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:12px 16px 8px}
#sp-search-back{display:flex;align-items:center;justify-content:center;flex:0 0 42px;width:42px;height:42px;padding:0;border:1px solid var(--sp-border);border-radius:50%;background:rgba(128,128,128,.13);color:var(--sp-fg);cursor:pointer}
#sp-search-back:disabled{opacity:.48;cursor:default}
html[data-sp-nav-mode] #search #sp-search-toolbar .search-box{flex:1 1 0;min-width:0;width:auto!important;margin:0!important;padding:3px 10px!important;min-height:48px!important;max-width:none!important;border-radius:999px!important;box-sizing:border-box;background:rgba(128,128,128,.12)!important}
html[data-sp-nav-mode] #search #sp-search-toolbar .search-box input{width:100%!important;min-width:0!important;margin:0!important;min-height:42px!important;background:transparent!important;border:0!important;padding:0 5px!important;box-shadow:none!important}
html[data-sp-nav-mode] #search .hd-onoff-1{display:flex!important;align-items:center!important;justify-content:space-between!important;flex-wrap:nowrap!important;gap:14px!important;min-height:56px!important;padding:12px 15px!important;margin:8px 16px 18px!important;border-radius:18px!important}
html[data-sp-nav-mode] #search .hd-onoff-1 :is(.hd-onoff-slider,.slider,[role="switch"]){position:relative!important;display:block!important;flex:0 0 48px!important;width:48px!important;height:28px!important;border-radius:999px!important;overflow:visible!important;background:#68616b!important;border:1px solid var(--sp-border)!important;box-shadow:none!important;cursor:pointer}
html[data-sp-nav-mode] #search .hd-onoff-1 :is(.hd-onoff-slider,.slider,[role="switch"]):before{content:''!important;position:absolute!important;top:3px!important;left:3px!important;width:20px!important;height:20px!important;border-radius:50%!important;background:#fff!important;transform:none!important;transition:transform 180ms ease!important;box-shadow:none!important}
html[data-sp-nav-mode] #search .hd-onoff-1[data-sp-toggle-state="true"] :is(.hd-onoff-slider,.slider,[role="switch"]){background:var(--sp-accent)!important}
html[data-sp-nav-mode] #search .hd-onoff-1[data-sp-toggle-state="true"] :is(.hd-onoff-slider,.slider,[role="switch"]):before{transform:translateX(19px)!important}
html.sp-browse-ready{height:auto!important;min-height:100%!important;overflow-y:auto!important;overflow-x:hidden!important}
html.sp-browse-ready body{height:auto!important;min-height:100dvh!important;max-height:none!important;overflow-y:visible!important;overflow-x:hidden!important}
html.sp-browse-ready .sp-browse-shell{height:auto!important;min-height:100dvh!important;max-height:none!important;overflow-y:visible!important}

/* Revision 3: harden against upstream late style sheets and fixed nested search. */
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact:not(.nm-dock-hidden){width:126px!important;grid-template-columns:62px 56px!important;column-gap:8px!important;gap:0 8px!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact .sp-dock-glass-bg{inset:0 64px 0 0!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact .nm-dock-item,html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"].sp-dock-compact #sp-nav-search{gap:0!important;padding:0!important;justify-content:center!important;align-items:center!important}
html #nm-floating-dock[data-sp-nav="2"][data-sp-compact="1"] .nm-dock-label{display:none!important;visibility:hidden!important;opacity:0!important;height:0!important;width:0!important;margin:0!important;padding:0!important}
html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"] .sp-dock-glass-bg,html[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"] #sp-nav-search{background:linear-gradient(175deg,rgba(255,255,255,.29),rgba(255,255,255,.075) 22%,rgba(23,15,30,.15) 60%,rgba(17,6,24,.28))!important;border:1px solid rgba(255,255,255,.48)!important;box-shadow:inset 0 2px 1px rgba(255,255,255,.40),inset 0 -1px 2px rgba(255,255,255,.20),0 8px 28px rgba(0,0,0,.34)!important}
html[data-sp-nav-mode="glass"].nm-theme-light #nm-floating-dock[data-sp-nav="2"] .sp-dock-glass-bg,html[data-sp-nav-mode="glass"].nm-theme-light #nm-floating-dock[data-sp-nav="2"] #sp-nav-search{background:linear-gradient(175deg,#ffffffe0,#ffffff42 25%,#e8dced33 70%,#aa849830)!important;border-color:#ffffffbb!important;}
html #nm-floating-dock[data-sp-nav="2"].sp-dock-dragging,html #nm-floating-dock[data-sp-nav="2"].sp-dock-dragging .sp-dock-selector{transition:none!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] .sp-dock-selector{z-index:1!important;top:5px!important;bottom:5px!important;box-shadow:inset 0 1px 1px #ffffff38,0 2px 5px #0002}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item,.nm-dock-center){z-index:3!important;position:relative!important}
html #search[data-sp-search-open="1"]{overflow-y:auto!important;overflow-x:hidden!important;position:fixed!important;top:0!important;bottom:0!important;height:auto!important;min-height:0!important;max-height:100dvh!important;overscroll-behavior-y:contain!important;box-sizing:border-box!important;padding-bottom:calc(26px + env(safe-area-inset-bottom,0px))!important;touch-action:pan-y!important;-webkit-overflow-scrolling:touch!important}
html #search[data-sp-search-open="1"] .sp-search-flow{position:static!important;overflow:visible!important;overflow-y:visible!important;height:auto!important;max-height:none!important;min-height:0!important;flex:0 0 auto!important;transform:none!important}
html #search #sp-search-toolbar .search-box{position:relative!important;display:flex!important;align-items:center!important;flex-direction:row!important;min-width:0!important;overflow:hidden!important}
html #search #sp-search-toolbar .search-box :is(.search-icon,.searchIcon,.search-svg,.fa-search,.fa-magnifying-glass,[data-sp-old-search-glyph]){display:none!important;visibility:hidden!important;pointer-events:none!important}
html #search #sp-search-toolbar .search-box input{position:static!important;transform:none!important;text-indent:0!important;flex:1 1 0!important;width:100%!important;padding:0 9px!important;margin:0!important;box-sizing:border-box!important}

/* Revision 4: stable Android touch travel and neutral foreground. */
html #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-icon,.nm-dock-label),html #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item.active,#sp-nav-search[aria-pressed="true"]) :is(.nm-dock-icon,.nm-dock-label){color:#fff!important;text-shadow:none!important;filter:none!important}
html #nm-floating-dock[data-sp-nav="2"] .nm-dock-icon svg{color:#fff!important}
html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"]:not(.nm-dock-hidden),html[data-sp-nav-mode] #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item,.nm-dock-center,#sp-nav-search){touch-action:none!important;-webkit-tap-highlight-color:transparent!important;user-select:none!important}
html #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item,.nm-dock-center,#sp-nav-search).nm-glisse-press,html #nm-floating-dock[data-sp-nav="2"] :is(.nm-dock-item,.nm-dock-center,#sp-nav-search):active{transform:none!important;scale:1!important}
html #nm-floating-dock[data-sp-nav="2"] .sp-dock-selector{background:rgba(255,255,255,.20)!important;border:1px solid rgba(255,255,255,.30)!important}
html #nm-floating-dock[data-sp-nav="2"].sp-dock-dragging .sp-dock-selector{background:rgba(255,255,255,.35)!important;border-color:rgba(255,255,255,.65)!important;box-shadow:inset 0 1px 3px #ffffff66,0 3px 8px #0004!important}
html[data-sp-native-glass-ready="1"][data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"] :is(.sp-dock-glass-bg,#sp-nav-search){background:transparent!important;border-color:transparent!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}

/* A search page occupies the real viewport, not the upstream sliding sheet. */
html[data-sp-search-page="1"] #search[data-sp-search-open="1"]{position:fixed!important;inset:0!important;left:0!important;right:0!important;top:0!important;bottom:0!important;width:100vw!important;max-width:100vw!important;height:auto!important;min-width:0!important;max-height:100dvh!important;box-sizing:border-box!important;margin:0!important;transform:none!important;transition:none!important;opacity:1!important;visibility:visible!important;overflow-y:auto!important;overflow-x:hidden!important;z-index:199990!important;padding-bottom:100px!important}
html[data-sp-search-page="1"] .sp-search-ancestor{transform:none!important;perspective:none!important;filter:none!important;contain:none!important;overflow:visible!important;clip-path:none!important;will-change:auto!important}
html[data-sp-search-page="1"] #nm-floating-dock[data-sp-nav="2"]{visibility:visible!important;opacity:1!important;pointer-events:auto!important;display:grid!important;transform:translateX(-50%)!important;z-index:200000!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;transition:none!important}
html[data-sp-search-page="1"] #sp-provider-space{display:none!important}
html[data-sp-search-page="1"] #search #sp-search-toolbar{width:100%!important;max-width:100%!important;box-sizing:border-box!important;position:relative!important;left:0!important;right:0!important;transform:none!important}
html[data-sp-search-page="1"] #search .search-box{left:auto!important;right:auto!important;transform:none!important}
html[data-sp-search-page="1"] #search .sp-search-flow{width:100%!important;max-width:100%!important;left:auto!important;right:auto!important}

html[data-sp-search-page="1"] #nm-floating-dock[data-sp-nav="2"] .nm-dock-item .nm-dock-label{display:none!important;opacity:0!important;visibility:hidden!important}
html[data-sp-search-page="1"] #nm-floating-dock[data-sp-nav="2"] #sp-nav-search .nm-dock-label{display:block!important;opacity:1!important;visibility:visible!important;max-height:18px!important}
html[data-sp-search-page="1"] #nm-floating-dock[data-sp-nav="2"] .nm-dock-item.active{background:none!important;box-shadow:none!important}

`;
  function mountStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const parent = document.head || document.documentElement;
    if (!parent) return;
    const style = document.createElement('style');
    style.id = STYLE_ID; style.textContent = sheetCSS;
    parent.appendChild(style);
  }
  function create(tag, cls, text) {
    const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n;
  }
  function action(label, href) {
    const a = create('a','sp-action',label); a.href=href; a.target='_blank'; a.rel='noopener noreferrer'; return a;
  }
  function button(cls, label) {
    const b = create('button', cls, label); b.type = 'button'; return b;
  }
  function mark(provider) {
    const m=create('span','sp-provider-mark',provider.mark);
    m.dataset.provider=provider.key; m.style.setProperty('--brand-color',provider.color);
    m.setAttribute('aria-hidden','true');
    return m;
  }
  function brandIcon() {
    const original = document.querySelector('.nav-logo img[data-nm-app-icon="1"], .nm-brand-logo img');
    const uri = window.__SP_BRAND_MARK__ || cfg.iconDataUri || (original && original.src);
    if (!uri || !/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(uri)) return null;
    const img=create('img','sp-brand-icon');
    img.alt='Snuggle Play'; img.src=uri; return img;
  }
  function closeModal() {
    if (modal) { modal.remove(); modal = null; }
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({preventScroll:true});
    lastFocus = null;
    if(typeof window.__SP_PROVIDER_REFRESH__==='function')window.__SP_PROVIDER_REFRESH__();
  }
  window.__SP_CLOSE_MODAL__ = function(){ if (!modal) return false; closeModal(); return true; };
  function beginModal(name, cls) {
    closeModal();
    if (!document.body) return null;
    lastFocus = document.activeElement;
    modal = create('div'); modal.id='sp-ui-modal';
    const panel=create('section','sp-modal-panel '+(cls||''));
    panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label',name);
    const dismiss=button('sp-modal-close','×'); dismiss.setAttribute('aria-label','Close'); dismiss.addEventListener('click',closeModal);
    panel.appendChild(dismiss); modal.appendChild(panel);
    modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
    document.body.appendChild(modal);
    if(typeof window.__SP_PROVIDER_REFRESH__==='function')window.__SP_PROVIDER_REFRESH__();
    dismiss.focus({preventScroll:true});
    return panel;
  }
  function openAbout() {
    const beforeModalDiagnostics=window.__SP_UI_DIAGNOSTIC__?.();
    const panel=beginModal('About Snuggle Play','sp-about');
    if (!panel) return;
    const icon=brandIcon(); if (icon) panel.appendChild(icon);
    panel.appendChild(create('p','sp-about-kicker','Entertainment, in one place'));
    panel.appendChild(create('h1','sp-title','Snuggle Play'));
    panel.appendChild(create('p','sp-subtitle','A customized media frontend for authorized sources.'));
    const author=create('div','sp-meta');author.append(create('span',null,'Developer'),create('strong',null,'Prasanna'));panel.append(author);
    const socials=create('div','sp-actions'); socials.append(action('Instagram',SOCIAL.instagram),action('GitHub',SOCIAL.github)); panel.append(socials);
    panel.appendChild(create('p','sp-note','Website not available yet.'));
    const copy=button('sp-action','Copy UI diagnostic');copy.addEventListener('click',async()=>{
      const data=JSON.stringify(beforeModalDiagnostics||window.__SP_UI_DIAGNOSTIC__?.()||{},null,2);
      try{await navigator.clipboard.writeText(data);copy.textContent='UI diagnostic copied';}
      catch(_){const field=create('textarea');field.setAttribute('aria-label','Local UI diagnostic');field.readOnly=true;field.value=data;field.style.cssText='width:100%;min-height:120px;box-sizing:border-box';panel.append(field);field.select();try{if(document.execCommand('copy'))copy.textContent='UI diagnostic copied';else copy.textContent='Select and copy diagnostic';}catch(_){copy.textContent='Select and copy diagnostic';}}
    });panel.append(copy);
  }
  // Only explicitly registered authorized catalog destinations are enabled.
  // The existing generic WebView's data-ott handler is not used or imitated.
  function getAuthorizedProvider(provider) {
    const value=cfg.authorizedCatalogs && cfg.authorizedCatalogs[provider.key];
    if (!value || value.authorized !== true || typeof value.open !== 'function') return null;
    return value;
  }
  function openSettings() {
    const oldButton=document.querySelector('#nm-floating-dock [data-section="3"]');
    if(oldButton) {oldButton.click();return;}
    // Preserve only the existing app settings UI entry point.
    const native=window.NetMirrorNative;
    if(native && typeof native.openNativeSettings==='function')native.openNativeSettings();
  }
  function installHeader() {
    const legacySearch=document.querySelector('.search-container .searchIcon');
    const anchor=legacySearch || document.querySelector('#header .search-container, header .search-container');
    if (legacySearch) {
      legacySearch.classList.remove('sp-hidden-old');
      legacySearch.classList.add('sp-callable-search');
      legacySearch.setAttribute('aria-hidden','true');
      legacySearch.tabIndex=-1;
    }
    if(anchor && !document.getElementById('sp-header-settings')){
      const b=button('','');
      b.id='sp-header-settings'; b.setAttribute('aria-label','Settings'); b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9.4 3.8h5.2l.7 2.4 2 .9 2.2-1.1 2.6 4.5-1.8 1.7v2.1l1.8 1.7-2.6 4.5-2.2-1.1-2 .9-.7 2.4H9.4l-.7-2.4-2-.9-2.2 1.1L1.9 16l1.8-1.7v-2.1l-1.8-1.7L4.5 6l2.2 1.1 2-.9z"/><circle cx="12" cy="13" r="3"/></svg>';
      b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openSettings();});
      if(anchor===legacySearch)anchor.insertAdjacentElement('afterend',b);else anchor.appendChild(b);
    }
    document.querySelectorAll('.nav-logo').forEach(n=>{
      n.setAttribute('aria-label','About Snuggle Play');
      const uri=window.__SP_BRAND_MARK__||cfg.iconDataUri;
      const img=n.querySelector('img');
      if(img && uri && /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,/i.test(uri)){
        if(img.getAttribute('src')!==uri)img.src=uri;
        img.alt='Snuggle Play';
        img.setAttribute('data-nm-app-icon','1');
      }
      for (const c of n.children) if(c.tagName!=='IMG' && norm(c.textContent).match(/^(netmirror|snuggle play)$/)) c.classList.add('sp-hidden-old');
    });
  }
  function enforceCompact(dock){
    if(!dock)return;
    const on=mode()==='glass'&&compact;
    dock.dataset.spCompact=on?'1':'0';
    dock.classList.toggle('sp-dock-compact',on);
    for(const label of dock.querySelectorAll('.nm-dock-label')){
      if(on){
        if(!label.hasAttribute('data-sp-compact-label')){
          label.dataset.spCompactLabel=label.style.getPropertyValue('display');
          label.dataset.spCompactPriority=label.style.getPropertyPriority('display');
        }
        if(label.style.getPropertyValue('display')!=='none'||label.style.getPropertyPriority('display')!=='important')label.style.setProperty('display','none','important');
      }else if(label.hasAttribute('data-sp-compact-label')){
        const v=label.dataset.spCompactLabel,p=label.dataset.spCompactPriority||'';
        if(v)label.style.setProperty('display',v,p);else label.style.removeProperty('display');
        delete label.dataset.spCompactLabel;delete label.dataset.spCompactPriority;
      }
    }
  }
  function installDock() {
    const dock=document.getElementById('nm-floating-dock');
    const center=dock&&dock.querySelector('.nm-dock-center');
    if(!center)return;
    if(!center.querySelector('#sp-nav-search')){
      const b=button('','');b.id='sp-nav-search';b.setAttribute('aria-label','Search');b.innerHTML='<span class="nm-dock-icon">'+SVG_SEARCH+'</span><span class="nm-dock-label">Search</span>';
      b.addEventListener('click',e=>{
        e.preventDefault();e.stopPropagation();const legacy=document.querySelector('.search-container .searchIcon');
        if(legacy){if(document.documentElement.dataset.spSearchPage==='1'){closeSearch();return;}searchClosingUntil=0;searchRequested=true;legacy.click();const sheet=document.getElementById('search');if(sheet){setSearchSelected(true);updateSearchSelected(sheet);}return;}
        const offline=document.getElementById('nm-off-search-inp');if(offline){offline.focus();return;}
      });
      center.replaceChildren(b);
    }
    if(dock.dataset.spNav!=='2'){
      dock.dataset.spNav='2';
      const backdrop=create('div','sp-dock-glass-bg');backdrop.setAttribute('aria-hidden','true');backdrop.setAttribute('inert','');
      dock.insertBefore(backdrop,dock.firstChild);
      const selector=create('div','sp-dock-selector');selector.setAttribute('aria-hidden','true');selector.setAttribute('inert','');dock.insertBefore(selector,backdrop.nextSibling);
      let drag=null,suppressUntil=0;
      const visibleTabs=()=>Array.from(dock.querySelectorAll('.nm-dock-item[data-section]:not([data-section="3"]),.nm-dock-center')).filter(n=>window.getComputedStyle(n).display!=='none'&&n.getBoundingClientRect().width>0);
      function renderSelector(){
        if(drag&&drag.moving)return;
        const active=dock.querySelector('.nm-dock-item.active[data-section]');
        const fallback=Number.isInteger(window.__NM_LAST_ROUTE_IDX__)?window.__NM_LAST_ROUTE_IDX__:0;
        const searchOn=dock.classList.contains('sp-search-active');
        if(searchOn&&mode()==='glass'){selector.hidden=true;return;}
        const target=searchOn?center:(mode()==='glass'&&compact?dock.querySelector('[data-section="0"]'):active)||dock.querySelector('[data-section="'+fallback+'"]');
        if(!target){selector.hidden=true;return;}
        const a=dock.getBoundingClientRect(),b=target.getBoundingClientRect();
        if(!a.width||!b.width||window.getComputedStyle(target).display==='none'){selector.hidden=true;return;}
        selector.hidden=false;selector.style.width=Math.max(30,b.width-12)+'px';selector.style.transform='translate3d('+(b.left-a.left+6)+'px,0,0)';
      }
      const updateSelector=()=>requestAnimationFrame(renderSelector);
      new MutationObserver(updateSelector).observe(dock,{subtree:true,attributes:true,attributeFilter:['class']});
      if(typeof ResizeObserver==='function')new ResizeObserver(updateSelector).observe(dock);
      requestAnimationFrame(renderSelector);
      enforceCompact(dock);
      // Android WebView sometimes synthesizes/loses PointerEvents during nested
      // touch handling. Touch events own touch gestures; pointer path owns mouse/pen.
      // Capture moves/end at document level, use unchanged original button .click().
      let lastTouch=0;
      const hitTab=n=>n&&n.closest&&n.closest('.nm-dock-item[data-section]:not([data-section="3"]),.nm-dock-center');
      const rectFor=n=>{
        const a=dock.getBoundingClientRect();
        const x=a.left+n.offsetLeft,w=n.offsetWidth;
        return {left:x,right:x+w,width:w};
      };
      function startDrag(id,x,y,target,source){
        if(drag||!hitTab(target))return;
        if(mode()==='glass'&&target.closest('#sp-nav-search'))return;
        const tab=hitTab(target);
        drag={id,source,x,y,moving:false,target:tab};
      }
      function moveDrag(id,x,y,e,source){
        if(!drag||drag.id!==id||drag.source!==source)return;
        const dx=x-drag.x,dy=y-drag.y;
        if(!drag.moving){
          if(Math.abs(dy)>16&&Math.abs(dy)>Math.abs(dx)){drag=null;return;}
          if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(dy)*1.1)return;
          drag.moving=true;dock.classList.add('sp-dock-dragging');
          if(mode()==='glass'&&compact)setCompact(false);
          // Flush geometry after expanding the compact dock.
          void dock.offsetWidth;
        }
        if(e.cancelable)e.preventDefault();
        let tabs=visibleTabs();if(mode()==='glass')tabs=tabs.filter(n=>n!==center);
        if(!tabs.length)return;
        const rects=tabs.map(n=>({n,r:rectFor(n)})).sort((a,b)=>a.r.left-b.r.left);
        const nearest=rects.reduce((a,b)=>Math.abs(b.r.left+b.r.width/2-x)<Math.abs(a.r.left+a.r.width/2-x)?b:a);
        drag.target=nearest.n;
        const origin=dock.getBoundingClientRect(),w=Math.max(30,nearest.r.width-10);
        const min=rects[0].r.left+5,max=rects[rects.length-1].r.right-5-w;
        const px=Math.max(min,Math.min(max,x-w/2))-origin.left;
        selector.hidden=false;selector.style.width=w+'px';selector.style.transform='translate3d('+px+'px,0,0)';
      }
      function finishDrag(id,commit,e,source){
        if(!drag||drag.id!==id||drag.source!==source)return;
        const d=drag;drag=null;dock.classList.remove('sp-dock-dragging');
        if(d.moving){
          suppressUntil=Date.now()+600;
          if(e&&e.cancelable)e.preventDefault();
          if(commit&&d.target&&d.target.isConnected){const b=d.target===center?center.querySelector('#sp-nav-search'):d.target;if(b)b.click();}
        }
        requestAnimationFrame(renderSelector);
      }
      dock.addEventListener('touchstart',e=>{
        if(e.touches.length!==1)return;
        const t=e.changedTouches[0];lastTouch=Date.now();startDrag(t.identifier,t.clientX,t.clientY,e.target,'touch');
      },{capture:true,passive:true});
      document.addEventListener('touchmove',e=>{
        if(!drag||drag.source!=='touch')return;
        const t=Array.from(e.touches).find(t=>t.identifier===drag.id);
        if(t)moveDrag(t.identifier,t.clientX,t.clientY,e,'touch');
      },{capture:true,passive:false});
      function touchFinish(e,commit){
        if(!drag||drag.source!=='touch')return;
        const t=Array.from(e.changedTouches).find(t=>t.identifier===drag.id);
        if(t){lastTouch=Date.now();if(drag.moving&&commit)moveDrag(t.identifier,t.clientX,t.clientY,e,'touch');finishDrag(t.identifier,commit,e,'touch');}
      }
      document.addEventListener('touchend',e=>touchFinish(e,true),{capture:true,passive:false});
      document.addEventListener('touchcancel',e=>touchFinish(e,false),{capture:true,passive:false});
      dock.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'||e.isPrimary===false||e.button>0||Date.now()-lastTouch<500)return;
        startDrag(e.pointerId,e.clientX,e.clientY,e.target,'pointer');
      },{capture:true,passive:true});
      document.addEventListener('pointermove',e=>moveDrag(e.pointerId,e.clientX,e.clientY,e,'pointer'),{capture:true,passive:false});
      document.addEventListener('pointerup',e=>{if(drag&&drag.moving)moveDrag(e.pointerId,e.clientX,e.clientY,e,'pointer');finishDrag(e.pointerId,true,e,'pointer');},{capture:true,passive:false});
      document.addEventListener('pointercancel',e=>finishDrag(e.pointerId,false,e,'pointer'),{capture:true,passive:true});
      dock.addEventListener('click',e=>{if(e.isTrusted&&Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
      dock.addEventListener('transitionend',e=>{
        if(e.propertyName==='width'){
          renderSelector();
          if(typeof window.__NM_SYNC_DOCK__==='function'){const idx=window.__NM_SETTINGS_OPEN__?3:window.__NM_LAST_ROUTE_IDX__;if(Number.isInteger(idx))window.__NM_SYNC_DOCK__(idx);}
        }
      });
    }
    enforceCompact(dock);
    for(const el of dock.querySelectorAll('.nm-dock-icon,.nm-dock-label,.nm-dock-icon svg')){
      if(el.style.getPropertyValue('color')!=='white'||el.style.getPropertyPriority('color')!=='important')el.style.setProperty('color','white','important');
    }
  }
  let searchRequested=false;
  let searchClosingUntil=0;
  function setSearchSelected(on){
    const dock=document.getElementById('nm-floating-dock'),b=document.getElementById('sp-nav-search'),search=document.getElementById('search');
    on=!!on;
    if(document.documentElement.dataset.spSearchPage!==String(Number(on)))document.documentElement.dataset.spSearchPage=String(Number(on));
    if(dock)dock.classList.toggle('sp-search-active',on);
    if(b)b.setAttribute('aria-pressed',String(on));
    if(search&&search.dataset.spSearchOpen!==String(Number(on)))search.dataset.spSearchOpen=String(Number(on));
    if(on){
      setCompact(false);
      if(search){for(let p=search.parentElement;p&&p!==document.body;p=p.parentElement)p.classList.add('sp-search-ancestor');}
      if(dock){dock.classList.remove('nm-dock-hidden');}
    }else document.querySelectorAll('.sp-search-ancestor').forEach(n=>n.classList.remove('sp-search-ancestor'));
    if(typeof window.__SP_PROVIDER_REFRESH__==='function')window.__SP_PROVIDER_REFRESH__();
  }
  function closeSearch(){
    const search=document.getElementById('search');
    searchRequested=false;searchClosingUntil=Date.now()+650;
    const old=search?.querySelector('.btn-search-close:not(#sp-search-back)');
    if(old)old.click();
    setSearchSelected(false);
  }
  function updateSearchSelected(search){
    const style=window.getComputedStyle(search),rect=search.getBoundingClientRect();
    const raw=search.style.left;
    const explicitlyClosed=search.hidden||search.style.display==='none'||search.style.visibility==='hidden'||(raw&&raw!=='auto'&&Math.abs(parseFloat(raw)||0)>2);
    const explicitlyOpen=raw&&Math.abs(parseFloat(raw))<1;
    const visible=Date.now()>=searchClosingUntil&&!explicitlyClosed&&(searchRequested||explicitlyOpen||style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.right>0&&rect.left<innerWidth&&rect.bottom>0);
    if(!visible&&explicitlyClosed)searchRequested=false;
    if(document.documentElement.dataset.spSearchPage!==String(Number(visible)))setSearchSelected(visible);
    if(visible)unifySearchScroll(search);
  }
  function unifySearchScroll(search){
    // Preserve DOM and delegated event handlers: convert only actual nested
    // result/header scroll containers, not result image/text rows or inputs.
    const candidates=new Set();
    for(const n of search.querySelectorAll('.top-search-solo,.search-p,#sp-search-genres,.hd-onoff-1,#sp-search-toolbar')){
      for(let p=n.parentElement;p&&p!==search;p=p.parentElement)candidates.add(p);
    }
    for(const n of candidates){
      if(n.matches('.search-box,.top-search-solo,#sp-search-toolbar,.hd-onoff-1'))continue;
      const cs=getComputedStyle(n), fixed=/^(fixed|absolute)$/.test(cs.position);
      if(n.classList.contains('sp-search-flow'))continue;
      if(fixed||/(auto|scroll|hidden|clip)/.test(cs.overflowY)||cs.maxHeight!=='none'&&parseFloat(cs.maxHeight)>0){
        n.classList.add('sp-search-flow');
      }
    }
  }
  function readToggleState(toggle){
    const input=toggle.querySelector('input[type="checkbox"],input[type="radio"]');
    if(input)return !!input.checked;
    const node=toggle.querySelector('.hd-onoff-slider,.slider,[role="switch"],[aria-checked]')||toggle;
    for(const el of [node,toggle]){
      const a=el.getAttribute('aria-checked')||el.getAttribute('aria-pressed')||el.getAttribute('data-state');
      if(a==='true'||a==='on'||a==='checked'||a==='enabled')return true;
      if(a==='false'||a==='off'||a==='unchecked'||a==='disabled')return false;
      if(el.matches('.active,.on,.enabled,.checked,.hd-on,.switch-on'))return true;
      if(el.matches('.off,.disabled,.unchecked,.hd-off,.switch-off'))return false;
    }
    return null;
  }
  function syncToggle(toggle){
    const state=readToggleState(toggle);
    if(state!==null && toggle.dataset.spToggleState!==String(state))toggle.dataset.spToggleState=String(state);
  }
  function installSearch() {
    const search=document.getElementById('search');if(!search)return;
    if(search.dataset.spSearchObserved!=='1'){
      search.dataset.spSearchObserved='1';
      new MutationObserver(()=>{updateSearchSelected(search);refreshBrowseScroll();}).observe(search,{attributes:true,attributeFilter:['class','style','hidden']});
      updateSearchSelected(search);
    }
    const box=search.querySelector('.search-box');
    if(!box)return;
    const input=box.querySelector('input[type="search"],input[type="text"],input');if(!input)return;
    for(const glyph of box.querySelectorAll('.search-icon,.searchIcon,.search-svg,.fa-search,.fa-magnifying-glass,svg,i'))if(!glyph.closest('button,a')&&!glyph.contains(input)){glyph.dataset.spOldSearchGlyph='1';glyph.style.setProperty('display','none','important');}
    input.setAttribute('placeholder','Search movies, shows and more');input.setAttribute('aria-label','Search movies, shows and more');
    const originalClose=search.querySelector('.btn-search-close:not(#sp-search-back)');
    if(originalClose){originalClose.classList.add('sp-original-close');originalClose.tabIndex=-1;originalClose.setAttribute('aria-hidden','true');}
    let toolbar=search.querySelector('#sp-search-toolbar');
    if(!toolbar){
      toolbar=create('div');toolbar.id='sp-search-toolbar';
      const b=button('','');b.id='sp-search-back';b.setAttribute('aria-label','Back');b.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>';
      b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const old=search.querySelector('.btn-search-close:not(#sp-search-back)');if(old)closeSearch();});
      box.insertAdjacentElement('beforebegin',toolbar);toolbar.append(b,box);
    }else if(box.parentNode!==toolbar){toolbar.appendChild(box);}
    const back=toolbar.querySelector('#sp-search-back');if(back)back.disabled=!originalClose;
    // Remove the previous separate heading; the back button and search field form one header.
    search.querySelectorAll('.sp-search-heading').forEach(n=>n.remove());
    const toggle=search.querySelector('.hd-onoff-1');
    if(toggle){
      if(!toggle.querySelector('.hd-onoff-slider,.slider,[role="switch"]'))toggle.classList.add('sp-plain-toggle');
      for(const el of [toggle,...toggle.querySelectorAll('p,label,span')]){
        for(const n of el.childNodes)if(n.nodeType===3&&/^(all ott|all ott in 1 search|all ott search)$/.test(norm(n.textContent)))n.textContent='All OTT in 1 search';
      }
      if(toggle.previousElementSibling!==toolbar)toolbar.insertAdjacentElement('afterend',toggle);
      if(toggle.dataset.spToggleObserved!=='1'){
        toggle.dataset.spToggleObserved='1';
        const notify=()=>setTimeout(()=>syncToggle(toggle),40);
        toggle.addEventListener('click',notify);toggle.addEventListener('change',notify);
        new MutationObserver(()=>syncToggle(toggle)).observe(toggle,{subtree:true,attributes:true,attributeFilter:['class','style','aria-checked','aria-pressed','data-state','checked']});
        syncToggle(toggle);
      }
    }
    let genres=search.querySelector('#sp-search-genres');
    if(!genres){
      genres=create('section');genres.id='sp-search-genres';genres.appendChild(create('h2','sp-search-section-heading','Browse by genre'));
      const grid=create('div','sp-genre-grid');
      for(let i=0;i<GENRES.length;i++){
        const b=button('sp-genre-tile',GENRES[i]);b.dataset.color=String(i);
        b.addEventListener('click',()=>{try{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,GENRES[i]);input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}catch(e){input.value=GENRES[i];input.dispatchEvent(new Event('input',{bubbles:true}));}});
        grid.appendChild(b);
      }
      genres.appendChild(grid);(toggle||toolbar).insertAdjacentElement('afterend',genres);
      input.addEventListener('input',()=>{genres.hidden=!!input.value.trim();});
    }else if(genres.previousElementSibling!==(toggle||toolbar)){(toggle||toolbar).insertAdjacentElement('afterend',genres);}
    genres.hidden=!!input.value.trim();
    if(search.dataset.spSearchOpen==='1')unifySearchScroll(search);
  }
  function visibleSurface(n){
    if(!n||n.hidden||n.classList.contains('hide'))return false;
    const s=window.getComputedStyle(n),r=n.getBoundingClientRect();
    if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;
    return r.width>0&&r.height>0&&r.right>0&&r.left<window.innerWidth&&r.bottom>0&&r.top<window.innerHeight;
  }
  function refreshBrowseScroll(){
    const h=document.documentElement,b=document.body;if(!b)return;
    const hasContent=!!document.querySelector('.tray-container,.spotlight,#nm-off-main');
    const browseRoute=/^\/(?:mobile\/(?:home|series|movies|index)?|)$/.test(location.pathname)||hasContent;
    const busy=window.__NM_OTT_SWITCHING__||window.__NM_SETTINGS_OPEN__||!!modal||Array.from(document.querySelectorAll('#player:not(.hide),#nm-offline-player:not(.hide),#search,#exampleModalScrollable.show,.modal.show,#nm-settings-screen.active,[role="dialog"][aria-modal="true"]')).some(visibleSurface);
    const ready=browseRoute&&hasContent&&!busy;
    if(h.classList.contains('sp-browse-ready')!==ready)h.classList.toggle('sp-browse-ready',ready);
    if(ready){
      // Only repair stale outer scroll locks when no actual modal/player/search is visible.
      for(const el of Array.from(b.children)) if(el.matches('.body,.app,#main')&&el.querySelector('.tray-container,.spotlight'))el.classList.add('sp-browse-shell');
    }
  }
  function norm(s){ return String(s||'').replace(/\s+/g,' ').trim().toLowerCase(); }
  function installFooterCard(anchor){
    if(!anchor||!anchor.parentNode||anchor===document.body)return;
    let card=document.getElementById('sp-footer-links');
    if(!card){
      card=create('section'); card.id='sp-footer-links';
      card.appendChild(create('h2','sp-footer-title','Connect with us'));
      card.appendChild(create('p','sp-footer-desc','App updates, feedback and development.'));
      const row=create('div','sp-actions');row.append(action('Instagram',SOCIAL.instagram),action('GitHub',SOCIAL.github));card.appendChild(row);
      anchor.insertAdjacentElement('beforebegin',card);
    }
    anchor.classList.add('sp-hidden-old');
  }
  function removeOldFooter() {
    // Legacy site may use plain div/strong text and onclick buttons, not anchor hrefs.
    const all=document.querySelectorAll('footer,section,div,h1,h2,h3,h4,p,strong,b,span');
    for(const n of all){
      if(n.closest('#sp-ui-modal,#sp-footer-links,#sp-provider-strip,#search,#nm-settings-screen'))continue;
      if(n.children.length>12)continue;
      const t=norm(n.textContent);
      if(t==='connect with us'){
        let container=n;
        for(let depth=0;container && depth<6 && container!==document.body;depth++,container=container.parentElement){
          const txt=norm(container.textContent);
          if(txt.length<1400&&txt.includes('connect with us')&&(/telegram|instagram/.test(txt)||container.querySelector('[href*="telegram"],[href*="t.me/"],[href*="instagram"]'))){
            installFooterCard(container);break;
          }
        }
      }

      if(/^(counter hit xanga|counter hit|hit xanga)$/.test(t))n.classList.add('sp-hidden-old');
    }
    for(const link of document.querySelectorAll('a[href],button,[onclick]')){
      if(link.closest('#sp-ui-modal,#sp-footer-links,#sp-provider-strip')) continue;
      const href=(link.getAttribute('href')||'')+' '+(link.getAttribute('onclick')||'');
      const t=norm(link.textContent);
      if(/(?:t\.me\/|telegram\.me\/|telegram\.org\/)/i.test(href)||t==='telegram')link.classList.add('sp-hidden-old');
      if(/(?:smartworldarafath\.github\.io|github\.com\/smartworldarafath\/Netmirror)/i.test(href)){
        if(!/\/releases(?:\/|$)|\/issues(?:\/|$)|\/raw\//i.test(href))link.classList.add('sp-hidden-old');
      }
      if(/instagram\.com\//i.test(href)&&!href.includes('__prasannaaah__'))link.classList.add('sp-hidden-old');
    }
    document.querySelectorAll('img[alt*="counter" i],img[alt*="xanga" i],img[src*="xanga" i]').forEach(n=>n.classList.add('sp-hidden-old'));
  }
  function apply() {
    timer=0;
    if(document.hidden) return;
    mountStyle();
    if (!document.body) return;
    syncNavMode();installHeader(); installDock(); installSearch(); removeOldFooter(); refreshBrowseScroll();
  }
  function schedule() {
    if(!timer) timer=setTimeout(apply,110);
  }
  function setCompact(next) {
    if(syncNavMode()!=='glass'||document.documentElement.dataset.spSearchPage==='1')next=false;
    if(next===compact){enforceCompact(document.getElementById('nm-floating-dock'));return;}
    compact=next;
    const dock=document.getElementById('nm-floating-dock');
    if(dock)enforceCompact(dock);
  }
  function onScroll(e) {
    if(modal || document.hidden || scrollFrame) return;
    const target=e.target;
    if(target && target.nodeType===1 && (target.closest('#search,#player,#nm-offline-player,#sp-ui-modal,#nm-settings-screen,#exampleModalScrollable,.tray-row') || target.scrollWidth > target.clientWidth+8 && target.scrollHeight <= target.clientHeight+8))return;
    scrollFrame=requestAnimationFrame(()=>{
      scrollFrame=0;
      const t=(target && target.nodeType===1 && target !== document.body && target!==document.documentElement) ? target.scrollTop : window.scrollY;
      if (!Number.isFinite(t))return;
      if(t<24){setCompact(false);lastScrollTop=t;return;}
      const delta=t-lastScrollTop;
      if(delta>12) {setCompact(true);lastScrollTop=t;}
      else if(delta< -12){setCompact(false);lastScrollTop=t;}
    });
  }
  function start() {
    if(booted) return;
    booted=true; mountStyle();
    document.addEventListener('click',function(e){
      if (!e.target || !e.target.closest) return;
      const nav=e.target.closest('.nav-logo');
      if(nav && !nav.closest('#sp-ui-modal')){
        e.preventDefault(); e.stopImmediatePropagation(); openAbout(); return;
      }
      if(e.target.closest('.btn-search-close')){searchRequested=false;searchClosingUntil=Date.now()+650;setSearchSelected(false);}
      const tab=e.target.closest('#nm-floating-dock .nm-dock-item[data-section]');
      if(tab&&document.documentElement.dataset.spSearchPage==='1')closeSearch();
      if(e.target.closest('.account,.profile-icon')){
        e.preventDefault(); e.stopImmediatePropagation();
      }
    },true);
    document.addEventListener('keydown',e=>{
      if(!modal) return;
      if(e.key==='Escape'){e.preventDefault();closeModal();}
      if(e.key==='Tab'){
        const focusable=Array.from(modal.querySelectorAll('button,a[href]')).filter(el=>el.getAttribute('aria-disabled')!=='true');
        const first=focusable[0],last=focusable[focusable.length-1];
        if(first && last && (e.shiftKey&&document.activeElement===first || !e.shiftKey&&document.activeElement===last)){
          e.preventDefault();(e.shiftKey?last:first).focus();
        }
      }
    });
    const relevantSelector='.nav-logo,.search-container,.searchIcon,#search,.ott-list,.ott-act,[data-ott],.cat-head,#nm-floating-dock,.account,.profile-icon,.tray-container,footer,h1,h2,h3,img,a,section,button';
    const observer=new MutationObserver(mutations=>{
      for(const m of mutations){
        if(m.target && m.target.nodeType===1 && m.target.closest('#sp-ui-modal,#sp-header-settings,#sp-provider-strip,#sp-footer-links,#sp-search-genres,#sp-nav-search,.sp-search-heading'))continue;
        for(const n of m.addedNodes){
          if(n.nodeType===1 && !n.closest('#sp-ui-modal,#sp-header-settings,#sp-provider-strip,#sp-footer-links,#sp-search-genres,#sp-nav-search,.sp-search-heading') && (n.matches(relevantSelector)||n.querySelector(relevantSelector))){schedule();return;}
        }
      }
    });
    if(document.body) {observer.observe(document.body,{childList:true,subtree:true});new MutationObserver(refreshBrowseScroll).observe(document.body,{attributes:true,attributeFilter:['class','style']});}
    new MutationObserver(()=>{setCompact(compact);schedule();}).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-nm-ui']});
    document.addEventListener('scroll',onScroll,{capture:true,passive:true});
    window.addEventListener('pageshow',()=>{setCompact(false);lastScrollTop=0;schedule();});window.addEventListener('popstate',()=>{setCompact(false);lastScrollTop=0;schedule();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
    window.__SP_REFRESH_UI__=schedule;
    window.__SP_UI_DIAGNOSTIC__=()=>{
      const selectors=['#sp-shell393','#sp-provider-strip','#sp-provider-space','#header','.nav-container','.cat-head','.cat-row','.ott-list','.ott-item','.ott-card','.ott-img','#search','.search-box','#sp-search-toolbar','#sp-search-back','.hd-onoff-1','.top-search-solo','#nm-floating-dock','.nm-dock-item','#sp-nav-search'];
      const surfaces={};
      for(const key of selectors){const matches=[...document.querySelectorAll(key)];surfaces[key]={count:matches.length,geometry:matches.slice(0,8).map(el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height),display:c.display,visibility:c.visibility,position:c.position,overflowY:c.overflowY,childElementCount:el.childElementCount};})};}
      const known=['Disney','Pixar','Marvel','HBO','Hotstar Specials','Peacock','Paramount','Star Wars','Nat Geo'],related={};
      for(const name of known)related[name]=[...document.querySelectorAll('#sp-provider-strip .sp-provider-name')].filter(el=>el.textContent===name).length;
      return {build:393,related,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},searchOpen:document.documentElement.dataset.spSearchPage==='1',mode:mode(),nativeGlassActive:document.documentElement.classList.contains('sp-native-glass-ready'),surfaces};
    };
    window.__SP_GLASS_GEOMETRY__=()=>{
      const dock=document.querySelector('#nm-floating-dock[data-sp-nav="2"]');
      if(!dock||mode()!=='glass'||dock.classList.contains('nm-dock-hidden'))return null;
      const r=n=>{if(!n)return null;const b=n.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};};
      return {dock:r(dock),main:r(dock.querySelector('.sp-dock-glass-bg')),search:r(dock.querySelector('#sp-nav-search')),indicator:r(dock.querySelector('.sp-dock-selector')),viewport:{width:innerWidth,height:innerHeight,devicePixelRatio:devicePixelRatio}};
    };
    apply();
  }
  mountStyle();
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
}());
