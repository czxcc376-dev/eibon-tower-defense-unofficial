/* Independent pose drawings for the original black-box anomaly adaptation. */
(function(root){
  'use strict';
  const manifest={"version":"20261110-multiply-c-1","source":"imagegen independently redrawn poses","clips":{"walk":{"file":"walk.webp","cell":384,"columns":4,"frames":8,"durations":[125,125,125,125,125,125,125,125],"seconds":1.0,"baseHeight":160,"frameAnchors":[[192,261.0],[192,262.0],[192,269.0],[192,251.0],[192,244.0],[192,229.0],[192,250.0],[192,253.0]],"frameBounds":[[57,101,343,261],[83,100,324,278],[100,106,320,269],[66,90,323,251],[57,88,340,244],[68,81,327,230],[55,100,349,250],[59,101,345,253]],"loop":true,"uniqueFrames":8},"idle":{"file":"idle.webp","cell":384,"columns":4,"frames":4,"durations":[260,260,260,260],"seconds":1.04,"baseHeight":160,"frameAnchors":[[192,254.0],[192,254.0],[192,252.0],[192,255.0]],"frameBounds":[[58,101,343,255],[53,95,348,254],[55,95,349,252],[59,100,344,255]],"loop":true,"uniqueFrames":4},"hurt":{"file":"hurt.webp","cell":384,"columns":4,"frames":4,"durations":[70,70,70,70],"seconds":0.28,"baseHeight":160,"frameAnchors":[[192,252.0],[192,261.0],[192,255.0],[192,254.0]],"frameBounds":[[68,95,335,252],[67,105,341,261],[66,99,336,255],[58,100,345,255]],"loop":false,"uniqueFrames":4},"attack":{"file":"attack.webp","cell":384,"columns":4,"frames":8,"durations":[75,75,75,75,75,75,75,75],"seconds":0.6,"baseHeight":160,"frameAnchors":[[192,261.0],[192,262.0],[192,270.0],[192,262.0],[192,250.0],[192,242.0],[192,252.0],[192,304.0]],"frameBounds":[[57,100,341,261],[94,97,328,277],[91,109,306,271],[24,87,305,266],[16,78,303,253],[45,82,304,244],[57,98,337,252],[59,99,345,304]],"loop":false,"uniqueFrames":8},"cast":{"file":"cast.webp","cell":384,"columns":4,"frames":8,"durations":[160,160,160,160,160,160,160,160],"seconds":1.28,"baseHeight":160,"frameAnchors":[[192,255.0],[192,304.0],[192,258.0],[192,257.0],[192,259.0],[192,275.0],[192,259.0],[192,255.0]],"frameBounds":[[58,101,343,255],[56,91,341,304],[54,80,332,258],[59,48,324,258],[62,63,321,259],[61,60,330,275],[57,93,332,259],[58,101,345,255]],"loop":false,"uniqueFrames":8}}},states=new WeakMap(),stats={draws:0,poses:{},errors:0};
  const base=new URL('assets/multiply-c-v1/',document.currentScript?.src||document.baseURI);
  const assets=root.EibonAssets.group(base,Object.values(manifest.clips).map(c=>c.file),{label:'增殖的 C 动画',onError:()=>stats.errors++});
  const load=file=>assets.get(file),ready=assets.ready,prepare=()=>assets.prepare();
  const clamp=x=>Math.max(0,Math.min(1,x));
  function frameFor(e,time=0,{reducedMotion=false,frozen=false}={}){
    if(e.kind!=='multiplyC'&&!e.presenceChild)return null;
    let s=states.get(e);
    if(!s||time<s.last){s={last:time,clock:0,start:0,key:null,frame:null,remaining:0,x:e.x,walkUntil:-1};states.set(e,s);}
    const dt=Math.max(0,time-s.last);if(!frozen)s.clock+=dt;s.last=time;
    if(frozen&&s.frame)return s.frame;
    if(!frozen&&Number.isFinite(e.x)&&Number.isFinite(s.x)&&Math.abs(e.x-s.x)>.00001)s.walkUntil=s.clock+.17;
    s.x=e.x;
    let key='idle',pose='idle',fixed=null;
    if(e.presenceCast){key='cast';pose='windup';fixed=Math.min(3,Math.floor(clamp(1-e.presenceCast.remaining/e.presenceCast.total)*4));}
    else if(e.presenceReleaseUntil>time){key='cast';pose='release';fixed=4+Math.min(1,Math.floor(clamp(1-(e.presenceReleaseUntil-time)/.45)*2));}
    else if(e.presenceRecoveryUntil>time){key='cast';pose='recover';const remaining=e.presenceRecoveryUntil-time;fixed=remaining>.6?3:remaining>.3?6:7;}
    else if(e.hurt>0){key=pose='hurt';}
    else if(e.anim>0){key=pose='attack';}
    else if(e.moving===true||s.clock<s.walkUntil){key=pose='walk';}
    const remaining=key==='hurt'?(e.hurt||0):key==='attack'?(e.anim||0):0;
    if(key!==s.key||remaining>s.remaining+.06){s.start=s.clock;s.duration=Math.max(.01,remaining);}
    s.key=key;s.remaining=remaining;
    const clip=manifest.clips[key],loop=key==='walk'||key==='idle';
    const elapsed=loop?(s.clock-s.start)%clip.seconds:Math.min(clip.seconds,s.clock-s.start);
    let index=fixed??Math.min(clip.frames-1,Math.floor(elapsed/(clip.seconds/clip.frames)));
    if(fixed===null&&remaining>0)index=Math.min(clip.frames-1,Math.floor(clamp(1-remaining/s.duration)*clip.frames));
    if(reducedMotion)index=key==='cast'?Math.min(index,4):key==='attack'?4:key==='hurt'?1:0;
    s.frame={key,pose,index,clip};return s.frame;
  }
  function draw(c,e,{x=0,y=0,h=84,time=0,reducedMotion=false,frozen=false,alpha=1}={}){
    const f=frameFor(e,time,{reducedMotion,frozen});if(!f||!Number.isFinite(h)||h<=0)return false;
    const resource=load(f.clip.file);if(!resource.ready)return false;
    const a=f.clip.frameAnchors[f.index],k=h*(e.presenceChild?.54:1)/f.clip.baseHeight,z=f.clip.cell;
    c.save();c.globalAlpha*=alpha;c.drawImage(resource.image,(f.index%4)*z,Math.floor(f.index/4)*z,z,z,x-a[0]*k,y-a[1]*k,z*k,z*k);c.restore();
    stats.draws++;stats.poses[f.pose]=(stats.poses[f.pose]||0)+1;return true;
  }
  root.EibonMultiplyArt={manifest,ready,prepare,draw,frameFor,stats};
})(window);
