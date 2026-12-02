import * as THREE from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const font=await new FontLoader().loadAsync('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_regular.typeface.json');
 const glyphs={
 N:[[[0,0],[.21,0],[.21,.64],[.64,0],[.85,0],[.85,1],[.64,1],[.64,.37],[.21,1],[0,1]]],
 O:[[[.17,0],[.68,0],[.85,.17],[.85,.83],[.68,1],[.17,1],[0,.83],[0,.17]],[[.22,.22],[.22,.78],[.63,.78],[.63,.22]]],
 S:[[[0,0],[.69,0],[.85,.16],[.85,.47],[.68,.61],[.22,.61],[.22,.78],[.85,.78],[.85,1],[.17,1],[0,.83],[0,.51],[.17,.39],[.63,.39],[.63,.22],[0,.22]]],
 A:[[[0,0],[.24,0],[.32,.23],[.55,.23],[.63,0],[.88,0],[.53,1],[.35,1]],[[.39,.45],[.44,.68],[.49,.45]]],
 H:[[[0,0],[.23,0],[.23,.4],[.62,.4],[.62,0],[.85,0],[.85,1],[.62,1],[.62,.62],[.23,.62],[.23,1],[0,1]]],
 I:[[[0,0],[.25,0],[.25,1],[0,1]]],
 T:[[[0,.78],[.32,.78],[.32,0],[.55,0],[.55,.78],[.87,.78],[.87,1],[0,1]]],
 R:[[[0,0],[.23,0],[.23,.4],[.34,.4],[.62,0],[.89,0],[.59,.43],[.85,.58],[.85,.83],[.69,1],[0,1]],[[.23,.62],[.23,.78],[.62,.78],[.62,.62]]],
 M:[[[0,0],[.22,0],[.22,.64],[.49,.3],[.76,.64],[.76,0],[.98,0],[.98,1],[.75,1],[.49,.66],[.23,1],[0,1]]],
 K:[[[0,0],[.23,0],[.23,.39],[.62,0],[.91,0],[.43,.51],[.88,1],[.6,1],[.23,.59],[.23,1],[0,1]]],
 E:[[[0,0],[.83,0],[.83,.21],[.23,.21],[.23,.4],[.73,.4],[.73,.61],[.23,.61],[.23,.79],[.83,.79],[.83,1],[0,1]]]
 };
 function polygonPath(points,path){points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();return path}
 function angularText(text,depth){let x=0;const all=[];for(const ch of text.toUpperCase()){if(ch===' '){x+=.43;continue}const base=ch.normalize('NFD').replace(/[\u0300-\u036f]/g,'');const rings=glyphs[base];let shapes,width;
 if(rings){const sh=polygonPath(rings[0],new THREE.Shape());for(const hole of rings.slice(1))sh.holes.push(polygonPath(hole,new THREE.Path()));shapes=[sh];width=Math.max(...rings[0].map(p=>p[0]));if(ch.normalize('NFD').includes('\u0301')){shapes.push(polygonPath([[.34,1.10],[.51,1.10],[.68,1.31],[.46,1.31]],new THREE.Shape()))}}
 else{shapes=font.generateShapes(font.data.glyphs[ch]?ch:base,1.35);width=(font.data.glyphs[ch]?.ha||font.data.glyphs['?'].ha)*1.35/font.data.resolution;}
 for(const sh of shapes){const geo=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1,curveSegments:8});geo.translate(x,0,-depth/2);all.push(geo)}x+=width+.085;}
 if(!all.length)return null;const merged=mergeGeometries(all,false);all.forEach(g=>g.dispose());return merged;
 }


