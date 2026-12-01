import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
// WebGL portal: original models, true perspective projection and camera travel.
// HTML presentation is composited into the projected exit opening; no video.
const E=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10)},mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const modes={ring:{asset:'ring',center:[0,0,-.21],radius:.865,front:.22},lens:{asset:'camera',center:[.040,.275,.43],radius:.111,front:.61},photo:{asset:'photos',center:[0,.132,-.035],half:[.704,.728],front:.062}};
let renderer,scene,camera,group,env,canvas,job=null,dead=false,lastRender=0;function render3D(){const now=performance.now();if(now-lastRender>=30||lastRender===0){renderer.render(scene,camera);lastRender=now}}
function init(host,W,H){
 if(dead)return false;
 try{if(!renderer){renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.setClearColor(0,0);canvas=renderer.domElement;canvas.className='nhPortal3DCanvas';canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none';scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.006,16000);group=new THREE.Group();scene.add(group);
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();env=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();scene.environment=env.texture;scene.add(new THREE.HemisphereLight(0xf5eaff,0x493454,1.3));for(const [col,p,x,y,z] of [[0xfff0d9,2.6,3,6,8],[0xbcacff,1.7,-4,3,2],[0xffc7e8,1.3,1,-2,-5]]){const light=new THREE.DirectionalLight(col,p);light.position.set(x,y,z);scene.add(light)}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true});
 }host.append(canvas);lastRender=0;canvas.hidden=false;canvas.style.opacity='1';renderer.setPixelRatio(Math.max(.32,Math.min(.9,900/Math.max(W,H))));renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();return true}catch(e){console.warn('Portal 3D',e);dead=true;return false}
}
function clear(){if(job){for(const obj of job.owned||[]){obj.geometry?.dispose();obj.material?.dispose()}group?.clear();job=null}if(canvas){canvas.hidden=true;canvas.remove()}}
function pointsFor(m){const [cx,cy,z]=m.center;if(m.half){const [x,y]=m.half;return [[cx-x,cy-y,z],[cx+x,cy-y,z],[cx+x,cy+y,z],[cx-x,cy+y,z]]}return Array.from({length:80},(_,j)=>{const a=j*2*Math.PI/80;return[cx+Math.cos(a)*m.radius,cy+Math.sin(a)*m.radius,z]})}
function opticalBarrel(m,owned){const optic=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:0x25222b,metalness:.92,roughness:.22,side:THREE.DoubleSide});
 // Lens casing from the real camera remains intact; these are the inner optical collars.
 for(let j=0;j<3;j++){const rr=.124-j*.003,collar=new THREE.Mesh(new THREE.TorusGeometry(rr,.008,10,72),mat.clone());collar.position.set(m.center[0],m.center[1],m.front-.035-j*.056);optic.add(collar);owned.push(collar)}
 group.add(optic);mat.dispose()
}
function startModel(mode,source,host,W,H){clear();const m=modes[mode];if(!source?.object||!m||!init(host,W,H))return false;
 const model=source.object;group.add(model);group.position.set(0,0,0);group.rotation.set(0,0,0);group.scale.setScalar(1);const owned=[];if(mode==='lens')opticalBarrel(m,owned);
 const a=source.anchor||{x:W*.72,y:H*.49,r:Math.min(W,H)*.20},f=H/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))),d=clamp(f/Math.max(24,a.r),2.9,22);
 const startQ=source.quaternion?new THREE.Quaternion(...source.quaternion):new THREE.Quaternion().setFromEuler(new THREE.Euler(.10,-.45,.12));
 job={type:mode,m,points:pointsFor(m),a,W,H,f,d,startQ,identity:new THREE.Quaternion(),owned};return true
}
function startLetter(geo,host,W,H){clear();if(!geo?.points?.length||!init(host,W,H))return false;
 const unit=Math.max(geo.right-geo.left,geo.bottom-geo.top,4),shape=geo.points.map(([x,y])=>[(x-geo.px)/unit,(geo.py-y)/unit]),depth=.38;
 const positions=[];for(let k=0;k<shape.length;k++){const a=shape[k],b=shape[(k+1)%shape.length];positions.push(a[0],a[1],0,b[0],b[1],0,a[0],a[1],-depth,b[0],b[1],0,b[0],b[1],-depth,a[0],a[1],-depth)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();const material=new THREE.MeshStandardMaterial({color:0xd9c4ec,metalness:.48,roughness:.28,side:THREE.DoubleSide});const wall=new THREE.Mesh(g,material);group.add(wall);group.rotation.set(0,0,0);group.position.set(0,0,0);group.scale.setScalar(1);
 const f=H/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)));job={type:'letter',W,H,f,unit,depth,geo,points:shape.map(([x,y])=>[x,y,-depth]),owned:[wall]};return true
}
function project(points,W,H){group.updateMatrixWorld(true);camera.updateMatrixWorld(true);return points.map(p=>{const v=new THREE.Vector3(...p).applyMatrix4(group.matrixWorld).project(camera);return [clamp((v.x+1)*W*.5,-W*3,W*4),clamp((1-v.y)*H*.5,-H*3,H*4)]})}
function result(points,p,W,H){if(!points.every(a=>a.every(Number.isFinite)))return null;const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]),lo=Math.min(...xs),hi=Math.max(...xs),top=Math.min(...ys),bot=Math.max(...ys);return{points,cx:(lo+hi)/2,cy:(top+bot)/2,w:Math.max(1,hi-lo),h:Math.max(1,bot-top),done:p>=.955}}
function drawModel(p){if(!job||job.type==='letter'||dead)return null;const {m,a,W,H,f,d,startQ,identity,points}=job;
 const turn=E(p/.32),center=E(p/.31),push=E((p-.15)/.78);group.quaternion.copy(startQ).slerp(identity,turn);
 const focus=new THREE.Vector3(...m.center);const aim=focus.clone().multiplyScalar(turn);
 const near=.012;const distance=Math.exp(mix(Math.log(d-m.center[2]),Math.log(near),push));const z=m.center[2]+distance;const initialX=(a.x-W*.5)*d/f,initialY=(H*.5-a.y)*d/f;
 // Move laterally to align the optical axis, then travel through the object.
 camera.position.set(aim.x-initialX*(1-center),aim.y-initialY*(1-center),z);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);
 canvas.style.opacity=String(E(p/.11)*(1-E((p-.90)/.095)));render3D();
 return result(project(points,W,H),p,W,H)
}
function drawLetter(p,cx,cy,scale){if(!job||job.type!=='letter'||dead)return null;const {W,H,f,unit,depth,points}=job;
 const front=f/(unit*scale),enter=E((p-.66)/.265),z=mix(front,-depth+.009,enter),dist=Math.max(.009,z+depth);
 // Preserve the existing glyph's screen position exactly while revealing its actual inner extrusion.
 camera.position.set(-(cx-W*.5)*Math.max(.009,front)/f,-(H*.5-cy)*Math.max(.009,front)/f,z);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);
 canvas.style.opacity=String(E((p-.08)/.17)*(1-E((p-.90)/.095)));render3D();
 return result(project(points,W,H),p,W,H)
}
window.NHPortal3D={startModel,startLetter,drawModel,drawLetter,clear,get active(){return !!job&&!dead}};
