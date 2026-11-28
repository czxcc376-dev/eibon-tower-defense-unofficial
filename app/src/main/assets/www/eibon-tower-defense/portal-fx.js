(function(root){
  'use strict';
  const manifest={"version":"20261109-portal-fx-1","clips":{"open":{"file":"open.webp","cell":256,"columns":4,"frames":16,"durations":[80,80,80,80,80,80,80,80,80,80,80,80,80,80,80,80],"seconds":1.28,"baseHeight":233.0,"frameAnchors":[[132.0,217.0],[132.0,219.5],[132.0,221.0],[132.0,223.5],[132.0,226.5],[132.0,230.5],[132.0,236.5],[132.0,241.0],[132.0,243.5],[132.0,244.5],[132.0,245.0],[132.0,246.5],[132.0,247.0],[132.0,246.5],[132.0,246.5],[132.0,247.5]],"loop":false,"sourceSHA256":"c02f8cf320ce4d8af3d5788e5c286c0f9a0d20efd47ce31216ca63d10243b9fc"},"loop":{"file":"loop.webp","cell":256,"columns":4,"frames":16,"durations":[70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70],"seconds":1.12,"baseHeight":226.0,"frameAnchors":[[131.75,241.5],[131.75,241.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.5],[131.75,242.0],[131.75,242.5],[131.75,242.5]],"loop":true,"sourceSHA256":"026b5d906046e7dd156abdd533bb7e4f298490db7e4ecfd2dc7b0f7811138a0f"},"close":{"file":"close.webp","cell":256,"columns":4,"frames":12,"durations":[60,60,60,60,60,60,60,60,60,60,60,60],"seconds":0.72,"baseHeight":181.5,"frameAnchors":[[130.25,224.5],[130.25,223.5],[130.25,222.0],[130.25,221.0],[130.25,221.5],[130.25,220.5],[130.25,219.5],[130.25,218.5],[130.25,217.5],[130.25,217.0],[130.25,136.0],[130.25,224.5]],"loop":false,"sourceSHA256":"1d78af82c64f70ddf9fc6790a7db0615f59516ceaa002b298bb9593b31cef851"},"burst":{"file":"burst.webp","cell":256,"columns":4,"frames":12,"durations":[50,50,50,50,50,50,50,50,50,50,50,50],"seconds":0.6,"baseHeight":177.0,"frameAnchors":[[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5],[126.5,120.5]],"loop":false,"sourceSHA256":"6791215be699f343a2b00616411154d11ca0abdf7454a801041df8fa66c9a0cc"}}};
  const base=new URL('./assets/portal-fx-v1/',document.currentScript?.src||new URL('/eibon-tower-defense/portal-fx.js',root.location.href));
  const assets=root.EibonAssets.group(base,Object.values(manifest.clips).map(c=>c.file),{label:'传送特效'});
  const load=c=>assets.get(c.file),ready=assets.ready,prepare=()=>assets.prepare();
  const clamp=p=>Math.max(0,Math.min(1,p));
  function frameFor(key,seconds=0,{progress=null,reducedMotion=false}={}){
    const clip=manifest.clips[key];if(!clip)return null;
    let index=0,ms=(clip.loop?((seconds%clip.seconds)+clip.seconds)%clip.seconds:Math.max(0,seconds))*1000;
    if(progress!==null)index=Math.min(clip.frames-1,Math.floor(clamp(progress)*clip.frames));
    else {for(;index<clip.frames-1;index++){ms-=clip.durations[index];if(ms<0)break;}}
    if(reducedMotion)index=key==='burst'?4:key==='open'?clip.frames-1:key==='close'?Math.min(clip.frames-1,index):0;
    return {clip,index,key};
  }
  function draw(c,key,{x=0,y=0,h=90,seconds=0,progress=null,reducedMotion=false,flip=false,alpha=1}={}){
    const f=frameFor(key,seconds,{progress,reducedMotion});if(!f||h<=0||!Number.isFinite(h))return false;
    const entry=load(f.clip);if(!entry.ready)return false;
    const a=f.clip.frameAnchors[f.index],s=h/f.clip.baseHeight,z=f.clip.cell;
    c.save();c.globalAlpha*=alpha;c.translate(x,y);if(flip)c.scale(-1,1);
    c.drawImage(entry.image,(f.index%4)*z,Math.floor(f.index/4)*z,z,z,-a[0]*s,-a[1]*s,z*s,z*s);c.restore();return true;
  }
  function transit(e,reducedMotion=false){
    const v=e.portalTransit;if(!v||v.elapsed>=v.total||reducedMotion)return null;
    const p=clamp(v.elapsed/v.total),out=p>=.45,q=out?(p-.45)/.55:p/.45,ease=1-Math.pow(1-q,3);
    return {progress:p,x:out?v.exit+(v.to-v.exit)*ease:v.from+(v.entry-v.from)*q,alpha:out?ease:1-q*.92,sx:out?.08+.92*ease:1-q*.92,sy:out?1.12-.12*ease:1+q*.12};
  }
  root.EibonPortalFX={manifest,ready,prepare,frameFor,draw,transit};
})(window);
