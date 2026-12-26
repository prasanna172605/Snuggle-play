'use strict';
const { chromium }=require('playwright');
const sharp=require('sharp');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/sp-glass-test/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:860},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const png=await sharp({create:{width:900,height:700,channels:3,background:'#00a8e1'}}).png().toBuffer();
  const img='data:image/png;base64,'+png.toString('base64');
  const baseCSS='<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#14151a;color:white;font:16px system-ui}header{position:fixed;inset:0 0 auto;z-index:9999;background:#111;height:auto;min-height:64px;pointer-events:none}header .cat-head{pointer-events:auto;min-height:44px}.dummy-header{height:64px}main{min-height:700px}.ott-list{display:block}.ott-list img{width:900px!important;height:700px!important}</style>';
  const markup=baseCSS+'<header id="header">Snuggle Play<div class="cat-head"><button class="cat-pill" id="disney">Disney</button><button class="cat-pill" id="marvel">Marvel</button><button id="unrelated">Comedy</button></div><div class="nav-container"><div role="button" class="top-pill" id="old-tv">TV Shows</div><a aria-label="Open filter" href="#movies" class="cat-row" id="old-movies">Movies</a><div class="cat-row" role="button" id="old-category">Categories2</div><a class="top-pill" id="starwars" href="#starwars"><img alt="Star Wars" src="'+img+'"></a></div></header><div class="dummy-header"></div><div class="ott-list" id="native-ott"><button class="ott-act active" id="nf" data-ott="nf"><img width="900" height="700" alt="Netflix" src="'+img+'">Netflix</button><button class="ott-act" id="pv" data-ott="pv"><img style="width:900px!important;height:700px!important" alt="Prime Video" src="'+img+'">Prime Video</button><button class="ott-act" id="hs" data-ott="dp">Hotstar</button><button id="special">Hotstar Specials</button><span id="coming">More OTT Apps Coming Soon</span></div><main id="catalog"><div class="swiper-slide"><div class="spotlight" id="hero">Prime-only native hero</div></div><section id="trays">Native provider content stays here</section></main><script>document.cookie="ott=pv";window.nativeCalls=[];document.getElementById("native-ott").addEventListener("click",e=>{const f=e.target.closest("[data-ott]");if(f){window.nativeCalls.push(f.id);document.cookie="ott="+f.getAttribute("data-ott");document.getElementById("hero").textContent=f.id+" actual native content";}});document.querySelector(".cat-head").addEventListener("click",e=>{window.nativeCalls.push(e.target.id)});</script>';
  await page.route('**/*',r=>r.request().url()==='https://synthetic.invalid/mobile/home'?r.fulfill({status:200,contentType:'text/html',body:markup}):r.abort());
  await page.goto('https://synthetic.invalid/mobile/home');
  await page.evaluate(()=>{window.sourceNode=document.getElementById('pv'); window.sourceCatalog=document.getElementById('catalog');});
  await page.addScriptTag({path:path.join(__dirname,'provider_revision4.js')});
  await page.waitForTimeout(160);
  async function labels(){return page.locator('#sp-provider-strip .sp-provider-name').allTextContents();}
  assert.deepEqual(await labels(),['Prime Video','Netflix','Hotstar']); // cookie wins over stale active Netflix
  assert.equal(await page.locator('#sp-provider-strip [aria-pressed="true"] .sp-provider-name').textContent(),'Prime Video');
  const sizes=await page.locator('#sp-provider-strip .sp-provider-art').evaluateAll(els=>els.map(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})));
  assert.ok(sizes.every(s=>s.width<=28&&s.height<=28),JSON.stringify(sizes));
  let rail=await page.locator('#sp-provider-strip .sp-provider-chip').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().height));
  assert.ok(rail.every(h=>h>=44&&h<=48));
  assert.equal(await page.evaluate(()=>document.getElementById('pv')===window.sourceNode&&window.sourceNode.parentElement.id==='native-ott'&&document.getElementById('catalog')===window.sourceCatalog),true);
  assert.equal(await page.locator('#hero').textContent(),'Prime-only native hero');
  assert.equal(await page.locator('#sp-provider-strip').evaluate(el=>getComputedStyle(el).position),'fixed');
  assert.ok(await page.locator('#sp-provider-strip').evaluate(el=>el.parentElement===document.body));
  const hit=await page.locator('#sp-provider-strip button').filter({hasText:'Hotstar'}).evaluate(el=>{const r=el.getBoundingClientRect();return {hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),top:r.top,headerBottom:document.querySelector('header').getBoundingClientRect().bottom};});
  assert.ok(hit.hit,JSON.stringify(hit));assert.ok(hit.top>=hit.headerBottom,JSON.stringify(hit));
  assert.equal(await page.locator('#sp-provider-strip').evaluate(el=>!!el.closest('header')),false);
  for(const id of ['old-tv','old-movies','old-category','coming'])assert.equal(await page.locator('#'+id).isVisible(),false,id);
  await page.locator('#sp-provider-strip button').filter({hasText:'Hotstar'}).click({timeout:5000});
  await page.waitForTimeout(2300);
  assert.deepEqual(await page.evaluate(()=>window.nativeCalls),['hs']);
  assert.equal(await page.locator('#hero').textContent(),'hs actual native content');
  assert.deepEqual(await labels(),['Hotstar','Disney','Marvel','Star Wars','Hotstar Specials','Netflix','Prime Video']);
  await page.locator('#sp-provider-strip button').filter({hasText:'Marvel'}).click({timeout:5000});
  assert.deepEqual(await page.evaluate(()=>window.nativeCalls),['hs','marvel']);
  await page.evaluate(()=> {const b=document.createElement('button');b.className='ott-act';b.setAttribute('data-ott','zee5');b.textContent='Zee5';document.getElementById('native-ott').append(b);const warning=document.createElement('p');warning.textContent='Warning: foreach() argument must be of type array|object';document.getElementById('catalog').append(warning);});
  await page.waitForTimeout(250);
  assert.deepEqual(await labels(),['Hotstar','Disney','Marvel','Star Wars','Hotstar Specials','Netflix','Prime Video','Zee5']);
  assert.equal(await page.locator('#sp-provider-strip .sp-provider-status').isVisible(),true);
  assert.match(await page.locator('#sp-provider-strip .sp-provider-status').textContent(),/PHP foreach warning/);
  assert.equal(await page.locator('#sp-provider-strip').count(),1);
  assert.equal(await page.locator('#hero').textContent(),'hs actual native content');
  assert.equal(await page.locator('#native-ott').isVisible(),false);
  assert.equal(await page.locator('#pv').isVisible(),false);assert.equal(await page.locator('#nf').isVisible(),false);assert.equal(await page.locator('#hs').isVisible(),false);
  assert.equal(await page.locator('#disney').isVisible(),false);assert.equal(await page.locator('#marvel').isVisible(),false);assert.equal(await page.locator('#unrelated').isVisible(),true);assert.equal(await page.locator('#special').isVisible(),false);
  await page.evaluate(()=>{const promo=document.createElement('div');promo.className='ott-list';promo.id='promo-only';promo.innerHTML='<button class=ott-act data-ott=nf>Netflix</button><button>Coming soon unrelated service</button>';const title=document.createElement('h2');title.textContent='More OTT Apps Coming Soon';title.id='promo-sibling-title';document.body.append(title,promo);});
  await page.waitForTimeout(300);assert.equal(await page.locator('#promo-only').isVisible(),false);assert.equal(await page.locator('#promo-sibling-title').isVisible(),false);assert.equal(await page.locator('#sp-provider-space').count(),1);
  console.log('Provider test: active route/cookie, real oversized icon constraints, no fabricated provider, original source delegation/identity, category ordering, late Zee5, PHP warning, normal-flow placement PASS',JSON.stringify({sizes,heights:rail}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
