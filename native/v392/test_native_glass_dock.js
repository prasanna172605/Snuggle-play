const {chromium}=require('playwright');const assert=require('assert');const fs=require('fs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/sp-glass-test/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox']});try{
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2.5,hasTouch:true});
await page.setContent('<html data-sp-nav-mode="glass"><head><meta name=viewport content="width=device-width, initial-scale=1"><style>#nm-floating-dock{position:fixed;bottom:16px;left:16px;right:16px;height:64px;display:flex}.nm-dock-item{width:24%;height:60px}.sp-dock-glass-bg{position:absolute;inset:0 65px 0 0;pointer-events:none}.nm-dock-label{display:none}.active .nm-dock-label{display:block}#sp-nav-search{width:58px;height:58px}</style></head><body><div id="nm-floating-dock" data-sp-nav="2"><span class="sp-dock-glass-bg"></span><button class="nm-dock-item active" data-section="0"><span class="nm-dock-label">Home</span></button><button class="nm-dock-item" data-section="2"><span class="nm-dock-label">Movies</span></button><button class="nm-dock-item" data-section="1"><span class="nm-dock-label">Series</span></button><button id="sp-nav-search"><span class="nm-dock-label">Search</span></button></div><script>window.calls=[];window.NetMirrorNative={setNativeGlassDock:x=>calls.push(JSON.parse(x))};window.__SP_GLASS_GEOMETRY__=()=>{const d=document.querySelector("#nm-floating-dock");const rect=s=>d.querySelector(s).getBoundingClientRect();return{dock:d.getBoundingClientRect(),main:rect(".sp-dock-glass-bg"),search:rect("#sp-nav-search"),indicator:null,viewport:{width:innerWidth,height:innerHeight}}}</script></body></html>');
await page.addScriptTag({content:fs.readFileSync(require('path').join(__dirname,'native_glass_dock.js'),'utf8')});await page.waitForTimeout(330);
let state=await page.evaluate(()=>calls[calls.length-1]);assert(state.enabled);assert.equal(state.items.length,4);assert.equal(state.items.filter(x=>x.label).length,1);
assert.strictEqual(await page.locator('#nm-floating-dock').evaluate(e=>getComputedStyle(e).opacity),'1');
await page.evaluate(()=>document.documentElement.classList.add('sp-native-glass-ready'));
assert.strictEqual(await page.locator('#nm-floating-dock').evaluate(e=>getComputedStyle(e).opacity),'0');
const click=page.locator('[data-section="0"]');await click.evaluate(el=>el.addEventListener('click',()=>window.tapped=true));await click.click();assert(await page.evaluate(()=>window.tapped));
await page.evaluate(()=>document.body.classList.add('nm-player-landscape'));await page.waitForTimeout(270);
assert.strictEqual(await page.evaluate(()=>calls[calls.length-1].enabled),false);
assert.strictEqual(await page.locator('#nm-floating-dock').evaluate(e=>getComputedStyle(e).opacity),'1');
await page.evaluate(()=>document.body.classList.remove('nm-player-landscape'));await page.waitForTimeout(300);assert((await page.evaluate(()=>calls[calls.length-1])).enabled);
await page.evaluate(()=>{let v=document.createElement('video');v.id='synthetic-video';v.width=160;v.height=90;document.body.prepend(v)});await page.waitForTimeout(150);
assert.strictEqual(await page.evaluate(()=>calls[calls.length-1].enabled),false);
await page.evaluate(()=>document.querySelector('#synthetic-video').remove());await page.waitForTimeout(300);assert((await page.evaluate(()=>calls[calls.length-1])).enabled);
const oldVersion=(await page.evaluate(()=>calls[calls.length-1])).scrollVersion;
await page.evaluate(()=>{document.body.style.height='180vh';window.scrollTo(0,350);});
await page.waitForTimeout(300);
let scrolled=await page.evaluate(()=>calls[calls.length-1]);assert(scrolled.scrollVersion>oldVersion);assert(scrolled.enabled);assert(Number.isFinite(scrolled.offsetX)&&Number.isFinite(scrolled.offsetY));assert(Math.abs(scrolled.dock[1]-state.dock[1])<1);
console.log('Native optical bridge: geometry, conditional DOM hide, preserved tap targets, immediate player opt-out and fallback PASS.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})
