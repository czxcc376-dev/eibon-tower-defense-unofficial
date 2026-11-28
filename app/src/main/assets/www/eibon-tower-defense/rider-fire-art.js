/* Rider fire uses the same authored ghost-fire cels from throw to lingering burn. */
(function(root){
 'use strict';
 const clamp=v=>Math.max(0,Math.min(1,v)),TAU=Math.PI*2;
 const stats={ground:0,flight:0,impact:0,steam:0,burningUnits:0,frames:{}};
 const sequences={ignite:[1,2,3,4,5,6],burn:[2,3,4,5,6,5],ambient:[0,1,2,1],flight:[2,3,4,5,6,5],impact:[3,4,5,6,7],unit:[2,3,4,5,6,5]};
 const ready=Promise.resolve(root.EibonBossPressureArt?.ready).then(Boolean);
 const nativeFrame=[['warn',0],['warn',1],['release',.01],['release',.18],['release',.35],['release',.52],['release',.7],['echo',1]];
 function cel(c,index,x,y,h,alpha=1){
  const [stage,progress]=nativeFrame[index],result=root.EibonBossPressureArt?.draw(c,{skill:'riderIgnition',stage,progress},{x,y,h,alpha,stage,progress});
  if(result)stats.frames[index]=(stats.frames[index]||0)+1;return !!result;
 }
 const sequenceFrame=(sequence,time,seconds)=>sequence[Math.floor(Math.max(0,time)/seconds)%sequence.length];
 function patchPose(p,{reducedMotion=false}={}){
  if(!p||p.remaining<=0||p.elapsed>=p.total)return null;
  const elapsed=Math.max(0,p.elapsed||0),remaining=p.remaining??Math.max(0,p.total-elapsed);
  if(p.stage==='steam'||p.stage==='warn')return {stage:p.stage,elapsed,alpha:p.stage==='warn'?.45:clamp(remaining/.4)};
  const stage=p.ambient?'ambient':elapsed<.6?'ignite':'burn';
  const index=reducedMotion?(p.ambient?1:4):stage==='ignite'?sequences.ignite[Math.min(5,Math.floor(elapsed/.1))]:sequenceFrame(sequences[stage],elapsed+(p.col||0)*.087,.14);
  return {stage,index,elapsed,alpha:p.ambient?.62:.45+.55*clamp(remaining/.8)};
 }
 function shotPose(s,p,{CH=100,reducedMotion=false}={}){
  if(!s||s.elapsed<0||s.elapsed>=s.total)return null;
  const flight=Math.max(.001,s.flight||.72),progress=clamp(s.elapsed/flight),elapsed=Math.max(0,s.elapsed||0),target=p.point(s.targetX,s.targetLane+.78);
  if(s.stage==='steam')return {stage:'steam',x:target.x,y:target.y,elapsed:Math.max(0,s.impactElapsed??elapsed-flight),alpha:clamp((s.total-elapsed)/.25),progress};
  if(s.stage==='impact'||elapsed>=flight){const age=Math.max(0,s.impactElapsed??elapsed-flight),index=reducedMotion?4:sequences.impact[Math.min(4,Math.floor(age/.12))];return {stage:'impact',x:target.x,y:target.y,index,elapsed:age,alpha:clamp((s.total-elapsed)/.25),progress:1};}
  const origin=p.point(s.sourceX,s.sourceLane+.78),sourceWidth=Math.abs(p.point(s.sourceX+.5,s.sourceLane+.78).x-p.point(s.sourceX-.5,s.sourceLane+.78).x);origin.x-=sourceWidth*.18;origin.y-=CH*.84;
  const control={x:(origin.x+target.x)/2,y:Math.min(origin.y,target.y)-CH*.62},t=progress,u=1-t,x=u*u*origin.x+2*u*t*control.x+t*t*target.x,y=u*u*origin.y+2*u*t*control.y+t*t*target.y;
  const dx=2*u*(control.x-origin.x)+2*t*(target.x-control.x),dy=2*u*(control.y-origin.y)+2*t*(target.y-control.y);
  return {stage:'flight',x,y,origin,target,angle:Math.atan2(dy,dx),index:reducedMotion?4:sequenceFrame(sequences.flight,elapsed,.09),elapsed,alpha:1,progress};
 }
 function steam(c,x,y,elapsed,alpha,CH,reducedMotion){
  c.save();c.globalAlpha*=alpha*.65;c.strokeStyle='#cae3ef';c.lineWidth=Math.max(1,CH*.018);c.lineCap='round';
  for(let i=0;i<3;i++){const phase=reducedMotion?.5:((elapsed*.65+i*.23)%1),dx=(i-1)*CH*.09,base=y-CH*(.05+phase*.28),sway=Math.sin(phase*TAU+i)*CH*.025;c.beginPath();c.moveTo(x+dx,base);c.bezierCurveTo(x+dx+sway+CH*.05,base-CH*.08,x+dx-sway-CH*.03,base-CH*.14,x+dx+sway,base-CH*.21);c.stroke();}
  c.restore();stats.steam++;
 }
 function drawGround(c,g,p,{CH=100,CW=100,reducedMotion=false}={}){
  let count=0;
  for(const patch of g.riderFirePatches||[]){
   const pose=patchPose(patch,{reducedMotion});if(!pose)continue;
   const q=p.point(patch.col+.5,patch.lane+.78),width=Math.abs(p.point(patch.col+1,patch.lane+.78).x-p.point(patch.col,patch.lane+.78).x)||CW;
   if(pose.stage==='steam'){steam(c,q.x,q.y,pose.elapsed,pose.alpha,CH,reducedMotion);count++;continue;}
   c.save();c.globalAlpha*=pose.alpha;c.fillStyle=pose.stage==='warn'?'#45b8eb0c':'#177da72c';c.strokeStyle=pose.stage==='warn'?'#80cdea80':'#6dcced75';c.lineWidth=1.1;c.beginPath();c.ellipse(q.x,q.y+CH*.025,width*.43,CH*.12,0,0,TAU);c.fill();if(pose.stage==='warn')c.setLineDash([3,4]);c.stroke();c.restore();
   if(pose.stage!=='warn'){
    const height=Math.min(CH*(patch.ambient?.33:.66),width*.9*280/350);
    cel(c,pose.index,q.x,q.y+CH*.035,height,pose.alpha);
    stats.ground++;
   }
   count++;
  }return count;
 }
 function drawLane(c,g,p,lane,{CH=100,CW=100,reducedMotion=false}={}){
  let count=0;
  for(const u of g.units||[]){
   const burn=u.riderBurn;if(u.hp<=0||u===g.heldUnit||u.lane!==lane||!burn||burn.remaining<=0||burn.elapsed>=burn.total)continue;
   const q=p.point(u.x??u.col+.5,u.lane+.78),width=Math.abs(p.point((u.x??u.col+.5)+.5,u.lane+.78).x-p.point((u.x??u.col+.5)-.5,u.lane+.78).x)||CW;
   const index=reducedMotion?4:sequenceFrame(sequences.unit,burn.elapsed+(u.id||0)*.039,.13),height=Math.min(CH*.45,width*.52),alpha=.55+.32*clamp(burn.remaining/.6);
   // Attach the flame to the lower body. It follows the unit after leaving burning ground.
   cel(c,index,q.x,q.y-CH*.12,height,alpha);stats.burningUnits++;count++;
  }return count;
 }
 function drawEffects(c,g,p,{CH=100,reducedMotion=false}={}){
  let count=0;
  for(const s of g.riderFireShots||[]){
   const pose=shotPose(s,p,{CH,reducedMotion});if(!pose)continue;
   if(pose.stage==='steam'){steam(c,pose.x,pose.y,pose.elapsed,pose.alpha,CH,reducedMotion);count++;continue;}
   if(pose.stage==='flight'){
    const height=CH*.58;c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle+Math.PI/2);cel(c,pose.index,0,height*.43,height,1);c.restore();stats.flight++;
   }else{
    // The contact flare lasts only for the model's impact stage, then the ground patch owns it.
    cel(c,pose.index,pose.x,pose.y+CH*.035,CH*.92,pose.alpha);stats.impact++;
   }
   count++;
  }return count;
 }
 root.EibonRiderFireArt={ready,stats,sequences,patchPose,shotPose,drawGround,drawLane,drawEffects,prepare:()=>root.EibonBossPressureArt.prepare()};
})(typeof window!=='undefined'?window:globalThis);
