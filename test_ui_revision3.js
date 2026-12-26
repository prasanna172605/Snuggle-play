const {chromium}=require('playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/tmp/sp-glass-test/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});await p.route('**/*',r=>r.abort());
 await p.setContent(`<!doctype html><html data-nm-ui="material"><head><style>body{margin:0;background:#1c1b1f;color:white;font:16px system-ui;overflow:hidden}.body{height:844px;overflow:hidden}.tray-container{height:2200px;padding:20px;background:linear-gradient(#371c2e,#242222)}#header{position:sticky;top:0;z-index:10}.search-container{float:right} .searchIcon{width:40px;height:40px}.nav-logo img{width:44px;height:44px}
 #nm-floating-dock{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;width:360px;height:62px;display:grid;grid-template-columns:repeat(5,1fr);z-index:10}.nm-dock-item{z-index:3;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:100%;border:none;background:none}.nm-dock-center{height:100%;z-index:3}.nm-dock-icon{font-size:25px}.nm-dock-label{font-size:11px}
 #search{display:none;position:fixed;inset:0;background:#211b26;z-index:60;overflow:auto}.search-box{display:flex}.search-box input{height:42px;flex:1}.btn-search-close{float:right;width:36px;height:36px}.hd-onoff-1{display:flex;align-items:center}.hd-onoff-slider{width:40px;height:20px}.top-search-solo{display:flex;gap:12px;align-items:center}.nm-dock-center #sp-nav-search .nm-dock-label{display:block!important}.nm-liquid-glass:not([data-nm-ui="material"]):not([data-nm-ui="nothing"]) #nm-floating-dock[data-sp-nav="2"].sp-dock-compact #sp-nav-search .nm-dock-label{display:block!important;font-size:10px!important}.search-icon{position:absolute;z-index:3;left:2px}.legacy-search-results{position:absolute;bottom:0;max-height:200px;overflow-y:auto}.legacy-header{position:fixed;top:0;width:100%}
 </style></head><body><div id="header"><a class="nav-logo" href="#"><img/></a><div class="search-container"><button class="searchIcon" onclick="document.getElementById('search').style.display='block'">Legacy Search</button></div></div><div class="body"><main class="tray-container"><h1>Local fixture</h1><p>Scroll to see lower rows</p></main></div>
 <nav id="nm-floating-dock"><button class="nm-dock-item active" data-section="0"><span class="nm-dock-icon">⌂</span><span class="nm-dock-label">Home</span></button><button class="nm-dock-item" data-section="1"><span class="nm-dock-icon">▣</span><span class="nm-dock-label">Series</span></button><div class="nm-dock-center"><span>N</span></div><button class="nm-dock-item" data-section="2"><span class="nm-dock-icon">▷</span><span class="nm-dock-label">Movies</span></button><button class="nm-dock-item" data-section="3">Settings</button></nav>
 <div id="search"><div class="legacy-header"><div class="btn-search-close" onclick="document.getElementById('search').style.display='none'">×</div><div class="search-box"><svg class="search-icon"><circle cx="10" cy="10" r="8"/></svg><input type="text"></div></div><div class="hd-onoff-1"><p>All OTT</p><div class="hd-onoff-slider" role="switch" aria-checked="false" onclick="this.setAttribute('aria-checked',this.getAttribute('aria-checked')==='true'?'false':'true')"></div></div><div class="legacy-search-results"><p class="search-p">Top searches</p><div class="top-search-solo" style="height:100px">Actual local sample 0</div><div class="top-search-solo" style="height:100px">Actual local sample 1</div><div class="top-search-solo" style="height:100px">Actual local sample 2</div><div class="top-search-solo" style="height:100px">Actual local sample 3</div><div class="top-search-solo" style="height:100px">Actual local sample 4</div><div class="top-search-solo" style="height:100px">Actual local sample 5</div><div class="top-search-solo" style="height:100px">Actual local sample 6</div><div class="top-search-solo" style="height:100px">Actual local sample 7</div><div class="top-search-solo" style="height:100px">Actual local sample 8</div><div class="top-search-solo" style="height:100px">Actual local sample 9</div><div class="top-search-solo" style="height:100px">Actual local sample 10</div><div class="top-search-solo" style="height:100px">Actual local sample 11</div></div></div>
 </body></html>`);
 await p.evaluate(()=>{document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-section]').forEach(n=>n.classList.remove('active'));b.classList.add('active');window.__NM_LAST_ROUTE_IDX__=Number(b.dataset.section)});});
 // Include real upstream CSS, rather than invoking unrelated application logic.
 const assembled=fs.readFileSync(path.join(__dirname,'../snuggle-play-source/assets/enhancer.js'),'utf8');
 const css=[...assembled.matchAll(/(?:const|let|var)\s+\w+\s*=\s*`([\s\S]*?)`/g)].map(m=>m[1]).filter(v=>v.includes('#search')||v.includes('#nm-floating-dock')).filter(v=>!v.includes('${')&&v.includes('{')&&v.includes('!important')).join('\n');
 await p.addStyleTag({content:css});
 await p.addScriptTag({path:path.join(__dirname,'ui_revision3.js')});
 await p.addScriptTag({path:path.join(__dirname,'glass_refraction.js')});
 
 await p.waitForTimeout(250);
 assert.equal(await p.locator('html').getAttribute('data-sp-nav-mode'),'material');
 assert.equal(await p.locator('.nm-dock-item .nm-dock-label:visible').count(),1);
 const dock=p.locator('#nm-floating-dock');const d=await dock.boundingBox();assert.ok(d.x>0&&d.y+d.height<844);
 const home=await p.locator('[data-section="0"]').boundingBox(), movies=await p.locator('[data-section="2"]').boundingBox(),series=await p.locator('[data-section="1"]').boundingBox();
 const before=await p.locator('.sp-dock-selector').evaluate(n=>n.style.transform);
 await p.mouse.move(home.x+home.width/2,home.y+30);await p.mouse.down();await p.mouse.move(movies.x+movies.width/2+10,movies.y+30,{steps:6});
 assert.equal(await dock.evaluate(n=>n.classList.contains('sp-dock-dragging')),true);
 const during=await p.locator('.sp-dock-selector').evaluate(n=>n.style.transform);assert.notEqual(during,before);
 await p.mouse.move(series.x+series.width/2,series.y+30,{steps:4});await p.mouse.up();await p.waitForTimeout(150);
 assert.equal(await p.locator('.nm-dock-item.active').getAttribute('data-section'),'1');
 assert.equal(await p.locator('.nm-dock-item .nm-dock-label:visible').textContent(),'Series');
 await p.screenshot({path:path.join(__dirname,'revision3_material_fixture.png')});
 await p.evaluate(()=>document.documentElement.setAttribute('data-nm-ui','nothing'));await p.waitForTimeout(200);
 assert.equal(await p.locator('html').getAttribute('data-sp-nav-mode'),'nothing');
 const nothing=await dock.boundingBox();assert.ok(nothing.x>0&&nothing.y+nothing.height<844);
 assert.equal(await p.locator('.nm-dock-item .nm-dock-label:visible').count(),1);
 await p.screenshot({path:path.join(__dirname,'revision3_nothing_fixture.png')});
 await p.evaluate(()=>document.documentElement.setAttribute('data-nm-ui','default'));await p.waitForTimeout(200);
 assert.equal(await p.locator('html').getAttribute('data-sp-nav-mode'),'glass');
 await p.evaluate(()=>window.scrollTo(0,280));await p.waitForTimeout(450);
 assert.ok(await p.evaluate(()=>scrollY>180));assert.equal(await dock.evaluate(n=>n.classList.contains('sp-dock-compact')),true);
 assert.equal(await p.locator('#nm-floating-dock .nm-dock-label:visible').count(),0);
 await p.screenshot({path:path.join(__dirname,'revision3_compact_fixture.png')});
 await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(450);
 await p.locator('#sp-nav-search').click();await p.waitForTimeout(150);
 assert.equal(await p.locator('#search').isVisible(),true);assert.equal(await p.locator('#sp-search-back').isVisible(),true);assert.equal(await p.locator('#search .search-box input').count(),1);
 assert.equal(await p.locator('#search .search-box .search-icon').isVisible(),false);
 assert.equal(await p.locator('.legacy-search-results').evaluate(n=>getComputedStyle(n).overflowY),'visible');
 await p.locator('#search').evaluate(n=>n.scrollTop=800);
 assert.ok(await p.locator('#search').evaluate(n=>n.scrollTop)>500);
 assert.equal(await p.locator('.legacy-search-results').evaluate(n=>n.scrollTop),0);
 await p.locator('#search').evaluate(n=>n.scrollTop=0);
 assert.equal(await p.locator('#search .hd-onoff-1').evaluate(n=>n.previousElementSibling.id),'sp-search-toolbar');
 assert.equal(await p.locator('#search .hd-onoff-1[data-sp-toggle-state="false"]').count(),1);
 await p.locator('.hd-onoff-slider').click();await p.waitForTimeout(100);assert.equal(await p.locator('#search .hd-onoff-1[data-sp-toggle-state="true"]').count(),1);
 assert.equal(await p.locator('html.sp-browse-ready').count(),0);
 await p.screenshot({path:path.join(__dirname,'revision3_search_fixture.png')});
 await p.locator('#sp-search-back').click();await p.waitForTimeout(120);assert.equal(await p.locator('#search').isVisible(),false);assert.equal(await p.locator('html.sp-browse-ready').count(),1);
 await browser.close();console.log('Revision 3 Chromium DOM, scroll, drag, back and div-toggle tests passed.');
})().catch(e=>{console.error(e);process.exit(1)});
