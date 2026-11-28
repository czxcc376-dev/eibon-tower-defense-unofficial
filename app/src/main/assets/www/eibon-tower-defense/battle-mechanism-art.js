/* Animated, simulation-clock effects for dust storms and automatic relay windows. */
(function(root){
 'use strict';
 const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v);};
 const clocks=new WeakMap();
 function relayClock(g,r){let links=clocks.get(g);if(!links){links=new Map();clocks.set(g,links);}const key=r.ownerId+':'+r.sourceId;let state=links.get(key);if(!state||state.started!==r.startedAt){state={at:g.time,clock:0,started:r.startedAt,shotAt:-100,shotClock:-100};links.set(key,state);}const owner=g.units.find(u=>u.id===r.ownerId),source=g.units.find(u=>u.id===r.sourceId),blocked=!owner||!source||g.isLaneFrozen(owner.lane)||g.isLaneFrozen(source.lane)||!g.skillReady(owner)||!g.skillReady(source);if(!blocked)state.clock+=Math.max(0,g.time-state.at);state.at=g.time;if(r.lastShotAt!==state.shotAt){state.shotAt=r.lastShotAt;state.shotClock=state.clock-Math.max(0,g.time-r.lastShotAt);}return {time:state.clock,age:Math.max(0,state.clock-state.shotClock)};}
 function butterfly(c,x,y,size,time,seed,alpha=1){
  const flap=.23+.77*Math.abs(Math.sin(time*11+seed));c.save();c.translate(x,y);c.rotate(Math.sin(time*2.7+seed)*.22);c.globalAlpha*=alpha;c.fillStyle=seed%2?'#8fd7e0':'#b3a4eb';c.strokeStyle='#315c79';c.lineWidth=Math.max(.7,size*.08);
  for(const sign of [-1,1]){c.save();c.scale(sign,1);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(size*.35*flap,-size*1.05,size*1.4*flap,-size*.8,size*1.16*flap,-size*.05);c.bezierCurveTo(size*1.3*flap,size*.65,size*.26*flap,size*.85,0,size*.16);c.closePath();c.fill();c.stroke();c.strokeStyle='#d8f8f5';c.beginPath();c.moveTo(size*.15*flap,0);c.lineTo(size*.8*flap,-size*.45);c.moveTo(size*.15*flap,size*.1);c.lineTo(size*.65*flap,size*.42);c.stroke();c.restore();}
  c.strokeStyle='#344b69';c.lineWidth=Math.max(1,size*.13);c.beginPath();c.moveTo(0,-size*.45);c.lineTo(0,size*.55);c.stroke();c.restore();
 }
 function polygon(c,p,points,fill,stroke,width=1){c.beginPath();points.forEach((v,i)=>{const a=p.point(v[0],v[1]);i?c.lineTo(a.x,a.y):c.moveTo(a.x,a.y);});c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
 function stormGround(c,g,p,f,{CW,CH,reducedMotion}){
  const t=reducedMotion?0:f.elapsed||0,progress=clamp(f.progress||0),fade=f.stage==='disperse'?1-progress:1;
  for(const a of f.areas||[]){
   c.save();c.globalAlpha=fade*(f.stage==='warn'?.5:.7);polygon(c,p,[[a.x1,a.laneMin],[a.x2,a.laneMin],[a.x2,a.laneMax+1],[a.x1,a.laneMax+1]],f.stage==='warn'?'#93bfce18':'#76b4c625','#8dd5da',1.5);
   for(let lane=a.laneMin;lane<=a.laneMax;lane++)for(let col=a.x1;col<a.x2;col++){
    const q=p.point(col+.5,lane+.78),seed=(lane*17+col*43+f.enemyId)%79,phase=(t*.7+seed*.14)%1;
    c.strokeStyle='#a9dbe0';c.globalAlpha=fade*(f.stage==='warn'?.35+progress*.45:.23);c.lineWidth=1.3;c.beginPath();c.ellipse(q.x,q.y,CW*(.20+phase*.10),CH*(.07+phase*.04),0,0,TAU);c.stroke();
    if(f.stage==='warn'){c.globalAlpha=fade*(.35+progress*.5);butterfly(c,q.x,q.y-CH*.04,CW*.055,reducedMotion?0:t,seed);}
   }c.restore();
  }
 }
 function drawGround(c,g,p,opts){
  c.save();for(const f of g.effects.filter(f=>f.kind==='butterflyStormFx'))stormGround(c,g,p,f,opts);
  for(const f of g.effects.filter(f=>f.kind==='exeAutoRepair')){
   const t=clamp(1-f.ttl/f.total);c.save();c.strokeStyle='#ccb8ff';c.lineWidth=1.7;c.globalAlpha=(1-t)*.7;
   for(const cell of f.cells||[{lane:f.lane,col:Math.floor(f.x)}]){const a=p.point(cell.col+.5,cell.lane+.78);c.beginPath();c.ellipse(a.x,a.y,opts.CW*(.15+t*.32),opts.CH*(.05+t*.1),0,0,TAU);c.stroke();const scan=p.point(cell.col+clamp(t*1.25),cell.lane+.1);c.beginPath();c.moveTo(scan.x,scan.y);const end=p.point(cell.col+clamp(t*1.25),cell.lane+.9);c.lineTo(end.x,end.y);c.stroke();}c.restore();
  }c.restore();
 }
 function portal(c,x,y,width,height,time,pulse,seed,reduced){
  const open=.86+(reduced?0:.07*Math.sin(time*2.6+seed)),w=width*open,h=height;c.save();c.translate(x,y);c.transform(1,0,-.14,1,0,0);
  const light=c.createLinearGradient(-w/2,0,w/2,0);light.addColorStop(0,'#5bbaac08');light.addColorStop(.5,'#83e4d52d');light.addColorStop(1,'#b1f3e018');c.fillStyle=light;c.strokeStyle='#8ddbc6';c.lineWidth=1.6;c.beginPath();c.roundRect(-w/2,-h,w,h,Math.min(5,w*.2));c.fill();c.stroke();
  c.strokeStyle='#e2fff0';c.lineWidth=2.2;c.globalAlpha=.7+pulse*.3;for(const sign of [-1,1]){c.beginPath();c.moveTo(sign*(w/2-3),-h+9);c.lineTo(sign*(w/2-3),-h+3);c.lineTo(sign*(w/2-9),-h+3);c.moveTo(sign*(w/2-3),-9);c.lineTo(sign*(w/2-3),-3);c.lineTo(sign*(w/2-9),-3);c.stroke();}
  const scan=reduced?.5:((time*.75+seed*.17)%1);c.globalAlpha=.3+pulse*.45;c.strokeStyle='#d5fff2';c.lineWidth=1;c.beginPath();c.moveTo(-w/2+4,-h+h*scan);c.lineTo(w/2-4,-h+h*scan);c.stroke();
  for(let i=0;i<3;i++){const q=reduced?(i+.5)/3:((time*1.7+i/3+seed*.3)%1);c.globalAlpha=Math.sin(q*Math.PI)*(.15+pulse*.5);c.fillStyle='#e3fff7';c.fillRect(-w*.22+((i%2)*.3)*w,-h+q*h,w*.13,1.7);}c.restore();
 }
 function drawLane(c,g,p,lane,{CW,CH,reducedMotion=false}){
  c.save();
  for(const f of g.effects.filter(f=>f.kind==='butterflyStormFx'&&f.stage!=='warn')){
   const t=reducedMotion?0:f.elapsed||0,fade=f.stage==='disperse'?1-clamp(f.progress||0):1;
   for(const a of f.areas||[]){if(lane<a.laneMin||lane>a.laneMax)continue;
    for(let i=0;i<7;i++){
     const seed=f.enemyId*53+lane*17+i*11,col=mix(a.x1+.12,a.x2-.12,((random(seed)+t*.24)%1)),q=p.point(col,lane+.72),rise=(i%3)*CH*.12+Math.sin(t*2.3+seed)*CH*.07;
     const disperse=f.stage==='disperse'?clamp(f.progress||0):0;butterfly(c,q.x+disperse*Math.sin(seed)*CW*.7,q.y-CH*.15-rise-disperse*CH*.5,CW*(.035+random(seed+2)*.035),t,seed,fade*.8);
     c.fillStyle=i%2?'#b7e5e4':'#d4c0ef';for(let j=0;j<4;j++){const dust=((t*.8+j*.23+random(seed+9))%1),x=q.x-CW*dust*.32,y=q.y-rise-CH*.15+Math.sin(seed+j+t*3)*CH*.11;c.globalAlpha=fade*(1-dust)*.32;c.beginPath();c.arc(x,y,1+random(seed+j)*1.5,0,TAU);c.fill();}c.globalAlpha=1;
    }
   }
  }
  for(const r of g.autoRelays||[]){
   if(lane!==r.sourceLane&&lane!==r.destLane)continue;const clock=relayClock(g,r),time=reducedMotion?0:clock.time,age=clock.age,pulse=clamp(1-age/.65),source=p.point(r.sourceX,r.sourceLane+.78),dest=p.point(r.exitX??r.sourceX,r.destLane+.78);source.y-=CH*.1;dest.y-=CH*.1;
   if(lane===r.sourceLane)portal(c,source.x+CW*.23,source.y,CW*.32,CH*.61,time,pulse,r.sourceId,reducedMotion);
   if(lane===r.destLane){portal(c,dest.x+CW*.23,dest.y,CW*.32,CH*.61,time,pulse,r.ownerId,reducedMotion);
    if(pulse>0){const bend=(source.x+dest.x)/2+CW*.7;c.save();c.strokeStyle='#9aeed7';c.lineWidth=1.2;c.globalAlpha=pulse*.2;c.beginPath();c.moveTo(source.x+CW*.23,source.y-CH*.34);c.bezierCurveTo(bend,source.y-CH*.34,bend,dest.y-CH*.34,dest.x+CW*.23,dest.y-CH*.34);c.stroke();
     for(let i=0;i<6;i++){const q=reducedMotion?i/5:clamp(age/.45-i*.07),b=1-q,x=b*b*b*(source.x+CW*.23)+3*b*b*q*bend+3*b*q*q*bend+q*q*q*(dest.x+CW*.23),y=mix(source.y-CH*.34,dest.y-CH*.34,q*q*(3-2*q));c.globalAlpha=pulse*(1-i*.11);c.fillStyle=i?'#b7ffe9':'#f2fff6';c.beginPath();c.ellipse(x,y,2.2+i*.15,1.5,0,0,TAU);c.fill();}c.restore();}
   }
  }c.restore();
 }
 function drawUnit(c,g,u,{x,y,h,CW,CH,reducedMotion=false}){
  const dust=u.butterflyDust;if(!dust||dust.remaining<=0&&dust.cocoonRemaining<=0)return;const t=reducedMotion?0:dust.elapsed||0,stacks=dust.stacks||0,remaining=Math.max(0,dust.remaining||0);
  c.save();
  for(let i=0;i<Math.min(18,stacks*6);i++){const q=(t*.32+i*.618)%1,angle=i*2.4+t*.7,xx=x+Math.sin(angle)*CW*.27,yy=y-CH*.1-q*h*.68;c.fillStyle=i%2?'#beadea':'#92dbe3';c.globalAlpha=Math.sin(q*Math.PI)*.6;c.beginPath();c.arc(xx,yy,1.2+(i%3)*.5,0,TAU);c.fill();}
  const cocoon=dust.cocoonRemaining>0,ce=reducedMotion?.4:dust.cocoonElapsed||0,cp=clamp(dust.cocoonProgress??ce/(dust.cocoonTotal||.9));
  if(cocoon){
   const weave=clamp(cp/.28),release=clamp((cp-.65)/.35);c.strokeStyle='#d8edf0';c.lineWidth=1.25;c.globalAlpha=.78*(1-release);
   for(let i=0;i<Math.ceil(10*weave);i++){const q=(i+.5)/10,yy=y-h*.1-h*.72*q,rx=CW*.29*Math.sin(Math.PI*q)*(.9+release*.5),slant=Math.sin(ce*8+i)*CH*.025;c.beginPath();c.ellipse(x,yy,Math.max(1,rx),CH*.055,slant,0,TAU);c.stroke();c.beginPath();c.moveTo(x-rx,yy);c.lineTo(x+rx,y-h*.1-h*.72*((q+.35)%1));c.stroke();}
   for(let i=0;i<7&&release>0;i++){const angle=i/7*TAU;c.globalAlpha=(1-release)*.6;c.beginPath();c.moveTo(x+Math.cos(angle)*CW*(.1+release*.35),y-h*.45+Math.sin(angle)*h*.25);c.lineTo(x+Math.cos(angle)*CW*(.2+release*.4),y-h*.45+Math.sin(angle)*h*.3);c.stroke();}
  }
  c.globalAlpha=1;const label=cocoon?'茧缚 '+Math.max(0,dust.cocoonRemaining).toFixed(1)+'s':'鳞粉 ×'+stacks+' '+remaining.toFixed(1)+'s';c.font='700 9px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';const width=c.measureText(label).width+10,yy=y-h-28;c.fillStyle='#e8e4f2ed';c.strokeStyle='#8e91bb';c.lineWidth=1;c.beginPath();c.roundRect(x-width/2,yy-7,width,15,4);c.fill();c.stroke();c.fillStyle='#4d587b';c.fillText(label,x,yy);c.restore();
 }
 root.EibonMechanismArt={drawGround,drawLane,drawUnit};
})(typeof window!=='undefined'?window:globalThis);
