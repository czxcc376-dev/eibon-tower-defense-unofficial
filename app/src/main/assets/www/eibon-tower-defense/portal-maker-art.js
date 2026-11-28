/* Native transparent GIF drawings, packaged without changing their artwork. */
(function(root){
  'use strict';
  const manifest={"version":"20261109-portal-native-1","clips":{"idle":{"file":"idle.webp","cell":256,"columns":4,"frames":12,"durations":[80,80,80,80,80,80,80,80,80,80,80,80],"seconds":0.96,"baseHeight":212.5,"frameAnchors":[[138.0,238.5],[138.0,238.5],[138.0,238.5],[138.0,238.5],[138.0,238.5],[138.0,238.5],[138.0,238.5],[138.0,238.5],[138.0,239.0],[138.0,238.5],[138.0,239.0],[138.0,239.0]],"frameBounds":[[37.0,26.0,226.0,238.5],[36.0,29.0,227.5,238.5],[34.0,32.5,231.5,238.5],[32.0,36.5,233.5,238.5],[31.5,36.5,236.0,238.5],[29.5,32.5,233.5,238.5],[33.0,29.0,230.0,238.5],[32.0,25.0,229.0,238.5],[33.5,27.0,228.5,239.0],[34.0,26.5,227.0,238.5],[34.5,26.5,227.5,239.0],[34.5,26.5,227.5,239.0]],"loop":true,"sourceSHA256":"cb15040e6957dcb312ea027c227a89e8875bf7657ebfe838fec452a321ebadd8"},"walk":{"file":"walk.webp","cell":256,"columns":4,"frames":16,"durations":[60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60],"seconds":0.96,"baseHeight":200.0,"frameAnchors":[[125.125,229.5],[125.125,229.0],[125.125,229.5],[125.125,229.5],[125.125,228.0],[125.125,227.5],[125.125,229.0],[125.125,227.5],[125.125,226.5],[125.125,228.5],[125.125,229.0],[125.125,229.0],[125.125,228.5],[125.125,227.0],[125.125,227.0],[125.125,228.5]],"frameBounds":[[41.0,29.5,219.0,229.5],[42.5,29.5,224.5,229.0],[43.0,29.5,217.0,229.5],[43.5,29.5,233.0,229.5],[43.5,29.5,228.0,228.0],[44.0,29.5,214.5,227.5],[43.5,30.0,209.5,229.0],[43.5,29.5,207.5,227.5],[43.0,29.5,208.5,226.5],[42.5,29.5,207.0,228.5],[43.0,29.5,213.0,229.0],[42.5,29.5,225.5,229.0],[42.0,29.5,219.5,228.5],[41.0,29.5,219.0,227.0],[41.0,29.5,218.5,227.0],[41.0,29.5,218.5,228.5]],"loop":true,"sourceSHA256":"076efa87820ae128cda0b28c3eb6b3cafa6dc8a57c93d69c77e4e7e487aa4afb"},"attack":{"file":"attack.webp","cell":256,"columns":4,"frames":16,"durations":[60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60],"seconds":0.96,"baseHeight":201.5,"frameAnchors":[[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.0],[143.0,234.5]],"frameBounds":[[46.5,32.5,220.0,234.0],[45.0,32.0,218.0,234.0],[42.0,31.5,213.5,234.0],[36.5,30.0,214.5,234.0],[30.5,30.5,219.0,234.0],[26.0,31.5,217.5,234.0],[4.5,35.0,226.0,234.0],[1.0,37.5,225.5,234.0],[7.0,37.5,227.5,234.0],[8.5,37.0,224.0,234.0],[9.0,35.5,221.5,234.0],[16.5,33.5,217.5,234.0],[28.5,33.0,216.5,234.0],[29.5,33.0,215.5,234.0],[30.5,33.0,214.5,234.0],[32.0,33.0,212.5,234.5]],"loop":false,"sourceSHA256":"1e20d81f8cabd320b582544fcc211812a4899af80942c50f3eed533b46817b32"},"cast":{"file":"cast.webp","cell":256,"columns":4,"frames":16,"durations":[120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120],"seconds":1.92,"baseHeight":223.5,"frameAnchors":[[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,243.5],[130.75,244.0],[130.75,244.0],[130.75,244.0],[130.75,244.0]],"frameBounds":[[26.0,20.0,223.5,243.5],[24.0,25.0,225.5,243.5],[15.5,30.0,227.5,243.5],[6.0,29.0,239.5,243.5],[2.0,29.0,244.0,243.5],[0.5,29.0,244.5,243.5],[1.0,29.0,249.0,243.5],[1.0,29.0,250.0,243.5],[2.5,29.0,250.0,243.5],[7.5,29.0,242.0,243.5],[13.5,29.0,229.5,243.5],[16.0,27.5,229.0,243.5],[16.0,27.5,228.0,244.0],[19.0,26.5,227.0,244.0],[21.5,26.0,226.5,244.0],[22.0,23.5,225.5,244.0]],"loop":false,"sourceSHA256":"ffb8b428989de03c424dc986d5d10e12f85e7dc4006978c82ef5e468208c54c7"},"hurt":{"file":"hurt.webp","cell":256,"columns":4,"frames":8,"durations":[60,60,60,60,60,60,60,60],"seconds":0.48,"baseHeight":214.5,"frameAnchors":[[128.0,234.5],[128.0,234.5],[128.0,234.5],[128.0,234.0],[128.0,234.5],[128.0,234.5],[128.0,234.5],[128.0,234.5]],"frameBounds":[[32.5,20.0,216.0,234.5],[33.5,28.0,216.5,234.5],[51.0,30.5,221.5,234.5],[58.0,33.5,235.5,234.0],[52.5,31.5,233.0,234.5],[36.5,27.0,216.0,234.5],[30.5,22.5,216.0,234.5],[31.5,20.0,216.5,234.5]],"loop":false,"sourceSHA256":"03317a1ae09863dd09fa3eee4c31a51cc0433eb9e81a288955dcc1a8c5a0c0dc"}}};
  const base=new URL('./assets/portal-maker-v1/',document.currentScript?.src||new URL('/eibon-tower-defense/portal-maker-art.js',root.location.href));
  const states=new WeakMap(),stats={draws:0,errors:0,poses:{}};
  const assets=root.EibonAssets.group(base,Object.values(manifest.clips).map(c=>c.file),{label:'错址门匠动画',onError:()=>stats.errors++});
  const load=file=>assets.get(file),ready=assets.ready,prepare=()=>assets.prepare();
  const clamp=x=>Math.max(0,Math.min(1,x));
  function indexAt(c,t,loop){let ms=(loop?((t%c.seconds)+c.seconds)%c.seconds:Math.min(c.seconds,Math.max(0,t)))*1000;for(let i=0;i<c.frames;i++){ms-=c.durations[i];if(ms<0)return i;}return c.frames-1;}
  function frameFor(e,time=0,{reducedMotion=false,frozen=false}={}){
    if(e?.kind!=='portalMaker')return null;
    let s=states.get(e);
    if(!s||time<s.last){s={last:time,clock:0,start:0,key:null,frame:null,remaining:0,x:e.x,walkUntil:-1};states.set(e,s);}
    const dt=Math.max(0,time-s.last);if(!frozen)s.clock+=dt;s.last=time;
    if(frozen&&s.frame)return s.frame;
    if(!frozen&&Number.isFinite(e.x)&&Number.isFinite(s.x)&&Math.abs(e.x-s.x)>.00001)s.walkUntil=s.clock+.16;
    s.x=e.x;
    let key='idle',progress=null;
    if(e.depthCast?.type==='portal'){key='cast';progress=clamp(1-e.depthCast.remaining/(e.depthCast.total||2));}
    else if(e.hurt>0)key='hurt';
    else if(e.anim>0||e.normalCast||e.mobCast)key='attack';
    else if(e.moving===true||s.clock<s.walkUntil)key='walk';
    const remaining=key==='hurt'?(e.hurt||0):key==='attack'?(e.anim||0):0;
    if(key!==s.key||remaining>s.remaining+.08){s.start=s.clock;s.duration=Math.max(.01,remaining);}
    s.key=key;s.remaining=remaining;
    if(remaining>0&&(key==='attack'||key==='hurt'))progress=clamp(1-remaining/s.duration);
    const clip=manifest.clips[key],loop=key==='walk'||key==='idle';
    let index=progress===null?indexAt(clip,s.clock-s.start,loop):Math.min(clip.frames-1,Math.floor(progress*clip.frames));
    if(reducedMotion)index=key==='cast'?8:key==='attack'?8:key==='hurt'?3:0;
    s.frame={key,pose:key,index,clip};return s.frame;
  }
  function draw(c,e,{x=0,y=0,h=90,time=0,reducedMotion=false,frozen=false,alpha=1}={}){
    const f=frameFor(e,time,{reducedMotion,frozen});if(!f||!Number.isFinite(h)||h<=0)return false;
    const image=load(f.clip.file);if(!image.ready)return false;
    const a=f.clip.frameAnchors[f.index],k=h/f.clip.baseHeight,z=f.clip.cell;
    c.save();c.globalAlpha*=alpha;
    c.drawImage(image.image,(f.index%4)*z,Math.floor(f.index/4)*z,z,z,x-a[0]*k,y-a[1]*k,z*k,z*k);
    c.restore();stats.draws++;stats.poses[f.key]=(stats.poses[f.key]||0)+1;return true;
  }
  root.EibonPortalArt={manifest,ready,prepare,draw,frameFor,stats};
})(window);
