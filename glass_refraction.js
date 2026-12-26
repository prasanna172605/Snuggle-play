/*
 * Isolated optical rounded-rectangle lens for DOM surfaces.
 * Does not capture screenshots, video frames or page/media data. It synthesizes an RG
 * displacement field based only on the lens shape and lets Chromium composite the live backdrop.
 * Browser support detection is syntax-only; the accompanying pixel test verifies actual output
 * in a specific Chromium version. Unsupported devices fall back to blur.
 */
(function(global) {
  'use strict';
  const NS='http://www.w3.org/2000/svg';
  let serial=0;
  function lensMap(width,height,radius,options={}) {
    const depth=Math.min(0.95,Math.max(0,options.depth??0.48));
    const amount=Math.min(48,Math.max(0,options.amount??24));
    const ratio=Math.min(1,512/Math.max(width,height));
    const w=Math.max(2,Math.round(width*ratio)),h=Math.max(2,Math.round(height*ratio));
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    const ctx=c.getContext('2d'), image=ctx.createImageData(w,h), d=image.data;
    const hw=width/2,hh=height/2,r=Math.min(radius,hw,hh);
    const depthPx=Math.max(1,Math.min(hw,hh)*depth);
    // feDisplacementMap shifts by scale*(channel - .5); choose twice max shift.
    const scale=2*amount;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const px=(x+.5)*width/w-hw,py=(y+.5)*height/h-hh;
      const qx=Math.abs(px)-hw+r,qy=Math.abs(py)-hh+r;
      const sd=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;
      const t=Math.min(1,Math.max(0,1-Math.max(0,-sd)/depthPx));
      const edge=1-Math.sqrt(Math.max(0,1-t*t));
      let nx=0,ny=0;
      if(qx>0||qy>0) {
        const a=Math.max(qx,0),b=Math.max(qy,0),l=Math.hypot(a,b)||1;
        nx=Math.sign(px)*a/l;ny=Math.sign(py)*b/l;
      } else if(qx>qy) nx=Math.sign(px); else ny=Math.sign(py);
      const shift=sd<=0 ? -edge : 0;
      const i=(y*w+x)*4;
      d[i]=Math.round(127.5+127.5*nx*shift);
      d[i+1]=Math.round(127.5+127.5*ny*shift);
      d[i+2]=128;d[i+3]=255;
    }
    ctx.putImageData(image,0,0);
    return {url:c.toDataURL('image/png'),scale};
  }
  function addGlass(el,opts={}) {
    const id='sp-glass-'+(++serial);
    const svg=document.createElementNS(NS,'svg');
    svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
    svg.style.cssText='position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;overflow:hidden';
    const defs=document.createElementNS(NS,'defs'),filter=document.createElementNS(NS,'filter');
    filter.id=id;
    filter.setAttribute('x','0%');filter.setAttribute('y','0%');filter.setAttribute('width','100%');filter.setAttribute('height','100%');
    filter.setAttribute('color-interpolation-filters','sRGB');
    filter.setAttribute('primitiveUnits','userSpaceOnUse');
    const feImage=document.createElementNS(NS,'feImage');
    for(const [k,v] of Object.entries({x:'0%',y:'0%',width:'100%',height:'100%',preserveAspectRatio:'none',result:'dmap'}))feImage.setAttribute(k,v);
    const displacement=document.createElementNS(NS,'feDisplacementMap');
    for(const [k,v] of Object.entries({in:'SourceGraphic',in2:'dmap',xChannelSelector:'R',yChannelSelector:'G'}))displacement.setAttribute(k,v);
    filter.append(feImage,displacement);defs.append(filter);svg.append(defs);document.body.append(svg);
    const supported=CSS.supports('backdrop-filter','url(#'+id+')');
    const props=['backdrop-filter','-webkit-backdrop-filter','background-color'];
    const before=props.map(name=>[name,el.style.getPropertyValue(name),el.style.getPropertyPriority(name)]);
    let lastSize='';
    const apply=()=>{
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height)return;
      const width=Math.round(r.width),height=Math.round(r.height);
      const key=width+'x'+height;
      if(key===lastSize)return;lastSize=key;
      const map=lensMap(width,height,opts.radius??height/2,opts);
      feImage.setAttribute('href',map.url);
      feImage.setAttribute('x','0');feImage.setAttribute('y','0');feImage.setAttribute('width',String(width));feImage.setAttribute('height',String(height));
      feImage.setAttribute('color-interpolation-filters','sRGB');displacement.setAttribute('color-interpolation-filters','sRGB');
      displacement.setAttribute('scale',map.scale);
      const value=supported?'url(#'+id+') blur('+(opts.blur??2)+'px) saturate(1.35)':'blur(12px) saturate(1.35)';
      el.style.setProperty('backdrop-filter',value,'important');
      el.style.setProperty('-webkit-backdrop-filter',value,'important');
      if(opts.tint!==null)el.style.setProperty('background-color',opts.tint??'rgba(255,255,255,.08)');
    };
    let timer=0;
    const observer=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(apply,90);});
    observer.observe(el);apply();
    return {supported,id,refresh:apply,destroy:()=>{observer.disconnect();clearTimeout(timer);svg.remove();for(const [name,value,priority] of before){if(value)el.style.setProperty(name,value,priority);else el.style.removeProperty(name);}}};
  }
  // Only two app surfaces can opt in. A nested Search control inside the dock shares
  // its backdrop rather than becoming a second backdrop-root with no source content.
  function integrate() {
    if(global.__spTrueGlassInstalled)return;
    global.__spTrueGlassInstalled=true;
    const active=new Map();let frame=0;
    function reconcile(){
      frame=0;
      const html=document.documentElement;
      const enabled=html.classList.contains('nm-liquid-glass') && (html.dataset.nmUi||'default')==='default';
      const dock=document.querySelector('#nm-floating-dock[data-sp-nav="2"]');
      const main=dock?.querySelector('.sp-dock-glass-bg');
      const search=dock?.querySelector('#sp-nav-search');
      const surfaces=enabled?[main,search].filter(Boolean):[];
      for(const [el,ctrl] of active){if(!surfaces.includes(el)||!el.isConnected){ctrl.destroy();active.delete(el);}}
      for(const el of surfaces){
        if(active.has(el))continue;
        if(!CSS.supports('backdrop-filter','url(#sp-test)'))continue; // use upstream CSS fallback
        active.set(el,addGlass(el,{amount:24,depth:.68,blur:2,tint:null}));
      }
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(reconcile);}
    const themeObserver=new MutationObserver(schedule);
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-nm-ui']});
    const domObserver=new MutationObserver(records=>{
      for(const record of records){
        for(const node of [...record.addedNodes,...record.removedNodes]){
          if(node.nodeType!==1)continue;
          const sel='#nm-floating-dock,.sp-dock-glass-bg,#sp-nav-search';
          if(node.matches(sel)||node.querySelector(sel)){schedule();return;}
        }
      }
    });
    domObserver.observe(document.documentElement,{childList:true,subtree:true});
    global.__spTrueGlassCleanup=()=>{themeObserver.disconnect();domObserver.disconnect();cancelAnimationFrame(frame);for(const c of active.values())c.destroy();active.clear();global.__spTrueGlassInstalled=false;};
    reconcile();
  }
  global.SnuggleGlassRefraction={lensMap,addGlass,integrate};
  if(document.body)integrate();else document.addEventListener('DOMContentLoaded',integrate,{once:true});
})(window);
