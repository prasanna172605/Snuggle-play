(function(){
  if(document.getElementById('sp-theme-overhaul')) return;
  var st=document.createElement('style');st.id='sp-theme-overhaul';
  st.textContent=`
    html[data-nm-ui="material"] {background:var(--sp-material-bg,#1c1b1f)!important}
    html[data-nm-ui="material"] body {background:var(--sp-material-bg,#1c1b1f)!important}
    html[data-nm-ui="material"] #nm-ui-backdrop {background:var(--sp-material-bg,#1c1b1f)!important}
    html[data-nm-ui="material"] #nm-floating-dock,
    html[data-nm-ui="material"] .nm-card-group,
    html[data-nm-ui="material"] #sp-about-page {background:var(--sp-material-card,#49454f)!important;border-radius:26px!important}
    html[data-nm-ui="material"] #nm-floating-dock .active,
    html[data-nm-ui="material"] #nm-dock-bar,
    html[data-nm-ui="material"] .nm-item-chevron {color:var(--sp-material-primary,#d0bcff)!important}
    html[data-nm-ui="material"] #nm-dock-bar {background:var(--sp-material-primary,#d0bcff)!important;opacity:.15}
    html[data-nm-ui="material"] #nm-floating-dock button {border-radius:999px!important}
    html[data-nm-ui="nothing"] #nm-ui-backdrop {background:#000!important;background-image:none!important}
    html[data-nm-ui="nothing"] .nm-card-group {background:#111!important;border:1px solid #2a2a2d!important;border-radius:22px!important}
    html[data-nm-ui="nothing"] #nm-floating-dock {background:#111!important;border:1px solid #2a2a2d!important}
    html[data-nm-ui="nothing"] #nm-floating-dock .active {color:#d71921!important}
    html[data-nm-ui="nothing"] .nm-title,html[data-nm-ui="nothing"] .nm-section-title,html[data-nm-ui="nothing"] .nm-sub-title {font-family:NdotNM,monospace!important;text-transform:uppercase}
  `;
  (document.head||document.documentElement).appendChild(st);
})();
