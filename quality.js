(()=>{
'use strict';
// Native 4K ceiling, including portrait displays. Never upscale bitmap assets.
const limit=3840*2160;
function ratio(w,h,quality=1,oversample=1.5){
 w=Math.max(1,w);h=Math.max(1,h);
 const native=Math.max(1,Math.min(3,devicePixelRatio||1)),target=Math.max(native,oversample);
 return Math.min(target,3840/Math.max(w,h),2160/Math.min(w,h),Math.sqrt(limit/(w*h)))*Math.max(.45,Math.min(1,quality));
}
function controller(initial=.8){let q=initial,avg=16.7,slow=0,fast=0,last=0,updated=0;return {get value(){return q},step(now,cost=0){if(last){const dt=now-last;if(dt>0&&dt<150){avg=avg*.94+dt*.06;if(avg>23||cost>20){slow++;fast=0}else if(avg<18.8&&cost<12){fast++;slow=Math.max(0,slow-1)}else{slow=Math.max(0,slow-1);fast=0}if(now-updated>800&&slow>=18){q=Math.max(.5,Math.round((q-.1)*100)/100);slow=fast=0;updated=now}else if(now-updated>2500&&fast>=150){q=Math.min(1,Math.round((q+.05)*100)/100);slow=fast=0;updated=now}}}last=now;return q},reset(){last=0;slow=fast=0;avg=16.7},get interval(){return avg>28?1000/30:1000/60}}}
window.NHQuality={ratio,controller,maxPixels:limit,build:36};
})();