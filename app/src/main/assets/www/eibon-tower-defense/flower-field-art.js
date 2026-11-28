/* Authored rose cels. The simulation owns every lifecycle deadline and edit gate. */
(function(root){
 'use strict';
 const manifest={version:'20261110-native-rose-combat-1',file:'rose-lifecycle.png',combatFile:'rose-combat.png',cell:320,columns:4,frames:32,anchor:[160,294],baseHeight:280,maxWidth:272,growth:[0,1,2,3,4,5,6,7],dormantGrowth:[0,1,2,3,4],awake:[4,5,6,7],bloom:[9,10,11,8],wither:[12,13,14,15],attack:[0,1,2,3,4,5,6,7],burn:[8,9,10,11],sleep:[12,13,14,15],bloomSeconds:1.1,sleepSeconds:1.8};
 const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
 const states=new WeakMap(),stats={draws:0,effectDraws:0,errors:0,frames:{}};
 const images={};let loaded=false;
 const base=new URL('./assets/garden-bloom-v1/',document.currentScript?.src||new URL('/eibon-tower-defense/flower-field-art.js',root.location.href));
 const assets=root.EibonAssets.group(base,[manifest.file,manifest.combatFile],{label:'花朵动画',onError:()=>stats.errors++});
 const sync=ok=>{loaded=ok;if(ok){images.lifecycle=assets.get(manifest.file).image;images.combat=assets.get(manifest.combatFile).image;root.dispatchEvent?.(new Event('eibon-garden-loaded'));}return ok;};
 const ready=assets.ready.then(sync);
 async function prepare(){await assets.prepare();sync(true);}
 const clipFrame=(indices,p)=>indices[Math.min(indices.length-1,Math.floor(clamp(p)*indices.length))];
 function frameFor(f,time=0,{reducedMotion=false,frozen=false}={}){
  if(!f||!Number.isFinite(time)||time<f.started||time>=f.until)return null;
  const old=states.get(f);if(frozen&&old)return old;
  let stage,index=null,alpha=1,progress=0,sheet='lifecycle';
  if(Number.isFinite(f.burnAt)&&time>=f.burnAt){stage='burning';sheet='combat';progress=clamp((time-f.burnAt)/Math.max(.001,f.until-f.burnAt));index=reducedMotion?11:clipFrame(manifest.burn,progress);alpha=1-smooth((progress-.8)/.2);}
  else if(time>=f.witherAt){
   stage='withering';progress=clamp((time-f.witherAt)/Math.max(.001,f.until-f.witherAt));
   if(f.aborted||f.witherFromStage==='warning')stage='cancelled';
   else{
    let indices=manifest.wither;
    if(f.witherFromStage==='growing'&&f.witherAt<f.bloomAt){
     const start=clipFrame(manifest.growth,(f.witherAt-f.growAt)/Math.max(.001,f.bloomAt-f.growAt));
     indices=start<3?[start,Math.max(0,start-1),0]:start<6?[start,14,15]:manifest.wither;
    }
    index=reducedMotion?indices.at(-1):clipFrame(indices,progress);
   }
   alpha=1-smooth((progress-.72)/.28);
  }else if(time<f.growAt){stage='warning';progress=clamp((time-f.started)/Math.max(.001,f.growAt-f.started));}
  else if(time<f.bloomAt){stage='growing';progress=clamp((time-f.growAt)/Math.max(.001,f.bloomAt-f.growAt));index=reducedMotion?4:clipFrame(f.dormant?manifest.dormantGrowth:manifest.growth,progress);}
  else if(Number.isFinite(f.awakeAt)&&time>=f.awakeAt&&time<f.awakeUntil){stage='awakening';progress=clamp((time-f.awakeAt)/Math.max(.001,f.awakeUntil-f.awakeAt));index=reducedMotion?7:clipFrame(manifest.awake,progress);}
  else if(Number.isFinite(f.attackAt)&&time>=f.attackAt&&time<f.attackUntil){stage='attacking';sheet='combat';progress=clamp((time-f.attackAt)/Math.max(.001,f.attackUntil-f.attackAt));index=reducedMotion?3:clipFrame(manifest.attack,progress);}
  else if(f.dormant){stage='sleeping';sheet='combat';progress=((time-f.bloomAt)%manifest.sleepSeconds)/manifest.sleepSeconds;index=reducedMotion?13:clipFrame(manifest.sleep,progress);}
  else if(f.sporeTarget&&time<f.sporeWarningUntil){stage='charging';sheet='combat';progress=clamp((time-(f.sporeWarningAt??f.sporeWarningUntil-1.6))/Math.max(.001,f.sporeWarningUntil-(f.sporeWarningAt??f.sporeWarningUntil-1.6)));index=reducedMotion?1:progress<.45?1:2;}
  else{stage='bloom';progress=((time-f.bloomAt)%manifest.bloomSeconds)/manifest.bloomSeconds;index=reducedMotion?9:clipFrame(manifest.bloom,progress);}
  const frame={stage,index,sheet,alpha,progress,time};states.set(f,frame);return frame;
 }
 function drawGround(ctx,g,p,{CW=100,CH=100,reducedMotion=false}={}){
  let count=0;
  for(const f of g.gardenFlowers||[]){
   const frame=frameFor(f,g.time||0,{reducedMotion,frozen:!!g.isLaneFrozen?.(f.lane)});if(!frame)continue;
   const cancelled=frame.stage==='cancelled',warning=frame.stage==='warning'||cancelled;
   const q=p.point(f.col+.5,f.lane+.8),width=Math.abs(p.point(f.col+1,f.lane+.8).x-p.point(f.col,f.lane+.8).x);
   ctx.save();ctx.globalAlpha*=cancelled||frame.stage==='withering'||frame.stage==='burning'?frame.alpha:1;
   if(warning){
    const corners=p.corners(f.col+.09,f.col+.91,f.lane+.1,f.lane+.92);ctx.beginPath();corners.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.fillStyle='#e797ba21';ctx.fill();ctx.strokeStyle='#e8a5c2';ctx.lineWidth=1.6;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle='#f6c9dc';ctx.lineWidth=2.2;ctx.beginPath();ctx.ellipse(q.x,q.y-CH*.08,width*.24,CH*.09,0,-Math.PI/2,-Math.PI/2+Math.PI*2*(reducedMotion?.7:frame.progress));ctx.stroke();
   }else{ctx.fillStyle='#3c243641';ctx.beginPath();ctx.ellipse(q.x,q.y,width*.38,CH*.075,0,0,Math.PI*2);ctx.fill();}
   ctx.restore();
   if(f.sporeTarget&&(g.time||0)<f.sporeWarningUntil&&frame.stage!=='burning'&&frame.stage!=='withering'){
    const t=f.sporeTarget,d=p.point(t.x,t.lane+.8),targetWidth=Math.abs(p.point(t.x+.5,t.lane+.8).x-p.point(t.x-.5,t.lane+.8).x),phase=reducedMotion?1:.82+Math.sin(((g.time||0)-(f.sporeWarningAt??0))*7)*.18;
    ctx.save();ctx.globalAlpha*=phase;ctx.fillStyle='#df81ab18';ctx.strokeStyle='#f0b5ce';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(d.x,d.y,targetWidth*.35,CH*.14,0,0,Math.PI*2);ctx.fill();ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(d.x,d.y-CH*.2);ctx.lineTo(d.x+4,d.y-CH*.14);ctx.lineTo(d.x,d.y-CH*.08);ctx.lineTo(d.x-4,d.y-CH*.14);ctx.closePath();ctx.fillStyle='#ffd8b0';ctx.fill();ctx.restore();
   }
   count++;
  }return count;
 }
 function drawLane(ctx,g,p,lane,{CW=100,CH=100,reducedMotion=false}={}){
  if(!loaded)return 0;let count=0;
  for(const f of (g.gardenFlowers||[]).filter(f=>f.lane===lane).sort((a,b)=>a.col-b.col)){
   const frame=frameFor(f,g.time||0,{reducedMotion,frozen:!!g.isLaneFrozen?.(lane)});if(!frame||frame.index===null||frame.alpha<=0)continue;
   // Cancellation may overlap a newly deployed actor during its short footprint fade.
   if((g.units||[]).some(u=>u.hp>0&&u.lane===f.lane&&u.col===f.col))continue;
   const q=p.point(f.col+.5,f.lane+.82),cellWidth=Math.abs(p.point(f.col+1,f.lane+.82).x-p.point(f.col,f.lane+.82).x);
   const height=Math.min(CH*1.55,cellWidth*1.08*manifest.baseHeight/manifest.maxWidth),scale=height/manifest.baseHeight,z=manifest.cell;
   ctx.save();ctx.globalAlpha*=frame.alpha;
   // Constant scale and root anchor. Motion comes from different authored cels.
   ctx.drawImage(images[frame.sheet],(frame.index%manifest.columns)*z,Math.floor(frame.index/manifest.columns)*z,z,z,q.x-manifest.anchor[0]*scale,q.y-manifest.anchor[1]*scale,z*scale,z*scale);
   ctx.restore();stats.draws++;const key=frame.sheet+':'+frame.index;stats.frames[key]=(stats.frames[key]||0)+1;count++;
  }return count;
 }
 function sporePose(b,p,{CH=100}={}){
  const elapsed=b.elapsed||0,delay=b.delay??.58,flight=Math.max(.001,b.flight??.72),total=b.total??2.1;
  if(elapsed<delay||elapsed>=total)return null;
  const origin=p.point(b.x,b.lane+.82),target=p.point(b.targetX,b.targetLane+.8),width=Math.abs(p.point(b.x+.5,b.lane+.82).x-p.point(b.x-.5,b.lane+.82).x),height=Math.min(CH*1.55,width*1.08*manifest.baseHeight/manifest.maxWidth);
  origin.y-=height*.7;target.y-=CH*.16;
  const progress=(elapsed-delay)/flight;
  if(progress<1){const t=clamp(progress),u=1-t,control={x:(origin.x+target.x)/2,y:Math.min(origin.y,target.y)-CH*.72};return {stage:'flight',progress:t,x:u*u*origin.x+2*u*t*control.x+t*t*target.x,y:u*u*origin.y+2*u*t*control.y+t*t*target.y,origin,target};}
  return {stage:'impact',progress:clamp((elapsed-delay-flight)/Math.max(.001,total-delay-flight)),x:target.x,y:target.y,origin,target};
 }
 function drawEffects(ctx,g,p,{CH=100,reducedMotion=false}={}){
  let count=0;
  for(const b of g.gardenSporeBursts||[]){
   const pose=sporePose(b,p,{CH});if(!pose)continue;
   const impact=pose.stage==='impact',fade=impact?1-smooth(pose.progress):1,spread=impact?(7+pose.progress*CH*.36):CH*.07;
   ctx.save();ctx.globalAlpha*=fade;
   // A compact group of seed-shaped spores follows one simulation-timed arc.
   for(let i=0;i<(reducedMotion?3:7);i++){
    const a=i*2.399963+(b.id||0)*.31,r=i?spread*(.45+(i%3)*.22):0,dx=Math.cos(a)*r,dy=Math.sin(a)*r*(impact?.43:.7),size=CH*(i===0?.037:.025);
    ctx.fillStyle=i%2?'#e9a7bc':'#f7d396';ctx.strokeStyle='#765245';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(pose.x+dx,pose.y+dy,size*.8,size,a,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff0c8';ctx.beginPath();ctx.ellipse(pose.x+dx-size*.22,pose.y+dy-size*.28,size*.24,size*.32,a,0,Math.PI*2);ctx.fill();
   }
   if(impact){ctx.strokeStyle='#efbcc5';ctx.lineWidth=1.2;ctx.globalAlpha*=.65;ctx.beginPath();ctx.ellipse(pose.x,pose.y+CH*.12,CH*(.12+pose.progress*.34),CH*(.045+pose.progress*.12),0,0,Math.PI*2);ctx.stroke();}
   ctx.restore();stats.effectDraws++;count++;
  }return count;
 }
 root.EibonFlowerFieldArt={manifest,ready,frameFor,drawGround,drawLane,drawEffects,sporePose,stats,prepare};
})(typeof window!=='undefined'?window:globalThis);
