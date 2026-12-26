const {chromium}=require('playwright');const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/tmp/sp-glass-test/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const WIDTH=Number(process.env.WIDTH||390),HEIGHT=Number(process.env.HEIGHT||844);
 const suffix=WIDTH===390&&HEIGHT===844?'':('_'+WIDTH+'x'+HEIGHT);
 const p=await b.newPage({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const source=fs.readFileSync(path.join(__dirname,'../snuggle-play-source/assets/enhancer.js'),'utf8');
 // Replace exact authored modules inside the actual assembled asset; run everything else unchanged.
 const oldProvider=fs.readFileSync(path.join(__dirname,'provider_revision5.js'),'utf8'),oldUi=fs.readFileSync(path.join(__dirname,'ui_revision4.js'),'utf8');
 let bundle=source;
 const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
 for(const [old,newer] of [[oldProvider,read('provider_revision393.js')],[oldUi,read('ui_revision393.js')],[read('native/v392/native_glass_dock.js'),read('native/v393/native_glass_dock.js')]]){
   if(bundle.includes(old))bundle=bundle.replace(old,newer);else assert.ok(bundle.includes(newer),'expected final assembled module missing');
 }
 const svg=read('glass_refraction.js');if(bundle.includes(svg))bundle=bundle.replace(svg,'/* Build 393 Android uses native optical dock only. */');
 assert.ok(!bundle.includes(svg));
 
 const img='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%23d71921%22/%3E%3C/svg%3E';
 const promo='<div class="ott-list" id="legacy" style="display:flex!important"><div class="ott-card"><button class="ott-act" data-ott="nf">Netflix</button></div><div class="ott-card"><button class="ott-act" data-ott="pv">Prime Video</button></div><div class="ott-card"><button class="ott-act" data-ott="dp">Hotstar</button></div><div class="ott-card"><img class="ott-img" src="'+img+'">AppleTV — New Release</div></div>';
 const catalog='<div class="tray-container" style="min-height:2200px"><h2 id="catalog-label">Local licensed sample</h2>'+Array.from({length:12},(_,i)=>'<div style="height:145px;margin:10px;border-radius:14px;background:linear-gradient(130deg,#43394c,#775765);padding:18px">Local sample '+(i+1)+'</div>').join('')+'</div>';
 const markup='<!doctype html><html data-nm-ui="material"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#19191d;color:white;font:16px system-ui}#header{background:#19191d;min-height:56px;position:absolute;top:0;width:100%;z-index:300}#header .nav-container{display:flex;justify-content:space-between;align-items:center}.dummy-header{height:56px}.search-wrap{transform:translateX(-30px);overflow:hidden}.search-box{display:flex;width:100%;position:relative}.search-icon{position:absolute;left:0}#search{position:fixed;left:-100%;top:0;width:390px;height:844px;background:#111;overflow:hidden;z-index:3000}.legacy-search-results{position:absolute;bottom:0;height:100px;overflow:auto}.top-search-solo{height:90px;display:flex;align-items:center}.nav-logo img{width:38px;height:38px}.ott-list img{width:60px;height:60px}.nm-dock-icon svg{width:24px;height:24px}</style></head><body><header id="header"><div class="nav-container"><a class="nav-logo"><img src="'+img+'"></a><div class="search-container"><button class="searchIcon">Search</button></div></div><div class="cat-head"><button class="cat-row">TV Shows</button><button class="cat-row">Movies</button><button class="cat-pill" onclick="window.relatedClick=(window.relatedClick||0)+1">Marvel</button><button class="cat-pill">Nat Geo</button></div></header><div class="dummy-header"></div>'+promo+catalog+'<div class="search-wrap"><div id="search" style="left:-100%;"><div class="legacy-header"><button class="btn-search-close">Back</button><div class="search-box"><svg class="search-icon"></svg><input type="text"></div></div><div class="hd-onoff-1"><p>All OTT</p><div class="hd-onoff-slider" role="switch" aria-checked="false"></div></div><div class="legacy-search-results"><p class="search-p">Top searches</p>'+Array.from({length:12},(_,i)=>'<div class="top-search-solo">Local result '+i+'</div>').join('')+'</div></div></div><script>document.querySelector(".searchIcon").onclick=()=>{document.getElementById("search").style.left="0px";document.body.classList.add("overflow3")};document.querySelector(".btn-search-close").onclick=()=>{document.getElementById("search").style.left="-100%";document.body.classList.remove("overflow3")};document.body.dataset.currentProvider="dp";</script></body></html>';
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='synthetic.invalid'){return r.fulfill({status:200,contentType:'text/html',body:u.pathname==='/mobile/home'&&r.request().isNavigationRequest()?markup:catalog});}return r.abort()});
 await p.goto('https://synthetic.invalid/mobile/home');
 await p.addScriptTag({content:bundle});
 await p.waitForTimeout(1400);
 // Actual assembled script; local fixture only, all network blocked except synthetic HTML.
 const shell=p.locator('#sp-shell393'), rail=p.locator('#sp-provider-strip'), dock=p.locator('#nm-floating-dock');
 assert.equal(await shell.count(),1);assert.equal(await rail.count(),1);assert.equal(await rail.evaluate(el=>el.parentElement.id),'sp-shell393');
 assert.equal(await p.locator('#legacy').isVisible(),false);
 assert.ok((await p.locator('.sp-provider-name').allTextContents()).includes('Marvel'));
 await p.locator('#sp-provider-strip button').filter({hasText:'Marvel'}).click();
 assert.equal(await p.evaluate(()=>window.relatedClick),1);
 await p.locator('.sp-shell-brand').click();assert.equal(await p.getByRole('button',{name:'Copy UI diagnostic'}).isVisible(),true);await p.locator('#sp-ui-modal .sp-modal-close').click();await p.waitForTimeout(200);
 
 const s0=await shell.boundingBox();await p.evaluate(()=>scrollTo(0,360));await p.waitForTimeout(450);const s1=await shell.boundingBox();assert.equal(s1.y,s0.y);
 await p.screenshot({path:path.join(__dirname,'shell393_browse'+suffix+'.png')});
 await p.locator('#sp-nav-search').click();await p.waitForTimeout(450);
 assert.equal(await p.locator('html').getAttribute('data-sp-search-page'),'1');
 const box=await p.locator('#search').boundingBox();assert.ok(Math.abs(box.x)<1&&Math.abs(box.width-WIDTH)<1.5,JSON.stringify(box));
 assert.equal(await shell.isVisible(),false);
 assert.equal(await dock.isVisible(),true);
 assert.equal(await p.locator('#nm-floating-dock .nm-dock-label:visible').allTextContents().then(a=>a.join(' ')),'Search');
 await p.locator('#search').evaluate(el=>el.scrollTop=900);assert.ok(await p.locator('#search').evaluate(el=>el.scrollTop)>400);
 await p.locator('#search').evaluate(el=>el.scrollTop=0);
 await p.screenshot({path:path.join(__dirname,'shell393_search'+suffix+'.png')});
 for(const sec of [2,1,0]){
   await p.locator('#nm-floating-dock [data-section="'+sec+'"]').click();await p.waitForTimeout(400);
   assert.equal(await p.locator('html').getAttribute('data-sp-search-page'),'0');
   assert.equal(await p.locator('#nm-floating-dock .active[data-section]').getAttribute('data-section'),String(sec));
   await p.locator('#sp-nav-search').click();await p.waitForTimeout(150);
 }
 const diag=await p.evaluate(()=>window.__SP_UI_DIAGNOSTIC__());assert.ok(diag.searchOpen);assert.ok(!JSON.stringify(diag).includes('Local result'));
 await p.locator('#sp-search-back').click();await p.waitForTimeout(150);
 await p.evaluate(()=>{document.documentElement.setAttribute('data-nm-ui','default');window.__NM_APPLY_APP_UI__?.('default');});
 await p.waitForTimeout(400);await p.evaluate(()=>scrollTo(0,370));await p.waitForTimeout(400);
 assert.equal(await p.locator('#nm-floating-dock .nm-dock-label:visible').count(),0);
 await p.locator('#sp-nav-search').click();await p.waitForTimeout(200);
 assert.equal(await p.locator('html').getAttribute('data-sp-search-page'),'1');
 assert.equal(await p.locator('#nm-floating-dock .nm-dock-label:visible').allTextContents().then(a=>a.join(' ')),'Search');
 await p.screenshot({path:path.join(__dirname,'shell393_glass_search'+suffix+'.png')});
 console.log(WIDTH+'x'+HEIGHT+' 393 combined actual assembled bundle: persistent shell, promotional mask, related controls, full viewport search, dock nav, safe diagnostics PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
