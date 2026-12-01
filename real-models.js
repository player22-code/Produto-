
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const embedded=new URLSearchParams(location.search).has('embed')&&location.pathname.endsWith('cinema-3d.html');
const files={coin:'coin.glb',photos:'photos.glb',camera:'camera.glb',ring:'ring.glb',heart:'heart.glb',server:'server.glb',cloud:'cloud.glb',card:'card.glb',chart:'chart.glb',quest:'quest.glb',trophy:'trophy.glb'};
const loader=new GLTFLoader(),cache=new Map(),pending=new Map(),failed=new Map();
function configure(renderer,scene){renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;renderer.setClearColor(0x000000,0);
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight(0xe8dfff,0x302040,2.2));for(const [color,power,x,y,z] of [[0xffead1,3.6,-4,5,6],[0xa692ff,2.8,4,2,-4],[0xff93bf,1.6,3,-2,4]]){const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
}
function normalize(src,id){const model=src.clone(true),outer=new THREE.Group();outer.add(model);
 if(id==='coin'||id==='card'||id==='quest')model.rotation.y=Math.PI/2;
 if(id==='ring')model.rotation.x=Math.PI/2;
 model.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),span=Math.max(size.x,size.y,size.z);if(!Number.isFinite(span)||span<1e-8)throw Error('empty '+id);
 model.position.sub(center);outer.scale.setScalar(2/span);outer.updateMatrixWorld(true);
 return outer
}
function fetchAsset(id){if(cache.has(id))return Promise.resolve(cache.get(id));if(pending.has(id))return pending.get(id);if(failed.has(id)&&performance.now()-failed.get(id)<30000)return Promise.resolve(null);
 const p=loader.loadAsync(new URL('./assets/real-models/'+files[id],location.href).href).then(g=>{const asset=normalize(g.scene,id);cache.set(id,asset);failed.delete(id);return asset}).catch(err=>{failed.set(id,performance.now());console.info('Modelo original ainda indisponível:',id);return null}).finally(()=>pending.delete(id));pending.set(id,p);return p
}
const defs={
 5:[['photos',1.05,-.60,.46,.15,-.14],['camera',1.03,.67,-.48,.04,.28]],
 6:[['ring',.88,-.68,.18,.04,.29],['ring',.88,.66,.18,.16,-.29],['heart',.43,0,-.72,.35,0]],
 0:[['heart',1.48,0,0,.05,0],['ring',.75,-.93,-.68,-.25,.55],['ring',.75,.93,-.68,-.25,-.55]],
 7:[['server',1.35,-.54,-.17,0,.35],['cloud',.85,.70,.47,.16,-.22]],
 8:[['card',.72,-.94,.40,.03,-.24],['card',.72,.94,.40,.03,.24],['card',.72,-.94,-.65,.12,.12],['card',.72,.94,-.65,.12,-.12]],
 4:[['chart',1.55,0,0,0,-.24]],
 10:[['quest',1.45,0,0,0,.12]],
 11:[['trophy',1.45,0,0,0,0]]
};
const planColors=[0xa1c5ed,0xc580c2,0x8f77d3,0xd8b36c],planNames=['Gratuito','Amor Essencial','Mais Memórias','Sem Limites'];
function cardTexture(j){const c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,512,320),col=['#304e70','#823b6d','#483681','#735229'][j];g.addColorStop(0,col);g.addColorStop(1,'#151122');x.fillStyle=g;x.fillRect(0,0,512,320);x.fillStyle='#f8e4f3';x.font='bold 23px system-ui';x.fillText('NOSSA HISTÓRIA',30,45);x.font='bold 34px system-ui';x.fillText(planNames[j],30,169);x.font='22px system-ui';x.fillText(['3 fotos · grátis','20 fotos · R$ 8,90','50 fotos · R$ 19,90','Ilimitadas* · R$ 19,90/mês'][j],30,222);x.font='40px system-ui';x.fillText('♡',442,65);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex}
function planCard(obj,j){const root=obj.clone(true);root.traverse(m=>{if(!m.isMesh)return;const n=(m.material?.name||'').toLowerCase();if(/number|card_face|inside|material$/.test(n))m.visible=false;else{m.material=m.material.clone();m.material.map=null;m.material.color.setHex(planColors[j]);m.material.metalness=.75;m.material.roughness=.3}});
 const b=new THREE.Box3().setFromObject(root),s=b.getSize(new THREE.Vector3());const label=new THREE.Mesh(new THREE.PlaneGeometry(s.x*.93,s.y*.93),new THREE.MeshStandardMaterial({map:cardTexture(j),metalness:.35,roughness:.42,side:THREE.DoubleSide}));label.position.z=b.max.z+.012;const group=new THREE.Group();group.add(root,label);return group}
