const {chromium}=require('playwright');const fs=require('fs');
const URL='https://mistercucina-azh6x0ib.myshopify.com/?preview_theme_id=201294348670';
(async()=>{const b=await chromium.launch();const out={};
// 1) skip link + focus styles
{const ctx=await b.newContext({storageState:'state.json',viewport:{width:1440,height:900}});const p=await ctx.newPage();
 await p.goto(URL,{waitUntil:'load'});await p.waitForTimeout(2000);
 await p.evaluate(()=>{window.scrollTo(0,0);document.activeElement&&document.activeElement.blur();});
 await p.mouse.click(5,5).catch(()=>{}); // ensure page focus? may click something - use body focus instead
 await p.evaluate(()=>{document.body.setAttribute('tabindex','-1');document.body.focus();document.body.removeAttribute('tabindex')});
 const stops=[];
 for(let i=0;i<15;i++){await p.keyboard.press('Tab');await p.waitForTimeout(150);
  stops.push(await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return {tag:'BODY'};const s=getComputedStyle(e);const r=e.getBoundingClientRect();
   return {tag:e.tagName,text:(e.getAttribute('aria-label')||e.textContent||'').replace(/\s+/g,' ').trim().slice(0,50),cls:String(e.className).slice(0,60),href:e.getAttribute('href'),
   outline:`${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} off ${s.outlineOffset}`,boxShadow:s.boxShadow,focusVisible:e.matches(':focus-visible'),inViewport:r.bottom>0&&r.top<innerHeight&&r.width>0,
   visibleIndicator:(s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0)||(s.boxShadow&&s.boxShadow!=='none')}}));}
 out.tabStops=stops;
 await p.screenshot({path:'raw/a11y/home-tab15.png'});
 // skip link test
 await p.goto(URL,{waitUntil:'load'});await p.waitForTimeout(1500);
 await p.evaluate(()=>{document.body.setAttribute('tabindex','-1');document.body.focus();document.body.removeAttribute('tabindex')});
 await p.keyboard.press('Tab');
 const first=await p.evaluate(()=>{const e=document.activeElement;const r=e.getBoundingClientRect();return {tag:e.tagName,text:e.textContent.trim().slice(0,40),href:e.getAttribute('href'),visible:r.width>1&&r.height>1&&r.top>=0&&r.top<innerHeight,rect:[r.x,r.y,r.width,r.height].map(Math.round)}});
 await p.screenshot({path:'raw/a11y/home-skiplink.png',clip:{x:0,y:0,width:1440,height:300}});
 await p.keyboard.press('Enter');await p.waitForTimeout(400);
 const after=await p.evaluate(()=>{const e=document.activeElement;return {tag:e.tagName,id:e.id,hash:location.hash}});
 await p.keyboard.press('Tab');
 const next=await p.evaluate(()=>{const e=document.activeElement;return {tag:e.tagName,text:(e.getAttribute('aria-label')||e.textContent).replace(/\s+/g,' ').trim().slice(0,50),insideMain:!!e.closest('main')}});
 out.skip={first,afterEnter:after,nextTabAfterSkip:next};
 await ctx.close();}
// 2) reduced motion
for(const rm of ['no-preference','reduce']){const ctx=await b.newContext({storageState:'state.json',viewport:{width:1440,height:900},reducedMotion:rm});const p=await ctx.newPage();
 await p.goto(URL,{waitUntil:'load'});await p.waitForTimeout(2500);
 const r=await p.evaluate(async()=>{const anims=document.getAnimations().map(a=>({name:a.animationName||a.constructor.name,state:a.playState,target:(a.effect&&a.effect.target)?(a.effect.target.tagName+'.'+String(a.effect.target.className).split(' ').slice(0,2).join('.')):'' ,dur:a.effect&&a.effect.getTiming().duration,iter:a.effect&&a.effect.getTiming().iterations}));
  const mq=[...document.querySelectorAll('[class*="marquee" i],marquee-element,[class*="ticker" i],[class*="scrolling" i]')].slice(0,5).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,60),anim:getComputedStyle(e).animationName+' '+getComputedStyle(e).animationPlayState}));
  const sliders=[...document.querySelectorAll('[autoplay],[data-autoplay],[data-autoplay-speed],slideshow-element,[class*="slideshow" i]')].slice(0,6).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,60),autoplay:e.getAttribute('autoplay')??e.getAttribute('data-autoplay')??e.getAttribute('data-autoplay-speed')}));
  // measure transform change of first marquee track over 1s
  const tracks=[...document.querySelectorAll('[class*="marquee" i] *')].filter(e=>getComputedStyle(e).animationName!=='none').slice(0,3);
  const t0=tracks.map(e=>e.getBoundingClientRect().x);await new Promise(r=>setTimeout(r,1000));const t1=tracks.map(e=>e.getBoundingClientRect().x);
  const vids=[...document.querySelectorAll('video')].map(v=>({autoplay:v.autoplay,paused:v.paused}));
  return {running:anims.filter(a=>a.state==='running').length,infinite:anims.filter(a=>a.iter===Infinity&&a.state==='running').map(a=>a.name+'@'+a.target).slice(0,15),mq,sliders,marqueeMove:t0.map((x,i)=>Math.round(t1[i]-x)),vids};});
 out['motion_'+rm]=r;await ctx.close();}
fs.writeFileSync('raw/a11y/home-interactive.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));await b.close();})();
