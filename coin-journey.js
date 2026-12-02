(()=>{'use strict';

const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),L=(a,b,p)=>a+(b-a)*p,E=x=>{x=C(x);return x*x*(3-2*x)},T=(a,b,x)=>E((x-a)/(b-a)),TAU=Math.PI*2;
const scenes=[
 ['O valor começa como uma possibilidade.','Uma ideia: reunir memórias que hoje estão dispersas.'],
 ['Uma solução, uma identidade.','O coração representa o valor de preservar lembranças juntos.'],
 ['O valor ganha significado.','Nossa História: um espaço pensado para casais.'],
 ['A ideia se torna um produto.','A moeda entra no protótipo: o site que será apresentado.'],
 ['R$ 75 de custos fixos por mês','Infraestrutura, divulgação e manutenção precisam ser cobertas pelo conjunto das vendas.'],
 ['R$ 2,40 de custo por venda','No Amor Essencial, R$ 8,90 de receita menos R$ 2,40 deixam R$ 6,50 de margem.'],
 ['Quatro planos, um só produto','Gratuito · R$ 8,90 · R$ 19,90 · R$ 19,90/mês. Réplicas simbólicas, não receitas somadas.'],
 ['A margem se transforma em resultado.','L(x) = 6,50x − 75. A primeira quantidade lucrativa é 12 vendas.'],
 ['Receita − custos = resultado',''],
 ['A divulgação amplia o alcance.','As réplicas representam pessoas alcançadas, não dinheiro criado.'],
 ['Uma ideia precisa ser testada.','Quantas vendas são necessárias para superar os custos fixos?'],
 ['Uma conquista construída em etapas.','O resultado depende da demanda e da confirmação dos custos estimados.']
];
function cash(q){return 'R$ '+(Math.round(q*100)/100).toFixed(2).replace('.',',')}
function home(b){return{x:b.x+b.w*.77,y:b.y+b.h*.72,r:C(Math.min(b.w,b.h)*.105,22,58)}}
function spot(b,x,y){return{x:b.x+b.w*x,y:b.y+b.h*y}}
function blend(a,b,p){return{x:L(a.x,b.x,p),y:L(a.y,b.y,p)}}
function piece(x,y,r,kind,alpha=1,yaw=0,spin=0){return{x,y,r,kind,alpha:C(alpha),yaw,spin}}
function sample(slide,age,b,qty=100,answer=0,locked=false,anchors=null,balanceAnchor=null){
 const t=locked?8:Math.max(0,age),h=home(b),r=h.r,center=spot(b,.50,.50),p={x:h.x,y:h.y,r,yaw:Math.sin(t*.8)*.42,spin:Math.sin(t*.55)*.13,alpha:1,form:1,engrave:1,wear:0,glow:.25},extras=[],links=[];let label=scenes[slide]?.[0]||'',detail=scenes[slide]?.[1]||'';
 const move=(a,z,u)=>{const q=blend(a,z,u);p.x=q.x;p.y=q.y};
 if(slide===0){p.form=T(.10,2.9,t);p.engrave=0;p.yaw= .7*(1-p.form)+p.yaw;for(let j=0;j<12;j++){const a=j*TAU/12+t*.5,rad=r*(1.1+1.4*(1-p.form));extras.push(piece(p.x+Math.cos(a)*rad,p.y+Math.sin(a)*rad,r*.055,'fragment',1-p.form,a,t))}}
 if(slide===1){p.engrave=T(.35,2.4,t);p.glow=.2+.75*Math.sin(Math.PI*p.engrave);p.yaw=.48*Math.sin(t*.85)}
 if(slide===2){p.glow=.5+.18*Math.sin(t*2);p.yaw=.32*Math.sin(t*.7)}
 if(slide===3){const q=spot(b,.50,.46),u=T(.35,2.1,t),back=T(2.8,4.5,t);move(h,q,u*(1-back));p.r=r*(1-.83*u*(1-back));p.alpha=1-.82*u*(1-back);p.yaw=2.3*u*(1-back)+.25*Math.sin(t);p.glow=.4}
 if(slide===4||slide===5){const n=slide===4?9:8,progress=T(.8,3.4,t),dest=spot(b,.29,.45);p.wear=slide===4?.12*progress:.27*progress;p.glow=.30;for(let j=0;j<n;j++){const a=C((t-.70-j*.16)/1.65),v=E(a),angle=j*2.399;const start={x:h.x+Math.cos(angle)*r*.92,y:h.y+Math.sin(angle)*r*.92},end={x:dest.x+Math.cos(angle)*r*.52,y:dest.y+Math.sin(angle)*r*.65};const q=blend(start,end,v);extras.push(piece(q.x,q.y-Math.sin(v*Math.PI)*r*.7,r*(slide===4?.045:.095),slide===4?'dust':'fragment',Math.sin(Math.PI*a),angle,a*6))}}
 if(slide===6){const hub=spot(b,.50,.72),approach=T(0,1.0,t),leave=T(7.35,8.5,t);move(h,hub,approach*(1-leave));const targets=anchors?.length===4?anchors:[spot(b,.28,.35),spot(b,.72,.35),spot(b,.28,.64),spot(b,.72,.64)],shares=[];
 for(let j=0;j<4;j++){const out=T(1.10+j*.18,2.50+j*.18,t),back=T(5.0+j*.16,6.45+j*.16,t),a=out*(1-back),end={x:targets[j].x,y:targets[j].y-r*.65},q=blend(hub,end,a),arc=Math.sin(Math.PI*a)*r*(j%2?.84:1.24),land=Math.max(0,t-(2.50+j*.18)),bounce=(land<1?Math.abs(Math.sin(land*12))*Math.exp(-land*5)*r*.35:0)*a,share=.25*a;shares.push(share);
 if(a>.002){extras.push(piece(q.x,q.y-arc-bounce,r*Math.sqrt(share),'coin',Math.min(1,a*5),Math.sin(Math.PI*a)*2.6+(j%2?1:-1)*.15*Math.sin(t*2),.18*Math.sin(a*Math.PI*2+j)));if(out>.98&&back<.03)links.push({x:q.x,y:q.y,text:['Grátis','R$ 8,90','R$ 19,90','R$ 19,90/mês'][j],alpha:Math.min(1,(1-back)*5)})}}
 p.r=r*Math.sqrt(Math.max(.0001,1-shares.reduce((sum,x)=>sum+x,0)));p.alpha=Math.min(1,p.r/r*4);p.glow=.3+.5*Math.exp(-Math.pow((t-6.8)*3,2));p.yaw=Math.sin(t*.9)*.6}
 if(slide===7){const a=T(.5,4.0,t),back=T(4.6,6.2,t),start=spot(b,.14,.78),end=spot(b,.85,.23),q=blend(start,end,a);move(q,h,back);p.glow=.35+.55*a*(1-back);for(let j=1;j<=5;j++){const u=C(a-j*.075);if(a>j*.075&&back<.95){const v=blend(start,end,u);extras.push(piece(v.x,v.y,r*.06,'dust',.65*(1-back)*(1-j*.11)))}}}
 if(slide===8){const revenue=8.9*qty,cost=75+2.4*qty,profit=revenue-cost;label=(profit>=0?'Lucro: ':'Prejuízo: ')+cash(Math.abs(profit));detail='Receita '+cash(revenue)+' − custos '+cash(cost)+'. Cada moeda no prato representa até R$ 40.';const a=T(0,1.05,t),anchor=balanceAnchor||spot(b,.50,.21);move(h,anchor,a);p.r=L(r,balanceAnchor?.r||r*.75,a);p.yaw=.30*Math.sin(t*1.25);p.spin=.08*Math.sin(t*1.9);p.glow=.25+(balanceAnchor?.impact||0)*.48;}
 if(slide===9){p.glow=.4;const a=T(.55,2.1,t),back=T(2.6,4.8,t);move(h,spot(b,.56,.46),a*(1-back));for(let j=0;j<6;j++){const v=C((t-.65-j*.25)/2.1),angle=(j-2.5)*.37;extras.push(piece(p.x+Math.cos(angle)*b.w*.34*v,p.y-Math.sin(angle)*b.h*.30*v,r*.19,'echo',Math.sin(v*Math.PI)*.8,angle,t*.3))}}
 if(slide===10){const a=T(.5,3.1,t),back=T(3.8,5.0,t);move(h,spot(b,.52,.48),a*(1-back));p.glow=answer===12?.9:.25;label=answer===12?'12 vendas: resposta correta!':answer?'Confira o ponto de equilíbrio.':label;for(let j=0;j<3;j++){const u=C((t-.6-j*.65)/.8),q=spot(b,.22+j*.22,.35+j*.06);extras.push(piece(q.x,q.y,r*.11,'checkpoint',Math.sin(Math.PI*u),0,t))}}
 if(slide===11){const a=T(.65,3.2,t);move(h,spot(b,.50,.40),a);p.r=r*(1-.56*a);p.glow=.3+.65*a;p.alpha=1-.45*a;p.yaw=.24*Math.sin(t*.7)}
 // An occasional full orbit, starting and ending at the existing idle pose.
 if(!locked&&t>9&&slide!==8){const elapsed=(t-9)%19,duration=8.6;if(elapsed<duration){const u=elapsed/duration,phase=C((elapsed-1.25)/6.1),angle=TAU*E(phase),depth=Math.sin(angle),cx=b.x+b.w*.50,cy=b.y+b.h*.48,rx=Math.min(b.w*.33,b.w*.5-r*1.15),ry=Math.min(b.h*.20,b.h*.5-r*1.15),w=T(0,1.25,elapsed)*(1-T(7.35,8.6,elapsed));const orbitX=cx+Math.cos(angle)*rx,orbitY=cy+Math.sin(angle)*ry;p.x=L(p.x,orbitX,w);p.y=L(p.y,orbitY,w);p.r*=1+.19*depth*w;p.yaw+=Math.sin(angle)*.65*w;p.spin+=Math.sin(angle)*.16*w;p.behind=depth<0&&w>.03;}}
 if(locked){p.yaw=0;p.spin=0;p.glow=.25;extras.length=0;links.length=0}
 p.x=C(p.x,b.x+r*.15,b.x+b.w-r*.15);p.y=C(p.y,b.y+r*.15,b.y+b.h-r*.15);return {main:p,extras,links,label,detail}
}
function portalPose(a,b,p,cx,cy,opening){const e=x=>{x=C(x);return x*x*x*(x*(x*6-15)+10)},u=e(p/.48),v=e((p-.48)/.52),cross={x:cx,y:cy},q=p<.48?blend(a,cross,u):blend(cross,b,v),bend=p<.48?Math.sin(Math.PI*u):Math.sin(Math.PI*v);q.y-=bend*Math.min(72,Math.abs(b.x-a.x)*.13+22);const neck=C(opening*.32,1,Math.min(a.r,b.r)*.38);return{x:q.x,y:q.y,r:p<.48?L(a.r,neck,u):L(neck,b.r,v),yaw:L(a.yaw,b.yaw,e(p))+Math.sin(Math.PI*p)*Math.PI,spin:L(a.spin,b.spin,e(p))+.23*Math.sin(TAU*p),alpha:1,form:L(a.form,b.form,e(p)),engrave:L(a.engrave,b.engrave,e(p)),wear:L(a.wear,b.wear,e(p)),glow:.45+.35*Math.sin(Math.PI*p)}}
function wheelLimit(y,delta,top,bottom,vh,header,maxDoc){const lo=C(top-header,0,maxDoc),hi=C(Math.max(lo,bottom-vh),lo,maxDoc);return C(y+delta,lo,hi)}

const canvas=document.createElement('canvas');canvas.id='nhCoinJourney';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);const ctx=canvas.getContext('2d');
const caption=document.createElement('aside');caption.id='nhCoinCaption';caption.setAttribute('aria-live','off');caption.innerHTML='<div class="coinKicker">A JORNADA DO VALOR</div><strong></strong><small></small><button type="button" aria-label="Repetir animação da moeda">↻</button>';document.body.append(caption);
const label=caption.querySelector('strong'),detail=caption.querySelector('small'),replay=caption.querySelector('button'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let active=-1,started=performance.now(),lastPaint=0,portal=null,pose=null,box=null,dirty=true,frameMs=16,prevNow=0,labelKey='',dpr=1,answer=0;
const list=()=>[...document.querySelectorAll('#allSlides .scroll-slide')];
function bounds(){let r;try{r=document.getElementById('nh-cinema-frame')?.contentDocument?.getElementById('scene')?.getBoundingClientRect()}catch{}if(r&&r.width>0)return{x:r.left,y:r.top,w:r.width,h:r.height};return innerWidth<761?{x:0,y:innerHeight*.08,w:innerWidth,h:innerHeight*.41}:{x:innerWidth*.45,y:innerHeight*.08,w:innerWidth*.53,h:innerHeight*.84}}
function current(){const a=list(),y=innerHeight*.48;return a.findIndex(e=>{const r=e.getBoundingClientRect();return r.top<=y&&r.bottom>y})}
function qty(){return C(Number(document.getElementById('qty')?.value)||0,0,100)}
function isBlocked(){return document.hidden||['finale-playing','nh-cinema-zoom','nh-cyber-active','nh-cyber-transition'].some(s=>document.body.classList.contains(s))}
function setSize(){dpr=window.NHQuality.ratio(innerWidth,innerHeight,.85,1.5);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);dirty=false}
function color(a){return 'rgb('+a.map(v=>Math.round(C(v,0,255))).join(',')+')'}
function project(x,y,z,p){const co=Math.cos(p.yaw),si=Math.sin(p.yaw),rx=x*co+z*si,rz=-x*si+z*co,cr=Math.cos(p.spin),sr=Math.sin(p.spin),pers=4.8/(4.8-rz);return [p.x+(rx*cr-y*sr)*p.r*pers,p.y-(rx*sr+y*cr)*p.r*pers,rz]}
function polygon(points,fill,stroke,width=1){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function contour(p,r,z,n=40){return Array.from({length:n},(_,j)=>{const a=j/n*TAU;return project(Math.cos(a)*r,Math.sin(a)*r,z,p)})}
function heartPoints(p,z){return Array.from({length:40},(_,j)=>{const a=j/40*TAU;return project(.49*Math.pow(Math.sin(a),3),.035+(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.032,z,p)})}
function coin(p,mini=false){if(p.r<.7||p.alpha<.008)return;const model=(p.form??1)>.995?window.NHGoldCoin?.render(p):null;if(model){ctx.save();ctx.globalAlpha=p.alpha;const s=p.r*2.72;ctx.drawImage(model,p.x-s/2,p.y-s/2,s,s);ctx.restore();return}ctx.save();ctx.globalAlpha=p.alpha;const n=mini?24:44,form=p.form??1,front=Math.cos(p.yaw)>=0?1:-1,depth=.13,fa=contour(p,1,front*depth,n),ba=contour(p,1,-front*depth,n);
 if(form<.995){ctx.globalAlpha=p.alpha*(.5+.5*form);const end=Math.max(3,Math.ceil(n*form));ctx.beginPath();ctx.moveTo(fa[0][0],fa[0][1]);for(let j=1;j<=end;j++)ctx.lineTo(fa[j%n][0],fa[j%n][1]);ctx.strokeStyle='#ffe2a0';ctx.lineWidth=Math.max(1,p.r*.09);ctx.stroke();ctx.globalAlpha=p.alpha*form*form;}
 const side=[];for(let j=0;j<n;j++){const k=(j+1)%n,pts=[fa[j],fa[k],ba[k],ba[j]],z=pts.reduce((v,a)=>v+a[2],0)/4,a=j/n*TAU;side.push({pts,z,a})}side.sort((a,b)=>a.z-b.z);
 polygon(ba,'#87501a','#d7a44b',Math.max(.6,p.r*.018));
 for(const s of side){const v=.5+.5*Math.cos(s.a+p.yaw+.9),c=junkShade(v,s.a,n);polygon(s.pts,color(c))}
 const grad=ctx.createLinearGradient(p.x-p.r,p.y-p.r,p.x+p.r,p.y+p.r);grad.addColorStop(0,'#fff5c4');grad.addColorStop(.22,'#dba44f');grad.addColorStop(.44,'#a86824');grad.addColorStop(.64,'#f5cb79');grad.addColorStop(.83,'#c18b3b');grad.addColorStop(1,'#fff0ae');
 polygon(fa,grad,'#f6d58d',Math.max(.7,p.r*.026));
 polygon(contour(p,.87,front*(depth+.012),n),'#ad702d','#fff1b3',Math.max(.65,p.r*.027));
 const inner=ctx.createLinearGradient(p.x-p.r*.65,p.y-p.r*.6,p.x+p.r*.72,p.y+p.r*.75);inner.addColorStop(0,'#f6cc80');inner.addColorStop(.47,'#d8a354');inner.addColorStop(1,'#946029');polygon(contour(p,.79,front*(depth+.018),n),inner,'#8d531f',Math.max(.55,p.r*.015));
 if((p.engrave??1)>.01&&Math.abs(Math.cos(p.yaw))>.10){ctx.globalAlpha=p.alpha*(p.engrave??1)*form;const hp=heartPoints(p,front*(depth+.021));polygon(hp,'#885226','#ffdda1',Math.max(.7,p.r*.022));const shadow=hp.map(q=>[q[0]+p.r*.017,q[1]+p.r*.025,q[2]]);polygon(shadow,null,'#6f411b',Math.max(.65,p.r*.016));}
 const wear=p.wear||0;if(wear>.005){ctx.globalAlpha=p.alpha*wear*.72;for(let j=0;j<5;j++){const a=.37+j*1.33,s=project(Math.cos(a)*.83,Math.sin(a)*.83,front*.16,p),e=project(Math.cos(a+.13)*.98,Math.sin(a+.13)*.98,front*.16,p);ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(e[0],e[1]);ctx.strokeStyle='#704217';ctx.lineWidth=Math.max(.65,p.r*.025);ctx.stroke()}}
 ctx.restore()}
function junkShade(v,a,n){const ridge=(Math.floor(a/TAU*n)%2)*15;return [113+v*115+ridge,62+v*102+ridge,20+v*52]}
function fragment(p){if(p.alpha<.01||p.r<.1)return;ctx.save();ctx.globalAlpha=p.alpha;if(p.kind==='echo'){ctx.strokeStyle='#f8d998';ctx.lineWidth=Math.max(1,p.r*.13);ctx.beginPath();ctx.ellipse(p.x,p.y,p.r*(1+.22*Math.sin(p.spin)),p.r,0,0,TAU);ctx.stroke()}else if(p.kind==='dust'){ctx.fillStyle='#ffe2a4';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill()}else{const a=p.spin||0,pts=Array.from({length:4},(_,i)=>[p.x+Math.cos(i*TAU/4+a)*p.r,p.y+Math.sin(i*TAU/4+a)*p.r]);polygon(pts,'#e2aa51','#ffe0a0',.6)}ctx.restore()}
function occludeCoin(p){if(!p.behind)return;try{const frame=document.getElementById('nh-cinema-frame'),doc=frame?.contentDocument,real=doc?.getElementById('nhRealScene'),src=real?.dataset.active==='1'?real:doc?.getElementById('scene');if(!src?.width||!src.height)return;const a=frame.getBoundingClientRect(),b=src.getBoundingClientRect();if(!b.width||!b.height)return;ctx.save();try{ctx.beginPath();ctx.rect(p.x-p.r*1.7,p.y-p.r*1.7,p.r*3.4,p.r*3.4);ctx.clip();ctx.globalCompositeOperation='destination-out';ctx.drawImage(src,a.left+b.left,a.top+b.top,b.width,b.height)}finally{ctx.restore()}}catch(e){/* Keep coin visible if the scene cannot be composited. */}}
function paint(state){if(!ctx)return;if(dirty)setSize();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.clearRect(0,0,innerWidth,innerHeight);for(const p of state.extras||[]){if(p.kind==='coin')coin({...p,form:1,engrave:1,wear:0},true);else fragment(p)}const p=state.main;if(p){if(p.glow>.35&&p.r>2){ctx.save();ctx.globalAlpha=p.alpha*(p.glow-.25)*.24;const g=ctx.createRadialGradient(p.x,p.y,p.r*.3,p.x,p.y,p.r*1.65);g.addColorStop(0,'#ffd17d');g.addColorStop(1,'#ffd17d00');ctx.fillStyle=g;ctx.fillRect(p.x-p.r*1.7,p.y-p.r*1.7,p.r*3.4,p.r*3.4);ctx.restore()}coin(p);occludeCoin(p)}for(const l of state.links||[]){ctx.save();ctx.globalAlpha=l.alpha;ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff2cb';ctx.shadowColor='#140c20';ctx.shadowBlur=5;ctx.fillText(l.text,l.x,l.y+25);ctx.restore()}}
function updateCaption(s,b){const key=s.label+'|'+s.detail;if(key!==labelKey){labelKey=key;label.textContent=s.label;detail.textContent=s.detail}const mobile=innerWidth<=760;caption.style.left=(mobile?12:Math.max(innerWidth*.51,b.x+12))+'px';caption.style.top=(mobile?Math.max(60,b.y+4):Math.max(76,b.y+8))+'px';caption.style.maxWidth=(mobile?Math.min(innerWidth-24,300):Math.min(390,b.w*.69))+'px'}
function sceneApi(){try{return document.getElementById('nh-cinema-frame')?.contentWindow}catch{return null}}
function setActive(j,now){active=j;started=now;answer=0;labelKey='';box=bounds();if(j===8)sceneApi()?.nhCinema?.replayBalance?.()}
function frame(now){requestAnimationFrame(frame);if(prevNow)frameMs=frameMs*.90+Math.min(100,now-prevNow)*.10;prevNow=now;if(isBlocked()){canvas.hidden=caption.hidden=true;return}if(portal){if(portal.mode==='reflection'){canvas.hidden=caption.hidden=true;return}canvas.hidden=false;caption.hidden=true;canvas.classList.add('coin-crossing');if(portal.state&&now-lastPaint>1000/(frameMs>26?30:60)-2){lastPaint=now;paint({main:portal.state,extras:[]})}return}
 canvas.classList.remove('coin-crossing');const j=current();if(j<0){canvas.hidden=caption.hidden=true;return}canvas.hidden=caption.hidden=false;if(j!==active)setActive(j,now);if(dirty)box=bounds();const api=sceneApi(),s=sample(j,(now-started)/1000,box,qty(),answer,reduced.matches,j===6?api?.NHRealStage?.planAnchors?.():null,j===8?api?.nhCinema?.balancePose?.():null);pose=s.main;updateCaption(s,box);if(now-lastPaint>1000/(frameMs>28?30:60)-2){lastPaint=now;paint(s)}}
window.NHCoinJourney={
 begin(from,to){const b=bounds(),a=pose||sample(from,5,b,qty()).main,end=sample(to,0,b,qty()).main;const fromPose={...a,r:Math.max(a.r,home(b).r*.35),alpha:1};portal={from,to,a:fromPose,b:end,state:fromPose};canvas.classList.add('coin-crossing');caption.hidden=true},
 beginReflection(from,to){const b=bounds(),a=pose||sample(from,5,b,qty()).main;const origin={...a,r:Math.max(a.r,home(b).r*.35),alpha:1};portal={from,to,mode:'reflection',a:origin,b:sample(to,0,b,qty()).main,state:origin};canvas.hidden=caption.hidden=true;return origin},
 reflectionDestination(){return portal?.b?{...portal.b}:null},
 travel(p,cx,cy,opening){if(portal)portal.state=portalPose(portal.a,portal.b,p,cx,cy,opening)},
 end(to){if(!portal)return;portal=null;setActive(typeof to==='number'?to:current(),performance.now());canvas.classList.remove('coin-crossing')},
 replay(){started=performance.now();if(active===8)sceneApi()?.nhCinema?.replayBalance?.()}
};
replay.onclick=()=>window.NHCoinJourney.replay();document.addEventListener('click',e=>{const b=e.target.closest?.('#slide-10 .quiz button');if(b){answer=parseInt(b.textContent,10)||0;started=performance.now()-300}});addEventListener('resize',()=>{dirty=true;box=bounds()},{passive:true});requestAnimationFrame(frame);

})();