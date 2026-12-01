
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const embedded=new URLSearchParams(location.search).has('embed')&&location.pathname.endsWith('cinema-3d.html');
const files={coin:'coin.glb',photos:'photos.glb',camera:'camera.glb',ring:'ring.glb',heart:'heart.glb',server:'server.glb',cloud:'cloud.glb',card:'card.glb',chart:'chart.glb',quest:'quest.glb',trophy:'trophy.glb'};
// Prefer the original, byte-for-byte user assets over the prior resized-texture versions.
const originals={coin:['cc0_-_gold_coin_blank.glb',11437728],photos:['polaroid_photo_sample.glb',5069368],camera:['polaroid_camera.glb',13442792],ring:['gold_ring.glb',980412],heart:['pinkdiamond.glb',27868],server:['server_rack.glb',7859396],cloud:['cloud-3d-icon.glb',289676],card:['credit_card.glb',1651012],chart:['Untitled.glb',12164],quest:['quest_marker.glb',33284],trophy:['trophy_cup_001.glb',892204]};
const loader=new GLTFLoader(),cache=new Map(),pending=new Map(),failed=new Map();
// Load user uploads from the repository root, retaining original material data.
// Also support the original filenames if those are uploaded without renaming.
async function sourceFile(id){
 if(id==='thumbPhone'||id==='thumbStack'||id==='thumbBalance')return new URL('./assets/'+({thumbPhone:'modern-smartphone.glb',thumbStack:'coin-stack.glb',thumbBalance:'gold-balance-scale-66497b.glb'}[id]),location.href).href;
 const [name]=originals[id];
 const paths=[name,files[id],'assets/real-models/'+files[id]];
 for(const path of [...new Set(paths)]){
  const url=new URL('./'+path+'?v=root25',location.href);
  try{const response=await fetch(url,{method:'HEAD',cache:'no-cache'});if(response.ok)return url.href}catch{}
 }
 throw new Error('Modelo não encontrado na raiz: '+id)
}
function configure(renderer,scene){renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.setClearColor(0x000000,0);
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight(0xf8f6ff,0x625a69,.85));scene.environmentIntensity=1.05;for(const [color,power,x,y,z] of [[0xfff9ec,2.2,-4,5,6],[0xd6dcff,1.35,4,2,-4],[0xffe7e9,.8,3,-2,4]]){const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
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
 model.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)for(const k of Object.keys(m)){const tex=m[k];if(tex?.isTexture){tex.anisotropy=8;tex.needsUpdate=true}}});
 return outer
}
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
 const p=sourceFile(id).then(url=>loader.loadAsync(url)).then(async g=>{const asset=normalize(g.scene,id);if(id==='photos')await setPandaPhoto(asset);cache.set(id,asset);failed.delete(id);return asset}).catch(err=>{failed.set(id,performance.now());console.info('Modelo original ainda indisponível:',id);return null}).finally(()=>pending.delete(id));pending.set(id,p);return p
}
const defs={
 5:[['photos',1.19,-.67,.53,.17,-.08],['camera',1.03,.73,-.48,.04,.24]],
 6:[['ring',.88,-.68,.18,.04,.29],['ring',.88,.66,.18,.16,-.29],['heart',.43,0,-.72,.35,0]],
 0:[['heart',1.48,0,0,.05,0],['ring',.75,-.93,-.68,-.25,.55],['ring',.75,.93,-.68,-.25,-.55]],
 7:[['server',1.35,-.54,-.17,0,.35],['cloud',.85,.70,.47,.16,-.22]],
 8:[['card',.72,-.94,.40,.03,-.24],['card',.72,.94,.40,.03,.24],['card',.72,-.94,-.65,.12,.12],['card',.72,.94,-.65,.12,-.12]],
 4:[['chart',1.55,0,0,0,-.24]],
 10:[['quest',1.45,0,0,0,.12]],
 11:[['trophy',1.45,0,0,0,0]]
};
if(embedded){
 let renderer=null,scene=null,camera=null,root=null,lastScene=-1,lastBuilt='',last=0,unavailable=false,active=false,width=0,height=0;const original=document.getElementById('scene');
 function init(){if(renderer)return true;if(unavailable||!original)return false;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.domElement.id='nhRealScene';renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.style.cssText='position:fixed;pointer-events:none;display:none;z-index:-1';original.after(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.1,60);root=new THREE.Group();scene.add(root);configure(renderer,scene);return true}catch(e){unavailable=true;console.warn('GLB renderer unavailable',e);return false}}
 function hide(){if(renderer){renderer.domElement.style.display='none';renderer.domElement.dataset.active='0'}active=false}
 function build(id){const def=defs[id],key=id+':'+def.map(a=>cache.has(a[0])?'1':'0').join('');if(key===lastBuilt)return;lastBuilt=key;root.clear();def.forEach(([name,scale,x,y,z,rot],j)=>{const source=cache.get(name);if(!source)return;const object=source.clone(true);const group=new THREE.Group();group.userData.portalAsset=name;group.add(object);group.position.set(x,y,z);group.rotation.set(0,rot,name==='photos'?.17:j===0?-.035:.035);group.scale.setScalar(scale);root.add(group)})}
 function draw(id,now,quality=.8){const def=defs[id];if(!def){hide();return false}for(const [name] of def)if(!cache.has(name)&&!pending.has(name))fetchAsset(name);
 if(!cache.has(def[0][0])||!init()){hide();return false}
 build(id);const r=original.getBoundingClientRect();if(r.width<4||r.height<4){hide();return false}const cv=renderer.domElement;cv.style.display='block';cv.dataset.active='1';if(width!==Math.round(r.width)||height!==Math.round(r.height)){width=Math.round(r.width);height=Math.round(r.height);Object.assign(cv.style,{left:r.left+'px',top:r.top+'px',width:width+'px',height:height+'px'});renderer.setPixelRatio(Math.max(1,Math.min(1.75,devicePixelRatio||1,1800/Math.max(width,height))));renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.set(0,0,7.6/Math.min(1,camera.aspect));camera.updateProjectionMatrix()}else{cv.style.left=r.left+'px';cv.style.top=r.top+'px'}
 if(id!==lastScene||now-last>1000/30-2||!active){last=now;lastScene=id;active=true;const t=now/1000;root.rotation.y=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.sin(t*.75)*(id===5?.10:.28);root.position.y=Math.sin(t*.95)*.085;root.children.forEach((g,j)=>{g.rotation.x=Math.sin(t*.7+j)*.04});renderer.render(scene,camera)}
 return true}
 
 async function thumbnail(id,w=220,h=180){
  const special={1:[['thumbPhone',1.25,0,0,0,-.25]],2:[['thumbStack',1.30,0,-.10,0,.18]],3:[['thumbBalance',1.35,0,0,0,.12]]};
  const def=defs[id]||special[id];if(!def&&id!==9)return null;
  const all=def?await Promise.all(def.map(a=>fetchAsset(a[0]))):[];if(def&&!all.some(Boolean))return null;
  if(!init())return null;const stage=new THREE.Scene();stage.environment=scene.environment;stage.environmentIntensity=scene.environmentIntensity;
  scene.children.filter(o=>o.isLight).forEach(o=>stage.add(o.clone()));const model=new THREE.Group();stage.add(model);
  if(def){def.forEach(([name,scale,x,y,z,rot],j)=>{const src=all[j];if(!src)return;const obj=src.clone(true);const g=new THREE.Group();g.add(obj);g.position.set(x,y,z);g.scale.setScalar(scale);g.rotation.set(0,rot,name==='photos'?.17:0);model.add(g)})}
  const owned=[];if(id===9){const mat=new THREE.MeshStandardMaterial({color:0xcc82d8,metalness:.8,roughness:.28}),rim=new THREE.MeshStandardMaterial({color:0xf2cadd,metalness:.8,roughness:.27});const horn=new THREE.Mesh(new THREE.CylinderGeometry(.70,.20,1.42,48,1,true),mat);horn.rotation.z=Math.PI/2;const band=new THREE.Mesh(new THREE.TorusGeometry(.70,.045,10,48),rim);band.rotation.y=Math.PI/2;band.position.x=-.71;const handle=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.49,4,12),rim);handle.position.set(.28,-.55,0);handle.rotation.z=.38;model.add(horn,band,handle);owned.push(horn,band,handle)}
  const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(center);const cam=new THREE.PerspectiveCamera(36,w/h,.1,60);cam.position.set(0,0,Math.max(3,Math.max(size.y,size.x/(w/h))*1.95));cam.lookAt(0,0,0);
  const target=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true});target.texture.colorSpace=THREE.SRGBColorSpace;const prev=renderer.getRenderTarget(),pixels=new Uint8Array(w*h*4),prevAlpha=renderer.getClearAlpha();const prevColor=renderer.getClearColor(new THREE.Color());
  try{renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(stage,cam);renderer.readRenderTargetPixels(target,0,0,w,h,pixels);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),image=x.createImageData(w,h);for(let row=0;row<h;row++)image.data.set(pixels.subarray((h-row-1)*w*4,(h-row)*w*4),row*w*4);x.putImageData(image,0,0);return cv}
  finally{renderer.setRenderTarget(prev);renderer.setClearColor(prevColor,prevAlpha);target.dispose();for(const mesh of owned){mesh.geometry.dispose();mesh.material.dispose()}}
 }

 window.NHRealStage={draw,hide,thumbnail,preloadPortal(name){return fetchAsset(name).then(Boolean)},portalAsset(name){const object=cache.get(name);if(!object){fetchAsset(name);return null}const g=active?root?.children.find(x=>x.userData.portalAsset===name):null;let anchor=null,quaternion=null;if(g&&renderer&&camera){root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const r=renderer.domElement.getBoundingClientRect(),center=g.getWorldPosition(new THREE.Vector3()),q=g.getWorldQuaternion(new THREE.Quaternion()),right=new THREE.Vector3(1,0,0).applyQuaternion(q).multiplyScalar(g.getWorldScale(new THREE.Vector3()).x).add(center).project(camera),v=center.clone().project(camera);anchor={x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,r:Math.max(24,Math.hypot((right.x-v.x)*r.width/2,(right.y-v.y)*r.height/2))};quaternion=q.toArray()}return {object:object.clone(true),anchor,quaternion}},planAnchors(){if(!active||lastScene!==8||!renderer||root.children.length!==4)return null;root.updateMatrixWorld(true);const r=renderer.domElement.getBoundingClientRect();return root.children.map(g=>{const v=g.getWorldPosition(new THREE.Vector3()).project(camera);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}})},get active(){return active}};
 // Warm the ring after the first slide, avoiding a competing initial camera download.
 setTimeout(()=>{fetchAsset('ring')},2400);
}else{
 let renderer=null,scene=null,camera=null,root=null,heart=null,loaded=false,failedInit=false,lastKey='',last=0;
 function initCoin(){if(renderer||failedInit)return !!renderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setSize(384,384,false);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,1,.1,20);camera.position.z=4.05;configure(renderer,scene);root=new THREE.Group();scene.add(root);return true}catch(e){failedInit=true;return false}}
 function makeEngraving(asset){const shape=new THREE.Shape();for(let j=0;j<=64;j++){const a=j/64*Math.PI*2,x=Math.sin(a)**3*.46,y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.029;if(j===0)shape.moveTo(x,y);else shape.lineTo(x,y)}const geometry=new THREE.ShapeGeometry(shape),b=new THREE.Box3().setFromObject(asset);const engraveMat=new THREE.MeshStandardMaterial({color:0x9c6423,metalness:.93,roughness:.46,side:THREE.DoubleSide,transparent:true});heart=new THREE.Group();const front=new THREE.Mesh(geometry,engraveMat);front.position.z=b.max.z+.006;const back=new THREE.Mesh(geometry,engraveMat);back.position.z=b.min.z-.006;back.rotation.y=Math.PI;heart.add(front,back);root.add(heart)}
 function loadCoin(){if(loaded||failedInit||!initCoin())return;const asset=new THREE.Group(),metal=new THREE.MeshStandardMaterial({color:new THREE.Color(.96,.69,.19),metalness:.93,roughness:.27}),edge=new THREE.MeshStandardMaterial({color:new THREE.Color(1,.85,.45),metalness:.97,roughness:.23});const disk=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.064/.157,80,1),metal);disk.rotation.x=Math.PI/2;asset.add(disk);for(const sign of [-1,1]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.130/.157,.035*.130/.157,8,80),edge);ring.position.z=sign*.033/.157;asset.add(ring)}root.add(asset);loaded=true;}
 function render(p){if(!loaded){if(!pending.has('coin'))loadCoin();return null}const k=[Math.round(p.yaw*25),Math.round(p.spin*25),Math.round((p.engrave??1)*8)].join(':');const now=performance.now();if(k!==lastKey){lastKey=k;last=now;root.rotation.set(0,p.yaw,p.spin);renderer.render(scene,camera)}return renderer.domElement}
 window.NHGoldCoin={render};loadCoin()
}
