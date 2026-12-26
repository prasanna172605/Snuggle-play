/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Presentation-only provider rail. Uses existing DOM control clicks and read-only
 * documented-in-client provider selection state. No synthetic endpoints, cookies
 * written, media resolver calls, catalog rendering, or stream access logic.
 */
(function () {
  'use strict';
  if (window.__SP_PROVIDER_REVISION__) return;
  window.__SP_PROVIDER_REVISION__ = true; // synchronously prevents the prior installer
  const BASE = {
    nf:{name:'Netflix',short:'N',color:'#e50914'},
    pv:{name:'Prime Video',short:'P',color:'#00a8e1'},
    hs:{name:'Hotstar',short:'H',color:'#38bdf8'},
    zee5:{name:'Zee5',short:'Z5',color:'#9d62e9'},
    sonyliv:{name:'SonyLIV',short:'S',color:'#564bca'}
  };
  const aliases={
    nf:['nf','netflix'], pv:['pv','prime','primevideo','prime video','amazon prime video','amazon prime'],
    hs:['hs','dp','hotstar','disney+ hotstar','disney hotstar','jiohotstar','jio hotstar'],
    zee5:['zee5','z5','zee'], sonyliv:['sonyliv','sony liv','sl']
  };
  const related={
    nf:['netflix originals','netflix special','netflix specials'],
    pv:['amazon originals','prime originals','prime video originals','amazon original'],
    hs:['hotstar special','hotstar specials','hotstar originals','disney','disney+','hbo','marvel','star wars','pixar','national geographic','nat geo','fx','star','star world']
  };
  const norm=v=>String(v||'').replace(/\s+/g,' ').trim().toLowerCase();
  const baseKey=v=>Object.keys(aliases).find(k=>aliases[k].includes(norm(v)))||null;
  const scopes='.ott-list,.ott-section,.ott-head,.ott-card,.ott-item,.cat-head,.cat-row,.cat-pill,.top-pill,.category-row,.category-nav,.category-list,.top-categories,.nav-container,[data-provider-menu],.provider-menu,.header,#header,header';
  const triggers='button,a,[role="button"],[onclick],.ott-act,[data-ott],[data-provider],.ott-item,.ott-card,.ott-img,.cat-pill,.cat-row,.top-pill,.category-row';
  const safeSection='.spotlight,.tray-container,.catalog-home,main,[role="main"]';
  const selected=el=>el.matches('.active,.selected,.current,[aria-current="true"],[aria-current="page"],[aria-pressed="true"],[aria-selected="true"]');
  const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!=null)el.textContent=text;return el;};
  let timer=0,lastSignature='',pendingMessage='',pendingUntil=0;
  const nodes=new WeakMap(), hiddenSources=new Map();let serial=0;
  function nodeId(e){if(!nodes.has(e))nodes.set(e,++serial);return nodes.get(e);}
  function labels(el){
    const img=el.matches('img')?el:el.querySelector('img[alt]');
    // Alt, aria, and displayed labels are independent: a source may label
    // controls "Open provider" while the image itself says Prime Video.
    return [...new Set([el.getAttribute('aria-label'),el.getAttribute('title'),el.getAttribute('data-label'),String(el.textContent||''),img?.getAttribute('alt')].map(v=>String(v||'').replace(/\s+/g,' ').trim()).filter(v=>v&&v.length<=80))];
  }
  function label(el){return labels(el)[0]||'';}
  const controlSelector='button,a,[role="button"],[onclick],.ott-act,[data-ott],[data-provider],.ott-item,.ott-card,.cat-pill,.cat-row,.top-pill';
  const providerArea='.ott-list,.ott-section,.ott-head,.ott-card,.ott-item,[data-provider-menu],.provider-menu';
  const categoryArea='#header,.header,header,.nav-container,.cat-head,.cat-row,.cat-pill,.top-pill,.category-row,.category-nav,.category-list,.top-categories';
  function isExcluded(el){
    if(el.closest('#sp-provider-strip,#search,#player,#nm-offline-player,#nm-settings-screen,#sp-ui-modal'))return true;
    const area=el.closest(providerArea);
    if(el.closest('.modal-body')&&!area)return true;
    // Native provider lists can themselves be nested in a tray. Do not
    // mistake normal poster anchors or title artwork for provider controls.
    if(el.closest('.tray-container,.spotlight,.swiper-slide,.card-img-container')&&!area&&!el.closest(categoryArea))return true;
    return false;
  }
  function discover(){
    const result=[],seen=new Set();
    const candidates=document.querySelectorAll(triggers);
    for(const node of candidates){
      if(isExcluded(node))continue;
      const el=node.closest(controlSelector)||node;
      if(seen.has(el)||el.matches('[disabled],[aria-disabled="true"]')||!el.isConnected||!el.matches(controlSelector))continue;
      const area=el.closest(providerArea),cat=el.closest(categoryArea);
      if(!area&&!cat&&!el.hasAttribute('data-ott')&&!el.hasAttribute('data-provider'))continue;
      const names=labels(el);
      const exactLabel=names.map(baseKey).find(Boolean);
      const keyAttr=baseKey(el.getAttribute('data-ott'))||baseKey(el.getAttribute('data-provider'));
      const sub=Object.entries(related).find(([,list])=>names.some(name=>list.includes(norm(name))));
      const key=exactLabel||(sub?null:keyAttr);
      if(!key&&!sub)continue;
      const name=key?BASE[key].name:names.find(name=>sub[1].includes(norm(name)));
      seen.add(el);
      result.push({el,key,relatedTo:sub?.[0]||null,name,active:selected(el)||!!el.closest('.ott-item.active,.ott-act.selected,.cat-pill.active')});
    }
    return result;
  }
  function readCurrent(items){
    // Path or explicit document provider state is stronger than historical style flags.
    const path=location.pathname.split('/').find(x=>baseKey(x));
    if(path)return baseKey(path);
    for(const el of [document.documentElement,document.body]){
      if(!el)continue;
      const key=baseKey(el.getAttribute('data-current-provider'))||baseKey(el.getAttribute('data-active-ott'))||baseKey(el.getAttribute('data-current-ott'));
      if(key)return key;
    }
    // Read only the existing, non-secret provider-selection cookie used by upstream UI.
    try{const match=document.cookie.match(/(?:^|;\s*)ott=([^;]*)/);const key=match&&baseKey(decodeURIComponent(match[1]));if(key)return key;}catch{}
    const current=items.find(i=>i.key&&i.active);
    if(current)return current.key;
    // A provider-specific related selected control may identify its parent.
    const currentSub=items.find(i=>i.relatedTo&&i.active); if(currentSub)return currentSub.relatedTo;
    const unique=[...new Set(items.map(i=>i.key).filter(Boolean))];
    return unique.length===1?unique[0]:null; // never assume Netflix
  }
  function safeIcon(item){
    const e=item?.el;
    const img=e?.matches('img')?e:e?.querySelector('img');
    const src=img&&(img.currentSrc||img.getAttribute('src'));
    if(src&&!/^javascript:/i.test(src)){
      const icon=make('img','sp-provider-art');
      icon.src=src;icon.alt='';icon.setAttribute('aria-hidden','true');icon.decoding='async';
      return icon;
    }
    const svg=e?.matches('svg')?e:e?.querySelector('svg');
    if(svg&&!svg.querySelector('script,foreignObject,image,use')){
      const clone=svg.cloneNode(true);
      for(const node of [clone,...clone.querySelectorAll('*')]) for(const at of Array.from(node.attributes)) if(at.name==='id'||at.name.startsWith('on')||at.name==='style')node.removeAttribute(at.name);
      clone.classList.add('sp-provider-art');clone.setAttribute('aria-hidden','true');clone.removeAttribute('width');clone.removeAttribute('height');return clone;
    }
    const key=item?.key||item?.relatedTo;
    const badge=make('span','sp-provider-art sp-provider-fallback',key?BASE[key].short:'•');
    badge.style.setProperty('--sp-provider-brand',key?BASE[key].color:'#8e8e93');badge.setAttribute('aria-hidden','true');
    return badge;
  }
  function sourceError(){
    // Surface an existing diagnostic, never fill the missing catalog with another provider.
    for(const el of document.querySelectorAll('b,strong,div,p,pre,code,span')){
      if(el.closest('#sp-provider-strip')||el.children.length>2)continue;
      const text=String(el.textContent||'');
      if(text.length<350 && /(?:warning\s*:?.*foreach\s*\(|invalid argument supplied for foreach|foreach\(\).*argument)/i.test(text))return true;
    }
    return false;
  }
  function installStyle(){
    if(document.getElementById('sp-provider-revision-style'))return;
    const style=make('style');style.id='sp-provider-revision-style';
    style.textContent=`
#sp-provider-strip[data-sp-provider-revision="4"]{box-sizing:border-box;display:block!important;position:fixed!important;top:var(--sp-provider-top,64px)!important;left:0!important;right:0!important;bottom:auto!important;z-index:550!important;width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;padding:8px 12px!important;overflow:hidden!important;transform:none!important;clear:both;pointer-events:auto!important;isolation:isolate;background:var(--sp-surface,#17151b)!important;box-shadow:0 3px 14px #0003!important}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-rail{box-sizing:border-box;display:flex!important;align-items:center!important;gap:8px;overflow-x:auto!important;overflow-y:hidden!important;width:100%!important;min-width:0!important;max-width:100%!important;padding:2px 0!important;scrollbar-width:none;overscroll-behavior-x:contain}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-rail::-webkit-scrollbar{display:none}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip{box-sizing:border-box!important;appearance:none;position:relative!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 auto!important;gap:7px!important;width:auto!important;min-width:0!important;height:46px!important;min-height:44px!important;max-height:48px!important;padding:6px 12px 6px 8px!important;margin:0!important;border:1px solid var(--sp-border,rgba(255,255,255,.18))!important;border-radius:999px!important;background:var(--sp-surface,#211b26)!important;color:var(--sp-fg,#fff)!important;font:600 13px/1.15 system-ui,sans-serif!important;white-space:nowrap!important;overflow:hidden!important;cursor:pointer;touch-action:manipulation;pointer-events:auto!important}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip[aria-pressed="true"]{border-color:var(--sp-accent,#ec5379)!important;background:color-mix(in srgb,var(--sp-accent,#ec5379) 17%,var(--sp-surface,#211b26))!important}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip img,#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip svg,#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip .sp-provider-art{box-sizing:border-box!important;display:inline-flex!important;position:static!important;inset:auto!important;flex:0 0 26px!important;width:26px!important;height:26px!important;max-width:26px!important;max-height:26px!important;min-width:0!important;min-height:0!important;object-fit:contain!important;overflow:hidden!important;pointer-events:none!important;align-items:center;justify-content:center;transform:none!important}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-fallback{border-radius:7px;color:#fff;background:var(--sp-provider-brand,#777);font:800 15px/1 system-ui}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-status{font:500 12px/1.4 system-ui;color:var(--sp-dim,#b6aab9);margin:6px 0 0}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-status[hidden]{display:none!important}
#sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip:focus-visible{outline:2px solid var(--sp-accent,#ec5379);outline-offset:1px}
html[data-nm-ui="nothing"] #sp-provider-strip[data-sp-provider-revision="4"] .sp-provider-chip{font-family:var(--nt-dot-font,system-ui);letter-spacing:.03em}
 #sp-provider-space{height:60px;min-height:60px;pointer-events:none;display:block;width:100%;flex:none} #sp-provider-space[hidden]{display:none!important}
#sp-provider-strip[hidden],body.modal-open #sp-provider-strip,body.nm-modal-open #sp-provider-strip,body.nm-op-portrait #sp-provider-strip{display:none!important}
.sp-provider-obsolete-label,.sp-provider-generic-hidden,.sp-provider-empty-categories,.sp-provider-promo-hidden{display:none!important}
.sp-provider-origin-hidden,.sp-provider-origin-hidden *{box-shadow:none!important;filter:none!important;border:0!important;background:none!important}
html.nm-ott-boot-enter body>.nm-ott-surface,html.nm-ott-boot-enter body>.app,.nm-ott-surface,.nm-ott-enter-active{transition-duration:160ms,120ms!important}
#nm-ott-curtain{transition-duration:120ms!important}
#sp-provider-strip.nm-ott-exit-down,#sp-provider-strip.nm-ott-enter-active,html.nm-ott-boot-enter body>#sp-provider-strip,html.nm-ott-boot-ready body>#sp-provider-strip{transform:none!important;transition:none!important}

.sp-provider-origin-hidden{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;max-width:1px!important;max-height:1px!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;clip-path:inset(50%)!important;visibility:hidden!important;pointer-events:none!important}
`;
    (document.head||document.documentElement).append(style);
  }
  const promoLabel=/^\s*(?:more\s+ott(?:\s+apps?)?\s+com{1,2}ing\s+soon)[.!…\s]*$/i;
  const genericLabel=/^(?:tv\s*shows?|movies?|categories\s*2?)$/i;
  function headerNav(){
    return document.querySelector('#header .nav-container,.header .nav-container,header .nav-container,#header,.header,header,.header-container');
  }
  const overlayVisible=()=>!!document.querySelector('#search.active,#search.show,#nm-settings-screen.active,#nm-offline-player.active,#player.active,#sp-ui-modal:not([hidden]),body.modal-open,body.nm-modal-open');
  function positionRail(wrap){
    // Mount as an independent viewport sibling, not inside arbitrary first
    // <main>, swiper slide, tray, or transformed carousel/dummy-header.
    if(wrap.parentElement!==document.body)document.body.append(wrap);
    // Independent normal-flow reservation, never inserted into media carousels.
    let spacer=document.getElementById('sp-provider-space');
    if(!spacer){spacer=make('div');spacer.id='sp-provider-space';spacer.setAttribute('aria-hidden','true');}
    const app=document.querySelector('.app');
    const container=app&&!app.closest('.spotlight,.tray-container,.swiper-wrapper,.swiper-slide')?app:document.body;
    let anchor=[...container.children].find(el=>el!==spacer&&el!==wrap&&!el.matches('header,#header,.header,.header-container,.dummy-header,script,style,link')&& !['fixed','absolute'].includes(getComputedStyle(el).position));
    if(anchor&&spacer.nextElementSibling!==anchor)anchor.insertAdjacentElement('beforebegin',spacer);
    else if(!spacer.isConnected&&container!==wrap)container.prepend(spacer);
    spacer.hidden=wrap.hidden;
    const nav=headerNav();
    const rect=nav?.getBoundingClientRect();
    const top=Math.max(0,Math.min(150,Math.round(rect?.bottom||64)));
    if(wrap.style.getPropertyValue('--sp-provider-top')!==top+'px')wrap.style.setProperty('--sp-provider-top',top+'px');
    return true;
  }
  function restoreLegacyMasks(){
    // Scope generic category removal to genuine header controls and global
    // legacy category classes; Prime does not always wrap them in .cat-head.
    document.querySelectorAll('.ott-list.sp-hidden-old,.ott-head.sp-hidden-old,.cat-head.sp-hidden-old,.ott-card.sp-hidden-old,.ott-section.sp-hidden-old').forEach(el=>el.classList.remove('sp-hidden-old'));
    for(const el of document.querySelectorAll('.cat-row,.cat-pill,.top-pill,.category-row,#header a,#header button,#header [role=button],.header a,.header button,.header [role=button],.category-nav a,.category-nav button,.category-list a,.category-list button')){
      if(isExcluded(el)||el.closest('#sp-provider-strip'))continue;
      el.classList.toggle('sp-provider-generic-hidden',labels(el).some(v=>genericLabel.test(v.trim())));
    }
    for(const scope of document.querySelectorAll('.cat-head,.category-nav,.top-categories')){
      const candidates=[...scope.querySelectorAll(controlSelector)];
      const meaningful=candidates.some(el=>!el.closest('.sp-provider-generic-hidden')&&!el.classList.contains('sp-provider-origin-hidden'));
      scope.classList.toggle('sp-provider-empty-categories',candidates.length>0&&!meaningful);
    }
    // Heading may be a sibling of the provider strip or contain a decorative
    // span/icon. Hide exact promotion text, not arbitrary containing parents.
    for(const el of document.querySelectorAll('.ott-head,.ott-list h2,.ott-list h3,.ott-section h2,.ott-section h3,h1,h2,h3,.section-title,.tray-title,div,p,span')){
      if(el.closest('#sp-provider-strip')||el.textContent.length>90)continue;
      if(promoLabel.test(String(el.textContent||'').trim())&&!el.querySelector('a,button,[data-ott],.tray-container,.card'))el.classList.add('sp-provider-obsolete-label');
    }
  }
  function hidePromotion(priority){
    // Source .ott-list is its own provider-promotion container even if
    // separate sibling heading is gone. Hide only provider-only native rows.
    // Keep boring unknown controls or genuine category/content rows intact.
    for(const scope of document.querySelectorAll('.ott-list,.ott-section,.provider-menu,[data-provider-menu]')){
      const hasContent=!!scope.querySelector('.tray-container,.spotlight,.catalog-home,[role="main"],.card-img-container,.tray-link,.media-card');
      const contained=priority.filter(i=>i.el&&scope.contains(i.el)&&i.key);
      const allBase=Array.from(scope.querySelectorAll('[data-ott],.ott-act,.ott-card,.ott-item')).filter(el=>!el.closest('#sp-provider-strip'));
      const meaningful=[...scope.querySelectorAll('a,button,[role="button"],[onclick],[data-ott],.cat-pill,.cat-row,.top-pill')].filter(el=>!el.parentElement?.closest('a,button,[role="button"],[onclick],[data-ott],.cat-pill,.cat-row,.top-pill')||el.parentElement?.closest('a,button,[role="button"],[onclick],[data-ott],.cat-pill,.cat-row,.top-pill')===scope);
      const hasOnlyProviders=meaningful.every(el=>el.classList.contains('sp-provider-origin-hidden')||el.hasAttribute('data-ott')||el.classList.contains('ott-act')||!!el.closest('.ott-item,.ott-card')||labels(el).some(v=>baseKey(v))||/coming soon/i.test(label(el))||!label(el));
      // No content and only provider cards: no heading prerequisite. Existing
      // source buttons stay in DOM, so proxy dispatch calls original listener.
      scope.classList.toggle('sp-provider-promo-hidden',!hasContent&&hasOnlyProviders&&(contained.length>0||allBase.length>0));
    }
  }
  function hideRepresentedBaseControls(priority,items){
    // Visually clip exact original base provider switch controls only. Keep their
    // DOM identity, parents and event listeners so proxy .click() uses native routing.
    // Ordinary categories and related controls remain in their native containers.
    const representedKeys=new Set(priority.filter(i=>i.key&&i.el).map(i=>i.key));
    const representedRelated=new Set(priority.filter(i=>i.relatedTo&&i.el).map(i=>i.el));
    const desired=new Set(items.filter(i=>(i.key&&representedKeys.has(i.key)&&(i.el.hasAttribute('data-ott')||i.el.classList.contains('ott-act')||i.el.closest(providerArea)||i.el.closest(categoryArea)))||(priority.length>0&&i.relatedTo&&(representedRelated.has(i.el)||i.el.closest(categoryArea)))).map(i=>i.el));
    for(const [el,old] of hiddenSources){
      if(desired.has(el)&&el.isConnected)continue;
      el.classList.remove('sp-provider-origin-hidden');if(old.aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',old.aria);if(old.tab===null)el.removeAttribute('tabindex');else el.setAttribute('tabindex',old.tab);
      hiddenSources.delete(el);
    }
    for(const el of desired){if(hiddenSources.has(el))continue;
      hiddenSources.set(el,{aria:el.getAttribute('aria-hidden'),tab:el.getAttribute('tabindex')});
      el.classList.add('sp-provider-origin-hidden');el.setAttribute('aria-hidden','true');el.setAttribute('tabindex','-1');
    }
  }
  function reconcile(){
    timer=0;if(!document.body||document.hidden)return;
    installStyle();restoreLegacyMasks();
    const items=discover(),current=readCurrent(items);
    const priority=[];const seenKeys=new Set();const seenRelated=new Set();
    const pushBase=key=>{
      const candidates=items.filter(i=>i.key===key);
      if(!candidates.length||seenKeys.has(key))return;
      seenKeys.add(key);priority.push(candidates.find(i=>i.active)||candidates[0]);
    };
    if(current && BASE[current]){
      pushBase(current);
      if(!seenKeys.has(current)){
        seenKeys.add(current);priority.push({key:current,name:BASE[current].name,el:null,active:true,readOnly:true});
      }
      for(const item of items)if(item.relatedTo===current&&!seenRelated.has(norm(item.name))){seenRelated.add(norm(item.name));priority.push(item);}
    }
    for(const key of ['nf','pv','hs','zee5','sonyliv'])pushBase(key);
    // No made-up cards: no actual control/state means no rail.
    let wrap=document.getElementById('sp-provider-strip');
    if(wrap&&wrap.dataset.spProviderRevision!=='4')wrap.remove(),wrap=null;
    if(!priority.length){if(wrap)wrap.hidden=true;const spacer=document.getElementById('sp-provider-space');if(spacer)spacer.hidden=true;hideRepresentedBaseControls([],items);return;}
    if(!wrap){wrap=make('section');wrap.id='sp-provider-strip';wrap.dataset.spProviderRevision='4';wrap.setAttribute('aria-label','Streaming provider controls');
      const rail=make('div','sp-provider-rail');rail.setAttribute('role','group');
      const status=make('p','sp-provider-status');status.setAttribute('aria-live','polite');status.hidden=true;wrap.append(rail,status);
    }
    if(!positionRail(wrap)){hideRepresentedBaseControls([],items);return;}
    wrap.hidden=overlayVisible();
    const spacer=document.getElementById('sp-provider-space');if(spacer)spacer.hidden=wrap.hidden;
    hideRepresentedBaseControls(priority,items);
    hidePromotion(priority);
    const rail=wrap.querySelector('.sp-provider-rail'),status=wrap.querySelector('.sp-provider-status');
    const signature=current+'|'+priority.map(i=>i.name+':'+(i.el?nodeId(i.el):'current')+':'+i.active+':'+(i.el?.querySelector('img')?.getAttribute('src')||'')).join('|');
    if(signature!==lastSignature || !rail.children.length){
      lastSignature=signature;const scroll=rail.scrollLeft;
      rail.replaceChildren();
      for(const item of priority){
        const active=item.key?item.key===current:item.active;
        const btn=make('button','sp-provider-chip');btn.type='button';btn.setAttribute('aria-pressed',String(active));btn.dataset.spProviderKey=item.key||'related';
        btn.append(safeIcon(item),make('span','sp-provider-name',item.name));
        if(item.readOnly){btn.disabled=true;btn.setAttribute('aria-label',item.name+' current provider');}
        else btn.addEventListener('click',()=>{
          let target=item.el;
          // Resolve only the same observed native control after SPA replacement; never synthesize route.
          if(!target.isConnected)target=discover().find(i=>i.key===item.key&&i.relatedTo===item.relatedTo&&norm(i.name)===norm(item.name))?.el;
          if(!target||!target.isConnected||target.matches('[disabled],[aria-disabled="true"]')){pendingMessage=item.name+' control is no longer available on this page.';pendingUntil=Date.now()+5000;schedule();return;}
          pendingMessage='Opening '+item.name+'…';pendingUntil=Date.now()+3500;
          schedule();
          target.click(); // original native handler and its ancestor delegation remain intact
        });
        rail.append(btn);
      }
      rail.scrollLeft=scroll;
    }
    if(sourceError()){status.textContent='The source returned a server catalog error (PHP foreach warning). No catalog can be generated from that failure.';status.hidden=false;}
    else if(Date.now()<pendingUntil){status.textContent=pendingMessage;status.hidden=false;}
    else{status.textContent='';status.hidden=true;}
    positionRail(wrap);
    if(spacer&&!wrap.hidden){const h=Math.ceil(wrap.getBoundingClientRect().height);if(h>0&&spacer.style.height!==h+'px'){spacer.style.height=h+'px';spacer.style.minHeight=h+'px';}}
  }
  function schedule(){if(!timer)timer=setTimeout(reconcile,90);}
  function boot(){
    reconcile();
    const selector=scopes+','+safeSection+',b,strong,pre';
    const observer=new MutationObserver(records=>{
      for(const record of records){
        const node=record.target;
        if(node.nodeType===1&&node.closest('#sp-provider-strip'))continue;
        if(record.type==='attributes'){if(node.nodeType===1&&(node.matches(scopes+', '+triggers+',#search,#sp-ui-modal,#player,#nm-settings-screen,body')||node.closest(scopes))){schedule();return;}}
        for(const n of [...record.addedNodes,...record.removedNodes])if(n.nodeType===1&&!n.closest('#sp-provider-strip')&&(n.matches(selector)||n.querySelector(selector))){schedule();return;}
      }
    });
    observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-selected','aria-current','aria-pressed','data-current-provider','data-active-ott','data-current-ott','data-ott','src']});
    // Cookies can change independently of DOM and route; recheck only while visible.
    let raf=0;const reposition=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const w=document.getElementById('sp-provider-strip'); if(w&&!w.hidden)positionRail(w);});};
    addEventListener('scroll',reposition,{passive:true});addEventListener('resize',schedule);
    const watch=setInterval(()=>{if(!document.hidden)schedule();},2000);
    addEventListener('popstate',schedule);addEventListener('pageshow',schedule);document.addEventListener('visibilitychange',schedule);
    window.__SP_PROVIDER_REFRESH__=schedule;
    window.__SP_PROVIDER_CLEANUP__=()=>{observer.disconnect();clearTimeout(timer);clearInterval(watch);hideRepresentedBaseControls([],[]);removeEventListener('scroll',reposition);if(raf)cancelAnimationFrame(raf);removeEventListener('resize',schedule);removeEventListener('popstate',schedule);removeEventListener('pageshow',schedule);document.removeEventListener('visibilitychange',schedule);};
  }
  if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot,{once:true});
})();
