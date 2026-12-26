(function(){
 if(document.getElementById('sp-theme-overhaul')) return;
 const st=document.createElement('style');st.id='sp-theme-overhaul';
 st.textContent=`
 html[data-nm-ui="material"] {--sp-accent:var(--sp-material-primary,#d0bcff);--sp-surface:var(--sp-material-card,#49454f);background:var(--sp-material-bg,#1c1b1f)!important}
 html[data-nm-ui="material"] body,html[data-nm-ui="material"] #nm-ui-backdrop {background:var(--sp-material-bg,#1c1b1f)!important}
 html[data-nm-ui="material"] #nm-floating-dock,html[data-nm-ui="material"] .nm-card-group,html[data-nm-ui="material"] .sp-modal-panel {background:var(--sp-material-card,#49454f)!important;box-shadow:none!important;border-radius:24px!important}
 html[data-nm-ui="material"] #nm-floating-dock {border-radius:0!important;backdrop-filter:none!important}
 html[data-nm-ui="material"] #nm-floating-dock button,html[data-nm-ui="material"] #sp-nav-search {border-radius:999px!important;backdrop-filter:none!important}
 html[data-nm-ui="material"] #nm-floating-dock .active,html[data-nm-ui="material"] .nm-item-chevron,html[data-nm-ui="material"] .sp-action {color:var(--sp-material-primary,#d0bcff)!important}
 html[data-nm-ui="material"] #nm-dock-bar {background:var(--sp-material-primary,#d0bcff)!important;opacity:.23}
 html[data-nm-ui="material"] .spotlight .btn-play,html[data-nm-ui="material"] .model-btn-play {background:var(--sp-material-primary,#d0bcff)!important;color:var(--sp-material-bg,#1c1b1f)!important;border-radius:26px!important}
 html[data-nm-ui="material"] #search input,html[data-nm-ui="material"] .sp-search-input {background:var(--sp-material-card,#49454f)!important;border-radius:24px!important}
 html[data-nm-ui="material"] .sp-provider-chip[aria-selected="true"] {background:var(--sp-material-primary,#d0bcff)!important;color:var(--sp-material-bg,#1c1b1f)!important}
 html[data-nm-ui="nothing"] #nm-ui-backdrop {background:#000!important;background-image:none!important}
 html[data-nm-ui="nothing"] .nm-card-group {background:#111!important;border:1px solid #2a2a2d!important;border-radius:22px!important}
 html[data-nm-ui="nothing"] #nm-floating-dock {background:#111!important;border-radius:0!important;border:1px solid #2a2a2d!important;backdrop-filter:none!important}
 html[data-nm-ui="nothing"] #nm-floating-dock .active {color:#d71921!important}
 html[data-nm-ui="nothing"] .nm-title,html[data-nm-ui="nothing"] .nm-section-title,html[data-nm-ui="nothing"] .nm-sub-title,html[data-nm-ui="nothing"] .sp-title {font-family:NdotNM,monospace!important;text-transform:uppercase}
 `;
 (document.head||document.documentElement).appendChild(st);
 function refresh(){
   const h=document.documentElement;
   if(h.getAttribute('data-nm-ui')!=='material')return;
   const light=h.classList.contains('nm-theme-light');
   function color(i,f){try{return '#'+(window.NetMirrorNative.getMaterialColor(i)>>>0).toString(16).slice(-6)}catch(e){return f}}
   h.style.setProperty('--sp-material-primary',color(light?0:1,light?'#6750a4':'#d0bcff'));
   h.style.setProperty('--sp-material-bg',color(light?2:3,light?'#fffbfe':'#1c1b1f'));
   h.style.setProperty('--sp-material-card',color(light?4:5,light?'#e7e0ec':'#49454f'));
 }
 refresh();
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-nm-ui']});
})();