const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0,0);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100),group=new THREE.Group();scene.add(group);
const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.05).texture;scene.environmentIntensity=.17;room.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xdce8f2,0x111820,.27));
const key=new THREE.DirectionalLight(0xeaf4ff,.95);key.position.set(-3,4,6);scene.add(key);
const fill=new THREE.DirectionalLight(0xc5dcf2,.18);fill.position.set(4,1,4);scene.add(fill);
const rim=new THREE.SpotLight(0xb8e3ff,130,0,Math.PI/3,.55,1.3);rim.castShadow=true;rim.shadow.mapSize.set(2048,2048);rim.shadow.camera.near=.2;rim.shadow.camera.far=50;rim.shadow.bias=-.00015;rim.shadow.normalBias=.018;scene.add(rim,rim.target);
const back=new THREE.DirectionalLight(0x9dd9ff,.4);back.position.set(2,2,-4);scene.add(back);
const face=new THREE.MeshStandardMaterial({color:0xe4e8ea,metalness:.12,roughness:.48});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.78}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const glow=new THREE.Mesh(new THREE.PlaneGeometry(32,12),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{power:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float power;void main(){vec2 p=(v-vec2(.5,.38))*vec2(2.0,1.6);float a=exp(-dot(p,p)*12.0);gl_FragColor=vec4(.23,.57,.85,a*.45*power);}' }));glow.position.set(0,2,-5);scene.add(glow);
let mesh=null;const items=new Map(),queue=new Set();let scheduled=false;
const norm=t=>t.replace(/\s+/g,' ').trim();
function wrap(text,w,h){const words=text.split(' ');if(words.length<2||text.length<17)return [text];const lines=[];let line='';const cap=Math.max(12,Math.round(w/Math.max(20,h*.36)));for(const word of words){if(line&&line.length+word.length+1>cap){lines.push(line);line=word}else line+=(line?' ':'')+word}if(line)lines.push(line);return lines;}
function geometryFor(lines){const all=[];lines.forEach((line,i)=>{const g=angularText(line,.32);if(!g)return;g.computeBoundingBox();const b=g.boundingBox;g.translate(-(b.min.x+b.max.x)/2,-i*1.36,0);all.push(g)});if(!all.length)return null;const g=mergeGeometries(all,false);all.forEach(x=>x.dispose());g.computeBoundingBox();g.center();return g}
function draw(h){const item=items.get(h);if(!item||!h.isConnected)return;const r=h.getBoundingClientRect();if(r.width<10||r.height<5)return;const w=Math.round(h.clientWidth||r.width),hh=Math.round(h.clientHeight||r.height),text=norm(h.textContent);if(!text)return;const sig=text+'|'+w+'|'+hh;if(item.sig===sig)return;const lines=wrap(text,w,hh),g=geometryFor(lines);if(!g)return;if(mesh){group.remove(mesh);mesh.geometry.dispose()}mesh=new THREE.Mesh(g,face);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3());floor.position.y=b.min.y-.008;glow.position.set(0,0,-Math.max(3,s.x*.22));glow.scale.set(Math.max(.45,s.x/20),.65,1);rim.position.set(-s.x*.1,Math.max(.85,s.y*.85),-Math.max(2.3,s.x*.19));rim.target.position.set(0,floor.position.y,3.5);
const height=Math.ceil(hh*1.58),ratio=Math.min(1.6,devicePixelRatio||1,1400/w);renderer.setPixelRatio(ratio);renderer.setSize(w,height,false);camera.aspect=w/height;const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));camera.position.set(0,.48,Math.max(4.1,s.x/(2*tan*camera.aspect*.96),s.y/(2*tan*.59)));camera.lookAt(0,-s.y*.14,0);camera.updateProjectionMatrix();renderer.render(scene,camera);
const c=item.canvas;c.width=renderer.domElement.width;c.height=renderer.domElement.height;c.getContext('2d').drawImage(renderer.domElement,0,0);item.sig=sig;h.classList.add('nh-solid-title-ready');}
function enqueue(h){queue.add(h);if(scheduled)return;scheduled=true;requestAnimationFrame(function next(){const el=queue.values().next().value;if(el){queue.delete(el);try{draw(el)}catch(e){console.warn('Título 3D:',e)}}if(queue.size)requestAnimationFrame(next);else scheduled=false})}
const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)enqueue(e.target)}),{rootMargin:'240px'}),ro=new ResizeObserver(entries=>entries.forEach(e=>{if(items.has(e.target))enqueue(e.target)}));
function scan(){for(const h of document.querySelectorAll('#allSlides .scroll-slide>h2, #presentation>.sectionIntro>h2, h1')){if(items.has(h))continue;const c=document.createElement('canvas');c.className='nh-solid-title-canvas';c.setAttribute('aria-hidden','true');h.append(c);items.set(h,{canvas:c,sig:''});io.observe(h);ro.observe(h);}}
scan();new MutationObserver(scan).observe(document.getElementById('allSlides'),{childList:true,subtree:true});
