(function(){
 const h=document.documentElement;
 const id='sp-exclusive-ui';
 function mode(){const s=h.getAttribute('data-nm-ui');return s==='nothing'?'nothing':s==='default'||s==='liquid'?'default':'material'}
 function refresh(){
  const m=mode();
  if(h.getAttribute('data-nm-ui')!==m)h.setAttribute('data-nm-ui',m);
  h.classList.toggle('nm-liquid-glass',m==='default');
  if(m!=='material'){['--sp-material-primary','--sp-material-bg','--sp-material-card'].forEach(k=>h.style.removeProperty(k));return;}
  const light=h.classList.contains('nm-theme-light');
  function color(i,f){try{return '#'+(window.NetMirrorNative.getMaterialColor(i)>>>0).toString(16).slice(-6)}catch(e){return f}}
  h.style.setProperty('--sp-material-primary',color(light?0:1,light?'#6750a4':'#d0bcff'));
  h.style.setProperty('--sp-material-bg',color(light?2:3,light?'#fffbfe':'#1c1b1f'));
  h.style.setProperty('--sp-material-card',color(light?4:5,light?'#e7e0ec':'#49454f'));
 }
 if(!document.getElementById(id)){
  const st=document.createElement('style');st.id=id;
  st.textContent=`
 html[data-nm-ui="material"]{--sp-accent:var(--sp-material-primary,#d0bcff);--sp-surface:var(--sp-material-card,#49454f);background:var(--sp-material-bg,#1c1b1f)!important}
 html[data-nm-ui="material"] body,html[data-nm-ui="material"] #nm-ui-backdrop{background-color:var(--sp-material-bg,#1c1b1f)!important}
 html[data-nm-ui="material"] .nm-card-group,html[data-nm-ui="material"] .sp-modal-panel{background:var(--sp-material-card,#49454f)!important}
 html[data-nm-ui="material"] #nm-floating-dock[data-sp-nav="2"]{background:var(--sp-material-card,#49454f)!important;backdrop-filter:none!important}
 html[data-nm-ui="material"] #nm-floating-dock[data-sp-nav="2"] .active{color:var(--sp-material-primary,#d0bcff)!important}
 html[data-nm-ui="material"] .spotlight .btn-play,html[data-nm-ui="material"] .model-btn-play{background:var(--sp-material-primary,#d0bcff)!important;color:var(--sp-material-bg,#1c1b1f)!important;border-radius:26px!important}
 html[data-nm-ui="material"] #search input,html[data-nm-ui="material"] .sp-search-input{background:var(--sp-material-card,#49454f)!important;border-radius:24px!important}
 html[data-nm-ui="nothing"] #nm-ui-backdrop{background:#000!important;background-image:none!important}
 html[data-nm-ui="nothing"] #nm-floating-dock[data-sp-nav="2"],html[data-nm-ui="nothing"] .nm-card-group{background:#111!important;border:1px solid #2a2a2d!important;backdrop-filter:none!important}
 html[data-nm-ui="nothing"] .nm-title,html[data-nm-ui="nothing"] .nm-section-title,html[data-nm-ui="nothing"] .nm-sub-title,html[data-nm-ui="nothing"] .sp-title{font-family:NdotNM,monospace!important;text-transform:uppercase}
 `;
  (document.head||h).appendChild(st);
 }
 let pending=false;
 function schedule(){if(pending)return;pending=true;queueMicrotask(()=>{pending=false;refresh()})}
 refresh();
 const ob=new MutationObserver(schedule);ob.observe(h,{attributes:true,attributeFilter:['class','data-nm-ui']});
})();
