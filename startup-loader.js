(()=>{'use strict';
const root=document.getElementById('nhStartup');if(!root)return;
const bar=root.querySelector('[role=progressbar]'),fill=bar.firstElementChild,pct=root.querySelector('output'),message=root.querySelector('[data-message]'),skip=root.querySelector('button');
const start=performance.now();let released=false,raf=0,last=0;
const getStage=()=>{try{return document.getElementById('nh-cinema-frame')?.contentWindow?.NHRealStage}catch{return null}};
function unlock(){if(released)return;released=true;cancelAnimationFrame(raf);root.classList.add('nh-startup-exit');document.documentElement.classList.remove('nh-startup-lock');root.inert=true;setTimeout(()=>root.remove(),650)}
function setProgress(n){const value=Math.max(last,Math.min(100,Math.round(n)));last=value;bar.setAttribute('aria-valuenow',String(value));pct.textContent=value+'%';fill.style.width=value+'%'}
function tick(now){if(released)return;const state=getStage()?.startupState;const coin=window.NHGoldCoin?.modelStatus;const coinReady=coin==='original'||coin==='repository-glb';const coinFinished=coinReady||coin==='unavailable';const elapsed=now-start;
if(state){const done=state.done+(coinFinished?1:0);const total=state.total+1;setProgress(done/(total+1)*100+(state.finished?100/(total+1):0));message.textContent=state.done<state.total?'Carregando modelos e texturas ('+state.done+'/'+state.total+')…':!state.finished?'Preparando iluminação e materiais…':!coinFinished?'Preparando a moeda 3D…':'Finalizando a experiência…';if(state.finished&&coinFinished){setProgress(100);if(state.errors||!state.prepared||!coinReady)message.textContent='Alguns recursos serão carregados durante a apresentação.';else message.textContent='Tudo pronto para começar.';setTimeout(unlock,350);return}}
else{message.textContent='Inicializando o cenário 3D…'}
if(elapsed>8000)skip.hidden=false;
if(elapsed>35000){message.textContent='Continuando o carregamento em segundo plano…';unlock();return}
raf=requestAnimationFrame(tick)}
skip.onclick=unlock;window.addEventListener('pagehide',()=>cancelAnimationFrame(raf),{once:true});raf=requestAnimationFrame(tick);
})();