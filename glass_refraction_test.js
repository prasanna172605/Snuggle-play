'use strict';
// Pixel comparison on synthetic locally generated CSS stripes; no network/media.
const {chromium}=require('playwright');
const sharp=require('sharp');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
  const page=await browser.newPage({viewport:{width:640,height:360},deviceScaleFactor:1});
  await page.route('http**',r=>r.abort());
  await page.setContent('<style>*{box-sizing:border-box}body{margin:0;background:repeating-conic-gradient(#1d3d7d 0% 25%,#e3b353 0% 50%) 0 0/28px 28px}#glass{position:absolute;left:100px;top:115px;width:440px;height:130px;border-radius:65px;}</style><div id="glass"></div>');
  await page.addScriptTag({path:path.join(__dirname,'glass_refraction.js')});
  const element=page.locator('#glass');
  const baseline=await page.screenshot();
  await page.evaluate(()=>window.SnuggleGlassRefraction.addGlass(document.querySelector('#glass'),{blur:0,amount:24,depth:.75,tint:'transparent'}));
  await page.waitForTimeout(140);
  const styles=await element.evaluate(el=>({supports:CSS.supports('backdrop-filter','url(#x)'),computed:getComputedStyle(el).backdropFilter}));
  const filtered=await page.screenshot({path:path.join(__dirname,'glass_refraction_proof.png')});
  await page.evaluate(()=>{document.querySelector('#sp-glass-1 feDisplacementMap').setAttribute('scale','0');});
  await page.waitForTimeout(100);
  const noDisplacement=await page.screenshot({path:path.join(__dirname,"glass_refraction_control.png")});
  const raw=async input=>(await sharp(input).removeAlpha().raw().toBuffer());
  const a=await raw(noDisplacement),b=await raw(filtered),c=await raw(baseline);
  let significantlyChanged=0,total=0,centerChanged=0,centerTotal=0;
  for(let y=125;y<235;y++)for(let x=180;x<460;x++){
   const edge=(y<140||y>220);
   const i=(y*640+x)*3;
   const changed=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45;
   if(edge){total++;significantlyChanged+=changed;}else if(y>170&&y<190){centerTotal++;centerChanged+=changed;}
  }
  console.log('samples',[[320,180],[320,190],[320,200],[320,130],[320,135]].map(([x,y])=>{let i=(y*640+x)*3;return{x,y,control:[...a.slice(i,i+3)],lens:[...b.slice(i,i+3)],baseline:[...c.slice(i,i+3)]};}));
  console.log(JSON.stringify({browser:browser.version(),styles,edgeChanged:significantlyChanged,edgeTotal:total,centerChanged,centerTotal},null,2));
  assert.ok(styles.supports);
  assert.ok(significantlyChanged>total*.10,'Rendered optical displacement absent');
  assert.ok(centerChanged<centerTotal*.10,'Center should preserve stripe alignment');
  // Test the app-shaped opt-in: separate sibling backdrop surfaces, no root
  // backdrop-filter, and Nothing theme switches off the generated lens nodes.
  await page.evaluate(()=>window.__spTrueGlassCleanup?.());
  await page.setContent('<html class="nm-liquid-glass" data-nm-ui="default"><style>body{margin:0;background:repeating-conic-gradient(#1d3d7d 0% 25%,#e3b353 0% 50%) 0 0/28px 28px}#nm-floating-dock{position:absolute;bottom:24px;left:30px;width:580px;height:64px;display:flex;gap:10px}.sp-dock-glass-bg{width:506px;border-radius:32px;display:block;background:transparent}#sp-nav-search{border-radius:32px;width:64px;background:transparent}</style><div id="nm-floating-dock" data-sp-nav="2"><div class="sp-dock-glass-bg"></div><button id="sp-nav-search" aria-label="Search">Search</button></div></html>');
  await page.addScriptTag({path:path.join(__dirname,'glass_refraction.js')});
  await page.waitForTimeout(160);
  let integration = await page.evaluate(()=>({main:document.querySelector('.sp-dock-glass-bg').style.getPropertyValue('backdrop-filter'),search:document.querySelector('#sp-nav-search').style.getPropertyValue('backdrop-filter'),outer:getComputedStyle(document.querySelector('#nm-floating-dock')).backdropFilter,filters:document.querySelectorAll('svg filter[id^="sp-glass-"]').length}));
  assert.match(integration.main,/url/);assert.match(integration.search,/url/);assert.equal(integration.outer,'none');assert.equal(integration.filters,2);
  await page.screenshot({path:path.join(__dirname,'glass_refraction_dock.png')});
  await page.evaluate(()=>document.documentElement.dataset.nmUi='nothing');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('svg filter[id^="sp-glass-"]').count(),0);
  await page.evaluate(()=>document.documentElement.dataset.nmUi='default');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('svg filter[id^="sp-glass-"]').count(),2);
  console.log('App-shaped surface opt-in, Nothing cleanup and filter-node bounds passed.');

 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
