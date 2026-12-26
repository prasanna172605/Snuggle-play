/* SPDX-License-Identifier: AGPL-3.0-or-later */
/* Snuggle Play presentation overlay. No access-control, media, or playback code. */
(function () {
  'use strict';
  if (window.__SP_UI_OVERHAUL__) return;
  window.__SP_UI_OVERHAUL__ = true;
  const cfg = window.SnugglePlayUI || {};
  const STYLE_ID = 'sp-ui-overhaul-style';
  const SOCIAL = {
    instagram: 'https://www.instagram.com/__prasannaaah__?knvt=cnljeGJ6aXdmNTh5',
    github: 'https://github.com/prasanna172605',
    project: 'https://github.com/prasanna172605/Snuggle-play'
  };
  const PROVIDERS = [
    { key: 'nf', name: 'Netflix', color: '#e50914', mark: 'N' },
    { key: 'pv', name: 'Prime Video', color: '#00a8e1', mark: 'P' },
    { key: 'hs', name: 'Hotstar', color: '#38bdf8', mark: '✦' }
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

  const sheetCSS = `
html { --sp-fg:#f8f7fb; --sp-dim:#c6bdca; --sp-surface:#211b26; --sp-border:rgba(255,255,255,.14); --sp-accent:#ec5379; }
html.nm-theme-light {--sp-fg:#211c28;--sp-dim:#665e70;--sp-surface:#fff;--sp-border:rgba(20,14,25,.13);--sp-accent:#b4144c}
html.nm-theme-amoled {--sp-surface:#101012}
.account,.profile-icon,#nm-profile-pop,.telemsg,.telegram-btn2222222,.telegram-msg,
a[href*="t.me/"],a[href*="telegram.me/"],a[href*="telegram.org/"],
img[alt*="counter hit" i],img[alt*="xanga" i],.ott-list,.ott-head,.ott-close,.nm-dock-n-wrap {display:none!important}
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
    dismiss.focus({preventScroll:true});
    return panel;
  }
  function openAbout() {
    const panel=beginModal('About Snuggle Play','sp-about');
    if (!panel) return;
    const icon=brandIcon(); if (icon) panel.appendChild(icon);
    panel.appendChild(create('p','sp-about-kicker','Entertainment, in one place'));
    panel.appendChild(create('h1','sp-title','Snuggle Play'));
    panel.appendChild(create('p','sp-subtitle','A customized media frontend for authorized sources.'));
    const author=create('div','sp-meta');author.append(create('span',null,'Developer'),create('strong',null,'Prasanna'));panel.append(author);
    const socials=create('div','sp-actions'); socials.append(action('Instagram',SOCIAL.instagram),action('GitHub',SOCIAL.github)); panel.append(socials);
    panel.appendChild(create('p','sp-note','Website not available yet.'));
  }
  // Only explicitly registered authorized catalog destinations are enabled.
  // The existing generic WebView's data-ott handler is not used or imitated.
  function getAuthorizedProvider(provider) {
    const value=cfg.authorizedCatalogs && cfg.authorizedCatalogs[provider.key];
    if (!value || value.authorized !== true || typeof value.open !== 'function') return null;
    return value;
  }
  function refreshProviderButton() {
    const b=document.getElementById('sp-provider-button');
    if (!b) return;
    const p=PROVIDERS.find(v=>v.key===selected) || PROVIDERS[0];
    b.replaceChildren(mark(p),create('span',null,p.name),create('span','sp-caret','⌄'));
    b.setAttribute('aria-label','Choose provider; '+p.name);
  }
  function openProviderChooser() {
    const panel=beginModal('Select your provider');
    if (!panel) return;
    panel.appendChild(create('p','sp-about-kicker','Discover'));
    panel.appendChild(create('h1','sp-title','Choose a service'));
    panel.appendChild(create('p','sp-subtitle','Available through authorized catalog integrations.'));
    for (const provider of PROVIDERS) {
      const available=getAuthorizedProvider(provider);
      const b=button('sp-action sp-provider-row');
      b.append(mark(provider),create('span','sp-provider-name',provider.name),create('span','sp-provider-availability',available?'Open':'Unavailable'));
      if (!available) b.setAttribute('aria-disabled','true');
      b.addEventListener('click',()=>{ if(!available) return; selected=provider.key; closeModal(); refreshProviderButton(); available.open(); });
      panel.appendChild(b);
    }
  }
  function installHeader() {
    const legacySearch=document.querySelector('.search-container .searchIcon');
    let existing=document.getElementById('sp-provider-button');
    if (legacySearch) {
      legacySearch.classList.add('sp-hidden-old');
      if (!existing) {
        existing=button('');
        existing.id='sp-provider-button'; existing.setAttribute('aria-haspopup','dialog');
        existing.addEventListener('click',openProviderChooser);
        legacySearch.insertAdjacentElement('afterend',existing);
        refreshProviderButton();
      }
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
  function installDock() {
    const center=document.querySelector('#nm-floating-dock .nm-dock-center');
    if (!center || center.querySelector('#sp-nav-search')) return;
    const b=button('','');b.id='sp-nav-search';b.setAttribute('aria-label','Search');b.innerHTML='<span class="nm-dock-icon">'+SVG_SEARCH+'</span><span class="nm-dock-label">Search</span>';
    b.addEventListener('click',function(e) {
      e.preventDefault(); e.stopPropagation();
      const legacy=document.querySelector('.search-container .searchIcon');
      if (legacy) { legacy.click(); return; }
      if (document.querySelector('#nm-off-search-inp')) { document.querySelector('#nm-off-search-inp').focus(); return; }
      const panel=beginModal('Search');if(panel){panel.appendChild(create('h1','sp-title','Search'));panel.appendChild(create('p','sp-note','Search is not available on this screen.'));}
    });
    center.replaceChildren(b);
    const dock=document.getElementById('nm-floating-dock');
    if (dock) {
      dock.dataset.spNav='1';
      dock.classList.toggle('sp-dock-compact',compact);
      dock.addEventListener('transitionend', function(e) {
        if(e.propertyName === 'width' && typeof window.__NM_SYNC_DOCK__==='function') {
          const idx=window.__NM_SETTINGS_OPEN__?3:window.__NM_LAST_ROUTE_IDX__;
          if (Number.isInteger(idx)) window.__NM_SYNC_DOCK__(idx);
        }
      });
    }
  }
  function installSearch() {
    const search=document.getElementById('search'); if (!search) return;
    if (!search.querySelector('.sp-search-heading')) {
      const title=create('h1','sp-search-heading','Search');
      const box=search.querySelector('.search-box');
      if (box && box.parentNode) box.parentNode.insertBefore(title,box);
      else search.insertBefore(title,search.firstChild);
    }
    const input=search.querySelector('.search-box input');
    if (input) { input.setAttribute('placeholder','Find movies and series'); input.setAttribute('aria-label','Find movies and series'); }
  }
  function norm(s){ return String(s||'').replace(/\s+/g,' ').trim().toLowerCase(); }
  function removeOldFooter() {
    for (const n of document.querySelectorAll('h1,h2,h3,h4,p,strong,b')) {
      const t=norm(n.textContent);
      if (t==='connect with us') {
        let container=n.parentElement;
        for(let depth=0;container && depth<4 && container!==document.body;depth++,container=container.parentElement) {
          if(container.closest('#sp-ui-modal'))break;
          if(container.querySelector('a[href*="telegram"],a[href*="t.me/"],a[href*="instagram"]') && norm(container.textContent).length < 800){ container.classList.add('sp-hidden-old'); break; }
        }
      }
      if (t==='more ott coming soon' || t==='more ott comming soon') {
        const container=n.closest('.ott-list,.ott-head,.ott-card,.ott-section') || n;
        container.classList.add('sp-hidden-old');
      }
      if(t==='counter hit xanga')n.classList.add('sp-hidden-old');
    }
    for (const link of document.querySelectorAll('a[href]')) {
      if(link.closest('#sp-ui-modal') || link.closest('#sp-footer-links')) continue;
      const href=link.getAttribute('href')||'';
      if(/(?:t\.me\/|telegram\.me\/|telegram\.org\/)/i.test(href))link.classList.add('sp-hidden-old');
      if(/(?:smartworldarafath\.github\.io|github\.com\/smartworldarafath\/Netmirror)/i.test(href)) {
        // This is display-only developer linking, never script or media URLs.
        if(!/\/releases(?:\/|$)|\/issues(?:\/|$)|\/raw\//i.test(href)) link.classList.add('sp-hidden-old');
      }
      if(/instagram\.com\//i.test(href) && !href.includes('__prasannaaah__')) link.classList.add('sp-hidden-old');
    }
  }
  function apply() {
    timer=0;
    if(document.hidden) return;
    mountStyle();
    if (!document.body) return;
    installHeader(); installDock(); installSearch(); removeOldFooter();
  }
  function schedule() {
    if(!timer) timer=setTimeout(apply,110);
  }
  function setCompact(next) {
    if(next===compact) return;
    compact=next;
    const dock=document.getElementById('nm-floating-dock');
    if(dock)dock.classList.toggle('sp-dock-compact',compact);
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
    const relevantSelector='.nav-logo,.search-container,.searchIcon,#search,.ott-list,#nm-floating-dock,.account,.profile-icon,.tray-container,footer,h1,h2,h3,img,a';
    const observer=new MutationObserver(mutations=>{
      for(const m of mutations){
        if(m.target && m.target.nodeType===1 && m.target.closest('#sp-ui-modal,#sp-provider-button,#sp-nav-search,.sp-search-heading'))continue;
        for(const n of m.addedNodes){
          if(n.nodeType===1 && !n.closest('#sp-ui-modal,#sp-provider-button,#sp-nav-search,.sp-search-heading') && (n.matches(relevantSelector)||n.querySelector(relevantSelector))){schedule();return;}
        }
      }
    });
    if(document.body) observer.observe(document.body,{childList:true,subtree:true});
    document.addEventListener('scroll',onScroll,{capture:true,passive:true});
    window.addEventListener('pageshow',()=>{setCompact(false);lastScrollTop=0;schedule();});window.addEventListener('popstate',()=>{setCompact(false);lastScrollTop=0;schedule();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
    window.__SP_REFRESH_UI__=schedule;
    apply();
  }
  mountStyle();
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
}());
