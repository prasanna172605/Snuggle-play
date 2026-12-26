// Snuggle Play local loading decoration only; player controls, streams and rights notices are untouched.
(function () {
  'use strict';
  if(window.__SP_BRAND6__)return;window.__SP_BRAND6__=true;
  var mark = '__SP_LOADING_MARK__';
  var loaderSel = '#loader,#loading,#preloader,#loadingScreen,#loading-screen,#player-loader,#player-loading,.loader,.loading-screen,.loading-overlay,.preloader,.player-loader,.player-loading,.splash-screen,.app-loader,[data-role="loading-screen"]';
  var logoSel='img,svg,canvas,[role="img"],.loader-logo,.loading-logo,.splash-logo,.brand-logo';
  function identity(el){return [el.id,el.getAttribute('class'),el.getAttribute('alt'),el.getAttribute('title'),el.getAttribute('aria-label'),el.getAttribute('src'),el.getAttribute('data-src')].filter(Boolean).join(' ');}
  function isLogo(el,container){
    if(el.closest('.jw-logo,.watermark,[data-watermark],.copyright,.attribution,[data-attribution]'))return false;
    if(el.closest('video,iframe,.jw-controls,.jw-preview,.jw-display-icon-container'))return false;
    var ident=identity(el), ctx=identity(container);
    if(/(?:netflix|prime[\s_-]*video|disney|hotstar|zee5|sony[\s_-]*liv)/i.test(ident)&&!/net\s*mirror/i.test(ident))return false;
    return /net[\s_-]*mirror|(?:loader|loading|splash|app|brand)[-_\s]*logo|(?:mirror|nm)[-_\s]*logo/i.test(ident) ||
      (el.tagName==='IMG' && /loader|loading|preload|splash/i.test(ctx) && container.querySelectorAll('img,svg,canvas,video,iframe').length===1 && !/spinner|progress|poster|thumbnail|avatar/i.test(ident));
  }
  function run(){
    document.querySelectorAll(loaderSel).forEach(function(container){
      // never replace the built-in JM/JW progress controls or any video surface
      if(container.closest('.jwplayer,.jw-controls,video,iframe,.copyright,.attribution') || container.id==='nm-seamless-loader')return;
      container.querySelectorAll(logoSel).forEach(function(el){
        if(el.hasAttribute('data-sp-loading-brand')||!isLogo(el,container))return;
        el.setAttribute('data-sp-loading-brand','1');
        if(el.tagName==='IMG'){
          el.removeAttribute('srcset');el.removeAttribute('sizes');el.setAttribute('src',mark);el.setAttribute('alt','Snuggle Play');el.style.objectFit='contain';
        }else{
          // Replace explicit app-loading decoration, not the enclosing loader or progress widget.
          var img=document.createElement('img');img.src=mark;img.alt='Snuggle Play';img.setAttribute('data-sp-loading-brand','1');
          var b=el.getBoundingClientRect();img.style.cssText='display:block;object-fit:contain;width:'+(b.width||96)+'px;height:'+(b.height||96)+'px;max-width:100%;max-height:100%;';
          el.replaceWith(img);
        }
      });
    });
  }
  var queued=false;function update(records){
    // Do not rescan all browse cards on every animation/class mutation.
    var relevant=records.some(function(r){
      var t=r.target;if(t.nodeType===1&&t.closest(loaderSel))return true;
      return Array.from(r.addedNodes||[]).some(function(n){return n.nodeType===1&&(n.matches(loaderSel)||n.querySelector(loaderSel));});
    });
    if(!relevant||queued)return;queued=true;
    requestAnimationFrame(function(){queued=false;run();});
  }
  function start(){run();new MutationObserver(update).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','src','srcset','alt','aria-label']});}
  if(document.documentElement)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
