// Deterministic fixed-step attraction and collision simulation for the phone entrance.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const STEP=1/120,DURATION=3.65;
export function springStep(s,target,dt,omega=13,zeta=.88){
  let remain=clamp(dt,0,.10);
  while(remain>1e-7){const h=Math.min(STEP,remain);s.v+=(omega*omega*(target-s.x)-2*zeta*omega*s.v)*h;s.x+=s.v*h;remain-=h}
  if(Math.abs(s.x-target)<.0004&&Math.abs(s.v)<.007){s.x=target;s.v=0}return s.x;
}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export function makePull(aspect=1.78,seed=2206,count=36,origin={x:.5,y:.5}){
  const random=rng(seed),bodies=[],cx=(origin.x-.5)*aspect,cy=.5-origin.y;
  for(let i=0;i<count;i++){
    const angle=(i/count)*Math.PI*2+(random()-.5)*.37,r=.39+random()*.47;
    const x=clamp(Math.cos(angle)*r*aspect,-aspect*.48,aspect*.48),y=clamp(Math.sin(angle)*r,-.47,.47);
    const solid=i<12,kind=solid?(i%3===0?'card':'chip'):(i%3===0?'glyph':'spark');
    const radius=solid?.027+random()*.026:.006+random()*.012;
    bodies.push({id:i,x:x+cx,y:y+cy,z:.35+random()*.45,vx:(random()-.5)*.045,vy:(random()-.5)*.045,vz:0,angle:random()*6.28,spin:(random()-.5)*2.6,r:radius,mass:solid?1.1+random()*2.3:.18+random()*.36,kind,solid,delay:random()*.33+(solid?.12:0),alive:true,alpha:1,oldX:x+cx,oldY:y+cy,oldZ:.5});
  }
  const panda={x:aspect*.32+cx,y:-.29+cy,z:.74,vx:0,vy:0,vz:0,mass:4.1,r:.10,angle:0,spin:0,delay:.36,alive:true,alpha:1};
  return {aspect,cx,cy,bodies,panda,t:0,acc:0,cam:{x:0,v:0},hits:0,captured:0};
}
function attract(b,s,h,p){
  if(!b.alive)return;
  const t=s.t-b.delay;if(t<0)return;
  b.oldX=b.x;b.oldY=b.y;b.oldZ=b.z;
  const dx=s.cx-b.x,dy=s.cy-b.y,dz=-b.z,dist=Math.hypot(dx,dy,dz);
  const force=(.15+9.5*smooth(.1,2.45,t))/(.30+dist*dist);
  const inv=1/Math.max(dist,.05),mass=1/Math.sqrt(b.mass);
  const swirl=.32*Math.sin(Math.PI*clamp(t/2.7,0,1))*force;
  const damping=Math.exp(-(.95+1.15*smooth(1.5,3,t))*h);
  b.vx=(b.vx+(dx*inv*force-dy*inv*swirl)*mass*h)*damping;
  b.vy=(b.vy+(dy*inv*force+dx*inv*swirl)*mass*h)*damping;
  b.vz=(b.vz+dz*inv*force*mass*h)*damping;
  const speed=Math.hypot(b.vx,b.vy,b.vz),limit=2.85;
  if(speed>limit){const k=limit/speed;b.vx*=k;b.vy*=k;b.vz*=k}
  b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
  b.spin=(b.spin+swirl*.11*h)*Math.exp(-.33*h);b.angle+=b.spin*h;
  const d=Math.hypot(b.x-s.cx,b.y-s.cy,b.z);
  if(d<Math.max(.065,b.r*.78)||b.z<-.045){b.alive=false;b.alpha=0;s.captured++;return}
  b.alpha=1-smooth(.84,1,p);
}
function collide(a,b,s){if(!a.alive||!b.alive)return;let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz),r=a.r+b.r;if(d>=r)return;if(d<1e-7){dx=1;dy=dz=0;d=1e-7}const nx=dx/d,ny=dy/d,nz=dz/d,ia=1/a.mass,ib=1/b.mass,total=ia+ib,penetration=Math.max(0,r-d)*.78;const k=penetration/total;a.x-=nx*k*ia;a.y-=ny*k*ia;a.z-=nz*k*ia;b.x+=nx*k*ib;b.y+=ny*k*ib;b.z+=nz*k*ib;const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny+(b.vz-a.vz)*nz;if(rel<0){const j=-(1+.28)*rel/total;a.vx-=j*ia*nx;a.vy-=j*ia*ny;a.vz-=j*ia*nz;b.vx+=j*ib*nx;b.vy+=j*ib*ny;b.vz+=j*ib*nz;s.hits++}}
export function advancePull(s,dt){
  s.acc+=clamp(dt,0,.15);
  while(s.acc+1e-10>=STEP){s.acc-=STEP;s.t+=STEP;const p=clamp(s.t/DURATION,0,1);for(const b of s.bodies)attract(b,s,STEP,p);attract(s.panda,s,STEP,p);
    const solids=s.bodies.filter(b=>b.solid&&b.alive);if(s.panda.alive)solids.push(s.panda);
    for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++)collide(solids[i],solids[j],s);
    const target=smooth(.37,3.25,s.t);springStep(s.cam,target,STEP,8.5,1);
    s.cam.x=clamp(s.cam.x,0,1);
  }return s;
}
export function project(b,s){const k=.78+.22*clamp(b.z,0,1);return {x:.5+b.x/s.aspect*k,y:.5-b.y*k,scale:k,alpha:b.alpha}}
