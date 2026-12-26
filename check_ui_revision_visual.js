const {chromium}=require('playwright');
const fs=require('node:fs');const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:'/tmp/sp-glass-test/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  await page.route('**/*',route=>route.abort());
  await page.setContent(`<!doctype html><html class="nm-liquid-glass" data-nm-ui="default"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  *{box-sizing:border-box}body{margin:0;background:#171218;color:#fff;font:16px system-ui,sans-serif;min-height:1600px}
  #header{position:sticky;top:0;z-index:10;background:#171218e8} .nav-logo img{width:44px;height:44px;border-radius:12px}.top{display:flex;justify-content:space-between;align-items:center;padding:12px 14px}.search-container{display:flex;align-items:center;gap:9px}
  .cat-head{display:flex;gap:10px}.cat-row{padding:10px;border-radius:999px;background:#30252d;color:#fff}
  main{padding:12px 15px}.hero{height:225px;display:flex;flex-direction:column;justify-content:end;padding:24px;border-radius:24px;background:linear-gradient(25deg,#200c21,#63304b,#a7604f)}
  .hero h1{font-size:32px;line-height:1.1;margin:0}.hero p{margin:8px 0 16px;color:#e9cbd2}.hero .play{width:100px;border:0;border-radius:12px;background:#fff;padding:10px;font:bold 14px system-ui}
  .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.card{height:158px;border-radius:12px;padding:10px;display:flex;align-items:end;font-weight:750;background:linear-gradient(130deg,#3f2e5a,#a96a54)}.card:nth-child(2n){background:linear-gradient(150deg,#1b4e56,#b76d50)}.card:nth-child(3n){background:linear-gradient(150deg,#4d2445,#bd815b)}
  #nm-floating-dock{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:20;display:grid;grid-template-columns:repeat(5,1fr);align-items:center;border-radius:999px;background:#352533;width:calc(100% - 24px);height:66px}.nm-dock-item{position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:100%;border:none;background:transparent;color:#f7f3f6;cursor:pointer}.nm-dock-icon{color:#efe7ed;font-size:24px;line-height:1}.nm-dock-label{font-size:11px}.nm-dock-center{height:100%}
  #search{position:fixed;inset:0;background:#211b26;z-index:50;overflow:auto;display:none}.search-box{display:flex;padding:4px 12px}.search-box input{width:100%;border:none;background:transparent}.hd-onoff-1{margin:12px 18px;font-size:13px}.top-search-solo{display:flex;gap:12px;align-items:center;padding:8px}.sample-still{width:100px;height:56px;background:linear-gradient(110deg,#294859,#9a6259);border-radius:5px;padding:6px;display:flex;align-items:end;font-size:10px}.top-search-play{margin-left:auto;border:0;border-radius:50%;height:36px;width:36px;background:#fff}
  </style></head><body>
  <header id="header"><div class="top"><a class="nav-logo" href="#"><img alt="old"></a><div class="search-container"><button class="searchIcon" onclick="document.getElementById('search').style.display='block'">Search</button></div><div class="account">Profile</div></div><div class="cat-head"><button class="cat-row">TV Shows</button><button class="cat-row">Movies</button><button class="cat-row">Categories2</button></div></header>
  <div class="ott-list"><button data-ott="nf" class="ott-act active">Netflix</button><button data-ott="pv" class="ott-act">Prime Video</button><button data-ott="hs" class="ott-act">Hotstar</button></div>
  <main><section class="hero"><h1>Featured sample</h1><p>Local test content • UI fixture</p><button class="play">▶ Play</button></section><h2>Recently added</h2><div class="cards"><div class="card">Sample A</div><div class="card">Sample B</div><div class="card">Sample C</div><div class="card">Sample D</div><div class="card">Sample E</div><div class="card">Sample F</div></div></main>
  <nav id="nm-floating-dock"><button class="nm-dock-item active" data-section="0"><span class="nm-dock-icon">⌂</span><span class="nm-dock-label">Home</span></button><button class="nm-dock-item" data-section="1"><span class="nm-dock-icon">▣</span><span class="nm-dock-label">Series</span></button><div class="nm-dock-center"><div class="nm-dock-n-wrap">N</div></div><button class="nm-dock-item" data-section="2"><span class="nm-dock-icon">▷</span><span class="nm-dock-label">Movies</span></button><button class="nm-dock-item" data-section="3"><span class="nm-dock-icon">⚙</span><span class="nm-dock-label">Settings</span></button></nav>
  <div id="search"><div class="search-box"><input type="search"></div><div class="hd-onoff-1">All OTT <input type="checkbox"></div><h2 class="search-p">Top searches</h2><div class="top-search-solo"><div class="sample-still">Sample A</div><strong>Local sample A</strong><button class="top-search-play">▶</button></div><div class="top-search-solo"><div class="sample-still">Sample B</div><strong>Local sample B</strong><button class="top-search-play">▶</button></div></div>
  </body></html>`);
  const mark=fs.readFileSync(path.join(__dirname,'snuggle-mark.png')).toString('base64');
  await page.evaluate(m=>window.__SP_BRAND_MARK__='data:image/png;base64,'+m,mark);
  await page.addScriptTag({path:path.join(__dirname,'ui_revision.js')});
  await page.addScriptTag({path:path.join(__dirname,'glass_refraction.js')});
  await page.waitForTimeout(350);
  await page.screenshot({path:path.join(__dirname,'revision_glass_fixture.png')});
  const rows=await page.locator('#nm-floating-dock [data-section="0"],#nm-floating-dock [data-section="1"],#nm-floating-dock [data-section="2"],#nm-floating-dock .nm-dock-center').evaluateAll(ns=>ns.map(n=>({top:Math.round(n.getBoundingClientRect().top),bottom:Math.round(n.getBoundingClientRect().bottom)})));
  if(new Set(rows.map(r=>r.top)).size!==1 || new Set(rows.map(r=>r.bottom)).size!==1)throw Error('Expanded dock items not in one row: '+JSON.stringify(rows));
  console.log('Expanded dock geometry',rows);
  await page.evaluate(()=>window.scrollTo(0,200));await page.waitForTimeout(500);
  await page.screenshot({path:path.join(__dirname,'revision_compact_fixture.png')});
  await page.evaluate(()=>{window.scrollTo(0,0);document.documentElement.classList.remove('nm-liquid-glass');document.documentElement.dataset.nmUi='material';});
  await page.waitForTimeout(500);
  await page.screenshot({path:path.join(__dirname,'revision_material_fixture.png')});
  const rows2=await page.locator('#nm-floating-dock [data-section="0"],#nm-floating-dock [data-section="1"],#nm-floating-dock [data-section="2"],#nm-floating-dock .nm-dock-center').evaluateAll(ns=>ns.map(n=>({top:Math.round(n.getBoundingClientRect().top),bottom:Math.round(n.getBoundingClientRect().bottom)})));
  if(new Set(rows2.map(r=>r.top)).size!==1 || new Set(rows2.map(r=>r.bottom)).size!==1)throw Error('Standard dock items not in one row: '+JSON.stringify(rows2));
  console.log('Standard dock geometry',rows2);
  await page.evaluate(()=>{document.documentElement.classList.add('nm-liquid-glass');document.documentElement.dataset.nmUi='default';}); await page.waitForTimeout(150); await page.locator('#sp-nav-search').click(); await page.waitForTimeout(300);
  await page.screenshot({path:path.join(__dirname,'revision_search_fixture.png')});
  console.log('Four synthetic UI screenshots rendered.');
  await browser.close();
})().catch(err=>{console.error(err);process.exit(1)});
