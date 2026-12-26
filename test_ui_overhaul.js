/* Offline DOM fixture; install jsdom@26 as development test dependency. No network requests. */
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dom=new JSDOM(`<!doctype html><html><body><a class="nav-logo" href="https://example.invalid"><img alt="NetMirror"/></a>
  <div class="search-container"><button class="searchIcon" onclick="document.getElementById('search').style.display='block'">Search</button></div>
  <div class="account">Profile</div><div class="ott-list"><h2>More OTT Coming Soon</h2></div>
  <div id="legacy-social"><h2>Connect With Us</h2><a href="https://t.me/test">Telegram</a><a href="https://www.instagram.com/old">Instagram</a></div>
  <img id="counter" alt="counter hit xanga"/>
  <nav id="nm-floating-dock"><button class="nm-dock-item" data-section="0">Home</button><button class="nm-dock-item" data-section="1">Series</button><div class="nm-dock-center"><div class="nm-dock-n-wrap">N</div></div><button class="nm-dock-item" data-section="2">Movies</button><button class="nm-dock-item" data-section="3">Setting</button></nav>
  <div id="search" style="display:none"><div class="search-box"><input type="search"></div><div class="top-search-solo"><img alt="test"/>Test item</div></div></body></html>`,{runScripts:'dangerously',pretendToBeVisual:true});
  const w=dom.window,d=w.document,$=x=>d.querySelector(x),count=x=>d.querySelectorAll(x).length;
  const mark='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  w.__SP_BRAND_MARK__=mark;
  let opened=0;
  w.SnugglePlayUI={authorizedCatalogs:{hs:{authorized:true,open:()=>opened++}}};
  w.eval(fs.readFileSync(path.join(__dirname,'ui_overhaul.js'),'utf8'));
  assert.equal(count('#sp-provider-button'),1);
  assert.equal(count('#sp-nav-search'),1);
  assert.equal(count('.nm-dock-n-wrap'),0);
  assert.equal($('.nav-logo img').getAttribute('src'),mark);
  assert.equal($('#legacy-social').classList.contains('sp-hidden-old'),true);
  assert.equal(w.getComputedStyle($('.account')).display,'none');
  assert.equal(w.getComputedStyle($('.ott-list')).display,'none');
  assert.equal(w.getComputedStyle($('#counter')).display,'none');
  $('#sp-provider-button').click();
  assert.deepEqual(Array.from(d.querySelectorAll('.sp-provider-name'),n=>n.textContent),['Netflix','Prime Video','Hotstar']);
  assert.equal(count('.sp-provider-row[aria-disabled="true"]'),2);
  $('.sp-provider-row[aria-disabled="true"]').click();assert.equal(opened,0);
  $('.sp-provider-row:not([aria-disabled])').click();assert.equal(opened,1);assert.equal(count('#sp-ui-modal'),0);
  assert.ok($('#sp-provider-button').textContent.includes('Hotstar'));
  $('.nav-logo').click();
  assert.equal($('.sp-about .sp-title').textContent,'Snuggle Play');
  assert.equal($('.sp-about .sp-meta strong').textContent,'Prasanna');
  assert.equal(count('.sp-about a[href*="__prasannaaah__"]'),1);
  assert.equal(count('.sp-about a[href="https://github.com/prasanna172605"]'),1);
  assert.equal(w.__SP_CLOSE_MODAL__(),true);
  assert.equal(w.__SP_CLOSE_MODAL__(),false);
  $('#sp-nav-search').click();
  assert.equal($('#search').style.display,'block');
  assert.equal($('#search .sp-search-heading').textContent,'Search');
  assert.equal($('#search input').getAttribute('placeholder'),'Find movies and series');
  $('#search').style.display='none';
  Object.defineProperty(w,'scrollY',{value:200,configurable:true}); d.dispatchEvent(new w.Event('scroll'));
  await sleep(50);
  assert.equal(count('#nm-floating-dock.sp-dock-compact'),1);
  Object.defineProperty(w,'scrollY',{value:0,configurable:true}); d.dispatchEvent(new w.Event('scroll'));
  await sleep(50);
  assert.equal(count('#nm-floating-dock.sp-dock-compact'),0);
  w.__SP_REFRESH_UI__();w.__SP_REFRESH_UI__();await sleep(150);
  assert.equal(count('#sp-provider-button'),1);
  assert.equal(count('#sp-nav-search'),1);
  assert.equal(count('#search .sp-search-heading'),1);
  const late=d.createElement('a');late.href='https://t.me/example';late.textContent='Telegram';d.body.append(late);
  await sleep(150);assert.equal(late.classList.contains('sp-hidden-old'),true);
  dom.window.close();console.log('Snuggle Play offline DOM fixture: all assertions passed');
})().catch(err=>{console.error(err);process.exit(1)});
