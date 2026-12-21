const {chromium}=require('playwright');const {AxeBuilder}=require('@axe-core/playwright');const fs=require('fs');
const B='https://mistercucina-azh6x0ib.myshopify.com';const TID='201294348670';
const P='/products/haier-i-pro-series-3-i-pro-serie-3-lavatrice-carica-frontale-9-kg-classe-a-1400-giri-bianco-direct-motion-refresh-hw90-b14939-it';
const pages={home:'/',cottura:'/collections/b2c-cottura',forni:'/collections/b2c-forni',search:'/search?q=forno',product:P,cart:'/cart',contact:'/pages/contact',marche:'/pages/marche',collections:'/collections','404':'/pagina-inesistente-404'};
const only=process.argv[2];
(async()=>{const b=await chromium.launch();const summary={};
for(const vp of [{n:'desktop',w:1440,h:900},{n:'mobile',w:390,h:844}]){
 const ctx=await b.newContext({storageState:'state.json',viewport:{width:vp.w,height:vp.h},isMobile:vp.n==='mobile',hasTouch:vp.n==='mobile',deviceScaleFactor:vp.n==='mobile'?3:1,locale:'it-IT'});
 for(const [n,path] of Object.entries(pages)){ if(only&&only!==n)continue;
  const p=await ctx.newPage();
  const url=B+path+(path.includes('?')?'&':'?')+'preview_theme_id='+TID;
  const resp=await p.goto(url,{waitUntil:'load',timeout:90000}).catch(e=>({err:e.message}));
  await p.waitForTimeout(2500);
  const html=await p.content();
  const theme={finalUrl:p.url(),status:resp&&resp.status?resp.status():resp.err,previewBar:html.includes('MC · Anteprima sviluppo'),themeId:/"id":201294348670/.test(html)};
  // cookie banner detection
  const banner=await p.evaluate(()=>{const c=[...document.querySelectorAll('[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],#shopify-pc__banner')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'});return c.slice(0,3).map(e=>({tag:e.tagName,id:e.id,cls:String(e.className).slice(0,80),h:Math.round(e.getBoundingClientRect().height)}))});
  let axe;try{axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();}catch(e){axe={error:e.message,violations:[]}}
  fs.writeFileSync(`raw/a11y/axe-${n}-${vp.n}.json`,JSON.stringify(axe,null,1));
  const manual=await p.evaluate((isMobile)=>{
   const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
   const ids={};document.querySelectorAll('[id]').forEach(e=>{ids[e.id]=(ids[e.id]||0)+1});const dup=Object.entries(ids).filter(([k,v])=>v>1);
   const heads=[...document.querySelectorAll('h1,h2,h3')].map(h=>({l:h.tagName,t:h.textContent.replace(/\s+/g,' ').trim().slice(0,70),v:vis(h)}));
   const h1=[...document.querySelectorAll('h1')].map(h=>({t:h.textContent.replace(/\s+/g,' ').trim().slice(0,70),v:vis(h)}));
   const imgNoAlt=[...document.querySelectorAll('img:not([alt])')].map(i=>(i.currentSrc||i.src||'').slice(0,100));
   const name=e=>(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')&&[...e.getAttribute('aria-labelledby').split(' ')].map(id=>document.getElementById(id)?.textContent||'').join(' ')||e.textContent||e.getAttribute('title')||[...e.querySelectorAll('img[alt],svg title')].map(x=>x.getAttribute('alt')||x.textContent).join(' ')||'').trim();
   const noName=[...document.querySelectorAll('a[href],button,[role=button]')].filter(e=>vis(e)&&!name(e)).map(e=>e.outerHTML.replace(/\s+/g,' ').slice(0,160));
   const skip=[...document.querySelectorAll('a[href^="#"]')].filter(a=>/skip|salta|contenuto/i.test(a.className+' '+a.textContent)).map(a=>({href:a.getAttribute('href'),text:a.textContent.trim(),idx:[...document.querySelectorAll('a,button,input,select,textarea,[tabindex]')].indexOf(a)}));
   let small=[];if(isMobile){small=[...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],summary')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),y:Math.round(r.y+scrollY),html:e.outerHTML.replace(/\s+/g,' ').slice(0,140)}}).filter(o=>o.w<24||o.h<24).sort((a,b)=>(a.w*a.h)-(b.w*b.h));}
   return {lang:document.documentElement.lang,domNodes:document.getElementsByTagName('*').length,dupIds:dup,dupIdCount:dup.length,h1Count:h1.length,h1,outline:heads,imgNoAlt,imgNoAltCount:imgNoAlt.length,noNameCount:noName.length,noName:noName.slice(0,8),skip,smallTargetsCount:small.length,smallTargets:small.slice(0,12)};},vp.n==='mobile');
  fs.writeFileSync(`raw/a11y/manual-${n}-${vp.n}.json`,JSON.stringify({theme,banner,...manual},null,1));
  summary[`${n}-${vp.n}`]={theme,banner,violations:(axe.violations||[]).map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length,ex:v.nodes.slice(0,3).map(x=>({sel:x.target.join(' '),html:x.html.slice(0,160)}))})),incomplete:(axe.incomplete||[]).map(v=>v.id+':'+v.nodes.length),axeError:axe.error,manual:{lang:manual.lang,dom:manual.domNodes,dupIdCount:manual.dupIdCount,dupIds:manual.dupIds.slice(0,10),h1Count:manual.h1Count,h1:manual.h1,imgNoAltCount:manual.imgNoAltCount,noNameCount:manual.noNameCount,noName:manual.noName,skip:manual.skip,smallTargetsCount:manual.smallTargetsCount,smallTargets:manual.smallTargets}};
  console.log(n,vp.n,JSON.stringify(theme),'viol',summary[`${n}-${vp.n}`].violations.map(v=>v.id+'('+v.impact+','+v.nodes+')').join(' '));
  await p.close();await new Promise(r=>setTimeout(r,4000));}
 await ctx.close();}
fs.writeFileSync(`raw/a11y/summary${only?'-'+only:''}.json`,JSON.stringify(summary,null,1));await b.close();})();
