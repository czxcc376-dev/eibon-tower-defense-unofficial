/* Play the existing complete body sequence on the phase-transition clock. */
(function(root){
 'use strict';
 const stats={draws:0,kinds:{},frames:{}},states=new WeakMap();
 function frameFor(e,time,{reduced=false,frozen=false}={}){
  if(e?.secondAct!==1||e.hp<=0||e.dead||e.escaped)return null;
  const r=root.EibonRemaster,id='enemy-'+e.kind+'-base',definition=r?.manifest.variants[id];if(!definition)return null;
  const held=states.get(e);
  if(frozen&&held&&held.started===e.secondActStartedAt&&held.reduced===reduced){const image=r.request(held.frame.clip,5);if(image)return {...held.frame,image};}
  const action=definition.clips.skill?'skill':'attack',progress=reduced?0:Math.max(0,Math.min(1,e.secondActProgress||0));
  const frame=r.frameFor(id,action,0,progress,5);if(!frame)return null;
  const result=r.stabilizeBossFrame?r.stabilizeBossFrame(frame,e,time):frame;
  result.playbackPhase='second-act';result.damageFlash=0;stats.draws++;stats.kinds[e.kind]=(stats.kinds[e.kind]||0)+1;
  states.set(e,{started:e.secondActStartedAt,reduced,frame:result});
  (stats.frames[e.kind]??={})[frame.index]=true;return result;
 }
 root.EibonBossSurgeArt={frameFor,stats};
})(typeof window!=='undefined'?window:globalThis);
