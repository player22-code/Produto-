(()=>{
'use strict';
const list=()=>[...document.querySelectorAll('#allSlides .scroll-slide')],reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const overlay=document.createElement('div');overlay.id='nhLetterTravel';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');overlay.innerHTML='<div class="letterMotion"><div class="letterWorld letterOutgoing"></div><div class="letterAperture"><div class="letterWorld letterIncoming"></div></div></div>';document.body.append(overlay);
const motion=overlay.firstElementChild,outgoing=motion.firstElementChild,aperture=motion.lastElementChild,incoming=aperture.firstElementChild;
const coinVisual=document.createElement('canvas');coinVisual.width=coinVisual.height=640;coinVisual.className='nhReflectionCoin';coinVisual.hidden=true;coinVisual.setAttribute('aria-hidden','true');motion.append(coinVisual);const coinCtx=coinVisual.getContext('2d');let reflectionKey='',watchdog=0,liveCoin=null;function coinSurface(){return liveCoin||coinVisual}function detachLiveCoin(){if(liveCoin){liveCoin.remove();liveCoin.classList.remove('nhReflectionCoin');liveCoin.style.cssText='';liveCoin=null}}

function reflectionPose(p,a,W,H){
 const S=x=>{x=clamp(x);return clamp(x*x*x*(x*(x*6-15)+10))};
 const travel=S(p/.57),turn=S(p/.62),zoom=S((p-.38)/.59);
 const initial=Math.max(8,a.r),focus=Math.max(initial,Math.min(W,H)*.19),final=Math.max(focus,Math.hypot(W,H)*1.08);
 const r=Math.exp(mix(Math.log(mix(initial,focus,travel)),Math.log(final),zoom));
 const x=mix(a.x,W*.5,travel),y=mix(a.y,H*.5,travel)-Math.sin(Math.PI*travel)*Math.min(23,H*.025);
 const yaw=mix(a.yaw||0,0,turn)+Math.sin(Math.PI*turn)*.48,spin=mix(a.spin||0,0,turn)+Math.sin(Math.PI*turn)*.07;
 const reveal=S((p-.48)/.40),open=r*.98,aspect=Math.max(.16,Math.abs(Math.cos(yaw)));
 const z=Math.max(.025,Math.min(1,2*r/Math.min(W,H))),warp=1-S((p-.55)/.32),handoff=S((p-.87)/.115);
 return {x,y,r,yaw,spin,reveal,open,aspect,z,warp,handoff,alpha:1,done:p>=.985};
}

let destCanvas=null,destPhone=null,destLabel=null,sceneTick=0,activeDestination=null;

// Two weighted directional samples, with a sharp live portal on top.
const NS='http://www.w3.org/2000/svg',XLINK='http://www.w3.org/1999/xlink';
const svg=document.createElementNS(NS,'svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
function svgEl(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e}
const defs=svgEl('defs',{},svg),filter=svgEl('filter',{id:'nhOpticalZoomBlur',x:0,y:0,width:1,height:1,filterUnits:'objectBoundingBox',primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'},defs);
const field=svgEl('feImage',{x:0,y:0,width:1,height:1,preserveAspectRatio:'none',result:'vector'},filter);
const tap=svgEl('feDisplacementMap',{in:'SourceGraphic',in2:'vector',scale:0,xChannelSelector:'R',yChannelSelector:'G',result:'motionSample'},filter);
svgEl('feComposite',{in:'SourceGraphic',in2:'motionSample',operator:'arithmetic',k1:0,k2:.56,k3:.44,k4:0,result:'motionMix'},filter);
const tap2=svgEl('feDisplacementMap',{in:'motionMix',in2:'vector',scale:0,xChannelSelector:'R',yChannelSelector:'G',result:'motionSecond'},filter);
svgEl('feComposite',{in:'motionMix',in2:'motionSecond',operator:'arithmetic',k1:0,k2:.66,k3:.34,k4:0},filter);
document.body.append(svg);
const mapCanvas=document.createElement('canvas');mapCanvas.width=48;mapCanvas.height=48;const mapCtx=mapCanvas.getContext('2d');let fieldKey='',lastStrength=0,fieldReady=false,blurSlow=0,blurLast=0,blurOff=false;
function opticalVector(x,y,cx,cy,W,H){
 const dx=x-cx,dy=y-cy,unit=Math.max(W,H),r=Math.hypot(dx/Math.max(W*.5,1),dy/Math.max(H*.5,1)),fade=ease((r-.19)/.78);
 return [clamp(.5-dx/unit*.5*fade),clamp(.5-dy/unit*.5*fade)]
}
function setField(W,H){
 const key=W+'x'+H;if(key===fieldKey&&fieldReady)return;fieldKey=key;fieldReady=false;if(!mapCtx)return;
 const n=mapCanvas.width,img=mapCtx.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const [r,g]=opticalVector((x+.5)/n*W,(y+.5)/n*H,W*.5,H*.5,W,H),i=(y*n+x)*4;img.data[i]=Math.round(r*255);img.data[i+1]=Math.round(g*255);img.data[i+2]=128;img.data[i+3]=255}
 mapCtx.putImageData(img,0,0);const url=mapCanvas.toDataURL('image/png');field.setAttribute('width',W);field.setAttribute('height',H);field.setAttribute('href',url);field.setAttributeNS(XLINK,'xlink:href',url);fieldReady=true;
}
function paintOpticalBlur(p,cx,cy,W,H,now){
 const energy=ease((p-.16)/.22)*(1-ease((p-.64)/.24)),strength=Math.max(W,H)*.18*energy;
 if(blurLast){const frame=now-blurLast;if(frame>37)blurSlow++;else blurSlow=Math.max(0,blurSlow-1);if(blurSlow>=5)blurOff=true}blurLast=now;
 if(strength<1||!mapCtx||blurOff){if(lastStrength!==0){motion.style.filter='none';lastStrength=0}return}
 setField(W,H);if(!fieldReady)return;
 const value=Math.round(strength/4)*4;
 if(Math.abs(value-lastStrength)>=4||lastStrength===0){tap.setAttribute('scale',String(value*.72));tap2.setAttribute('scale',String(value*.52));lastStrength=value;motion.style.filter='url(#nhOpticalZoomBlur)'}
}
function clearOpticalBlur(){motion.style.filter='none';lastStrength=0;blurSlow=0;blurLast=0;blurOff=false}

const nav=document.createElement('div');nav.id='nhSlideNav';nav.hidden=true;nav.setAttribute('aria-label','Navegar entre slides');nav.innerHTML='<button type="button" aria-label="Slide anterior">‹</button><span></span><button type="button" aria-label="Próximo slide">›</button>';document.body.append(nav);
const prev=nav.firstElementChild,next=nav.lastElementChild,counter=nav.children[1];let busy=false,raf=0,cool=0,touch=null,lastGesture=0,scrollHold=0,portalMode='auto';const modes={auto:'Automática',letter:'Letra original',coin:'Reflexo da moeda',drop:'Queda entre salas'};const chooser=document.createElement('select');chooser.className='nhPortalSelect';chooser.setAttribute('aria-label','Escolher transição');for(const [k,n] of Object.entries(modes))chooser.add(new Option(n,k));try{const saved=localStorage.getItem('nh-portal-mode-v31');if(modes[saved])portalMode=saved}catch{}chooser.value=portalMode;chooser.onchange=()=>{portalMode=chooser.value;try{localStorage.setItem('nh-portal-mode-v31',portalMode)}catch{}};nav.append(chooser);
function transitionMode(from,to){if(portalMode!=='auto')return portalMode;const edge=Math.min(from,to);return [4,8].includes(edge)?'drop':[1,3,5,6,7,9].includes(edge)?'coin':'letter'}
const palettes=[['#ffb4e7','#bf8aff'],['#b7dcff','#bda3ff'],['#f3a9dc','#c39dff'],['#57dfff','#b580ff'],['#ffd577','#d78c54'],['#ffe1a8','#a572e9'],['#ffd080','#ff9cc3'],['#b8a4ff','#ffd075'],['#eec277','#91e9ff'],['#ff87c7','#c1a3ff'],['#a5f6de','#b4a0ff'],['#ffadcf','#e4d3ff']];
function headerH(){return document.querySelector('body>header')?.getBoundingClientRect().height||0}
function current(){const a=list(),y=headerH()+(innerHeight-headerH())*.48;let best=-1,dist=Infinity;for(let j=0;j<a.length;j++){const r=a[j].getBoundingClientRect();if(r.top<=y&&r.bottom>y)return j;const d=Math.min(Math.abs(r.top-y),Math.abs(r.bottom-y));if(d<dist){dist=d;best=j}}return best}
function allowed(){return !document.hidden&&!document.querySelector('dialog[open]')&&!['finale-playing','nh-cinema-zoom','nh-cyber-active','nh-cyber-transition'].some(c=>document.body.classList.contains(c))}
function syncNav(){let a=list(),j=current(),first=a[0]?.getBoundingClientRect(),last=a[a.length-1]?.getBoundingClientRect();nav.hidden=!a.length||!first||first.top>innerHeight*.8||last.bottom<headerH();prev.disabled=busy||j<=0;next.disabled=busy||j>=a.length-1;counter.textContent=(j+1)+' / '+a.length}
function scrollInstant(y){scrollTo({top:Math.max(0,y),behavior:'instant'})}
function destination(el){return scrollY+el.getBoundingClientRect().top-headerH()}
function eligible(dir){const a=list(),j=current();if(j<0||!a[j+dir])return false;const r=a[j].getBoundingClientRect();if(r.top>innerHeight*.70||r.bottom<headerH()+25)return false;return dir>0?r.bottom<=innerHeight+headerH()+65:r.top>=headerH()-65}

// Detect the enclosed counter of the actual font glyph. No fake circular portal.
function glyphCounter(ch,css,r){
 const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d',{willReadFrequently:true});if(!x)return null;
 const weight=css.fontWeight||'700',family=css.fontFamily||'system-ui';x.font=weight+' 180px '+family;x.textBaseline='alphabetic';const m=x.measureText(ch),ox=128-m.width/2,oy=192;
 x.fillStyle='white';x.fillText(ch,ox,oy);const data=x.getImageData(0,0,256,256).data,N=256*256,seen=new Uint8Array(N),queue=new Int32Array(N),solid=i=>data[i*4+3]>80;
 let best=null;
 for(let seed=0;seed<N;seed++){if(seen[seed]||solid(seed))continue;let start=0,end=1,touches=false;queue[0]=seed;seen[seed]=1;let minX=256,maxX=-1,minY=256,maxY=-1;const rows=new Map();
  while(start<end){const i=queue[start++],xx=i%256,yy=i>>8;if(xx===0||xx===255||yy===0||yy===255)touches=true;minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minY=Math.min(minY,yy);maxY=Math.max(maxY,yy);let rr=rows.get(yy);if(!rr)rows.set(yy,[xx,xx]);else{rr[0]=Math.min(rr[0],xx);rr[1]=Math.max(rr[1],xx)}
   for(const j of [xx>0?i-1:-1,xx<255?i+1:-1,yy>0?i-256:-1,yy<255?i+256:-1])if(j>=0&&!seen[j]&&!solid(j)){seen[j]=1;queue[end++]=j}
  }
  if(!touches&&end>80&&(!best||end>best.area))best={area:end,minX,maxX,minY,maxY,rows};
 }
 if(!best||best.maxX-best.minX<8||best.maxY-best.minY<8)return null;
 const fontPx=parseFloat(css.fontSize),k=fontPx/180,realAscent=m.fontBoundingBoxAscent||150,realDescent=m.fontBoundingBoxDescent||40,baseline=r.top+(r.height-(realAscent+realDescent)*k)/2+realAscent*k;
 const glyphLeft=r.left+(r.width-m.width*k)*.5;
 const map=(xx,yy)=>[glyphLeft+(xx-ox)*k,baseline+(yy-oy)*k];
 const points=[];for(let y=best.minY;y<=best.maxY;y+=2){let a=best.rows.get(y);if(a)points.push(map(a[0]-.6,y))}
 for(let y=best.maxY;y>=best.minY;y-=2){let a=best.rows.get(y);if(a)points.push(map(a[1]+.6,y))}
 const left=glyphLeft+(best.minX-ox)*k,right=glyphLeft+(best.maxX-ox)*k,top=baseline+(best.minY-oy)*k,bottom=baseline+(best.maxY-oy)*k;
 return {points,left,right,top,bottom,px:(left+right)/2,py:(top+bottom)/2,area:best.area,ch};
}
function textTarget(el){
 const node=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!node)return null;
 const s=node.textContent,range=document.createRange(),css=getComputedStyle(el),candidates=[];
 for(let j=0;j<s.length;j++){if(!/[oO0aAdDbBpPqQgGR]/u.test(s[j]))continue;range.setStart(node,j);range.setEnd(node,j+1);const r=range.getBoundingClientRect();if(r.width>4&&r.height>8)candidates.push({ch:s[j],r,rank:(/[oO0]/.test(s[j])?0:1000)+Math.abs(r.left-innerWidth*.38)})}
 candidates.sort((a,b)=>a.rank-b.rank);for(const c of candidates){const g=glyphCounter(c.ch,css,c.r);if(g)return g}return null
}
const props=('display position box-sizing width height min-width min-height max-width max-height margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left border-top-width border-bottom-width border-left-width border-right-width border-top-style border-bottom-style border-left-style border-right-style border-top-color border-bottom-color border-left-color border-right-color border-radius background background-color background-image background-size background-position background-repeat color font-family font-size font-weight font-style line-height letter-spacing text-align text-transform text-decoration text-shadow white-space overflow overflow-x overflow-y overflow-wrap word-break vertical-align align-items align-content justify-content justify-items flex flex-direction flex-wrap flex-shrink flex-grow flex-basis gap row-gap column-gap grid-template-columns grid-template-rows grid-column grid-row place-items opacity visibility box-shadow filter transform transform-origin left top right bottom z-index object-fit aspect-ratio fill fill-opacity stroke stroke-width stroke-linecap stroke-dasharray stroke-dashoffset stroke-opacity text-anchor dominant-baseline stop-color stop-opacity').split(' ');
let cloneSerial=0;
function copyTree(el){
 const clone=el.cloneNode(true),orig=[el,...el.querySelectorAll('*')],dups=[clone,...clone.querySelectorAll('*')],prefix='nhpv'+(++cloneSerial)+'-',ids=new Map();
 for(let j=0;j<orig.length;j++){const a=orig[j],b=dups[j];if(a.id)ids.set(a.id,prefix+a.id);if(a.id)b.id=prefix+a.id}
 for(let j=0;j<orig.length;j++){const a=orig[j],b=dups[j],css=getComputedStyle(a);for(const k of props){const v=css.getPropertyValue(k);if(v)b.style.setProperty(k,v,'important')}
  for(const name of [...b.getAttributeNames()]){if(/^on/i.test(name))b.removeAttribute(name);else if(name!=='id'){let v=b.getAttribute(name);if(v){v=v.replace(/url\(["']?#([^)"']+)["']?\)/g,(m,id)=>ids.has(id)?'url(#'+ids.get(id)+')':m);if(v[0]==='#'&&ids.has(v.slice(1)))v='#'+ids.get(v.slice(1));b.setAttribute(name,v)}}}
  if(a.tagName==='INPUT'){b.value=a.value;b.checked=a.checked}
  if(a.tagName==='CANVAS'){b.width=a.width;b.height=a.height;try{b.getContext('2d').drawImage(a,0,0)}catch{}}
  if(a.tagName==='IFRAME'){b.removeAttribute('src');b.removeAttribute('srcdoc');b.style.setProperty('visibility','hidden','important')}
 }
 clone.inert=true;clone.setAttribute('aria-hidden','true');return clone
}
function important(el,values){for(const [k,v] of Object.entries(values))el.style.setProperty(k,String(v),'important')}
function cloneSlide(el,top){const r=el.getBoundingClientRect(),c=copyTree(el);important(c,{position:'absolute',left:r.left+'px',top:top+'px',right:'auto',bottom:'auto',width:r.width+'px',height:r.height+'px',margin:'0',transform:'none',opacity:'1',visibility:'visible',overflow:'visible','z-index':'2','box-sizing':'border-box',border:'0','border-radius':'0','box-shadow':'none',outline:'none',background:'transparent'});return c}
function cloneHeader(){const el=document.querySelector('body>header');if(!el)return null;const r=el.getBoundingClientRect(),c=copyTree(el);important(c,{position:'absolute',top:'0',left:r.left+'px',width:r.width+'px',height:r.height+'px',margin:'0',transform:'none','z-index':'4'});return c}
function captureScene(world,live=false){
 const f=document.getElementById('nh-cinema-frame');let d,fr;try{d=f?.contentDocument;fr=f?.getBoundingClientRect()}catch{}
 const bg=document.createElement('div');bg.className='letterBackdrop';const back=d?.getElementById('backdrop');bg.style.background=back?getComputedStyle(back).background:'radial-gradient(ellipse at 75% 45%,#44205e,#10091b 75%)';world.append(bg);if(live)aperture.style.background=bg.style.background;else motion.style.background=bg.style.background;bg.style.display='none';
 const sourceCanvas=()=>{const real=d?.getElementById('nhRealScene');return real?.dataset.active==='1'?real:d?.getElementById('scene')};const can=sourceCanvas();let snapshot=null;
 if(can&&fr){const r=can.getBoundingClientRect();snapshot=document.createElement('canvas');snapshot.className='letterScene';const cap=Math.min(1,3840/Math.max(can.width,can.height),2160/Math.min(can.width,can.height),Math.sqrt(8294400/(can.width*can.height)));snapshot.width=Math.max(1,Math.round(can.width*cap));snapshot.height=Math.max(1,Math.round(can.height*cap));Object.assign(snapshot.style,{left:fr.left+r.left+'px',top:fr.top+r.top+'px',width:r.width+'px',height:r.height+'px'});try{snapshot.getContext('2d').drawImage(can,0,0,snapshot.width,snapshot.height)}catch{}world.append(snapshot)}
 const extras=document.createElement('div');extras.className='letterSceneExtras';world.append(extras);
 let extrasKey='';function syncExtras(){const key=['phoneFace','nhBalanceLabel'].map(id=>{const a=d?.getElementById(id);return a?String(a.classList.contains('live'))+String(a.classList.contains('shown')):''}).join('|');if(key===extrasKey)return;extrasKey=key;extras.replaceChildren();for(const id of ['phoneFace','nhBalanceLabel']){const a=d?.getElementById(id);if(!a||getComputedStyle(a).visibility==='hidden'||Number(getComputedStyle(a).opacity)<.1||(!a.classList.contains('live')&&!a.classList.contains('shown')))continue;const c=copyTree(a),css=getComputedStyle(a);important(c,{position:'absolute',left:css.left,top:css.top,right:css.right,bottom:css.bottom,'z-index':'1','pointer-events':'none'});extras.append(c)}}
 syncExtras();return {snapshot,bg,extras,refresh(){const source=sourceCanvas();if(snapshot&&source){try{const c=snapshot.getContext('2d');c.clearRect(0,0,snapshot.width,snapshot.height);c.drawImage(source,0,0,snapshot.width,snapshot.height)}catch{}}syncExtras()}}
}
// Keep the final composited frame on screen while the real scene resumes.
// The overlay dissolves only after the live renderer and content have settled.
let handingOff=false,handoffRaf=0,dropCleanup=null;
function handoff(){
 if(handingOff)return;handingOff=true;cancelAnimationFrame(raf);
 const dest=activeDestination;if(dest){dest.classList.add('nh-portal-ready','visible');scrollInstant(destination(dest))}
 aperture.style.clipPath='none';aperture.style.maskImage='none';aperture.style.opacity='1';incoming.style.transform='none';outgoing.style.opacity='0';coinSurface().style.opacity='0';clearOpticalBlur();
 try{document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema?.pause(false)}catch{}
 const start=performance.now();
 function step(now){if(!busy||!handingOff)return;const p=clamp((now-start-100)/360);overlay.style.opacity=String(1-ease(p));if(p>=1){finish();return}handoffRaf=requestAnimationFrame(step)}
 handoffRaf=requestAnimationFrame(step)
}
function finish(){window.NHLabSound?.settle();dropCleanup?.();dropCleanup=null;handingOff=false;cancelAnimationFrame(handoffRaf);overlay.style.opacity='1';clearTimeout(watchdog);watchdog=0;cancelAnimationFrame(raf);detachLiveCoin();window.NHGoldCoin?.endReflection?.();coinVisual.hidden=true;coinVisual.style.transform='';coinVisual.style.opacity='';reflectionKey='';motion.classList.remove('coin-reflection');aperture.style.zIndex='';try{document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema?.pause(false)}catch{}window.NHCoinJourney?.end(activeDestination?list().indexOf(activeDestination):undefined);clearOpticalBlur();busy=false;overlay.hidden=true;outgoing.replaceChildren();incoming.replaceChildren();aperture.style.clipPath='';aperture.style.maskImage='';aperture.style.opacity='1';aperture.style.background='';motion.style.background='';outgoing.style.transform='';outgoing.style.opacity='1';incoming.style.transform='';if(activeDestination?.classList.contains('nh-portal-ready')){activeDestination.classList.add('visible');activeDestination.classList.remove('nh-portal-ready')}activeDestination=null;document.body.classList.remove('nh-letter-travel');document.documentElement.classList.remove('nh-letter-lock');cool=performance.now()+450;syncNav()}
function go(j){
 const a=list(),from=current(),to=clamp(Math.round(Number(j)),0,a.length-1);if(busy||!allowed()||from<0||from===to||!a[to])return false;
 if(reduce.matches){scrollInstant(destination(a[to]));syncNav();return true}
 const title=a[from].querySelector('h2');if(!title){scrollInstant(destination(a[to]));return true}
 const mode=transitionMode(from,to);window.NHLabSound?.transition(mode);if(mode==='coin')return goCoin(a,from,to);if(mode==='drop')return goDrop(a,from,to);
 busy=true;watchdog=setTimeout(()=>{if(busy){try{if(activeDestination)scrollInstant(destination(activeDestination))}finally{finish()}}},7000);document.body.classList.add('nh-letter-travel');document.documentElement.classList.add('nh-letter-lock');syncNav();
 const origin=scrollY,rect=title.getBoundingClientRect(),center=headerH()+(innerHeight-headerH())*.35,align=Math.max(0,origin+rect.top+rect.height*.5-center),pre=Math.abs(align-origin)>25?280:0,begin=performance.now(),duration=1750,W=innerWidth,H=innerHeight;let geo=null,ready=false,scene=null,sceneLast=0,animationStart=0,settled=false,animTime=0,lastFrame=0;activeDestination=a[to];
 function prepare(){
   scrollInstant(align);geo=textTarget(title);if(!geo){scrollInstant(destination(a[to]));finish();return false}
   outgoing.replaceChildren();incoming.replaceChildren();outgoing.style.width=W+'px';outgoing.style.height=H+'px';outgoing.style.transformOrigin=geo.px+'px '+geo.py+'px';outgoing.style.transform='none';outgoing.style.opacity='1';
   captureScene(outgoing);outgoing.append(cloneSlide(a[from],a[from].getBoundingClientRect().top));const head=cloneHeader();if(head)outgoing.append(head);
   // Resolve the destination's reveal state before reading any computed styles.
   a[to].classList.add('nh-portal-ready','visible');
   scrollInstant(destination(a[to]));
   const destHeight=Math.max(H,headerH()+a[to].getBoundingClientRect().height);geo.destHeight=destHeight;
   incoming.style.width=W+'px';incoming.style.height=destHeight+'px';incoming.style.transformOrigin='0 0';const destHead=cloneHeader(),dest=cloneSlide(a[to],a[to].getBoundingClientRect().top);
   // Freeze outgoing scene first, then move the actual presentation to the target.
   aperture.style.clipPath='inset(50%)';overlay.hidden=false;aperture.style.opacity='1';
   scrollInstant(destination(a[to]));
   try{const api=document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema;api?.portalScene?.([5,6,0,1,2,7,8,4,3,9,10,11][to]??11,Number(document.getElementById('qty')?.value||0))}catch{}
   scene=captureScene(incoming,true);incoming.append(dest);if(destHead)incoming.append(destHead);
   window.NHCoinJourney?.begin(from,to);const hw=Math.max(3,geo.right-geo.left),hh=Math.max(3,geo.bottom-geo.top);geo.maxScale=Math.max(W/hw,H/hh)*2.8;ready=true;return true
 }
 function frame(now){try{advance(now)}catch(e){console.warn('Transição da letra recuperada',e);try{if(activeDestination)scrollInstant(destination(activeDestination))}finally{finish()}}}
 function advance(now){if(!busy)return;if(!allowed()){finish();return}const elapsed=now-begin;
   if(elapsed<pre){scrollInstant(mix(origin,align,ease(elapsed/pre)));raf=requestAnimationFrame(frame);return}
   if(!ready){if(!prepare())return;animationStart=performance.now();raf=requestAnimationFrame(frame);return}
   if(!settled){if(now-animationStart<70){raf=requestAnimationFrame(frame);return}scene?.refresh();try{document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema?.pause(true)}catch{}settled=true;lastFrame=now}animTime+=Math.min(42,Math.max(0,now-lastFrame));lastFrame=now;
   const p=clamp(animTime/duration),u=ease(clamp(p/.90)),scale=Math.exp(Math.log(geo.maxScale)*u),travel=ease(clamp(p/.62)),cx=mix(geo.px,W*.5,travel),cy=mix(geo.py,H*.5,travel),dx=cx-geo.px,dy=cy-geo.py;
   outgoing.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
   const points=geo.points.map(([x,y])=>[(cx+(x-geo.px)*scale),(cy+(y-geo.py)*scale)]);
   aperture.style.clipPath='polygon('+points.map(([x,y])=>x.toFixed(2)+'px '+y.toFixed(2)+'px').join(',')+')';
   const pw=(geo.right-geo.left)*scale,ph=(geo.bottom-geo.top)*scale;window.NHCoinJourney?.travel(p,cx,cy,Math.min(pw,ph));if(W*H<=2200000)paintOpticalBlur(p,cx,cy,W,H,now);
   // The whole next slide is visible as a miniature within the actual letter counter.
   // As we pass through the aperture, it grows into the real viewport, not a tunnel.
   const mini=Math.min(1,pw/W*.93,ph/geo.destHeight*.93),settle=ease(clamp((p-.68)/.20)),z=mix(mini,1,settle),tx=mix(cx-W*z*.5,0,settle),ty=mix(cy-geo.destHeight*z*.5,0,settle);
   incoming.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+z+')';
   
   if(p>.90){const fade=ease((p-.90)/.10);outgoing.style.opacity=String(1-fade);aperture.style.opacity='1'}
   if(p>=1){handoff();return}raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame);return true
}


// Build a single inexpensive reflection texture from the actual destination:
// use its live 3D snapshot, computed colors, and rendered text positions.
// No extra GLB scene, no per-frame DOM rasterization, no external screenshot dependency.
function buildReflectionTexture(el,scene,W,H,quality=1,reuse=null){
 const canvas=reuse||document.createElement('canvas'),k=Math.min(quality===1?Infinity:1,window.NHQuality.ratio(W,H,quality,quality===1?2:1));const w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d',{alpha:false});ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 const bg=ctx.createRadialGradient(W*.73,H*.42,0,W*.73,H*.42,Math.max(W,H)*.8),css=scene?.bg?.style.background||'';
 const colors=css.match(/#[\da-fA-F]{3,8}\b|rgba?\([^)]*\)/g)||[];bg.addColorStop(0,colors[0]||'#44205e');bg.addColorStop(1,colors[colors.length-1]||'#10091b');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const snapshot=scene?.snapshot;if(snapshot){const st=snapshot.style;try{ctx.drawImage(snapshot,parseFloat(st.left)||0,parseFloat(st.top)||0,parseFloat(st.width)||W,parseFloat(st.height)||H)}catch{}}
 const transparent=c=>!c||c==='transparent'||c==='rgba(0, 0, 0, 0)';
 const drawBox=node=>{const st=getComputedStyle(node),r=node.getBoundingClientRect();if(r.bottom<0||r.top>H||r.right<0||r.left>W||!r.width||!r.height||st.display==='none'||st.visibility==='hidden'||Number(st.opacity)<.05)return;
  if(!transparent(st.backgroundColor)&&node!==el&&node.tagName!=='CANVAS'){ctx.fillStyle=st.backgroundColor;ctx.beginPath();ctx.roundRect(r.left,r.top,r.width,r.height,Math.min(12,parseFloat(st.borderRadius)||0));ctx.fill()}
  if(node.tagName==='IMG'||node.tagName==='CANVAS'){try{ctx.drawImage(node,r.left,r.top,r.width,r.height)}catch{}}
 };
 const head=document.querySelector('body>header');for(const base of [el,head]){if(!base)continue;
  for(const n of [base,...base.querySelectorAll('p,div,table,th,td,button,span,img,canvas,section')].slice(0,180))drawBox(n);
  const walker=document.createTreeWalker(base,NodeFilter.SHOW_TEXT);let node,count=0;
  while((node=walker.nextNode())&&count<240){if(!node.textContent.trim())continue;const parent=node.parentElement;if(!parent||parent.closest('script,style,svg,[hidden]'))continue;const st=getComputedStyle(parent),r=parent.getBoundingClientRect();if(st.visibility==='hidden'||st.display==='none'||Number(st.opacity)<.05||r.bottom<0||r.top>H)continue;
   const range=document.createRange();ctx.font=[st.fontStyle,st.fontWeight,st.fontSize,st.fontFamily].join(' ');ctx.fillStyle=st.color;ctx.textBaseline='alphabetic';
   const fontSize=parseFloat(st.fontSize)||12;for(const word of node.textContent.matchAll(/\S+/g)){if(count++>=240)break;range.setStart(node,word.index);range.setEnd(node,word.index+word[0].length);const box=range.getBoundingClientRect();if(box.width&&box.height&&box.bottom>0&&box.top<H&&box.left<W)ctx.fillText(word[0],box.left,box.top+box.height*.5+fontSize*.34)}
  }
 }
 return canvas
}

function paintReflectionCoin(q){
 if(!coinCtx)return;const key=[Math.round(q.yaw*120),Math.round(q.spin*120),Math.round((q.reveal||0)*240),Math.round(q.r*2),Math.round(q.z*1000),Math.round(q.warp*200)].join(':');if(key===reflectionKey)return;
 const cv=window.NHGoldCoin?.render({yaw:q.yaw,spin:q.spin,engrave:1,form:1,alpha:1,reflection:q.reveal||0,reflectionRadius:q.r,reflectionScale:q.z,reflectionWarp:q.warp});
 coinCtx.setTransform(1,0,0,1,0,0);coinCtx.clearRect(0,0,coinVisual.width,coinVisual.height);
 if(cv){if(liveCoin!==cv){detachLiveCoin();liveCoin=cv;cv.classList.add('nhReflectionCoin');motion.append(cv);coinVisual.hidden=true}reflectionKey=key;return}detachLiveCoin();coinVisual.hidden=false;
 // The original 3D renderer normally supplies the coin. A lightweight golden
 // face keeps navigation functional when WebGL is unavailable.
 coinCtx.save();coinCtx.scale(coinVisual.width/384,coinVisual.height/384);coinCtx.translate(192,192);coinCtx.rotate(q.spin);coinCtx.scale(Math.max(.15,Math.abs(Math.cos(q.yaw))),1);const g=coinCtx.createLinearGradient(-150,-150,150,150);g.addColorStop(0,'#fff0af');g.addColorStop(.25,'#b57a21');g.addColorStop(.5,'#ffe199');g.addColorStop(.8,'#91601d');g.addColorStop(1,'#efcc74');coinCtx.fillStyle=g;coinCtx.beginPath();coinCtx.arc(0,0,156,0,2*Math.PI);coinCtx.fill();coinCtx.strokeStyle='#ffdf92';coinCtx.lineWidth=4;coinCtx.beginPath();coinCtx.arc(0,0,133,0,2*Math.PI);coinCtx.stroke();coinCtx.restore()
}
function goCoin(a,from,to){
 const W=innerWidth,H=innerHeight,api=()=>{try{return document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema}catch{return null}},group=[5,6,0,1,2,7,8,4,3,9,10,11];let start=0,scene=null,sourceScene=null,switched=false,textureReady=false,last=0,lastLive=0,lastTexture=0,shaderReady=false,animTime=0,lastFrame=0,texture=null;
 busy=true;activeDestination=a[to];document.body.classList.add('nh-letter-travel');document.documentElement.classList.add('nh-letter-lock');syncNav();watchdog=setTimeout(()=>{if(busy){try{scrollInstant(destination(a[to]))}finally{finish()}}},8000);
 let origin;
 function fail(e){console.warn('Reflexo recuperado',e);try{scrollInstant(destination(a[to]))}finally{finish()}}
 try{
  // Use the journey's actual current pose rather than spawning a second coin.
  origin=window.NHCoinJourney?.beginReflection?.(from,to)||{x:W*.77,y:H*.64,r:Math.min(W,H)*.065,yaw:0,spin:0};
  outgoing.replaceChildren();incoming.replaceChildren();outgoing.style.width=W+'px';outgoing.style.height=H+'px';outgoing.style.transformOrigin='50% 50%';outgoing.style.transform='none';outgoing.style.opacity='1';
  sourceScene=captureScene(outgoing);outgoing.append(cloneSlide(a[from],a[from].getBoundingClientRect().top));const head=cloneHeader();if(head)outgoing.append(head);
  overlay.hidden=false;motion.classList.add('coin-reflection');coinVisual.hidden=false;aperture.style.zIndex='3';aperture.style.opacity='0';aperture.style.clipPath='circle(0px at 50% 50%)';
  api()?.pause(false);
  // Draw the first pose immediately; never show an unpositioned canvas.
  const first=reflectionPose(0,origin,W,H);paintReflectionCoin(first);coinSurface().style.transform='translate3d('+first.x+'px,'+first.y+'px,0) translate(-50%,-50%) scale('+(first.r*2.72/384)+')';coinSurface().style.opacity='1';
 }catch(e){fail(e);return true}
 function frame(now){
  if(!busy)return;try{if(!allowed()){finish();return}if(!start){start=lastFrame=now}animTime+=Math.min(42,Math.max(0,now-lastFrame));lastFrame=now;const p=clamp(animTime/3400),q=reflectionPose(p,origin,W,H);
   // Keep the original scene running while the coin approaches. Only switch
   // the shared renderer once the coin has nearly reached the middle.
   if(!switched&&now-lastLive>45){sourceScene?.refresh();lastLive=now}
   if(!switched&&p>=.46){
    switched=true;a[to].classList.add('nh-portal-ready','visible');scrollInstant(destination(a[to]));api()?.portalScene?.(group[to]??11,Number(document.getElementById('qty')?.value||0));api()?.pause(false);
    const destHeight=Math.max(H,headerH()+a[to].getBoundingClientRect().height);
    incoming.style.width=W+'px';incoming.style.height=destHeight+'px';incoming.style.transformOrigin='0 0';scene=captureScene(incoming,true);incoming.append(cloneSlide(a[to],a[to].getBoundingClientRect().top));const destHead=cloneHeader();if(destHead)incoming.append(destHead);
   }
   if(switched&&now-lastLive>45){scene?.refresh();lastLive=now}
   if(switched&&!textureReady&&p>.51){textureReady=true;try{texture=buildReflectionTexture(a[to],scene,W,H,.65);shaderReady=!!window.NHGoldCoin?.beginReflection?.(texture,W,H);reflectionKey='';lastTexture=now}catch(e){console.warn('Prévia do reflexo indisponível',e)}}
   if(shaderReady&&p<.97&&now-lastTexture>120){try{texture=buildReflectionTexture(a[to],scene,W,H,.65,texture);window.NHGoldCoin?.updateReflection?.(texture);lastTexture=now}catch{}}

   if(now-last>=1000/60-2||!last){paintReflectionCoin(q);last=now}
   coinSurface().style.transform='translate3d('+q.x.toFixed(2)+'px,'+q.y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+(q.r*2.72/384).toFixed(5)+')';coinSurface().style.opacity=String(q.alpha);
   const dark=ease((p-.30)/.36);outgoing.style.opacity=String(1-.72*dark);outgoing.style.transform='scale('+(1+.045*dark)+')';
   const rx=q.open*q.aspect,ry=q.open;
   if(!switched){aperture.style.opacity='0'}else if(shaderReady){
    aperture.style.clipPath='none';aperture.style.maskImage='none';aperture.style.opacity=String(q.handoff);
   }else{
    aperture.style.clipPath='none';aperture.style.maskImage=q.done?'none':'radial-gradient(ellipse '+rx.toFixed(2)+'px '+ry.toFixed(2)+'px at '+q.x.toFixed(2)+'px '+q.y.toFixed(2)+'px, #000 0%, #000 72%, transparent 100%)';aperture.style.opacity=String(q.reveal);
   }
   // A real miniature of the destination grows from the coin's face, with the
   // aperture attached to the same projected coin and no replacement image.
   const z=Math.max(.025,q.z),tx=q.x-W*z*.5,ty=q.y-H*z*.5;incoming.style.transform='translate3d('+tx.toFixed(2)+'px,'+ty.toFixed(2)+'px,0) scale('+z.toFixed(5)+')';
   if(p>=1){handoff();return}raf=requestAnimationFrame(frame)
  }catch(e){fail(e)}
 }
 raf=requestAnimationFrame(frame);return true
}

function goDrop(a,from,to){
 const W=innerWidth,H=innerHeight,dir=to>from?1:-1,gap=H*3.8,span=H+gap,depth=Math.min(W,H)*.16;
 const api=()=>{try{return document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema}catch{return null}},groups=[5,6,0,1,2,7,8,4,3,9,10,11];
 const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
 let origin,sourceScene,targetScene,switched=false,start=0,lastTime=0,clock=0,live=0,physics=null,acc=0,arrival=null;
 busy=true;activeDestination=a[to];document.body.classList.add('nh-letter-travel');document.documentElement.classList.add('nh-letter-lock');syncNav();
 const shaft=document.createElement('canvas');shaft.className='nhDropShaft';shaft.setAttribute('aria-hidden','true');const ctx=shaft.getContext('2d');const pixel=Math.min(1.5,devicePixelRatio||1);shaft.width=Math.round(W*pixel);shaft.height=Math.round(H*pixel);motion.prepend(shaft);
 function cleanup(){shaft.remove();motion.classList.remove('nh-room-drop')}
 dropCleanup=cleanup;
 function fail(e){console.warn('Queda entre salas',e);scrollInstant(destination(a[to]));finish()}
 function backstage(cam,cx,velocity){
  if(!ctx)return;ctx.setTransform(pixel,0,0,pixel,0,0);ctx.clearRect(0,0,W,H);
  const u=cam*dir, par=cx*.28, vx=W*.5-par, dark=ctx.createLinearGradient(0,0,W,0);dark.addColorStop(0,'#080912');dark.addColorStop(.23,'#242336');dark.addColorStop(.5,'#121521');dark.addColorStop(.77,'#242336');dark.addColorStop(1,'#080912');ctx.fillStyle=dark;ctx.fillRect(0,0,W,H);
  function poly(p,fill,stroke){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  function line(x,y,x2,y2,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
  const mod=(x,n)=>((x%n)+n)%n;
  // Distant service wall, panel joints, ducts, rivets and coded racks.
  const pitch=H*.38,offset=mod(u*.47,pitch);
  for(let j=-2;j<5;j++){const y=j*pitch-offset;ctx.fillStyle='#181b2a';ctx.fillRect(W*.27-par*.4,y,W*.46,pitch-4);line(W*.27-par*.4,y,W*.73-par*.4,y,'#3c4054',2);for(let k=0;k<7;k++){let x=W*(.31+k*.063)-par*.4;ctx.fillStyle='#101320';ctx.fillRect(x,y+pitch*.14,W*.044,pitch*.62);for(let n=0;n<6;n++)line(x+3,y+pitch*(.21+n*.085),x+W*.038,y+pitch*(.21+n*.085),'#34394a',1);ctx.fillStyle=k%3?'#709bac':'#d7a36a';ctx.fillRect(x+4,y+pitch*.16,3,3)}}
  for(const side of [-1,1]){
   const outer=side<0?0:W,inside=vx+side*W*.26,mid=vx+side*W*.39;
   poly([[outer,0],[inside,-H*.18],[inside,H*1.18],[outer,H]],side<0?'#202432':'#171c29','#4b4e60');
   poly([[mid-9,0],[mid+9,0],[mid+9,H],[mid-9,H]],'#393e50','#10131c');line(mid-6,0,mid-6,H,'#73788a',2);
   for(let k=0;k<3;k++){const x=inside+side*(W*.025+k*W*.025);line(x,0,x,H,k===1?'#8c6148':'#363c50',k===1?4:2);line(x+2,0,x+2,H,'#0a0d15',1)}
   const spacing=H*.52,off=mod(u*.84,spacing);
   for(let j=-2;j<5;j++){const y=j*spacing-off;const edgeY=y+H*.12;poly([[outer,y-10],[inside,edgeY-4],[inside,edgeY+8],[outer,y+12]],'#3b4051','#111521');poly([[outer,y+12],[inside,edgeY+8],[inside,edgeY+18],[outer,y+25]],'#111521');
    line(mid,y,inside,edgeY,'#858297',1);line(mid,y,inside,edgeY-spacing*.56,'#343a4d',4);line(mid,y,inside,edgeY-spacing*.56,'#737587',1);
    for(let k=0;k<3;k++){const x=mix(outer,inside,.24+k*.18);ctx.fillStyle='#8b899a';ctx.beginPath();ctx.arc(x,mix(y,edgeY,.24+k*.18),2,0,Math.PI*2);ctx.fill()}
    const lx=mix(outer,inside,.46),ly=y+H*.10,rad=H*.18;const glow=ctx.createRadialGradient(lx,ly,0,lx,ly,rad);glow.addColorStop(0,'#ffd19b55');glow.addColorStop(1,'#ffb06a00');ctx.fillStyle=glow;ctx.fillRect(lx-rad,ly-rad,rad*2,rad*2);ctx.fillStyle='#ffe4b3';ctx.fillRect(lx-13,ly-2,26,4);
    ctx.fillStyle='#a59baf';ctx.font='600 '+Math.max(9,H*.012)+'px monospace';ctx.textAlign='center';ctx.fillText('SVC '+String(Math.abs(Math.floor((u*.84)/spacing)+j)).padStart(2,'0'),mid,y+35);
   }
  }
  // Near catwalks and beams move faster than the distant wall.
  const floorStep=H*.82,off=mod(u*1.12,floorStep);
  for(let j=-2;j<4;j++){const y=j*floorStep-off;for(const side of [-1,1]){const edge=side<0?0:W,inner=vx+side*W*.34;poly([[edge,y-15],[inner,y+H*.055],[inner,y+H*.085],[edge,y+15]],'#303747','#596175');for(let k=0;k<5;k++){const x=mix(edge,inner,k/5);line(x,y-35,x,y+7,'#82879a',2)}line(edge,y-35,inner,y+H*.055-35,'#8a91a5',2);for(let k=0;k<6;k++){const x=mix(edge,inner,k/6);line(x,y+17,x+side*7,y+7,'#cf9c51',3)}}}
  // Suspended dust in three depth layers; no per-frame random flicker.
  for(let i=0;i<48;i++){const x=mod(i*173.71+Math.sin(i*13)*47-par*(i%3+1)*.4,W),y=mod(i*97.13-u*(.3+(i%3)*.21),H);ctx.fillStyle=i%5===0?'#e5caa366':'#b0b8da36';ctx.fillRect(x,y,1+i%2,1+i%2)}
  const fog=ctx.createRadialGradient(vx,H*.48,H*.12,vx,H*.48,Math.max(W,H)*.72);fog.addColorStop(0,'#67599508');fog.addColorStop(1,'#05050eb0');ctx.fillStyle=fog;ctx.fillRect(0,0,W,H);
 }
 try{
  origin=window.NHCoinJourney?.beginReflection?.(from,to)||{x:W*.77,y:H*.64,r:Math.min(W,H)*.065,yaw:0,spin:0};
  motion.classList.add('nh-room-drop');outgoing.replaceChildren();incoming.replaceChildren();
  for(const layer of [outgoing,incoming]){Object.assign(layer.style,{width:W+'px',height:H+'px',transformOrigin:'50% 50%',opacity:'1'});}
  sourceScene=captureScene(outgoing);sourceScene.bg.style.display='block';outgoing.append(cloneSlide(a[from],a[from].getBoundingClientRect().top));const head=cloneHeader();if(head)outgoing.append(head);
  aperture.style.background='transparent';aperture.style.clipPath='none';aperture.style.maskImage='none';aperture.style.opacity='1';aperture.style.zIndex='3';incoming.style.transform='translate3d(0,'+(dir*span)+'px,0)';outgoing.style.transform='none';
  overlay.hidden=false;coinVisual.hidden=false;api()?.pause(false);
  const side=origin.x>W*.55?-1:1;physics={x:origin.x,y:origin.y,vx:side*W*.47,vy:-dir*H*.34,yaw:origin.yaw||0,spin:origin.spin||0,pitch:0,wy:side*8.4,wz:dir*5.2,wx:side*3.7,cam:0,cvy:0,cx:0,cvx:0,age:0};
  const first={...origin,reveal:0,z:1,warp:0};paintReflectionCoin(first);coinSurface().style.transform='translate3d('+origin.x+'px,'+origin.y+'px,0) translate(-50%,-50%) scale('+(origin.r*2.72/384)+')';coinSurface().style.opacity='1';
 }catch(e){fail(e);return true}
 watchdog=setTimeout(()=>{if(busy){scrollInstant(destination(a[to]));finish()}},16000);
 function frame(now){if(!busy)return;try{
  if(!allowed()){scrollInstant(destination(a[to]));finish();return}if(!start){start=lastTime=now}clock+=Math.min(45,Math.max(0,now-lastTime));lastTime=now;
  const p=clamp(clock/6800),q=physics,end=window.NHCoinJourney?.reflectionDestination?.(),dt=1/120;
  // Fixed-step semi-implicit Euler: gravity, linear drag, angular drag.
  // The virtual camera has its own mass-spring-damper response.
  const slow=1-.76*Math.exp(-Math.pow((p-.48)/.12,2));
  acc+=Math.min(.045,Math.max(0,clock-(q.lastClock||0))/1000)*slow;q.lastClock=clock;
  while(acc>=dt){
   q.age+=dt;
   if(!arrival){
    q.vx*=Math.exp(-.95*dt);q.vy+=dir*H*2.45*dt;q.vy*=Math.exp(-.28*dt);q.x+=q.vx*dt;q.y+=q.vy*dt;
    const wallL=W*.09,wallR=W*.91;if(q.x<wallL){q.x=wallL;q.vx=Math.abs(q.vx)*.52}if(q.x>wallR){q.x=wallR;q.vx=-Math.abs(q.vx)*.52}
    q.yaw+=q.wy*dt;q.spin+=q.wz*dt;q.pitch+=q.wx*dt;q.wy*=Math.exp(-.32*dt);q.wz*=Math.exp(-.38*dt);q.wx*=Math.exp(-.65*dt);
    const targetY=span+(end?.y??H*.65);if(dir*(q.y-(dir*span+(end?.y??H*.65)))>=0||p>.86){arrival={x:q.x,y:q.y,yaw:q.yaw,spin:q.spin,pitch:q.pitch,at:clock};}
   }
   const desired=clamp(dir*(q.y-H*.48)+dir*q.vy*.14,0,span),desiredX=(q.x-W*.52)*.78;
   q.cvy+=(desired-q.cam)*34*dt-q.cvy*10*dt;q.cam=clamp(q.cam+q.cvy*dt,0,span);
   q.cvx+=(desiredX-q.cx)*21*dt-q.cvx*8*dt;q.cx+=q.cvx*dt;
   acc-=dt;
  }
  const land=arrival?smooth(clamp((clock-arrival.at)/Math.max(240,6800-arrival.at))):0;
  const zoom=1-.12*Math.sin(Math.PI*clamp(p/.9))*(1-land);
  const r=mix(Math.max(8,origin.r)*(1-.26*Math.sin(Math.PI*p)),Math.max(8,end?.r??origin.r),land);
  const worldX=mix(q.x,end?.x??W*.5,land),worldY=mix(q.y,dir*span+(end?.y??H*.65),land);
  // Keep the full projected coin in frame by constraining the CAMERA, never teleporting the coin.
  // Predictive damping handles ordinary pursuit; these soft framing bounds catch high-speed lag.
  const margin=Math.min(Math.min(W,H)*.43,Math.max(18,r*1.38+12));
  const naturalY=dir*mix(q.cam,span,land),naturalX=mix(q.cx,0,land);
  const safe=(v,lo,hi,soft)=>{const target=clamp(v,lo,hi);if(target!==v)return target;const width=Math.min(soft,(hi-lo)*.4);if(width<=0)return v;const l=v-lo,h=hi-v;if(l<width)return v+(width-l)*(width-l)/(2*width);if(h<width)return v-(width-h)*(width-h)/(2*width);return v};
  const cameraY=safe(naturalY,worldY-(H-margin),worldY-margin,H*.09);
  const cx=safe(naturalX,worldX-(W-margin),worldX-margin,W*.07),cam=dir*cameraY;
  if(!switched&&cam<H*.78&&now-live>50){sourceScene.refresh();live=now}
  if(!switched&&(cam>=H*.78||p>.63)){switched=true;a[to].classList.add('nh-portal-ready','visible');scrollInstant(destination(a[to]));api()?.portalScene?.(groups[to]??11,Number(document.getElementById('qty')?.value||0));api()?.pause(false);targetScene=captureScene(incoming,true);targetScene.bg.style.display='block';aperture.style.background='transparent';incoming.append(cloneSlide(a[to],a[to].getBoundingClientRect().top));const h=cloneHeader();if(h)incoming.append(h)}
  if(switched&&now-live>50){targetScene?.refresh();live=now}
  backstage(cam,cx,q.cvy);window.NHLabSound?.velocity(Math.abs(q.cvy)/H);
  outgoing.style.transform='translate3d('+(-cx)+'px,'+(-dir*cam)+'px,0) scale('+zoom+')';incoming.style.transform='translate3d('+(-cx)+'px,'+(dir*(span-cam))+'px,0)';
  const x=worldX-cx,y=worldY-cameraY;
  const angle=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*land;
  const pose={x,y,r,yaw:angle(q.yaw,end?.yaw||0),spin:angle(q.spin,end?.spin||0),reveal:0,z:1,warp:0};
  paintReflectionCoin(pose);coinSurface().style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) perspective(850px) rotateX('+(Math.sin(q.pitch)*.65*(1-land))+'rad) scale('+(r*2.72/384)+')';coinSurface().style.opacity=String(1-smooth((p-.985)/.015));
  if(p>=1){shaft.style.opacity='0';handoff();return}raf=requestAnimationFrame(frame)
 }catch(e){fail(e)}}
 raf=requestAnimationFrame(frame);return true
}

function step(dir){return go(current()+Math.sign(dir))}

prev.onclick=()=>step(-1);next.onclick=()=>step(1);
function interactive(e){return !!e.target?.closest?.('input,textarea,select,dialog,#petChat,#nhCyber,#finaleOverlay,#nhSlidePreview')}
function wheelLimit(y,delta,top,bottom,vh,header,maxDoc){const lo=clamp(top-header,0,maxDoc),hi=clamp(Math.max(lo,bottom-vh),lo,maxDoc);return clamp(y+delta,lo,hi)}
addEventListener('wheel',e=>{if(!allowed()||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;if(busy){e.preventDefault();return}if(interactive(e))return;
 const a=list(),first=a[0],j=current(),el=a[j];if(!first||!el)return;const header=headerH(),fr=first.getBoundingClientRect(),dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1),maxDoc=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 // Local scroll areas (tables, chat etc.) may scroll without moving the presentation.
 for(let n=e.target;n&&n!==el&&n!==document.body;n=n.parentElement){if(!(n instanceof Element))break;const css=getComputedStyle(n);if(/auto|scroll/.test(css.overflowY)&&n.scrollHeight>n.clientHeight+2){const can=dy>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>1;if(can)return}}
 if(fr.top>header+3&&j===0){if(dy>0&&scrollY+dy>destination(first)){e.preventDefault();scrollInstant(destination(first))}return}
 const r=el.getBoundingClientRect();if(r.bottom<header)return;e.preventDefault();scrollInstant(wheelLimit(scrollY,dy,scrollY+r.top,scrollY+r.bottom,innerHeight,header,maxDoc));
},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape'&&busy){e.preventDefault();finish();return}if(!allowed()||interactive(e)||e.altKey||e.metaKey||e.ctrlKey)return;let dir=['PageDown','ArrowDown','ArrowRight'].includes(e.key)?1:['PageUp','ArrowUp','ArrowLeft'].includes(e.key)?-1:0;if(e.key===' '&&!e.target?.closest?.('button,a'))dir=e.shiftKey?-1:1;if(!dir)return;if(busy||performance.now()<cool){e.preventDefault();return}if(e.key==='ArrowRight'||e.key==='ArrowLeft'||eligible(dir)){e.preventDefault();step(dir)}});
addEventListener('touchstart',e=>{if(!allowed()||interactive(e)||e.touches.length!==1){touch=null;return}const t=e.touches[0];touch={x:t.clientX,y:t.clientY,down:eligible(1),up:eligible(-1)}},{passive:true});
addEventListener('touchmove',e=>{if(!touch||!allowed()||e.touches.length!==1)return;if(busy){e.preventDefault();return}const t=e.touches[0],dy=touch.y-t.clientY;if(Math.abs(dy)>32&&Math.abs(dy)>Math.abs(t.clientX-touch.x)*1.4&&((dy>0&&touch.down)||(dy<0&&touch.up))){e.preventDefault();touch=null;step(Math.sign(dy))}},{passive:false});
addEventListener('touchend',()=>{touch=null},{passive:true});addEventListener('touchcancel',()=>{touch=null},{passive:true});
addEventListener('scroll',()=>{if(!scrollHold){scrollHold=requestAnimationFrame(()=>{scrollHold=0;syncNav()})}},{passive:true});addEventListener('resize',()=>{if(busy)finish();syncNav()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&busy)finish()});
window.NHLetterTravel={go,step,current,mode(v){if(!modes[v])return false;chooser.value=v;chooser.onchange();return true},get modeName(){return portalMode},get busy(){return busy}};syncNav();
})();