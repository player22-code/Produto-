/* High-resolution smoke shading. The coarse fluid field drives continuous
 * advected fine detail; no enlarged low-resolution smoke sprites. */
(()=>{"use strict";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const VS=`attribute vec2 a; varying vec2 v; void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
const FS=`precision highp float;
varying vec2 v;uniform sampler2D field,detail;uniform vec2 grid;uniform vec3 tint;uniform float clock,layer,zoom,wind;
vec3 density(vec2 p){vec4 f=texture2D(field,clamp(p,0.,1.));return vec3((exp(mix(f.r,f.g,layer)*2.83321334)-1.),(f.ba*2.-1.)*.55);}
float octaves(vec2 p){return .50*texture2D(detail,p).r+.25*texture2D(detail,mat2(.8,.6,-.6,.8)*p*2.03).g+.15*texture2D(detail,p*4.13).b+.10*texture2D(detail,mat2(.6,-.8,.8,.6)*p*8.11).r;}
void main(){
vec2 uv=v;vec3 d=density(uv);vec2 vel=d.yz;
vec2 p=(uv-.5)*vec2(grid.x/grid.y,1.);
vec2 travel=vel*.37+vec2(.003,-.002)*clock;
vec2 q=(p-travel)*1.85+vec2(layer*.71,layer*.39);
vec2 curl=vec2(octaves(q*.65+vec2(clock*.016,1.7)),octaves(q*.65+vec2(3.7,-clock*.014)))-.5;
q+=curl*(.22+wind*.025);
float n=octaves(q),filament=texture2D(detail,q*5.2+curl*.38).g;
float fine=smoothstep(.21,.79,n*.85+filament*.15);
vec2 warp=curl*.018+vel*.014;
float base=density(uv+warp).x;
float den=pow(max(base,0.),.76)*mix(.34,1.55,fine);
float shade=density(uv+warp+vec2(-.018,-.022)).x;
float lit=clamp(.67+(den-shade)*.18+n*.26,.35,1.23);
float rim=clamp((base-shade)*.35,0.,.30);
vec3 color=mix(tint*vec3(.45,.45,.49),mix(tint,vec3(.82,.85,.91),.36),lit*.73)+rim*.20;
color*=.88+.17*fine;
vec2 edge=min(uv,1.-uv)*vec2(grid.x/grid.y,1.);
float fade=smoothstep(0.,.09,min(edge.x,edge.y));
float a=(1.-exp(-den*mix(1.46,1.02,layer)))*fade*mix(.86,.92,layer)*mix(1.,.15,zoom);
gl_FragColor=vec4(color,clamp(a,0.,1.));
}`;
function makeDetail(){
 const N=256,arr=new Uint8Array(N*N*4),lattice=(x,y,k)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k+1,1013904223);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let k=0;k<4;k++){let v=0,sum=0;for(let o=0;o<4;o++){let cells=(4+k*2)*(1<<o),X=x/N*cells,Y=y/N*cells,ix=Math.floor(X),iy=Math.floor(Y),u=smooth(X-ix),w=smooth(Y-iy),a=1/(1<<o);const h=(i,j)=>lattice((i+cells)%cells,(j+cells)%cells,k+o*4);v+=a*lerp(lerp(h(ix,iy),h(ix+1,iy),u),lerp(h(ix,iy+1),h(ix+1,iy+1),u),w);sum+=a}arr[(y*N+x)*4+k]=Math.round(v/sum*255)}
 return arr
}
let detailData=null;
function create(canvas,layer){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:"high-performance"});if(!gl)return null;
 function shader(kind,src){const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VS),fs=shader(gl.FRAGMENT_SHADER,FS);gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const un={};for(const key of ["field","detail","grid","tint","clock","layer","zoom","wind"])un[key]=gl.getUniformLocation(prog,key);
 function tex(unit,repeat){gl.activeTexture(gl.TEXTURE0+unit);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);return t}
 const ft=tex(0,false),nt=tex(1,true);if(!detailData)detailData=makeDetail();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,detailData);
 gl.uniform1i(un.field,0);gl.uniform1i(un.detail,1);gl.uniform1f(un.layer,layer);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 let gw=0,gh=0,dead=false;const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();dead=true});canvas.addEventListener("webglcontextrestored",()=>{canvas.dataset.smokeLost="true"});
 return {max,draw(data,w,h,W,H,t,tint,zoom,wind){if(dead)return false;if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}gl.viewport(0,0,W,H);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ft);if(gw!==w||gh!==h){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gw=w;gh=h}else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
 gl.uniform2f(un.grid,w,h);gl.uniform3f(un.tint,tint[0]/255,tint[1]/255,tint[2]/255);gl.uniform1f(un.clock,t%4096);gl.uniform1f(un.zoom,zoom?1:0);gl.uniform1f(un.wind,wind||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return true}}
}
window.NHSmokeDetail={create};
})();