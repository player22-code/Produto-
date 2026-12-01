(()=>{
'use strict';
const list=()=>[...document.querySelectorAll('#allSlides .scroll-slide')],reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const overlay=document.createElement('div');overlay.id='nhLetterTravel';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');overlay.innerHTML='<div class="letterMotion"><div class="letterWorld letterOutgoing"></div><div class="letterAperture"><div class="letterWorld letterIncoming"></div></div></div>';document.body.append(overlay);
const motion=overlay.firstElementChild,outgoing=motion.firstElementChild,aperture=motion.lastElementChild,incoming=aperture.firstElementChild;let destCanvas=null,destPhone=null,destLabel=null,sceneTick=0,activeDestination=null;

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
const prev=nav.firstElementChild,next=nav.lastElementChild,counter=nav.children[1];let busy=false,raf=0,cool=0,touch=null,lastGesture=0,scrollHold=0,portalMode='auto';
const modeNames={auto:'Automática',ring:'Aliança',lens:'Lente',photo:'Fotografia',letter:'Letra 3D'};
const chooser=document.createElement('select');chooser.className='nhPortalSelect';chooser.setAttribute('aria-label','Escolher transição cinematográfica');for(const [k,n] of Object.entries(modeNames))chooser.add(new Option(n,k));try{const saved=localStorage.getItem('nh-portal-mode');if(modeNames[saved])portalMode=saved}catch{}chooser.value=portalMode;chooser.onchange=()=>{portalMode=chooser.value;try{localStorage.setItem('nh-portal-mode',portalMode)}catch{}warm(portalMode)};nav.append(chooser);
function stageApi(){try{return document.getElementById('nh-cinema-frame')?.contentWindow?.NHRealStage}catch{return null}}
const assetFor={ring:'ring',lens:'camera',photo:'photos'};
function warm(mode){const n=assetFor[mode];if(n)stageApi()?.preloadPortal?.(n)}
function transitionMode(from,to){if(portalMode!=='auto')return portalMode;if(from===0)return to===1?'photo':'lens';if(to===0)return 'lens';if(from===1||from===2)return 'ring';return 'letter'}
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
 const sampled=orig.map((a,j)=>{const css=getComputedStyle(a),keys=j===0?props:['display','color','font-size','font-weight','font-family','line-height','background-color','border-radius','text-align','opacity','visibility'];return keys.map(k=>[k,css.getPropertyValue(k)])});
 for(let j=0;j<orig.length;j++){const a=orig[j],b=dups[j];for(const [k,v] of sampled[j]){if(v)b.style.setProperty(k,v,'important')}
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
 if(can&&fr){const r=can.getBoundingClientRect();snapshot=document.createElement('canvas');snapshot.className='letterScene';const cap=Math.min(1,650/Math.max(can.width,can.height));snapshot.width=Math.max(1,Math.round(can.width*cap));snapshot.height=Math.max(1,Math.round(can.height*cap));Object.assign(snapshot.style,{left:fr.left+r.left+'px',top:fr.top+r.top+'px',width:r.width+'px',height:r.height+'px'});try{snapshot.getContext('2d').drawImage(can,0,0,snapshot.width,snapshot.height)}catch{}world.append(snapshot)}
 const extras=document.createElement('div');extras.className='letterSceneExtras';world.append(extras);
 let extrasKey='';function syncExtras(){const key=['phoneFace','nhBalanceLabel'].map(id=>{const a=d?.getElementById(id);return a?String(a.classList.contains('live'))+String(a.classList.contains('shown')):''}).join('|');if(key===extrasKey)return;extrasKey=key;extras.replaceChildren();for(const id of ['phoneFace','nhBalanceLabel']){const a=d?.getElementById(id);if(!a||getComputedStyle(a).visibility==='hidden'||Number(getComputedStyle(a).opacity)<.1||(!a.classList.contains('live')&&!a.classList.contains('shown')))continue;const c=copyTree(a),css=getComputedStyle(a);important(c,{position:'absolute',left:css.left,top:css.top,right:css.right,bottom:css.bottom,'z-index':'1','pointer-events':'none'});extras.append(c)}}
 syncExtras();return {snapshot,bg,extras,refresh(){const source=sourceCanvas();if(snapshot&&source){try{const c=snapshot.getContext('2d');c.clearRect(0,0,snapshot.width,snapshot.height);c.drawImage(source,0,0,snapshot.width,snapshot.height)}catch{}}syncExtras()}}
}
let watchdog=0;
function finish(){clearTimeout(watchdog);watchdog=0;cancelAnimationFrame(raf);window.NHPortal3D?.clear();aperture.style.zIndex='';window.NHCoinJourney?.end(activeDestination?list().indexOf(activeDestination):undefined);clearOpticalBlur();busy=false;overlay.hidden=true;try{document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema?.pause(false)}catch{}outgoing.replaceChildren();incoming.replaceChildren();aperture.style.clipPath='';aperture.style.opacity='1';aperture.style.background='';motion.style.background='';outgoing.style.transform='';outgoing.style.opacity='1';incoming.style.transform='';activeDestination=null;document.body.classList.remove('nh-letter-travel');document.documentElement.classList.remove('nh-letter-lock');cool=performance.now()+450;syncNav()}
function go(j){
 const a=list(),from=current(),to=clamp(Math.round(Number(j)),0,a.length-1);if(busy||!allowed()||from<0||from===to||!a[to])return false;
 if(reduce.matches){scrollInstant(destination(a[to]));syncNav();return true}
 const title=a[from].querySelector('h2');if(!title){scrollInstant(destination(a[to]));return true}
 busy=true;watchdog=setTimeout(()=>{if(busy){try{if(activeDestination)scrollInstant(destination(activeDestination))}finally{finish()}}},5000);document.body.classList.add('nh-letter-travel');document.documentElement.classList.add('nh-letter-lock');syncNav();
 const origin=scrollY,rect=title.getBoundingClientRect(),center=headerH()+(innerHeight-headerH())*.35,align=Math.max(0,origin+rect.top+rect.height*.5-center),pre=Math.abs(align-origin)>25?280:0,begin=performance.now(),W=innerWidth,H=innerHeight;let mode=transitionMode(from,to),duration=mode==='letter'?1600:1950,geo=null,ready=false,scene=null,sceneLast=0,animationStart=0,depth3D=false,object3D=false,frozen=false,freezeAfter=0;activeDestination=a[to];
 function prepare(){
   scrollInstant(align);const api=stageApi(),asset=assetFor[mode]?api?.portalAsset?.(assetFor[mode]):null;object3D=!!(asset&&window.NHPortal3D?.startModel(mode,asset,motion,W,H));if(!object3D)mode='letter';geo=object3D?null:textTarget(title);if(!geo&&!object3D){scrollInstant(destination(a[to]));finish();return false}if(!geo)geo={px:W*.65,py:H*.45,left:W*.60,right:W*.70,top:H*.40,bottom:H*.50,points:[]};if(!object3D)depth3D=!!window.NHPortal3D?.startLetter(geo,motion,W,H);if(depth3D||object3D)aperture.style.zIndex='3';
   outgoing.replaceChildren();incoming.replaceChildren();outgoing.style.width=W+'px';outgoing.style.height=H+'px';outgoing.style.transformOrigin=geo.px+'px '+geo.py+'px';outgoing.style.transform='none';outgoing.style.opacity='1';
   captureScene(outgoing);outgoing.append(cloneSlide(a[from],a[from].getBoundingClientRect().top));const head=cloneHeader();if(head)outgoing.append(head);
   const destHeight=Math.max(H,headerH()+a[to].getBoundingClientRect().height);geo.destHeight=destHeight;
   incoming.style.width=W+'px';incoming.style.height=destHeight+'px';incoming.style.transformOrigin='0 0';const destHead=cloneHeader(),dest=cloneSlide(a[to],headerH());
   // Freeze outgoing scene first, then move the actual presentation to the target.
   overlay.hidden=false;aperture.style.opacity='1';
   scrollInstant(destination(a[to]));
   try{const api=document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema;api?.portalScene?.([5,6,0,1,2,7,8,4,3,9,10,11][to]??11,Number(document.getElementById('qty')?.value||0))}catch{}
   scene=captureScene(incoming,true);incoming.append(dest);if(destHead)incoming.append(destHead);
   window.NHCoinJourney?.begin(from,to);const hw=Math.max(3,geo.right-geo.left),hh=Math.max(3,geo.bottom-geo.top);geo.maxScale=Math.min(9,Math.max(W/hw,H/hh)*2.8);ready=true;return true
 }
 function frame(now){try{advance(now)}catch(e){console.warn('Transição recuperada',e);try{if(activeDestination)scrollInstant(destination(activeDestination))}finally{finish()}}}
 function advance(now){if(!busy)return;if(!allowed()){finish();return}const elapsed=now-begin;
   if(elapsed<pre){scrollInstant(mix(origin,align,ease(elapsed/pre)));raf=requestAnimationFrame(frame);return}
   if(!ready){if(!prepare())return;animationStart=performance.now();freezeAfter=animationStart+120;raf=requestAnimationFrame(frame);return}
   if(!frozen&&now>=freezeAfter){try{scene?.refresh();document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema?.pause(true)}catch{}frozen=true}
   const p=clamp((now-animationStart)/duration);
   if(object3D){const q=window.NHPortal3D?.drawModel(p);if(q){outgoing.style.transform='none';outgoing.style.opacity=String(1-ease(p/.30));const complete=ease((p-.82)/.145),pw=q.w,ph=q.h;aperture.style.opacity=String(ease(p/.17));aperture.style.clipPath=q.done?'none':'polygon('+q.points.map(([x,y])=>x.toFixed(2)+'px '+y.toFixed(2)+'px').join(',')+')';const mini=Math.max(.025,Math.min(1,pw/W,ph/geo.destHeight)),z=mix(mini,1,complete),tx=mix(q.cx-W*z*.5,0,complete),ty=mix(q.cy-geo.destHeight*z*.5,0,complete);incoming.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+z+')';window.NHCoinJourney?.travel(p,q.cx,q.cy,Math.min(pw,ph));if(p>=1){finish();return}raf=requestAnimationFrame(frame);return}finish();return;}
   const u=ease(clamp(p/.90)),scale=Math.exp(Math.log(geo.maxScale)*u),travel=ease(clamp(p/.62)),cx=mix(geo.px,W*.5,travel),cy=mix(geo.py,H*.5,travel),dx=cx-geo.px,dy=cy-geo.py;
   outgoing.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
   const solid=depth3D?window.NHPortal3D?.drawLetter(p,cx,cy,scale):null;const points=solid?.points||geo.points.map(([x,y])=>[(cx+(x-geo.px)*scale),(cy+(y-geo.py)*scale)]);
   aperture.style.clipPath=(p>.82||solid?.done)?'none':'polygon('+points.map(([x,y])=>x.toFixed(2)+'px '+y.toFixed(2)+'px').join(',')+')';
   const pw=solid?.w||(geo.right-geo.left)*scale,ph=solid?.h||(geo.bottom-geo.top)*scale;window.NHCoinJourney?.travel(p,cx,cy,Math.min(pw,ph));
   // The whole next slide is visible as a miniature within the actual letter counter.
   // As we pass through the aperture, it grows into the real viewport, not a tunnel.
   const mini=Math.min(1,pw/W*.93,ph/geo.destHeight*.93),settle=ease(clamp((p-.58)/.24)),z=mix(mini,1,settle),tx=mix(cx-W*z*.5,0,settle),ty=mix(cy-geo.destHeight*z*.5,0,settle);
   incoming.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+z+')';
   
   if(p>.86){const fade=ease((p-.86)/.14);outgoing.style.opacity=String(1-fade);aperture.style.opacity='1'}
   if(p>=1){finish();return}raf=requestAnimationFrame(frame)
 }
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
window.NHLetterTravel={go,step,current,mode(value){if(!modeNames[value])return false;chooser.value=value;chooser.onchange();return true},get modeName(){return portalMode},get busy(){return busy}};syncNav();
})();