if(embedded){
 let renderer=null,scene=null,camera=null,root=null,lastScene=-1,lastBuilt='',last=0,unavailable=false,active=false,width=0,height=0;const original=document.getElementById('scene');
 function init(){if(renderer)return true;if(unavailable||!original)return false;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.domElement.id='nhRealScene';renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.style.cssText='position:fixed;pointer-events:none;display:none;z-index:-1';original.after(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.1,60);root=new THREE.Group();scene.add(root);configure(renderer,scene);return true}catch(e){unavailable=true;console.warn('GLB renderer unavailable',e);return false}}
 function hide(){if(renderer){renderer.domElement.style.display='none';renderer.domElement.dataset.active='0'}active=false}
 function build(id){const def=defs[id],key=id+':'+def.map(a=>cache.has(a[0])?'1':'0').join('');if(key===lastBuilt)return;lastBuilt=key;root.clear();def.forEach(([name,scale,x,y,z,rot],j)=>{const source=cache.get(name);if(!source)return;const object=name==='card'?planCard(source,j):source.clone(true);const group=new THREE.Group();group.add(object);group.position.set(x,y,z);group.rotation.set(0,rot,j===0?-.035:.035);group.scale.setScalar(scale);root.add(group)})}
 function draw(id,now,quality=.8){const def=defs[id];if(!def){hide();return false}for(const [name] of def)if(!cache.has(name)&&!pending.has(name))fetchAsset(name);
 if(!cache.has(def[0][0])||!init()){hide();return false}
 build(id);const r=original.getBoundingClientRect();if(r.width<4||r.height<4){hide();return false}const cv=renderer.domElement;cv.style.display='block';cv.dataset.active='1';if(width!==Math.round(r.width)||height!==Math.round(r.height)){width=Math.round(r.width);height=Math.round(r.height);Object.assign(cv.style,{left:r.left+'px',top:r.top+'px',width:width+'px',height:height+'px'});renderer.setPixelRatio(Math.min(1.25,devicePixelRatio||1,Math.max(.7,quality)));renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.set(0,0,7.6/Math.min(1,camera.aspect));camera.updateProjectionMatrix()}else{cv.style.left=r.left+'px';cv.style.top=r.top+'px'}
 if(id!==lastScene||now-last>1000/30-2||!active){last=now;lastScene=id;active=true;const t=now/1000;root.rotation.y=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.sin(t*.75)*.28;root.position.y=Math.sin(t*.95)*.085;root.children.forEach((g,j)=>{g.rotation.x=Math.sin(t*.7+j)*.04});renderer.render(scene,camera)}
 return true}
 window.NHRealStage={draw,hide,get active(){return active}};
}else{
 let renderer=null,scene=null,camera=null,root=null,heart=null,loaded=false,failedInit=false,lastKey='',last=0;
 function initCoin(){if(renderer||failedInit)return !!renderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setSize(224,224,false);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,1,.1,20);camera.position.z=4.05;configure(renderer,scene);root=new THREE.Group();scene.add(root);return true}catch(e){failedInit=true;return false}}
 function makeEngraving(asset){const shape=new THREE.Shape();for(let j=0;j<=64;j++){const a=j/64*Math.PI*2,x=Math.sin(a)**3*.46,y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.029;if(j===0)shape.moveTo(x,y);else shape.lineTo(x,y)}const geometry=new THREE.ShapeGeometry(shape),b=new THREE.Box3().setFromObject(asset);const engraveMat=new THREE.MeshStandardMaterial({color:0x9c6423,metalness:.93,roughness:.46,side:THREE.DoubleSide,transparent:true});heart=new THREE.Group();const front=new THREE.Mesh(geometry,engraveMat);front.position.z=b.max.z+.006;const back=new THREE.Mesh(geometry,engraveMat);back.position.z=b.min.z-.006;back.rotation.y=Math.PI;heart.add(front,back);root.add(heart)}
 async function loadCoin(){if(loaded||failedInit)return;const asset=await fetchAsset('coin');if(!asset||!initCoin())return;root.add(asset.clone(true));makeEngraving(asset);loaded=true}
 function render(p){if(!loaded){if(!pending.has('coin'))loadCoin();return null}const k=[Math.round(p.yaw*25),Math.round(p.spin*25),Math.round((p.engrave??1)*8)].join(':');const now=performance.now();if(k!==lastKey&&(now-last>1000/25-2||lastKey==='')){lastKey=k;last=now;root.rotation.set(0,p.yaw,p.spin);heart.visible=(p.engrave??1)>.02;heart.children.forEach(m=>m.material.opacity=p.engrave??1);renderer.render(scene,camera)}return renderer.domElement}
 window.NHGoldCoin={render};loadCoin()
}
