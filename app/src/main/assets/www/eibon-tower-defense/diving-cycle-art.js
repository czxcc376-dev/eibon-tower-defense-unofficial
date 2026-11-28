/* Native aquatic body cels, indexed only by the simulation's diving and attack clocks. */
(function(root){
 'use strict';
 const kinds=new Set(['diver','cascadeKoi']),clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
 const images={},stats={draws:0,hidden:0,errors:0,frames:{}};let manifest=null,loaded=false;
 const base=new URL('./assets/diving-cycle-v1/',document.currentScript?.src||new URL('/eibon-tower-defense/diving-cycle-art.js',root.location.href));
 let pending=null;
 function loadAll(){
  if(loaded)return Promise.resolve(true);
  if(pending)return pending;
  pending=(async()=>{
   manifest=manifest||await root.EibonAssets.json(new URL('manifest.json?v=20261110-1',base));
   await root.EibonAssets.all(Object.entries(manifest.variants).flatMap(([kind,variant])=>Object.entries(variant.clips).map(async([action,clip])=>{
    const key=kind+':'+action;if(images[key])return;
    const url=clip.file?new URL(clip.file,base).href:new URL('../../'+clip.url,base).href;
    images[key]=await root.EibonAssets.image(url);
   })));
   loaded=true;root.dispatchEvent?.(new Event('eibon-diving-loaded'));return true;
  })().catch(()=>{stats.errors++;return false;}).finally(()=>{pending=null;});
  return pending;
 }
 const ready=loadAll();
 function has(e){return !!e&&kinds.has(e.kind)&&!!e.divingCycle;}
 function poseFor(e,{reducedMotion=false}={}){
  if(!has(e))return null;
  const d=e.divingCycle,stage=d.stage||'exposed',wet=!!d.wet&&!d.waiting&&!e.controlCat,progress=clamp(d.progress??(d.elapsed||0)/Math.max(.001,d.total||1)),transition=stage==='submerge'||stage==='surface';
  let action=transition?stage:'idle',frame=Math.max(0,Math.min(15,d.frame||0)),clock=d.elapsed||0;
  if(stage==='exposed'){
   if(e.divingAttack){action='attack';frame=Math.min(15,e.divingAttack.frame??Math.floor((e.divingAttack.elapsed||0)/.07));clock=e.divingAttack.elapsed||0;}
   else if(e.mobCast?.type==='tide'){action='attack';frame=Math.min(15,e.mobCast.frame??Math.floor((e.mobCast.elapsed||0)/.07));clock=e.mobCast.elapsed||0;}
   else {action='idle';const clip=manifest?.variants[e.kind].clips.idle;frame=clip?Math.floor(((clock%clip.seconds)/clip.seconds)*clip.frames):0;}
  }
  if(reducedMotion)frame=transition?8:action==='attack'?8:0;
  const depth=wet?(stage==='submerged'?1:stage==='submerge'?smooth(progress):stage==='surface'?1-smooth(progress):0):0;
  return {stage,action,frame,progress,clock,depth,wet,hidden:stage==='submerged'&&wet,invulnerable:!!d.invulnerable,waiting:!!d.waiting,seconds:Math.max(0,(d.total||0)-(d.elapsed||0)),label:stage==='submerge'?'潜入中':stage==='submerged'?'潜水 · 无法命中':stage==='surface'?(d.invulnerable?'浮出中 · 无法命中':'浮出中'):'水面 · 可以攻击'};
 }
 function draw(c,e,{x=0,y=0,h,CH=100,reducedMotion=false,frozen=false,alpha=1}={}){
  const pose=poseFor(e,{reducedMotion});if(!pose)return false;
  if(pose.hidden){stats.hidden++;return true;}
  if(!loaded)return false;
  const clip=manifest.variants[e.kind].clips[pose.action],im=images[e.kind+':'+pose.action];if(!clip||!im)return false;
  const index=Math.max(0,Math.min(clip.frames-1,pose.frame)),scale=h/clip.baseHeight,cell=clip.cell,sourceCell=im.width/clip.columns;
  // Keep a visible edge until the model actually becomes submerged. Different
  // authored postures have different heights; only translate, never scale them.
  const waterline=-CH*.13,top=(clip.frameBounds[index][1]-clip.anchor[1])*scale,sink=pose.depth*Math.max(0,waterline-top);
  c.save();c.globalAlpha*=alpha;c.translate(x,y);
  if(pose.wet){c.beginPath();c.rect(-h*3,-h*4,h*6,h*4+waterline);c.clip();}
  if(frozen)c.filter=(c.filter&&c.filter!=='none'?c.filter+' ':'')+'saturate(.3) sepia(.25) hue-rotate(130deg)';
  c.drawImage(im,(index%clip.columns)*sourceCell,Math.floor(index/clip.columns)*sourceCell,sourceCell,sourceCell,-clip.anchor[0]*scale,-clip.anchor[1]*scale+sink,cell*scale,cell*scale);
  c.restore();stats.draws++;const key=e.kind+':'+pose.action+':'+index;stats.frames[key]=(stats.frames[key]||0)+1;return true;
 }
 root.EibonDivingArt={has,poseFor,draw,ready,stats,get manifest(){return manifest;},prepare:async()=>{if(!await loadAll())throw new Error('潜水动画加载失败，请重试');}};
})(typeof window!=='undefined'?window:globalThis);
