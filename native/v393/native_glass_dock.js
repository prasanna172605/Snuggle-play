/* Native rendering handshake. Keep normal DOM controls accessible and tappable; CSS visual fallback
 * stays on unless the local Android optical sampler successfully obtains a nonblank browse crop.
 */
(function(){
  'use strict';
  if(window.__SP_NATIVE_GLASS_BRIDGE__)return;
  window.__SP_NATIVE_GLASS_BRIDGE__=true;
  const html=document.documentElement;
  const css=document.createElement('style');css.id='sp-native-glass-rendered';
  css.textContent=`
  html.sp-native-glass-ready[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"]{opacity:0!important;pointer-events:auto!important}
  html.sp-native-glass-capable[data-sp-nav-mode="glass"]:not(.sp-native-glass-ready) #nm-floating-dock[data-sp-nav="2"] :is(.sp-dock-glass-bg,#sp-nav-search){
    background:linear-gradient(175deg,#42404b,#34323d 40%,#302e39)!important;
    border:1px solid #ffffff65!important;box-shadow:inset 0 1px 1px #ffffff22!important;
    backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
  }
  `;
  let nativePrepared=false;
  function prepareNativeFallback(){
    if(nativePrepared)return;nativePrepared=true;
    // Avoid mixing a second heavyweight SVG filter with native capture. The
    // fallback is a consistent neutral pill matching the native shell.
    try{window.__spTrueGlassCleanup?.();}catch(_){}
    html.classList.add('sp-native-glass-capable');
  }

  (document.head||html).appendChild(css);
  function arr(r){return r&&r.width>1&&r.height>1?[r.x,r.y,r.width,r.height].map(v=>Math.round(v*8)/8):null;}
  function elRect(el){if(!el)return null;const r=el.getBoundingClientRect();return arr(r);}
  function visible(el){return el && !!el.getClientRects().length&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden';}
  function forbidden(){
    if(document.hidden||!document.body)return true;
    if(document.body.classList.contains('nm-player-landscape')||document.body.classList.contains('nm-player-active')||document.body.classList.contains('nm-player-portrait'))return true;
    const video=document.querySelector('#player:not(.hide),#nm-offline-player.active');
    if(video&&visible(video))return true;
    // Never sample while a real media element or embedded player is visible.
    for(const media of document.querySelectorAll('video,iframe')){
      if(!visible(media))continue;
      const r=media.getBoundingClientRect();
      if(r.width>20&&r.height>20&&r.bottom>0&&r.top<innerHeight)return true;
    }
    return !!document.querySelector('#exampleModalScrollable.show,.nm-subpage.active,#nm-settings-screen.active');
  }
  let lastSent='',lastTs=0,requested=false,timer=0,scrollVersion=0,blockedUntil=0,invalidSince=0;
  function clearReady(){html.classList.remove('sp-native-glass-ready');html.removeAttribute('data-sp-native-glass-ready');}
  function disable(bridge){
    if(requested)try{bridge.setNativeGlassDock('{"enabled":false}');}catch(_){}
    requested=false;clearReady();lastSent='';invalidSince=0;
  }
  function send(force){
    if(timer)clearTimeout(timer);timer=0;
    const bridge=window.NetMirrorNative;
    if(!bridge||typeof bridge.setNativeGlassDock!=='function')return;
    prepareNativeFallback();
    const now=Date.now();
    const dock=document.querySelector('#nm-floating-dock[data-sp-nav="2"]');
    // Forbidden content stops capture immediately. Re-arm only after a
    // sustained safe interval; scrolling past the video boundary cannot flap.
    if(forbidden()){blockedUntil=now+1100;disable(bridge);return;}
    if(html.dataset.spNavMode!=='glass'||!dock||dock.classList.contains('nm-dock-hidden')){disable(bridge);return;}
    if(now<blockedUntil)return;
    const g=typeof window.__SP_GLASS_GEOMETRY__==='function'&&window.__SP_GLASS_GEOMETRY__();
    if(!g||!arr(g.dock)||!arr(g.main)||!arr(g.search)){
      if(!invalidSince)invalidSince=now;
      if(requested){
        if(now-invalidSince>420){disable(bridge);return;}
        try{bridge.setNativeGlassDock('{"enabled":true,"paused":true}');}catch(_){}
      }
      schedule();return;
    }
    invalidSince=0;
    const compact=dock.classList.contains('sp-dock-compact');
    const items=[['Home','[data-section="0"]'],['Movies','[data-section="2"]'],['Series','[data-section="1"]'],['Search','#sp-nav-search']]
      .map(([type,sel])=>{const el=dock.querySelector(sel);if(!visible(el))return null;return {type,rect:elRect(el),label:!compact&&visible(el.querySelector('.nm-dock-label'))};}).filter(x=>x&&x.rect);
    let selector=null;const sl=dock.querySelector('.sp-dock-selector');if(visible(sl)&&!sl.hidden)selector=arr(g.indicator);
    const vv=window.visualViewport;
    const payload={enabled:true,vw:vv?.width||g.viewport.width,vh:vv?.height||g.viewport.height,offsetX:vv?.offsetLeft||0,offsetY:vv?.offsetTop||0,dock:arr(g.dock),main:arr(g.main),search:arr(g.search),selector,items};
    const geometryKey=JSON.stringify(payload);
    payload.geometryKey=geometryKey;
    payload.scrollVersion=scrollVersion;
    const key=geometryKey+'|'+scrollVersion;
    // A scroll burst has at most ~12 geometry updates/s. Heartbeat still
    // arrives on quiet pages; native uses geometryKey, not scrollVersion, for redraw.
    if(!force&&((key===lastSent&&now-lastTs<300)||now-lastTs<80)){schedule();return;}
    payload.key=key;lastTs=now;lastSent=key;requested=true;
    try{bridge.setNativeGlassDock(JSON.stringify(payload));}catch(e){disable(bridge);}
  }
  function schedule(){if(!timer)timer=setTimeout(()=>send(false),80);}
  document.addEventListener('scroll',()=>{scrollVersion=(scrollVersion+1)>>>0;schedule();},{capture:true,passive:true});
  document.addEventListener('touchmove',schedule,{capture:true,passive:true});
  document.addEventListener('pointermove',schedule,{capture:true,passive:true});
  window.addEventListener('resize',schedule);window.addEventListener('orientationchange',schedule);
  window.visualViewport?.addEventListener('scroll',()=>{scrollVersion=(scrollVersion+1)>>>0;schedule();});
  window.visualViewport?.addEventListener('resize',schedule);
  document.addEventListener('play',()=>send(true),true);
  const observer=new MutationObserver(records=>{
    for(const m of records){
      const t=m.target;
      if(t===html||t===document.body||t.nodeType===1&&t.closest('#nm-floating-dock,video,iframe,#player,#nm-settings-screen')){schedule();return;}
      for(const n of m.addedNodes)if(n.nodeType===1&&(n.matches('video,iframe,#nm-floating-dock')||n.querySelector('video,iframe,#nm-floating-dock'))){schedule();return;}
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
  window.addEventListener('pagehide',()=>{try{window.NetMirrorNative.setNativeGlassDock('{"enabled":false}');}catch(_){}});
  document.addEventListener('visibilitychange',()=>send(true));
  // Heartbeat expires the native overlay on navigation or hidden menus. No frame/network requests here.
  setInterval(()=>send(true),300);
  schedule();
}());
