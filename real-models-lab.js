
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const embedded=new URLSearchParams(location.search).has('embed')&&/cinema-3d(?:-lab)?\.html$/.test(location.pathname);
const files={phone:'assets/modern-smartphone.glb',phoneBoard:'assets/circuit-board.glb',phoneCPU:'assets/cpu.glb',coin:'coin.glb',photos:'photos.glb',camera:'camera.glb',ring:'ring.glb',heart:'heart.glb',server:'server.glb',cloud:'cloud.glb',card:'card.glb',chart:'chart.glb',quest:'quest.glb',trophy:'trophy.glb'};
// Prefer the original, byte-for-byte user assets over the prior resized-texture versions.
const originals={phone:['assets/modern-smartphone.glb'],phoneBoard:['assets/circuit-board.glb'],phoneCPU:['assets/cpu.glb'],coin:['cc0_-_gold_coin_blank.glb',11437728],photos:['polaroid_photo_sample.glb',5069368],camera:['polaroid_camera.glb',13442792],ring:['gold_ring.glb',980412],heart:['pinkdiamond.glb',27868],server:['server_rack.glb',7859396],cloud:['cloud-3d-icon.glb',289676],card:['credit_card.glb',1651012],chart:['Untitled.glb',12164],quest:['quest_marker.glb',33284],trophy:['trophy_cup_001.glb',892204]};
const loader=new GLTFLoader(),cache=new Map(),pending=new Map(),failed=new Map();
// Load user uploads from the repository root, retaining original material data.
// Also support the original filenames if those are uploaded without renaming.
async function sourceFile(id){
 const [name]=originals[id];const paths=[files[id],'assets/real-models/'+files[id],name];
 for(const path of [...new Set(paths)]){const url=new URL('./'+path,location.href);try{const response=await fetch(url,{method:'HEAD'});if(response.ok&&!/text\/html/i.test(response.headers.get('content-type')||''))return url.href}catch{}}
 throw new Error('Modelo não encontrado: '+id)
}
// Cinematic lighting only: keep geometry, cameras, animation and interaction intact.
const hdrCache=new Map();
function studioHDR(name){
 if(!hdrCache.has(name)){
  const local=new URL('./'+name+'_4k.hdr',location.href).href;
  const remote='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/'+name+'_2k.hdr';
  const load=async()=>{let url=remote;try{const r=await fetch(local,{method:'HEAD'});if(r.ok&&!/text\/html/i.test(r.headers.get('content-type')||''))url=local}catch{};try{return await new RGBELoader().loadAsync(url)}catch(e){if(url!==remote)return new RGBELoader().loadAsync(remote);throw e}};
  hdrCache.set(name,load().catch(e=>{hdrCache.delete(name);throw e}));
 }return hdrCache.get(name)
}
function configure(renderer,scene){renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.setClearColor(0x000000,0);
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
 scene.environmentIntensity=1.05;renderer.toneMappingExposure=1.02;
 if(embedded){for(const [color,power,x,y,z] of [[0xffd8a0,1.15,-3,1,-5],[0xf2a4ff,.85,4,3,-5]]){const rim=new THREE.DirectionalLight(color,power*.75);rim.position.set(x,y,z);scene.add(rim)}}
 scene.add(new THREE.HemisphereLight(0xfff4ec,0x382738,.48));
 for(const [color,power,x,y,z] of [[0xffe1b5,2.6,-4,5,6],[0xf5a9de,1.65,4,2,-4],[0xfff6e7,.55,3,-2,4]]){const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
 studioHDR(embedded?'studio_small_01':'studio_small_06').then(hdr=>{const gen=new THREE.PMREMGenerator(renderer);try{const target=gen.fromEquirectangular(hdr);const previous=scene.environment;scene.environment=target.texture;scene.userData.nhStudioTarget=target;previous?.dispose();}finally{gen.dispose()}}).catch(e=>console.info('Studio HDRI indisponível; iluminação de estúdio local preservada',e));
}
function normalize(src,id){const model=src.clone(true),outer=new THREE.Group(),pivot=new THREE.Group();outer.add(pivot);pivot.add(model);
 if(id==='coin'||id==='card'||id==='quest')pivot.rotation.y=Math.PI/2;
 if(id==='ring')pivot.rotation.x=Math.PI/2;
 // Original Polaroid mesh is already tilted in its GLB. Transform its own
 // orthonormal photo axes to screen right/up/front before normalizing it.
 if(id==='photos')pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(
 .6160634,.23466012,.7519312,0,
 .5552161,.54777557,-.6258411,0,
 -.55874949,.8030421,.2071774,0,
 0,0,0,1));
 pivot.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(pivot),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),span=Math.max(size.x,size.y,size.z);if(!Number.isFinite(span)||span<1e-8)throw Error('empty '+id);
 pivot.position.sub(center);outer.scale.setScalar(2/span);outer.updateMatrixWorld(true);
 // Keep GLTF materials and all original texture data. Only improve sampling.
 model.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){if(m.isMeshStandardMaterial){m.envMapIntensity=1.15;if(m.metalness>.55&&!m.roughnessMap)m.roughness=Math.max(.14,m.roughness*.83);m.needsUpdate=true;}for(const k of Object.keys(m)){const tex=m[k];if(tex?.isTexture){tex.anisotropy=8;tex.needsUpdate=true}}}});
 return outer
}
let phoneDisplay=null;
function installPhoneDisplay(asset){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;const ctx=canvas.getContext('2d');const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;const b=new THREE.Box3().setFromObject(asset),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const w=size.x*.90,h=size.y*.91;const shape=new THREE.Shape(),x=-w/2,y=-h/2,r=w*.075;shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);const geo=new THREE.ShapeGeometry(shape,12),pos=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/h+.5);const screen=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name='NHPhoneDisplay';screen.position.set(center.x/asset.scale.x,center.y/asset.scale.y,(b.max.z+.004)/asset.scale.z);screen.scale.setScalar(1/asset.scale.x);asset.add(screen);phoneDisplay={canvas,ctx,tex,last:-1};updatePhoneDisplay(performance.now(),true)}
function updatePhoneDisplay(now,force=false){if(!phoneDisplay)return;const {canvas,ctx,tex}=phoneDisplay;if(!force&&now-phoneDisplay.last<70)return;phoneDisplay.last=now;const W=canvas.width,H=canvas.height;ctx.fillStyle='#091421';ctx.fillRect(0,0,W,H);const gradient=ctx.createLinearGradient(0,0,W,H);gradient.addColorStop(0,'#142b43');gradient.addColorStop(1,'#0c1427');ctx.fillStyle=gradient;ctx.fillRect(12,12,W-24,H-24);ctx.fillStyle='#a6d9f4';ctx.font='600 23px system-ui';ctx.fillText('● ● ●   Nossa História',30,70);ctx.fillStyle='#647e9a';ctx.fillRect(28,92,W-56,2);ctx.fillStyle='#d5e8ff';ctx.font='bold 25px monospace';const category=document.getElementById('nhLiveCategory')?.textContent||'CÓDIGO FONTE';ctx.fillText(category.slice(0,28),30,142);const preview=document.getElementById('nhLivePreview')?.textContent||'const historia = {\n  memorias: [],\n  casal: true\n};\n// Nossa História';const lines=[];for(const line of preview.split('\n')){for(let i=0;i<Math.max(1,line.length);i+=29)lines.push(line.slice(i,i+29))}const tail=lines.slice(-26);ctx.font='23px monospace';tail.forEach((line,i)=>{ctx.fillStyle=i%3===0?'#a5b8ff':'#a2e5d0';ctx.fillText(line,30,188+i*28,W-60)});ctx.fillStyle='#b3d6ef';ctx.font='600 21px system-ui';ctx.fillText('TOQUE PARA ENTRAR ↗',30,H-44);tex.needsUpdate=true}
async function setPandaPhoto(asset){
 asset.updateMatrixWorld(true);
 const faces=[];
 asset.traverse(m=>{if(m.isMesh&&(m.material?.name==='Frameblinn2SG'||m.name==='Object_3'))faces.push(m)});
 if(!faces.length)throw Error('Polaroid photo surface not found');
 const texture=await new THREE.TextureLoader().loadAsync(new URL('./assets/panda-couple.webp?v=26',location.href).href);
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;texture.needsUpdate=true;
 for(const m of faces){
  const geometry=m.geometry.clone(),pos=geometry.attributes.position,uv=new Float32Array(pos.count*2),points=[],p=new THREE.Vector3();
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let j=0;j<pos.count;j++){p.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld);points.push([p.x,p.y]);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
  if(x1-x0<1e-6||y1-y0<1e-6)throw Error('Invalid photo UV bounds');
  for(let j=0;j<points.length;j++){uv[2*j]=(points[j][0]-x0)/(x1-x0);uv[2*j+1]=(points[j][1]-y0)/(y1-y0)}
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));m.geometry=geometry;
  // Only the photographic surface is replaced; the original frame/back stay intact.
  m.material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false});
 }
}
function fetchAsset(id){if(cache.has(id))return Promise.resolve(cache.get(id));if(pending.has(id))return pending.get(id);if(failed.has(id)&&performance.now()-failed.get(id)<30000)return Promise.resolve(null);
 const p=(async()=>{const paths=[files[id],files[id].includes('/')?files[id]:'assets/real-models/'+files[id],originals[id][0]];let error;for(const path of [...new Set(paths)]){try{const url=new URL('./'+path,location.href);const response=await fetch(url);if(!response.ok)throw Error('HTTP '+response.status);const bytes=await response.arrayBuffer();if(new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('GLB inválido');return await loader.parseAsync(bytes,new URL('.',url).href)}catch(e){error=e}}throw error})().then(async g=>{const asset=normalize(g.scene,id);if(id==='phone')installPhoneDisplay(asset);if(id==='photos'){try{await setPandaPhoto(asset)}catch(e){console.warn('Foto original: usando superfície alternativa',e);try{const tex=await new THREE.TextureLoader().loadAsync(new URL('./assets/panda-couple.webp',location.href).href);tex.colorSpace=THREE.SRGBColorSpace;const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.15,1.15),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}));asset.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(asset);panel.position.set(0,.12,box.max.z/asset.scale.z+.015);panel.scale.setScalar(1/asset.scale.x);asset.add(panel)}catch(err){console.warn('Textura dos pandas indisponível',err)}}}cache.set(id,asset);failed.delete(id);return asset}).catch(err=>{failed.set(id,performance.now());console.warn('Modelo original ainda indisponível:',id,err);return null}).finally(()=>pending.delete(id));pending.set(id,p);return p
}
const defs={
 1:[['phone',1.48,0,0,.1,-.22]],
 9:[['phone',1.22,.58,-.12,.12,-.28],['camera',.83,-.85,.38,.25,.18],['photos',.68,-.7,-.62,.42,-.12]],
 5:[['photos',1.12,-.76,.56,.17,-.08],['camera',1.25,.72,-.40,.48,.10]],
 6:[['ring',.88,-.68,.18,.04,.29],['ring',.88,.66,.18,.16,-.29],['heart',.43,0,-.72,.35,0]],
 0:[['heart',1.48,0,0,.05,0],['ring',.75,-.93,-.68,-.25,.55],['ring',.75,.93,-.68,-.25,-.55]],
 7:[['server',1.35,-.54,-.17,0,.35],['cloud',.85,.70,.47,.16,-.22]],
 8:[['card',.72,-.94,.40,.03,-.24],['card',.72,.94,.40,.03,.24],['card',.72,-.94,-.65,.12,.12],['card',.72,.94,-.65,.12,-.12]],
 4:[['chart',1.55,0,0,0,-.24]],
 10:[['quest',1.45,0,0,0,.12]],
 11:[['trophy',1.45,0,0,0,0]]
};
if(embedded){
 let pointerX=0,pointerY=0,camX=0,camY=0;const motionReduced=matchMedia('(prefers-reduced-motion: reduce)');
 let renderer=null,scene=null,camera=null,root=null,lastScene=-1,lastBuilt='',last=0,unavailable=false,active=false,width=0,height=0,pixelRatio=0;const original=document.getElementById('scene');
 function init(){if(renderer)return true;if(unavailable||!original)return false;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.domElement.id='nhRealScene';renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.style.cssText='position:fixed;pointer-events:none;display:none;z-index:-1';original.after(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.1,60);root=new THREE.Group();scene.add(root);const studioKey=new THREE.SpotLight(0xdceaff,30,28,Math.PI/4,.8,2);studioKey.position.set(-3,5,5);studioKey.target.position.set(0,0,0);scene.add(studioKey,studioKey.target);scene.userData.labKey=studioKey;
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sh=shadowCanvas.getContext('2d');const grad=sh.createRadialGradient(64,64,3,64,64,62);grad.addColorStop(0,'rgba(0,0,0,.66)');grad.addColorStop(.4,'rgba(0,0,0,.35)');grad.addColorStop(1,'rgba(0,0,0,0)');sh.fillStyle=grad;sh.fillRect(0,0,128,128);const shadowTex=new THREE.CanvasTexture(shadowCanvas);const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4.5,2.8),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,-1.65,0);scene.add(shadow);scene.userData.labShadow=shadow;
try{configure(renderer,scene)}catch(e){console.warn('Iluminação alternativa',e);scene.add(new THREE.HemisphereLight(0xffffff,0x54435f,2));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,5,6);scene.add(light)}return true}catch(e){unavailable=true;console.warn('GLB renderer unavailable',e);return false}}
 function hide(){if(renderer){renderer.domElement.style.display='none';renderer.domElement.dataset.active='0'}active=false}
 function build(id){const def=defs[id],key=id+':'+def.map(a=>cache.has(a[0])?'1':'0').join('');if(key===lastBuilt)return;lastBuilt=key;root.clear();def.forEach(([name,scale,x,y,z,rot],j)=>{const source=cache.get(name);if(!source)return;const object=source.clone(true);const group=new THREE.Group();group.userData.portalAsset=name;group.add(object);group.position.set(x,y,z);group.rotation.set(0,rot,name==='photos'?.17:j===0?-.035:.035);group.scale.setScalar(scale);root.add(group)})}
 function draw(id,now,quality=.8){if(!startupStarted){hide();return false}const def=defs[id];if(!def){hide();return false}for(const [name] of def)if(!cache.has(name)&&!pending.has(name))fetchAsset(name);
 if(!def.some(item=>cache.has(item[0]))||!init()){hide();return false}
 build(id);const r=original.getBoundingClientRect();if(r.width<4||r.height<4){hide();return false}const cv=renderer.domElement;cv.style.display='block';cv.dataset.active='1';const desired=window.NHQuality.ratio(r.width,r.height,quality,2);if(width!==Math.round(r.width)||height!==Math.round(r.height)||Math.abs(desired-pixelRatio)>.085){width=Math.round(r.width);height=Math.round(r.height);Object.assign(cv.style,{left:r.left+'px',top:r.top+'px',width:width+'px',height:height+'px'});pixelRatio=desired;renderer.setPixelRatio(pixelRatio);renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.set(0,0,7.6/Math.min(1,camera.aspect));camera.updateProjectionMatrix()}else{cv.style.left=r.left+'px';cv.style.top=r.top+'px'}
 if(id!==lastScene||now-last>1000/(quality>=.55?60:30)-2||!active){last=now;lastScene=id;active=true;const t=now/1000;root.rotation.y=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.sin(t*.75)*(id===5?.10:.28);root.position.y=Math.sin(t*.95)*.085;root.children.forEach((g,j)=>{g.rotation.x=Math.sin(t*.7+j)*.04});camX+=( (motionReduced.matches?0:pointerX*.20)-camX)*.08;camY+=((motionReduced.matches?0:-pointerY*.13)-camY)*.08;camera.position.x=camX;camera.position.y=camY;camera.lookAt(0,0,0);const key=scene.userData.labKey;if(key){key.position.x=-3+pointerX*3;key.position.y=4-pointerY*2;key.color.set([0xf1c3ff,0xbfe4ff,0xffd7ec,0x9deaff,0xffdcb0,0xffe1b1,0xe1c9ff,0xffdcaa,0xb8d5ff,0xffc9eb,0xb4ffe0,0xffe3ba][id]||0xffffff)}const sh=scene.userData.labShadow;if(sh){sh.position.y=-1.65+root.position.y*.1;sh.visible=true}if(id===1||id===9)updatePhoneDisplay(now);renderer.render(scene,camera)}
 return true}
 
 let phoneFlight=null;
 function openPhone(){if(!active||lastScene!==1||!root.children.some(g=>g.userData.portalAsset==='phone'))return false;const g=root.children.find(g=>g.userData.portalAsset==='phone');phoneFlight={start:performance.now(),position:g.position.clone(),rotation:g.rotation.clone(),scale:g.scale.x,closing:false,done:false};return true}
 function closePhone(){if(phoneFlight&&!phoneFlight.closing){phoneFlight.closing=true;phoneFlight.start=performance.now();phoneFlight.done=false}}
 function drawPhoneFlight(now,quality){if(!phoneFlight||!renderer)return false;if(scene.userData.labShadow)scene.userData.labShadow.visible=false;const f=phoneFlight,g=root.children.find(g=>g.userData.portalAsset==='phone');if(!g){phoneFlight=null;return false}const duration=motionReduced.matches?1:1050;let u=Math.min(1,Math.max(0,(now-f.start)/duration));u=u*u*(3-2*u);const v=f.closing?1-u:u;const r=original.getBoundingClientRect(),cv=renderer.domElement;const W=innerWidth,H=innerHeight;const x=r.left*(1-v),y=r.top*(1-v),w=Math.round(r.width+(W-r.width)*v),h=Math.round(r.height+(H-r.height)*v);Object.assign(cv.style,{display:'block',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});const pr=window.NHQuality.ratio(w,h,quality,1.5);if(width!==w||height!==h||Math.abs(pr-pixelRatio)>.1){width=w;height=h;pixelRatio=pr;renderer.setPixelRatio(pr);renderer.setSize(w,h,false)}camera.aspect=w/h;camera.position.set(0,0,THREE.MathUtils.lerp(7.6/Math.min(1,r.width/r.height),5.2,v));camera.lookAt(0,0,0);camera.updateProjectionMatrix();root.rotation.set(0,0,0);root.position.set(0,0,0);g.position.copy(f.position).multiplyScalar(1-v);g.rotation.set(f.rotation.x*(1-v),f.rotation.y*(1-v)+Math.sin(v*Math.PI)*.65+v*Math.PI*2,f.rotation.z*(1-v));g.scale.setScalar(THREE.MathUtils.lerp(f.scale,1.72,v));updatePhoneDisplay(now);renderer.render(scene,camera);if(u>=1){f.done=!f.closing;if(f.closing){g.position.copy(f.position);g.rotation.copy(f.rotation);g.scale.setScalar(f.scale);phoneFlight=null;lastBuilt='';width=height=0;}}return true}
 window.NHRealStage={draw,hide,openPhone,closePhone,drawPhoneFlight,get phoneZoomed(){return !!phoneFlight},get phoneCentered(){return !!phoneFlight?.done},pointer(x,y){pointerX=Math.max(-.5,Math.min(.5,x));pointerY=Math.max(-.5,Math.min(.5,y))},preloadPortal(name){return fetchAsset(name).then(Boolean)},portalAsset(name){const object=cache.get(name);if(!object){fetchAsset(name);return null}const g=active?root?.children.find(x=>x.userData.portalAsset===name):null;let anchor=null,quaternion=null;if(g&&renderer&&camera){root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const r=renderer.domElement.getBoundingClientRect(),center=g.getWorldPosition(new THREE.Vector3()),q=g.getWorldQuaternion(new THREE.Quaternion()),right=new THREE.Vector3(1,0,0).applyQuaternion(q).multiplyScalar(g.getWorldScale(new THREE.Vector3()).x).add(center).project(camera),v=center.clone().project(camera);anchor={x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,r:Math.max(24,Math.hypot((right.x-v.x)*r.width/2,(right.y-v.y)*r.height/2))};quaternion=q.toArray()}return {object:object.clone(true),anchor,quaternion}},planAnchors(){if(!active||lastScene!==8||!renderer||root.children.length!==4)return null;root.updateMatrixWorld(true);const r=renderer.domElement.getBoundingClientRect();return root.children.map(g=>{const v=g.getWorldPosition(new THREE.Vector3()).project(camera);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}})},bounds(name){if(!active||!renderer||!camera)return null;const g=root.children.find(x=>x.userData.portalAsset===name);if(!g)return null;root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g),r=renderer.domElement.getBoundingClientRect();let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new THREE.Vector3(x,y,z).project(camera),sx=r.left+(v.x+1)*r.width/2,sy=r.top+(1-v.y)*r.height/2;x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy)}return {x:x0,y:y0,w:x1-x0,h:y1-y0}},get active(){return active}};
 // Warm the ring after the first slide, avoiding a competing initial camera download.
 const startupIds=['photos','camera','ring','heart','phone'];
 const startupState={total:startupIds.length,done:0,errors:0,prepared:false};
 window.NHRealStage.startupState=startupState;
 function publishStartup(){try{parent.dispatchEvent(new Event('nhAssetsProgress'))}catch{}}
 async function warmStartup(){
  // Actual GLB downloads, decode and texture preparation; share the live asset cache.
  const tasks=startupIds.map(async id=>{let asset=null;try{asset=await fetchAsset(id)}catch{}startupState.done++;if(!asset)startupState.errors++;publishStartup()});
  await Promise.all(tasks);
  try{if(init()){for(const id of [5,6,0,1]){if(!defs[id].some(a=>cache.has(a[0])))continue;const warm=new THREE.Scene();warm.environment=scene.environment;warm.environmentIntensity=scene.environmentIntensity;for(const l of scene.children.filter(o=>o.isLight))warm.add(l.clone());for(const [name] of defs[id]){const asset=cache.get(name);if(asset)warm.add(asset.clone(true))}const warmCamera=new THREE.PerspectiveCamera(34,1,.1,60);warmCamera.position.z=8;await renderer.compileAsync(warm,warmCamera);await new Promise(resolve=>requestAnimationFrame(resolve));}startupState.prepared=true}}catch(e){console.warn('Preparação antecipada:',e)}
  startupState.finished=true;publishStartup();
  // Preload remaining scenes in order, yielding to the presentation between assets.
  for(const id of ['coin','server','cloud','card','chart','quest','trophy']){await new Promise(resolve=>setTimeout(resolve,300));await fetchAsset(id)}
 }
 let startupStarted=false;window.NHRealStage.startStartup=()=>{if(startupStarted)return;startupStarted=true;warmStartup()};
 try{if(parent.NHStartupGate?.started||!parent.document.documentElement.classList.contains('nh-startup-lock'))window.NHRealStage.startStartup()}catch{window.NHRealStage.startStartup()}
}else{
 let renderer=null,scene=null,camera=null,root=null,heart=null,loaded=false,failedInit=false,lastKey='',last=0,originalCoinStatus='pending';

 // One shared texture and uniform set. The model's original vertices, UVs
 // and normals are never modified. Local XY identifies the recessed face.
 const reflection={map:{value:null},amount:{value:0},ratio:{value:new THREE.Vector2(1,1)},resolution:{value:new THREE.Vector2(384,384)},warp:{value:0},angle:{value:0}};
 let slideTexture=null,polished=[],reflectionSerial=0,emptyTexture=null,reflectionWidth=1,reflectionHeight=1;const coinQuality=window.NHQuality.controller(.85);let coinResolution=0;function setCoinResolution(n){n=Math.max(384,Math.round(n/128)*128);if(renderer&&n!==coinResolution){coinResolution=n;renderer.setSize(n,n,false);reflection.resolution.value.set(renderer.domElement.width,renderer.domElement.height);lastKey=''}}
 function ensureEmpty(){if(!emptyTexture){emptyTexture=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);emptyTexture.needsUpdate=true}return emptyTexture}
 function polish(asset){
  asset.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),materials=[];
  asset.traverse(mesh=>{if(!mesh.isMesh)return;
   const local=new THREE.Matrix4().multiplyMatrices(inv,mesh.matrixWorld),normal=new THREE.Matrix3().getNormalMatrix(local);
   const upgrade=old=>{
    const mat=new THREE.MeshPhysicalMaterial({color:old.color?.clone()||new THREE.Color(1,.679542,0),map:old.map||null,normalMap:old.normalMap||null,normalScale:old.normalScale?.clone()||new THREE.Vector2(1,1),metalness:1,roughness:.095,envMapIntensity:1.85,clearcoat:1,clearcoatRoughness:.035,side:old.side});
    mat.onBeforeCompile=shader=>{
     shader.uniforms.nhSlide=reflection.map;shader.uniforms.nhReveal=reflection.amount;shader.uniforms.nhRatio=reflection.ratio;
     shader.uniforms.nhLocal={value:local};shader.uniforms.nhNormal={value:normal};shader.uniforms.nhResolution=reflection.resolution;shader.uniforms.nhWarp=reflection.warp;shader.uniforms.nhAngle=reflection.angle;
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 nhLocal;\nuniform mat3 nhNormal;\nvarying vec3 nhCoinPos;\nvarying vec3 nhCoinNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nnhCoinPos=(nhLocal*vec4(position,1.0)).xyz;\nnhCoinNormal=normalize(nhNormal*normal);');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D nhSlide;\nuniform float nhReveal;\nuniform vec2 nhRatio;\nuniform vec2 nhResolution;\nuniform float nhWarp;\nuniform float nhAngle;\nvarying vec3 nhCoinPos;\nvarying vec3 nhCoinNormal;').replace('#include <tonemapping_fragment>',[
      '#include <tonemapping_fragment>',
      'vec2 nhP=gl_FragCoord.xy/nhResolution-vec2(0.5);',
      'vec3 nhN=normalize(nhCoinNormal);',
      'float nhFace=smoothstep(0.24,0.94,abs(nhN.z));',
      'float nhFresnel=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),3.0);',
      'vec2 nhBend=nhP*(1.0+nhWarp*dot(nhP,nhP)*2.3)+vec2(nhAngle*0.075,0.0)*nhWarp+nhN.xy*nhWarp*0.035;',
      'vec2 nhUV=vec2(0.5)+nhBend*nhRatio;',
      'nhUV=1.0-abs(mod(nhUV,2.0)-1.0);',
      'float nhSoft=nhWarp*0.0038;',
      'vec3 nhImage=texture2D(nhSlide,nhUV).rgb*0.60;',
      'nhImage+=texture2D(nhSlide,clamp(nhUV+vec2(nhSoft,0.0),0.0,1.0)).rgb*0.20;',
      'nhImage+=texture2D(nhSlide,clamp(nhUV-vec2(nhSoft,0.0),0.0,1.0)).rgb*0.20;',
      'float nhMetal=(1.0-nhReveal)*0.32;',
      'nhImage=mix(nhImage,nhImage*vec3(1.0,0.78,0.42),nhMetal);',
      'float nhBlend=nhReveal*nhFace*(1.0-nhFresnel*0.35*(1.0-nhReveal));',
      'gl_FragColor.rgb=mix(gl_FragColor.rgb,nhImage,clamp(nhBlend,0.0,1.0));'
     ].join('\n'));
    };
    mat.customProgramCacheKey=()=> 'nh-original-coin-reflection-v34';
    materials.push(mat);return mat
   };
   mesh.material=Array.isArray(mesh.material)?mesh.material.map(upgrade):upgrade(mesh.material)
  });polished=materials;reflection.map.value=ensureEmpty();reflection.amount.value=0;
 }
 function beginReflection(canvas,W,H){
  if(!canvas||!canvas.width||!canvas.height)return false;
  endReflection();slideTexture=new THREE.CanvasTexture(canvas);slideTexture.colorSpace=THREE.SRGBColorSpace;slideTexture.generateMipmaps=false;slideTexture.minFilter=THREE.LinearFilter;slideTexture.magFilter=THREE.LinearFilter;reflection.map.value=slideTexture;
  reflectionWidth=Math.max(1,W);reflectionHeight=Math.max(1,H);coinQuality.reset();setCoinResolution(Math.min(1536,Math.max(768,Math.min(W,H)*window.NHQuality.ratio(W,H,.85,1.5))));reflectionSerial++;lastKey='';return polished.length>0
 }
 function updateReflection(canvas){if(slideTexture&&canvas){slideTexture.image=canvas;slideTexture.needsUpdate=true;reflectionSerial++;lastKey=''}}
 function endReflection(){reflection.amount.value=0;reflection.warp.value=0;reflection.angle.value=0;reflection.map.value=ensureEmpty();if(slideTexture){slideTexture.dispose();slideTexture=null;if(renderer)setCoinResolution(640);}for(const mat of polished){mat.roughness=.095;mat.envMapIntensity=1.85}reflectionSerial++;lastKey=''}

 function initCoin(){if(renderer||failedInit)return !!renderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});setCoinResolution(640);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,1,.1,20);camera.position.z=4.05;configure(renderer,scene);root=new THREE.Group();scene.add(root);return true}catch(e){failedInit=true;return false}}
 function makeEngraving(asset){const shape=new THREE.Shape();for(let j=0;j<=64;j++){const a=j/64*Math.PI*2,x=Math.sin(a)**3*.46,y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.029;if(j===0)shape.moveTo(x,y);else shape.lineTo(x,y)}const geometry=new THREE.ShapeGeometry(shape),b=new THREE.Box3().setFromObject(asset);const engraveMat=new THREE.MeshStandardMaterial({color:0x9c6423,metalness:.93,roughness:.46,side:THREE.DoubleSide,transparent:true});heart=new THREE.Group();const front=new THREE.Mesh(geometry,engraveMat);front.position.z=b.max.z+.006;const back=new THREE.Mesh(geometry,engraveMat);back.position.z=b.min.z-.006;back.rotation.y=Math.PI;heart.add(front,back);root.add(heart)}
 function loadCoin(){if(loaded||failedInit)return;initCoin();}
 function render(p){if(!loaded){if(coinStarted&&!pending.has('coin'))loadCoin();return null}const amount=slideTexture?Math.max(0,Math.min(1,Number(p.reflection)||0)):0;
 const rr=Math.max(1,Number(p.reflectionRadius)||1),zz=Math.max(.001,Number(p.reflectionScale)||1),warp=Math.max(0,Math.min(1,Number(p.reflectionWarp)||0));
 const k=[Math.round(p.yaw*120),Math.round(p.spin*120),Math.round((p.engrave??1)*8),Math.round(amount*240),slideTexture?Math.round(rr*2):0,slideTexture?Math.round(zz*1000):0,Math.round(warp*200),reflectionSerial].join(':');
 const now=performance.now();if(slideTexture){const q=coinQuality.step(now);const requested=Math.min(2048,Math.max(768,rr*2.72*window.NHQuality.ratio(reflectionWidth,reflectionHeight,q,1.5)));if(!coinResolution||Math.abs(requested-coinResolution)>512)setCoinResolution(requested)}if(k!==lastKey){lastKey=k;last=now;reflection.amount.value=amount;reflection.warp.value=warp;reflection.angle.value=p.yaw||0;
 reflection.ratio.value.set(2.72*rr/(reflectionWidth*zz),2.72*rr/(reflectionHeight*zz));for(const mat of polished){mat.roughness=THREE.MathUtils.lerp(.095,.045,amount);mat.envMapIntensity=THREE.MathUtils.lerp(1.85,2.5,amount)}root.rotation.set(0,p.yaw,p.spin);renderer.render(scene,camera)}return renderer.domElement}
 // The exact user-supplied Sketchfab GLB is kept as a standalone binary.
