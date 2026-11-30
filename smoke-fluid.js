/* Continuous smoke flow: advection, pressure projection, vorticity confinement,
 * moving silhouette obstacles and depth-separated compositing.
 * Zero gravity: conservative density transport, cohesive free-floating banks and inertial wake. */
(()=>{"use strict";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function sample(a,w,h,x,y){x=clamp(x,.5,w-1.5);y=clamp(y,.5,h-1.5);const ix=x|0,iy=y|0,i=iy*w+ix,f=x-ix,g=y-iy;return mix(mix(a[i],a[i+1],f),mix(a[i+w],a[i+w+1],f),g)}
function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
function flow(w,h){
 const N=w*h,arr=()=>new Float32Array(N),f={w,h,u:arr(),v:arr(),ut:arr(),vt:arr(),p:arr(),pt:arr(),div:arr(),curl:arr(),d:arr(),dt:arr(),front:arr(),ft:arr(),cohesion:arr(),mask:new Uint8Array(N),oldMask:new Uint8Array(N)};
 f.setMask=(a)=>{f.oldMask.set(f.mask);f.mask.set(a);for(let i=0;i<N;i++)if(f.mask[i]){const mass=f.d[i];f.u[i]=f.v[i]=f.d[i]=0;if(mass>0){let recipients=[];const x=i%w,y=i/w|0;for(let r=1;r<=6&&!recipients.length;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const xx=x+dx,yy=y+dy;if(xx<=0||xx>=w-1||yy<=0||yy>=h-1)continue;const j=yy*w+xx;if(!a[j])recipients.push(j)}for(const j of recipients)f.d[j]+=mass/recipients.length}}};
 // Conservative face flux: what leaves one cell enters its neighbor. Closed boundaries.
 function transport(src,dst,u,v,dt,solid){
  dst.set(src);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(solid&&solid[i])continue;
   if(x<w-2&&(!solid||!solid[i+1])){const j=i+1,c=clamp((u[i]+u[j])*.5*dt,-.22,.22),flux=c*(c>=0?src[i]:src[j]);dst[i]-=flux;dst[j]+=flux}
   if(y<h-2&&(!solid||!solid[i+w])){const j=i+w,c=clamp((v[i]+v[j])*.5*dt,-.22,.22),flux=c*(c>=0?src[i]:src[j]);dst[i]-=flux;dst[j]+=flux}
  }return dst
 }
 f.step=(dt,t,cover,mouse,texture,wind=0)=>{
  const {u,v,ut,vt,p,pt,div,curl,d,front,mask}=f,drag=Math.exp(-dt*.19),dx=w*.5,dy=h*.5;
  const coh=f.cohesion;coh.fill(0);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;coh[i]=(d[i]*4+d[i-1]+d[i+1]+d[i-w]+d[i+w])*.125}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(mask[i]){ut[i]=vt[i]=0;continue}const X=(x-dx)/h,Y=(y-dy)/h;
   const n=noise(X*4+t*.08,Y*4-t*.12),n2=noise(X*4.6+31-t*.09,Y*4.6+17+t*.10);
   const slowCurl=Math.sin(X*11+Y*8+t*.31),crossCurl=Math.cos(X*8-Y*11-t*.24);const wet=clamp(d[i]*2.2,0,1);let fx=(n-.5)*h*.095+slowCurl*h*.012,fy=(n2-.5)*h*.095-crossCurl*h*.012;fx+=clamp(coh[i+1]-coh[i-1],-.7,.7)*h*.21*wet;fy+=clamp(coh[i+w]-coh[i-w],-.7,.7)*h*.21*wet; // cohesion, no gravity or buoyancyconst edge=Math.exp(-((Math.abs(X)-.22)**2/.045+Y*Y/.18));const side=Math.tanh(X*24);fx+=side*h*edge*wind*.78;fy+=Y*h*edge*wind*.26;const vortex=Math.exp(-((Math.abs(X)-.29)**2/.035+(Y-.04)**2/.12));fx+=-Y*wind*h*vortex*.37;fy+=(Math.abs(X)-.29)*side*wind*h*vortex*.65;
   if(mouse){let mx=x-mouse.x,my=y-mouse.y,r2=mx*mx+my*my,R=h*.12,b=Math.exp(-r2/(R*R));fx+=mouse.vx*b*3;fy+=mouse.vy*b*3}
   // Fresh solid pixels push the nearby flow outward, rather than letting it tunnel.
   const ox=mask[i-1]-mask[i+1],oy=mask[i-w]-mask[i+w];const movingEdge=(mask[i-1]&&!f.oldMask[i-1])||(mask[i+1]&&!f.oldMask[i+1])||(mask[i-w]&&!f.oldMask[i-w])||(mask[i+w]&&!f.oldMask[i+w]);const edgeForce=h*(movingEdge?.65:.075);fx+=ox*edgeForce;fy+=oy*edgeForce;
   const sx=x-u[i]*dt,sy=y-v[i]*dt;
   ut[i]=clamp(sample(u,w,h,sx,sy)*drag+fx*dt,-h*.55,h*.55);vt[i]=clamp(sample(v,w,h,sx,sy)*drag+fy*dt,-h*.55,h*.55);
  }
  // Curl adds rolling eddies in the wake of the actual silhouette.
  curl.fill(0);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;curl[i]=.5*(vt[i+1]-vt[i-1]-ut[i+w]+ut[i-w])}
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;if(mask[i])continue;let a=Math.abs(curl[i+1])-Math.abs(curl[i-1]),b=Math.abs(curl[i+w])-Math.abs(curl[i-w]),l=Math.hypot(a,b)+.0001;ut[i]+=b/l*curl[i]*dt*9;vt[i]-=a/l*curl[i]*dt*9}
  p.fill(0);pt.fill(0);div.fill(0);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(mask[i])continue;div[i]=.5*((mask[i+1]?0:ut[i+1])-(mask[i-1]?0:ut[i-1])+(mask[i+w]?0:vt[i+w])-(mask[i-w]?0:vt[i-w]))}
  let a=p,b=pt;
  for(let k=0;k<18;k++){for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(mask[i]){b[i]=0;continue}let sum=0,count=0;if(!mask[i-1]){sum+=a[i-1];count++}if(!mask[i+1]){sum+=a[i+1];count++}if(!mask[i-w]){sum+=a[i-w];count++}if(!mask[i+w]){sum+=a[i+w];count++}b[i]=count?(sum-div[i])/count:0}const tmp=a;a=b;b=tmp}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(mask[i]){u[i]=v[i]=0;continue}const c=a[i],l=mask[i-1]?c:a[i-1],r=mask[i+1]?c:a[i+1],top=mask[i-w]?c:a[i-w],bot=mask[i+w]?c:a[i+w];let uu=ut[i]-.5*(r-l),vv=vt[i]-.5*(bot-top);if(mask[i-1]&&uu<0||mask[i+1]&&uu>0)uu=0;if(mask[i-w]&&vv<0||mask[i+w]&&vv>0)vv=0;u[i]=clamp(uu,-h*.55,h*.55);v[i]=clamp(vv,-h*.55,h*.55)}
  transport(d,f.dt,u,v,dt,mask);transport(front,f.ft,u,v,dt,null);
  const densityDecay=Math.exp(-dt*.095),frontDecay=Math.exp(-dt*.15);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x,X=(x-dx)/h,Y=(y-dy)/h,sx=x-u[i]*dt,sy=y-v[i]*dt;
   const wake=noise(X*8+t*.10,Y*8-t*.17),detail=.36+.64*wake;
   // Continuous, low, drifting sources on both sides of the object, not moving sprites.
   const s1=Math.exp(-((X+.30+.025*Math.sin(t*.43))**2/.014+(Y-.05)**2/.115));
   const s2=Math.exp(-((X-.30+.025*Math.sin(t*.39+1.5))**2/.014+(Y-.04)**2/.115));
   const mist=Math.exp(-((Math.abs(X)-.36)**2/.04+(Y-.15)**2/.13))*.18;
   const transition=Math.exp(-((Math.abs(X)-.21)**2/.032+Y*Y/.15))*cover*cover;
   const tex=texture(clamp(.5+X*.9,0,1),clamp(.5+Y*.9,0,1)),em=(s1+s2+mist)*(.5+tex*.5)*detail;
   const replenish=clamp(1.7-d[i],0,1.7)*.13;f.dt[i]=mask[i]?0:Math.max(0,f.dt[i]*densityDecay+dt*(em*replenish+transition*.48));
   // Near-camera smoke does not collide with a distant object; it can naturally obscure it.
   const fx=x-(u[i]*.82+Math.tanh(X*24)*wind*h*.08)*dt,fy=y-(v[i]*.82-h*.018)*dt;
   f.ft[i]=Math.max(0,f.ft[i]*frontDecay+dt*(em*clamp(.65-front[i],0,.65)*.10+transition*.65*detail));
  }
  // Relieve compression conservatively: excess density spreads into neighboring
  // fluid cells rather than clipping or vanishing. Stronger only for dense clumps.
  for(const [a,solid] of [[f.dt,mask],[f.ft,null]])for(let k=0;k<3;k++)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(solid&&solid[i])continue;for(const j of [x<w-2?i+1:i,y<h-2?i+w:i]){if(j===i||(solid&&solid[j]))continue;const diff=a[i]-a[j],thick=Math.max(a[i],a[j]),flux=diff*(.012+.12*clamp((thick-1.5)/2,0,1));a[i]-=flux;a[j]+=flux}}
  [f.d,f.dt]=[f.dt,f.d];[f.front,f.ft]=[f.ft,f.front];
 };
 return f
}
function attach({scene,back,front,texture}){
 const maskCanvas=document.createElement('canvas'),mc=maskCanvas.getContext('2d',{willReadFrequently:true});
 const layerCanvases=[document.createElement('canvas'),document.createElement('canvas')],layerCtx=layerCanvases.map(c=>c.getContext('2d')),outCtx=[back.getContext('2d'),front.getContext('2d')];
 let f=null,last=0,lastMask=0,mouseX=0,mouseY=0,mouseVX=0,mouseVY=0,rectOld='',pixels=[],acc=0,simTime=0,packed=null,qualityScale=1,perfFrames=0,perfSum=0,lastDrawTime=0;
 const originals=[back,front],hi=originals.map(c=>c.cloneNode(false));let gpu=null;try{if(window.NHSmokeDetail){const a=hi.map((c,i)=>window.NHSmokeDetail.create(c,i));if(a.every(Boolean)){gpu=a;originals.forEach((c,i)=>c.replaceWith(hi[i]))}}}catch(e){console.warn('High-res smoke shader unavailable',e)}
 function disableGPU(){if(!gpu)return;hi.forEach((c,i)=>{originals[i].style.cssText=c.style.cssText;c.replaceWith(originals[i])});gpu=null;rectOld=''}
 function resize(w,h){const old=f;f=flow(w,h);if(old){for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,X=x/(w-1)*(old.w-1),Y=y/(h-1)*(old.h-1);f.d[i]=f.dt[i]=sample(old.d,old.w,old.h,X,Y);f.front[i]=f.ft[i]=sample(old.front,old.w,old.h,X,Y);f.u[i]=sample(old.u,old.w,old.h,X,Y)*w/old.w;f.v[i]=sample(old.v,old.w,old.h,X,Y)*h/old.h}}maskCanvas.width=w;maskCanvas.height=h;packed=new Uint8Array(w*h*4);pixels=layerCanvases.map((c,i)=>{c.width=w*2;c.height=h*2;return layerCtx[i].createImageData(w*2,h*2)});lastMask=0}
 function render(t,cover,scale,opts){if(!mc||!outCtx.every(Boolean))return;const rect=scene.getBoundingClientRect(),pad=Math.min(rect.width,rect.height)*.24,box={left:rect.left-pad,top:rect.top-pad,width:rect.width+2*pad,height:rect.height+2*pad};const gh=opts.quality<.65?46:64,gw=clamp(Math.round(gh*box.width/box.height),40,96);
 if(!f||f.w!==gw||f.h!==gh){const cold=!f;resize(gw,gh);if(cold){simTime=t;for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){const i=y*gw+x,X=(x-gw*.5)/gh,Y=(y-gh*.5)/gh;const a=Math.exp(-((Math.abs(X)-.31)**2/.018+Y*Y/.105));const n=.65+.35*noise(X*11,Y*11);f.d[i]=f.dt[i]=a*n*1.75;f.front[i]=f.ft[i]=a*n*.42}}}
 const key=[box.left,box.top,box.width,box.height].map(Math.round).join(':');
 if(key!==rectOld){rectOld=key;for(const c of [...originals,...(gpu?hi:[])]){c.style.left=box.left+'px';c.style.top=box.top+'px';c.style.width=box.width+'px';c.style.height=box.height+'px';c.style.right='auto';c.style.bottom='auto'}}
 const gap=last?t-last:1/60,dt=clamp(gap,0,.075);last=t;const mw=gw/box.width,mh=gh/box.height;
 const mx=(opts.mouseX-box.left)*mw,my=(opts.mouseY-box.top)*mh;
 if(!Number.isFinite(mouseX+mouseY)||!lastMask){mouseX=mx;mouseY=my}mouseVX=mix(mouseVX,clamp((mx-mouseX)/Math.max(.016,dt),-gh*.6,gh*.6),.22);mouseVY=mix(mouseVY,clamp((my-mouseY)/Math.max(.016,dt),-gh*.6,gh*.6),.22);mouseX=mx;mouseY=my;
 if(t-lastMask>.065||!lastMask){lastMask=t;const a=new Uint8Array(gw*gh);try{mc.clearRect(0,0,gw,gh);mc.drawImage(scene,(rect.left-box.left)*mw,(rect.top-box.top)*mh,rect.width*mw,rect.height*mh);const data=mc.getImageData(0,0,gw,gh).data;for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){const i=y*gw+x;if(data[i*4+3]>96)a[i]=1}}catch{}f.setMask(a)}
 const fixed=1/30;if(!opts.reduced){acc=Math.min(.10,acc+dt);while(acc>=fixed){simTime+=fixed;f.step(fixed,simTime,cover,{x:mx,y:my,vx:mouseVX,vy:mouseVY},texture,opts.wind||0);acc-=fixed}}
 const tint=opts.tint.match(/[\d.]+/g)?.map(Number)||[185,92,189],rgb=opts.tint.startsWith('#')?[1,3,5].map(i=>parseInt(opts.tint.slice(i,i+2),16)):tint.slice(0,3);
 // GPU output has an adaptive 4K-equivalent pixel budget, independently of the fluid grid.
 if(gpu){if(gap<.20){perfFrames++;perfSum+=gap}if(perfFrames>=45){const avg=perfSum/perfFrames,target=opts.quality<.65?1/30:1/60;if(avg>target*1.35)qualityScale=Math.max(.35,qualityScale*.82);else if(avg<target*1.12)qualityScale=Math.min(1,qualityScale+.10);perfFrames=0;perfSum=0}const target=Math.max(1,Math.min(3840/Math.max(1,innerWidth),2160/Math.max(1,innerHeight))),deviceCap=opts.quality<.65?.65:1,ratio=target*qualityScale*deviceCap,limit=Math.min(4096,...gpu.map(g=>g.max));const W=Math.min(limit,3840,Math.max(128,Math.round(box.width*ratio/32)*32)),H=Math.min(limit,2160,Math.max(128,Math.round(box.height*ratio/32)*32));const blend=opts.reduced?1:clamp(acc/fixed,0,1);for(let i=0;i<gw*gh;i++){const k=i*4;packed[k]=Math.round(clamp(Math.log1p(mix(f.dt[i],f.d[i],blend))/Math.log(17),0,1)*255);packed[k+1]=Math.round(clamp(Math.log1p(mix(f.ft[i],f.front[i],blend))/Math.log(17),0,1)*255);packed[k+2]=Math.round(clamp(.5+f.u[i]/(gh*1.1),0,1)*255);packed[k+3]=Math.round(clamp(.5+f.v[i]/(gh*1.1),0,1)*255)}try{if(gpu.every((g,i)=>g.draw(packed,gw,gh,W,H,opts.reduced?0:t,rgb,opts.zoom,opts.wind||0))){document.documentElement.dataset.fogAsset='zero-gravity-fluid';document.documentElement.dataset.fogResolution=W+'x'+H;document.documentElement.dataset.fogQuality=qualityScale>=.95?'4k-equivalent':'adaptive';return}}catch(e){console.warn('High-res fog fallback',e)}disableGPU()}
 for(const c of originals){if(c.width!==gw*2||c.height!==gh*2){c.width=gw*2;c.height=gh*2}}
 // CPU fallback: render continuously advected density with sub-grid wisps, soft absorption and internal self-shadow.
 for(let layer=0;layer<2;layer++){const im=pixels[layer],data=im.data,W=im.width,H=im.height,D=layer?f.front:f.d;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=x*.5,Y=y*.5,k=(y*W+x)*4,den=sample(D,gw,gh,X,Y),n=noise(X*.19+t*.20,Y*.19-t*.22)*.65+noise(X*.43-t*.09,Y*.43+t*.13)*.35,edge=smooth(Math.min(x,W-1-x,y,H-1-y)/Math.max(4,gh*.12));const opacity=(1-Math.exp(-den*(layer?1.02:1.46)*(.60+n*.80)))*edge*(opts.zoom?.15:1);
 const shadow=sample(D,gw,gh,X-1.3,Y-1.7),light=clamp(.62+(den-shadow)*.22+n*.26,.30,1.18);for(let j=0;j<3;j++)data[k+j]=clamp((rgb[j]||0)*(.56+light*.35)+light*65,0,255);data[k+3]=Math.round(clamp(opacity*(layer?.92:.86),0,1)*255)}
 layerCtx[layer].putImageData(im,0,0);outCtx[layer].clearRect(0,0,layerCanvases[layer].width,layerCanvases[layer].height);outCtx[layer].drawImage(layerCanvases[layer],0,0)
 }
 document.documentElement.dataset.fogAsset='continuous-fluid-silhouette';document.documentElement.dataset.fogResolution=(gw*2)+'x'+(gh*2);document.documentElement.dataset.fogQuality=opts.quality<.65?'low':'normal';
 }
 return {render}
}
window.NHSmoke={attach,flow};
})();
