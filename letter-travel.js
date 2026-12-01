(()=>{
'use strict';
const list=()=>[...document.querySelectorAll('#allSlides .scroll-slide')],reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const overlay=document.createElement('div');overlay.id='nhLetterTravel';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');overlay.innerHTML='<div class="letterVeil"></div><div class="letterHeading"></div><canvas></canvas>';document.body.append(overlay);
const veil=overlay.firstElementChild,heading=overlay.children[1],canvas=overlay.lastElementChild,ctx=canvas.getContext('2d');
const nav=document.createElement('div');nav.id='nhSlideNav';nav.hidden=true;nav.setAttribute('aria-label','Navegar entre slides');nav.innerHTML='<button type="button" aria-label="Slide anterior">‹</button><span></span><button type="button" aria-label="Próximo slide">›</button>';document.body.append(nav);
const prev=nav.firstElementChild,next=nav.lastElementChild,counter=nav.children[1];let busy=false,raf=0,cool=0,touch=null,lastGesture=0,scrollHold=0;
const palettes=[['#ffb4e7','#bf8aff'],['#b7dcff','#bda3ff'],['#f3a9dc','#c39dff'],['#57dfff','#b580ff'],['#ffd577','#d78c54'],['#ffe1a8','#a572e9'],['#ffd080','#ff9cc3'],['#b8a4ff','#ffd075'],['#eec277','#91e9ff'],['#ff87c7','#c1a3ff'],['#a5f6de','#b4a0ff'],['#ffadcf','#e4d3ff']];
function headerH(){return document.querySelector('body>header')?.getBoundingClientRect().height||0}
function current(){const a=list(),y=headerH()+(innerHeight-headerH())*.48;let best=-1,dist=Infinity;for(let j=0;j<a.length;j++){const r=a[j].getBoundingClientRect();if(r.top<=y&&r.bottom>y)return j;const d=Math.min(Math.abs(r.top-y),Math.abs(r.bottom-y));if(d<dist){dist=d;best=j}}return best}
function allowed(){return !document.hidden&&!document.querySelector('dialog[open]')&&!['finale-playing','nh-cinema-zoom','nh-cyber-active','nh-cyber-transition'].some(c=>document.body.classList.contains(c))}
function syncNav(){let a=list(),j=current(),first=a[0]?.getBoundingClientRect(),last=a[a.length-1]?.getBoundingClientRect();nav.hidden=!a.length||!first||first.top>innerHeight*.8||last.bottom<headerH();prev.disabled=busy||j<=0;next.disabled=busy||j>=a.length-1;counter.textContent=(j+1)+' / '+a.length}
function scrollInstant(y){scrollTo({top:Math.max(0,y),behavior:'instant'})}
function destination(el){return scrollY+el.getBoundingClientRect().top-headerH()}
function eligible(dir){const a=list(),j=current();if(j<0||!a[j+dir])return false;const r=a[j].getBoundingClientRect();if(r.top>innerHeight*.70||r.bottom<headerH()+25)return false;return dir>0?r.bottom<=innerHeight+headerH()+65:r.top>=headerH()-65}
function textTarget(el){
 const node=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!node)return null;const s=node.textContent,range=document.createRange(),good=/[oOaAdDpPrRbBqQgG0eéê]/u;let chars=[];
 for(let j=0;j<s.length;j++){if(!good.test(s[j]))continue;range.setStart(node,j);range.setEnd(node,j+1);const r=range.getBoundingClientRect();if(r.width>5&&r.height>5)chars.push({j,r,ch:s[j]})}
 if(!chars.length){const j=s.search(/\S/);if(j<0)return null;range.setStart(node,j);range.setEnd(node,j+1);chars.push({j,r:range.getBoundingClientRect(),ch:s[j]})}
 chars.sort((a,b)=>Math.abs(a.r.left-innerWidth*.37)-Math.abs(b.r.left-innerWidth*.37));return chars[0]
}
function setupTitle(el){
 const r=el.getBoundingClientRect(),css=getComputedStyle(el),g=textTarget(el);if(!g)return null;
 const W=innerWidth,H=innerHeight,px=g.r.left+g.r.width*.51,py=g.r.top+g.r.height*.50;
 heading.textContent=el.textContent;Object.assign(heading.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',fontFamily:css.fontFamily,fontSize:css.fontSize,fontWeight:css.fontWeight,fontStyle:css.fontStyle,lineHeight:css.lineHeight,letterSpacing:css.letterSpacing,textAlign:css.textAlign,color:css.color,transformOrigin:(px-r.left)+'px '+(py-r.top)+'px',transform:'translate(0px,0px) scale(1)',opacity:'0',textShadow:'0 0 0 transparent'});
 return {px,py,cx:W*.5,cy:H*.5,scale:Math.min(92,Math.max(W,H)/Math.max(4,Math.min(g.r.width,g.r.height)) * 2.8),W,H}
}
function tunnel(p,colors,dir){
 if(!ctx)return;const W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,1.35),w=Math.round(W*dpr),h=Math.round(H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 const cx=W*.5,cy=H*.5,R=Math.hypot(W,H),grad=ctx.createRadialGradient(cx,cy,0,cx,cy,R*.7);grad.addColorStop(0,'#e6d8ff');grad.addColorStop(.045,'#6c4c9e');grad.addColorStop(.17,'#211234');grad.addColorStop(.64,'#0c0818');grad.addColorStop(1,'#10091b');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(cx,cy);ctx.globalCompositeOperation='lighter';const clock=p*5.8,rotation=dir*.18*Math.sin(p*Math.PI);
 for(let j=0;j<13;j++){const z=((j/13+clock*.24)%1+1)%1,rad=R*.032*Math.exp(z*3.25),a=rotation+z*.09;ctx.beginPath();for(let k=0;k<=6;k++){const ang=k*Math.PI/3+a,xx=Math.cos(ang)*rad,yy=Math.sin(ang)*rad*.69;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.strokeStyle=colors[j%2];ctx.globalAlpha=.11+.36*Math.sin(z*Math.PI);ctx.lineWidth=1+z*3;ctx.stroke()}
 for(let j=0;j<100;j++){const a=j*2.399963+rotation,z=((j*.137+clock*.35)%1+1)%1,rad=R*.025*Math.exp(z*3.65),length=rad*(.07+.24*Math.sin(p*Math.PI));ctx.beginPath();ctx.moveTo(Math.cos(a)*rad,Math.sin(a)*rad*.78);ctx.lineTo(Math.cos(a)*(rad+length),Math.sin(a)*(rad+length)*.78);ctx.strokeStyle=colors[j%2];ctx.lineWidth=j%9===0?2:1;ctx.globalAlpha=.12+.38*z;ctx.stroke()}
 ctx.restore();ctx.globalAlpha=1;
}
function finish(){cancelAnimationFrame(raf);busy=false;overlay.hidden=true;heading.textContent='';canvas.style.opacity='0';veil.style.opacity='0';document.body.classList.remove('nh-letter-travel');document.documentElement.classList.remove('nh-letter-lock');cool=performance.now()+450;syncNav()}
function go(j){
 const a=list(),from=current(),to=clamp(Math.round(Number(j)),0,a.length-1);if(busy||!allowed()||from<0||from===to||!a[to])return false;
 if(reduce.matches||!ctx){scrollInstant(destination(a[to]));syncNav();return true}
 const title=a[from].querySelector('h2');if(!title){scrollInstant(destination(a[to]));return true}
 busy=true;document.body.classList.add('nh-letter-travel');document.documentElement.classList.add('nh-letter-lock');syncNav();const origin=scrollY,rect=title.getBoundingClientRect(),center=headerH()+(innerHeight-headerH())*.36,align=Math.max(0,origin+rect.top+rect.height*.5-center);const pre=Math.abs(align-origin)>30?300:0,begin=performance.now(),duration=1900,dir=Math.sign(to-from),colors=palettes[to%palettes.length];let geo=null,switched=false;overlay.hidden=false;heading.style.opacity='0';veil.style.opacity='0';canvas.style.opacity='0';
 function frame(now){if(!busy)return;if(!allowed()){finish();return}
 const elapsed=now-begin;if(elapsed<pre){scrollInstant(mix(origin,align,ease(elapsed/pre)));raf=requestAnimationFrame(frame);return}
 if(!geo){scrollInstant(align);geo=setupTitle(title);if(!geo){scrollInstant(destination(a[to]));finish();return}}
 const p=clamp((elapsed-pre)/duration);
 if(p<.47){const u=ease(p/.47),scale=Math.exp(Math.log(geo.scale)*u),dx=(geo.cx-geo.px)*u,dy=(geo.cy-geo.py)*u;heading.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';heading.style.opacity=String(ease(p/.08)*(1-ease((p-.36)/.11)));heading.style.textShadow='0 0 '+(u*4)+'px '+colors[0];veil.style.opacity=String(ease(p/.22))}
 else{heading.style.opacity='0';veil.style.opacity='1'}
 if(p>.27){const u=clamp((p-.27)/.73);tunnel(u,colors,dir);canvas.style.opacity=String(ease((p-.27)/.18)*(1-ease((p-.74)/.26)))}
 if(!switched&&p>=.52){switched=true;scrollInstant(destination(a[to]));try{const api=document.getElementById('nh-cinema-frame')?.contentWindow?.nhCinema;api?.setScene([0,0,0,1,2,2,2,3,3,4,4,4][to]??4,Number(document.getElementById('qty')?.value||0))}catch{}}
 if(p>.72){veil.style.opacity=String(1-ease((p-.72)/.28))}
 if(p>=1){finish();return}raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);return true
}
function step(dir){return go(current()+Math.sign(dir))}
prev.onclick=()=>step(-1);next.onclick=()=>step(1);
function interactive(e){return !!e.target?.closest?.('input,textarea,select,dialog,#petChat,#nhCyber,#finaleOverlay')}
addEventListener('wheel',e=>{if(!allowed()||interactive(e)||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;if(busy||performance.now()<cool){e.preventDefault();return}const dir=Math.sign(e.deltaY);if(dir&&Math.abs(e.deltaY)>2&&eligible(dir)){e.preventDefault();step(dir)}},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape'&&busy){e.preventDefault();finish();return}if(!allowed()||interactive(e)||e.altKey||e.metaKey||e.ctrlKey)return;let dir=['PageDown','ArrowDown','ArrowRight'].includes(e.key)?1:['PageUp','ArrowUp','ArrowLeft'].includes(e.key)?-1:0;if(e.key===' '&&!e.target?.closest?.('button,a'))dir=e.shiftKey?-1:1;if(!dir)return;if(busy||performance.now()<cool){e.preventDefault();return}if(e.key==='ArrowRight'||e.key==='ArrowLeft'||eligible(dir)){e.preventDefault();step(dir)}});
addEventListener('touchstart',e=>{if(!allowed()||interactive(e)||e.touches.length!==1){touch=null;return}const t=e.touches[0];touch={x:t.clientX,y:t.clientY,down:eligible(1),up:eligible(-1)}},{passive:true});
addEventListener('touchmove',e=>{if(!touch||!allowed()||e.touches.length!==1)return;if(busy){e.preventDefault();return}const t=e.touches[0],dy=touch.y-t.clientY;if(Math.abs(dy)>32&&Math.abs(dy)>Math.abs(t.clientX-touch.x)*1.4&&((dy>0&&touch.down)||(dy<0&&touch.up))){e.preventDefault();touch=null;step(Math.sign(dy))}},{passive:false});
addEventListener('touchend',()=>{touch=null},{passive:true});addEventListener('touchcancel',()=>{touch=null},{passive:true});
addEventListener('scroll',()=>{if(!scrollHold){scrollHold=requestAnimationFrame(()=>{scrollHold=0;syncNav()})}},{passive:true});addEventListener('resize',()=>{if(busy)finish();syncNav()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&busy)finish()});
window.NHLetterTravel={go,step,current,get busy(){return busy}};syncNav();
})();