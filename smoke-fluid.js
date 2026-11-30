/* Continuous smoke flow: advection, pressure projection, vorticity confinement,
 * moving silhouette obstacles and depth-separated compositing. */
(()=>{"use strict";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function sample(a,w,h,x,y){x=clamp(x,.5,w-1.5);y=clamp(y,.5,h-1.5);const ix=x|0,iy=y|0,i=iy*w+ix,f=x-ix,g=y-iy;return mix(mix(a[i],a[i+1],f),mix(a[i+w],a[i+w+1],f),g)}
function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
function flow(w,h){
 const N=w*h,arr=()=>new Float32Array(N),f={w,h,u:arr(),v:arr(),ut:arr(),vt:arr(),p:arr(),pt:arr(),div:arr(),curl:arr(),d:arr(),dt:arr(),front:arr(),ft:arr(),mask:new Uint8Array(N),oldMask:new Uint8Array(N)};
 f.setMask=(a)=>{f.oldMask.set(f.mask);f.mask.set(a);for(let i=0;i<N;i++)if(f.mask[i]){f.u[i]=f.v[i]=0;f.d[i]*=.7}};
 f.step=(dt,t,cover,mouse,texture,wind=0)=>{
  const {u,v,ut,vt,p,pt,div,curl,d,front,mask}=f,drag=Math.exp(-dt*.60),dx=w*.5,dy=h*.5;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(mask[i]){ut[i]=vt[i]=0;continue}const X=(x-dx)/h,Y=(y-dy)/h;
   const n=noise(X*4+t*.08,Y*4-t*.12),n2=noise(X*4.6+31-t*.09,Y*4.6+17+t*.10);
   let fx=(n-.5)*h*.30,fy=(n2-.5)*h*.24-h*.018-d[i]*h*.022;const edge=Math.exp(-((Math.abs(X)-.22)**2/.045+Y*Y/.18));const side=Math.tanh(X*24);fx+=side*h*edge*wind*.78;fy+=Y*h*edge*wind*.16;const vortex=Math.exp(-((Math.abs(X)-.29)**2/.035+(Y-.04)**2/.12));fx+=-Y*wind*h*vortex*.37;fy+=(Math.abs(X)-.29)*side*wind*h*vortex*.65;
   if(mouse){let mx=x-mouse.x,my=y-mouse.y,r2=mx*mx+my*my,R=h*.12,b=Math.exp(-r2/(R*R));fx+=mouse.vx*b*3;fy+=mouse.vy*b*3}
   // Fresh solid pixels push the nearby flow outward, rather than letting it tunnel.
   const ox=mask[i-1]-mask[i+1],oy=mask[i-w]-mask[i+w];fx+=ox*h*.32;fy+=oy*h*.32;
   const sx=x-u[i]*dt,sy=y-v[i]*dt;
   ut[i]=clamp(sample(u,w,h,sx,sy)*drag+fx*dt,-h*.55,h*.55);vt[i]=clamp(sample(v,w,h,sx,sy)*drag+fy*dt,-h*.55,h*.55);
  }
  // Curl adds rolling eddies in the wake of the actual silhouette.
  curl.fill(0);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;curl[i]=.5*(vt[i+1]-vt[i-1]-ut[i+w]+ut[i-w])}
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;if(mask[i])continue;let a=Math.abs(curl[i+1])-Math.abs(curl[i-1]),b=Math.abs(curl[i+w])-Math.abs(curl[i-w]),l=Math.hypot(a,b)+.0001;ut[i]+=b/l*curl[i]*dt*12;vt[i]-=a/l*curl[i]*dt*12}
  p.fill(0);pt.fill(0);div.fill(0);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(mask[i])continue;div[i]=.5*((mask[i+1]?0:ut[i+1])-(mask[i-1]?0:ut[i-1])+(mask[i+w]?0:vt[i+w])-(mask[i-w]?0:vt[i-w]))}
  let a=p,b=pt;
  for(let k=0;k<9;k++){for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(mask[i]){b[i]=0;continue}let sum=0,count=0;for(const j of [i-1,i+1,i-w,i+w])if(!mask[j]){sum+=a[j];count++}b[i]=count?(sum-div[i])/count:0}const tmp=a;a=b;b=tmp}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(mask[i]){u[i]=v[i]=0;continue}const c=a[i],l=mask[i-1]?c:a[i-1],r=mask[i+1]?c:a[i+1],top=mask[i-w]?c:a[i-w],bot=mask[i+w]?c:a[i+w];let uu=ut[i]-.5*(r-l),vv=vt[i]-.5*(bot-top);if(mask[i-1]&&uu<0||mask[i+1]&&uu>0)uu=0;if(mask[i-w]&&vv<0||mask[i+w]&&vv>0)vv=0;u[i]=clamp(uu,-h*.55,h*.55);v[i]=clamp(vv,-h*.55,h*.55)}
  const densityDecay=Math.exp(-dt*(cover>.25?.70:.86)),frontDecay=Math.exp(-dt*(cover>.25?.75:1.30));
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x,X=(x-dx)/h,Y=(y-dy)/h,sx=x-u[i]*dt,sy=y-v[i]*dt;
   const wake=noise(X*8+t*.18,Y*8-t*.24),detail=.38+.62*wake;
   // Continuous, low, drifting sources on both sides of the object, not moving sprites.
   const s1=Math.exp(-((X+.30+.025*Math.sin(t*.43))**2/.014+(Y-.05)**2/.115));
   const s2=Math.exp(-((X-.30+.025*Math.sin(t*.39+1.5))**2/.014+(Y-.04)**2/.115));
   const mist=Math.exp(-((Math.abs(X)-.36)**2/.04+(Y-.15)**2/.13))*.18;
   const transition=Math.exp(-((Math.abs(X)-.16)**2/.025+Y*Y/.15))*cover*cover;
   const tex=texture(clamp(.5+X*.9,0,1),clamp(.5+Y*.9,0,1)),em=(s1+s2+mist)*(.5+tex*.5)*detail;
   f.dt[i]=mask[i]?0:clamp(sample(d,w,h,sx,sy)*densityDecay+dt*(em*2.2+transition*2.8),0,5);
   // Near-camera smoke does not collide with a distant object; it can naturally obscure it.
   const fx=x-(u[i]*.82+Math.tanh(X*24)*wind*h*.08)*dt,fy=y-(v[i]*.82-h*.018)*dt;
   f.ft[i]=clamp(sample(front,w,h,fx,fy)*frontDecay+dt*(em*.49+transition*3.8*detail),0,5);
  }
  [f.d,f.dt]=[f.dt,f.d];[f.front,f.ft]=[f.ft,f.front];
 };
 return f
}
function attach({scene,back,front,texture}){
 const maskCanvas=document.createElement('canvas'),mc=maskCanvas.getContext('2d',{willReadFrequently:true});
 const layerCanvases=[document.createElement('canvas'),document.createElement('canvas')],layerCtx=layerCanvases.map(c=>c.getContext('2d')),outCtx=[back.getContext('2d'),front.getContext('2d')];
 let f=null,last=0,lastMask=0,mouseX=0,mouseY=0,mouseVX=0,mouseVY=0,rectOld='',pixels=[],prevAngle=0;
 function resize(w,h){f=flow(w,h);maskCanvas.width=w;maskCanvas.height=h;pixels=layerCanvases.map((c,i)=>{c.width=w*2;c.height=h*2;return layerCtx[i].createImageData(w*2,h*2)});lastMask=0}
 function render(t,cover,scale,opts){if(!mc||!outCtx.every(Boolean))return;const rect=scene.getBoundingClientRect(),pad=Math.min(rect.width,rect.height)*.24,box={left:rect.left-pad,top:rect.top-pad,width:rect.width+2*pad,height:rect.height+2*pad};const gh=opts.quality<.65?46:62,gw=clamp(Math.round(gh*box.width/box.height),40,92);
 if(!f||f.w!==gw||f.h!==gh){resize(gw,gh);for(let k=0;k<24;k++)f.step(1/30,t-k/30,cover,null,texture,0)}
 const key=[box.left,box.top,box.width,box.height].map(Math.round).join(':');
 if(key!==rectOld){rectOld=key;for(const c of [back,front]){c.style.left=box.left+'px';c.style.top=box.top+'px';c.style.width=box.width+'px';c.style.height=box.height+'px';c.style.right='auto';c.style.bottom='auto';c.width=gw*2;c.height=gh*2}}
 const dt=last?clamp(t-last,0,.05):1/30;last=t;const mw=gw/box.width,mh=gh/box.height;
 const mx=(opts.mouseX-box.left)*mw,my=(opts.mouseY-box.top)*mh;
 if(!Number.isFinite(mouseX+mouseY)||!lastMask){mouseX=mx;mouseY=my}mouseVX=mix(mouseVX,clamp((mx-mouseX)/Math.max(.016,dt),-gh*.6,gh*.6),.22);mouseVY=mix(mouseVY,clamp((my-mouseY)/Math.max(.016,dt),-gh*.6,gh*.6),.22);mouseX=mx;mouseY=my;
 if(t-lastMask>.085||!lastMask){lastMask=t;const a=new Uint8Array(gw*gh);try{mc.clearRect(0,0,gw,gh);mc.drawImage(scene,(rect.left-box.left)*mw,(rect.top-box.top)*mh,rect.width*mw,rect.height*mh);const data=mc.getImageData(0,0,gw,gh).data;for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){const i=y*gw+x;if(data[i*4+3]>96)a[i]=1}}catch{}f.setMask(a)}
 if(!opts.reduced){let remain=dt;while(remain>0.0001){const h=Math.min(remain,1/30);f.step(h,t,cover,{x:mx,y:my,vx:mouseVX,vy:mouseVY},texture,opts.wind||0);remain-=h}}
 const tint=opts.tint.match(/[\d.]+/g)?.map(Number)||[185,92,189],rgb=opts.tint.startsWith('#')?[1,3,5].map(i=>parseInt(opts.tint.slice(i,i+2),16)):tint.slice(0,3);
 // Render continuously advected density with sub-grid wisps, soft absorption and internal self-shadow.
 for(let layer=0;layer<2;layer++){const im=pixels[layer],data=im.data,W=im.width,H=im.height,D=layer?f.front:f.d;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=x*.5,Y=y*.5,k=(y*W+x)*4,den=sample(D,gw,gh,X,Y),n=noise(X*.19+t*.20,Y*.19-t*.22)*.65+noise(X*.43-t*.09,Y*.43+t*.13)*.35,edge=smooth(Math.min(x,W-1-x,y,H-1-y)/Math.max(4,gh*.12));const opacity=(1-Math.exp(-den*(layer?1.02:1.46)*(.60+n*.80)))*edge*(opts.zoom?.15:1);
 const shadow=sample(D,gw,gh,X-1.3,Y-1.7),light=clamp(.62+(den-shadow)*.22+n*.26,.30,1.18);for(let j=0;j<3;j++)data[k+j]=clamp((rgb[j]||0)*(.56+light*.35)+light*65,0,255);data[k+3]=Math.round(clamp(opacity*(layer?.92:.86),0,1)*255)}
 layerCtx[layer].putImageData(im,0,0);outCtx[layer].clearRect(0,0,layerCanvases[layer].width,layerCanvases[layer].height);outCtx[layer].drawImage(layerCanvases[layer],0,0)
 }
 document.documentElement.dataset.fogAsset='continuous-fluid-silhouette';document.documentElement.dataset.fogQuality=opts.quality<.65?'low':'normal';
 }
 return {render}
}
window.NHSmoke={attach,flow};
})();
