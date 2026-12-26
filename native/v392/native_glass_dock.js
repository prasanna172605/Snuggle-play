/* Native rendering handshake. Keep normal DOM controls accessible and tappable; CSS visual fallback
 * stays on unless the local Android optical sampler successfully obtains a nonblank browse crop.
 */
(function(){
  'use strict';
  if(window.__SP_NATIVE_GLASS_BRIDGE__)return;
  window.__SP_NATIVE_GLASS_BRIDGE__=true;
  const html=document.documentElement;
  const css=document.createElement('style');css.id='sp-native-glass-rendered';
  css.textContent='html.sp-native-glass-ready[data-sp-nav-mode="glass"] #nm-floating-dock[data-sp-nav="2"]{opacity:0!important;pointer-events:auto!important}';
  (document.head||html).appendChild(css);
  function arr(r){return r&&r.width>1&&r.height>1?[r.x,r.y,r.width,r.height]:null;}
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
  let lastSent='',lastTs=0,requested=false,timer=0,scrollVersion=0;
  function send(force){
    timer=0;
    const bridge=window.NetMirrorNative;
    if(!bridge||typeof bridge.setNativeGlassDock!=='function')return;
    const g=typeof window.__SP_GLASS_GEOMETRY__==='function'&&window.__SP_GLASS_GEOMETRY__();
    const dock=document.querySelector('#nm-floating-dock[data-sp-nav="2"]');
    if(!g||!dock||forbidden()||!arr(g.dock)||!arr(g.main)||!arr(g.search)){
      if(requested)try{bridge.setNativeGlassDock('{"enabled":false}');}catch(_){}
      requested=false;html.classList.remove('sp-native-glass-ready');lastSent='';return;
    }
    const compact=dock.classList.contains('sp-dock-compact');
    const items=[['Home','[data-section="0"]'],['Movies','[data-section="2"]'],['Series','[data-section="1"]'],['Search','#sp-nav-search']]
      .map(([type,sel])=>{const el=dock.querySelector(sel);if(!visible(el))return null;return {type,rect:elRect(el),label:!compact&&visible(el.querySelector('.nm-dock-label'))};}).filter(x=>x&&x.rect);
    let selector=null;const sl=dock.querySelector('.sp-dock-selector');if(visible(sl)&&!sl.hidden)selector=arr(g.indicator);
    const vv=window.visualViewport;
    const payload={enabled:true,vw:vv?.width||g.viewport.width,vh:vv?.height||g.viewport.height,offsetX:vv?.offsetLeft||0,offsetY:vv?.offsetTop||0,dock:arr(g.dock),main:arr(g.main),search:arr(g.search),selector,items,scrollVersion};
    const key=JSON.stringify(payload);const now=Date.now();
    if(!force&&key===lastSent&&now-lastTs<230)return;
    payload.key=key;lastTs=now;lastSent=key;requested=true;
    try{bridge.setNativeGlassDock(JSON.stringify(payload));}catch(e){html.classList.remove('sp-native-glass-ready');}
  }
  function schedule(){if(!timer)timer=setTimeout(()=>send(false),28);}
  document.addEventListener('scroll',()=>{scrollVersion=(scrollVersion+1)>>>0;schedule();},{capture:true,passive:true});
  document.addEventListener('touchmove',schedule,{capture:true,passive:true});
  document.addEventListener('pointermove',schedule,{capture:true,passive:true});
  window.addEventListener('resize',schedule);window.addEventListener('orientationchange',schedule);
  window.visualViewport?.addEventListener('scroll',()=>{scrollVersion=(scrollVersion+1)>>>0;schedule();});
  window.visualViewport?.addEventListener('resize',schedule);
  document.addEventListener('play',()=>send(true),true);
  const observer=new MutationObserver(schedule);
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
  window.addEventListener('pagehide',()=>{try{window.NetMirrorNative.setNativeGlassDock('{"enabled":false}');}catch(_){}});
  document.addEventListener('visibilitychange',()=>send(true));
  // Heartbeat expires the native overlay on navigation or hidden menus. No frame/network requests here.
  setInterval(()=>send(true),230);
  schedule();
}());
