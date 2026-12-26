/* Offline DOM fixture; no network or actual playback. */
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dom=new JSDOM(`<!doctype html><html><body>
  <div id="header"><a class="nav-logo" href="https://example.invalid"><img alt="NetMirror"/></a>
  <div class="search-container"><button class="searchIcon" onclick="document.getElementById('search').style.display='block'">Search</button></div>
  <div class="cat-head"><button class="cat-row">TV Shows</button><button class="cat-row">Movies</button><button class="cat-row">Categories2</button></div>
  <div class="account">Profile</div></div><div class="ott-list"><div>More OTT Coming Soon</div><button class="ott-act active" data-ott="nf">Netflix</button><a href="https://www.primevideo.com" data-sp-authorized="true" aria-label="Prime Video">Prime Video</a></div>
  <div id="legacy-social"><div><div><span>Connect With Us</span></div><div>Movie requests and latest news</div><button onclick="void(0)">Telegram</button><button onclick="void(0)">Instagram</button></div></div>
  <img id="counter" alt="counter hit xanga"/>
  <nav id="nm-floating-dock"><button class="nm-dock-item" data-section="0">Home</button><button class="nm-dock-item" data-section="1">Series</button><div class="nm-dock-center"><div class="nm-dock-n-wrap">N</div></div><button class="nm-dock-item" data-section="2">Movies</button><button class="nm-dock-item" data-section="3" onclick="window.settingsOpened=1">Setting</button></nav>
  <div id="search" style="display:none"><div class="search-box"><input type="search"></div><div class="hd-onoff-1">All OTT</div><div class="top-search-solo"><img alt="test"/>Test item</div></div>
  </body></html>`,{runScripts:'dangerously',pretendToBeVisual:true});
  const w=dom.window,d=w.document,$=x=>d.querySelector(x),count=x=>d.querySelectorAll(x).length;
  const mark='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  w.__SP_BRAND_MARK__=mark;
  let opened=0,oldPrime=0,searchEvents=0;
  $('a[data-sp-authorized]').addEventListener('click',e=>{e.preventDefault();oldPrime++;});
  $('#search input').addEventListener('input',()=>searchEvents++);
  w.SnugglePlayUI={authorizedCatalogs:{hs:{authorized:true,open:()=>opened++}}};
  w.eval(fs.readFileSync(path.join(__dirname,'ui_revision.js'),'utf8'));
  assert.equal(count('#sp-header-settings'),1);
  $('#sp-header-settings').click();assert.equal(w.settingsOpened,1);
  assert.equal(count('.searchIcon.sp-callable-search'),1);
  assert.equal(count('#sp-nav-search'),1);assert.equal(count('.nm-dock-n-wrap'),0);
  assert.equal(count('#nm-floating-dock[data-sp-nav="2"]'),1);
  assert.equal(w.getComputedStyle($('#nm-floating-dock [data-section="3"]')).display,'none');
  assert.equal($('.nav-logo img').getAttribute('src'),mark);
  assert.equal(count('#sp-footer-links'),1);
  assert.equal(count('#legacy-social .sp-hidden-old'),2); // inner footer and legacy Telegram button
  assert.equal(count('#sp-footer-links a[href*="__prasannaaah__"]'),1);
  assert.equal(count('#sp-footer-links a[href="https://github.com/prasanna172605"]'),1);
  assert.equal(w.getComputedStyle($('.account')).display,'none');
  assert.equal(w.getComputedStyle($('.ott-list')).display,'none');
  assert.equal(w.getComputedStyle($('.cat-head')).display,'none');
  assert.equal(w.getComputedStyle($('#counter')).display,'none');
  assert.deepEqual(Array.from(d.querySelectorAll('#sp-provider-strip .sp-provider-chip'),n=>n.dataset.provider),['nf','pv','hs','zee5','sonyliv']);
  assert.equal($('#sp-provider-strip [data-provider="nf"]').getAttribute('aria-pressed'),'true');
  $('#sp-provider-strip [data-provider="nf"]').click(); assert.equal(opened,0);
  $('#sp-provider-strip [data-provider="pv"]').click(); assert.equal(oldPrime,1);
  $('#sp-provider-strip [data-provider="hs"]').click();assert.equal(opened,1);
  assert.equal($('#sp-provider-strip [data-provider="hs"]').getAttribute('aria-pressed'),'true');
  assert.equal(count('#sp-ui-modal'),0);
  const late=d.createElement('button');late.className='ott-act active';late.setAttribute('data-ott','zee5');late.textContent='Zee5';let lateClicks=0;late.addEventListener('click',()=>lateClicks++);
  d.querySelector('.ott-list').appendChild(late);await sleep(220);
  assert.equal($('#sp-provider-strip [data-provider="zee5"]'),late);
  assert.equal(late.getAttribute('aria-pressed'),'true');late.click();assert.equal(lateClicks,1);
  $('.nav-logo').click();
  assert.equal($('.sp-about .sp-title').textContent,'Snuggle Play');
  assert.equal($('.sp-about .sp-meta strong').textContent,'Prasanna');
  assert.equal(w.__SP_CLOSE_MODAL__(),true);
  $('#sp-nav-search').click();assert.equal($('#search').style.display,'block');
  assert.equal($('#search .sp-search-heading').textContent,'Search');
  assert.equal($('#search .hd-onoff-1').textContent,'All OTT in 1 search');
  assert.ok(Array.from(d.querySelectorAll('#sp-search-genres button')).some(n=>n.textContent==='Kollywood'));
  Array.from(d.querySelectorAll('#sp-search-genres button')).find(n=>n.textContent==='Kollywood').click();
  assert.equal($('#search input').value,'Kollywood');assert.equal(searchEvents,1);assert.equal($('#sp-search-genres').hidden,true);
  $('#search').style.display='none';
  Object.defineProperty(w,'scrollY',{value:200,configurable:true}); d.dispatchEvent(new w.Event('scroll'));await sleep(50);
  assert.equal(count('#nm-floating-dock.sp-dock-compact'),0); // standard not glass
  d.documentElement.classList.add('nm-liquid-glass');
  Object.defineProperty(w,'scrollY',{value:400,configurable:true});d.dispatchEvent(new w.Event('scroll'));await sleep(50);
  assert.equal(count('#nm-floating-dock.sp-dock-compact'),1);
  d.documentElement.dataset.nmUi='material';await sleep(50);
  assert.equal(count('#nm-floating-dock.sp-dock-compact'),0);
  w.__SP_REFRESH_UI__();w.__SP_REFRESH_UI__();await sleep(150);
  assert.equal(count('#sp-header-settings'),1);assert.equal(count('#sp-nav-search'),1);
  assert.equal(count('#sp-search-genres'),1);assert.equal(count('#sp-footer-links'),1);assert.equal(count('#sp-provider-strip'),1);
  dom.window.close();console.log('Snuggle Play revision DOM fixture: all assertions passed');
})().catch(err=>{console.error(err);process.exit(1)});