// Never regenerate, decimate or recolor its original mesh and materials.
 async function installOriginalCoin(){
  const expected='f5dfaaad541be7a4913e6b6245ce2084652e37bccf01741bd130c1840fcb9e76';
  try{
   if(!initCoin())throw Error('WebGL unavailable');
   const url=new URL('./gold_coin.glb?v=f5dfaaad',location.href);
   const response=await fetch(url,{cache:'default'});if(!response.ok)throw Error('gold_coin.glb not found ('+response.status+')');
   const buffer=await response.arrayBuffer();if(buffer.byteLength!==224340)throw Error('Different GLB file size');
   if(globalThis.crypto?.subtle){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==expected)throw Error('Different GLB file checksum')}
   const gltf=await loader.parseAsync(buffer,new URL('./',location.href).href);
   const model=gltf.scene,pivot=new THREE.Group(),asset=new THREE.Group();asset.add(pivot);pivot.add(model);
   // Uploaded GLB is a disk in XZ, with thickness along Y. Face it toward the camera.
   pivot.rotation.x=Math.PI/2;asset.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(pivot),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),span=Math.max(size.x,size.y);
   if(!Number.isFinite(span)||span<=0)throw Error('Empty gold coin mesh');
   pivot.position.sub(center);asset.scale.setScalar(2/span);asset.updateMatrixWorld(true);
   // Preserve the original CC-BY asset material, color, normal data and geometry.
   const old=[...root.children];root.clear();root.add(asset);root.rotation.set(0,0,0);root.updateMatrixWorld(true);polish(asset);
   const geometries=new Set(),materials=new Set();old.forEach(o=>o.traverse(x=>{if(x.isMesh){geometries.add(x.geometry);for(const mat of Array.isArray(x.material)?x.material:[x.material])materials.add(mat)}}));geometries.forEach(g=>g?.dispose());materials.forEach(mat=>mat?.dispose());
   camera.position.z=4.34;camera.updateProjectionMatrix();lastKey='';loaded=true;originalCoinStatus='original';console.info('Moeda original Gold Coin carregada e validada');
  }catch(e){const asset=await fetchAsset('coin');if(asset&&root){root.clear();root.add(asset);root.updateMatrixWorld(true);polish(asset);loaded=true;lastKey='';originalCoinStatus='repository-glb'}else{originalCoinStatus='unavailable';console.warn('Moeda GLB indisponível.',e.message)}}
 }
 window.NHGoldCoin={render,beginReflection,updateReflection,endReflection,get reflectionReady(){return polished.length>0},get modelStatus(){return originalCoinStatus}};let coinStarted=false;window.NHGoldCoin.startStartup=()=>{if(coinStarted)return;coinStarted=true;loadCoin();installOriginalCoin()};if(window.NHStartupGate?.started||!document.documentElement.classList.contains('nh-startup-lock'))window.NHGoldCoin.startStartup()
}
