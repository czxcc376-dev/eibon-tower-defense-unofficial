(function(){
  'use strict';
  function portal(c,g,p,gate,CH,reducedMotion,warning=false){
    const repairing=!!gate.repairerId,color=warning?'#db9f4d':repairing?'#40bca4':'#a177cf',age=g.time-(gate.closedAt||0),alpha=gate.closed?Math.max(0,1-Math.max(0,age-.5)/.25):1;
    const progress=warning?Math.max(0,1-(gate.remaining||0)/(gate.total||2)):gate.closed?Math.min(1,age/.72):null;
    c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=2;
    const a=p.point(gate.entry+.5,gate.lane+.78),b=p.point(gate.exit+.5,gate.lane+.78);
    c.globalAlpha*=.45;c.setLineDash([5,7]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);c.globalAlpha=alpha;
    if(!gate.closed)for(let i=0;i<3;i++){const t=reducedMotion?(i+1)/4:((gate.fxTime||0)*.5+i/3)%1,xx=a.x+(b.x-a.x)*t,yy=a.y+(b.y-a.y)*t;c.strokeStyle=repairing?'#8be5c9':'#c5a1f0';c.lineWidth=1.5;c.beginPath();c.moveTo(xx+4,yy-3);c.lineTo(xx,yy);c.lineTo(xx+4,yy+3);c.stroke();}
    for(const [at,label,flip] of [[a,'入口',false],[b,'出口',true]]){
      const painted=window.EibonPortalFX?.draw(c,warning?'open':gate.closed?'close':'loop',{x:at.x,y:at.y,h:CH*.93,seconds:gate.fxTime||0,progress,reducedMotion,flip,alpha:warning?.65+.35*progress:1});
      c.save();c.translate(at.x,at.y);if(!painted){c.fillStyle='#5d428b55';c.beginPath();c.ellipse(0,-CH*.36,CH*.2,CH*.38,0,0,Math.PI*2);c.fill();c.stroke();}
      if(repairing){c.strokeStyle='#7fe0bf';c.lineWidth=3;c.beginPath();c.ellipse(0,0,CH*.28,CH*.08,0,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,gate.repaired/6));c.stroke();}
      c.font='bold 11px sans-serif';c.textAlign='center';c.fillStyle='#fff8e8';c.strokeStyle='#3c304f';c.lineWidth=4;c.strokeText(label,0,12);c.fillText(label,0,12);c.restore();
    }
    c.restore();
  }
  function drawOverlay(c,g,p,{CH,reducedMotion=false}){
    for(const gate of g.portals||[])if(!gate.closed&&gate.repairerId){const exe=g.units.find(u=>u.id===gate.repairerId&&u.hp>0);if(exe){
      const from=p.point(exe.x,exe.lane+.78),to=p.point(gate.exit+.5,gate.lane+.78);from.y-=CH*.52;to.y-=CH*.46;
      c.save();c.strokeStyle='#5ba99ca0';c.lineWidth=4;c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();c.strokeStyle='#c0ffdf';c.lineWidth=1.5;c.stroke();
      for(let i=0;i<5;i++){const t=reducedMotion?(i+1)/6:(g.time*.85+i/5)%1;c.fillStyle=i%2?'#e1fff0':'#73d9b7';c.fillRect(from.x+(to.x-from.x)*t-2,from.y+(to.y-from.y)*t-2,4,4);}
      const scan=reducedMotion?.5:(g.time*.65)%1;c.strokeStyle='#b7ffda';c.lineWidth=2;c.beginPath();c.moveTo(to.x-CH*.2,to.y-CH*.3+scan*CH*.6);c.lineTo(to.x+CH*.2,to.y-CH*.3+scan*CH*.6);c.stroke();c.restore();
    }}
    for(const f of g.effects){
      const t=Math.max(0,Math.min(1,1-f.ttl/f.total));if(!['portalTransit','portalOpened','portalResolved','portalInterrupted'].includes(f.kind))continue;
      for(const [xx,side] of [[f.entry??f.from,0],[f.exit??f.x,1]]){const at=p.point(xx,f.lane+.78);let progress=t;
        if(f.kind==='portalTransit'){progress=side?(t-.35)/.65:t/.55;if(progress<0||progress>1)continue;}
        if(f.kind==='portalResolved'&&f.reason==='repaired')window.EibonRemaster?.fx(c,'v15-repair',at.x,at.y-CH*.43,CH*.85,null,g.time,{progress:t,reduced:reducedMotion});
        else window.EibonPortalFX?.draw(c,'burst',{x:at.x,y:at.y-CH*.43,h:CH*(f.kind==='portalInterrupted'?.55:.8),progress,reducedMotion,flip:!!side,alpha:f.kind==='portalInterrupted'?1-t:1});
      }
    }
    const warnings=g.enemies.filter(e=>e.hp>0&&e.depthCast?.type==='portal').map(e=>({entry:e.depthCast.entry,exit:e.depthCast.destination,lane:e.lane,warning:true}));
    for(const gate of [...(g.portals||[]).filter(p=>!p.closed),...warnings]){
      const a=p.point(gate.entry+.5,gate.lane+.68),b=p.point(gate.exit+.5,gate.lane+.68),x=(a.x+b.x)/2,y=b.y-CH*1.2;
      const distance=gate.entry-gate.exit,label=gate.warning?'传送门预警 · '+distance+'格越防':gate.repairerId?'Exe修复 '+Math.min(100,Math.floor(gate.repaired/6*100))+'%':gate.repaired>0?'修复暂停 · '+Math.floor(gate.repaired/6*100)+'%':'传送门 · '+distance+'格 · 剩余 '+(6-gate.used)+' 次';
      c.save();c.font='bold 11px sans-serif';c.textAlign='center';const width=c.measureText(label).width+20;c.fillStyle='#302e45e8';c.strokeStyle=gate.repairerId?'#73ddbb':'#c8a9e7';c.lineWidth=1.5;c.beginPath();c.roundRect(x-width/2,y-15,width,22,5);c.fill();c.stroke();c.fillStyle=gate.repairerId?'#aaffdc':'#fff0d8';c.fillText(label,x,y);c.restore();
    }
  }
  function draw(ctx,g,p,{CH,reducedMotion}){ctx.save();ctx.lineWidth=1.8;
    if(g.spaceTransition?.to==='pond')for(const lane of [1,3]){
      const corners=[p.point(0,lane),p.point(11,lane),p.point(11,lane+1),p.point(0,lane+1)];ctx.save();ctx.globalAlpha=reducedMotion?.85:.65+Math.sin(g.time*5)*.2;ctx.fillStyle='#e56f6b25';ctx.strokeStyle='#da776d';ctx.lineWidth=2.5;ctx.setLineDash([9,6]);ctx.beginPath();corners.forEach((at,i)=>i?ctx.lineTo(at.x,at.y):ctx.moveTo(at.x,at.y));ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
    for(const gate of g.portals||[])portal(ctx,g,p,gate,CH,reducedMotion);
    for(const e of g.enemies)if(e.hp>0&&e.depthCast?.type==='portal')portal(ctx,g,p,{...e.depthCast,exit:e.depthCast.destination,lane:e.lane},CH,reducedMotion,true);
    for(const e of g.enemies){if(e.hp<=0)continue;const c=e.depthCast||e.mobCast;if(!c||!['vault','blink'].includes(c.type))continue;
      const dest=c.destination??e.x,origin=p.point(e.x,e.lane+.72),end=p.point(dest,e.lane+.72),pulse=reducedMotion?1:.7+Math.sin(g.time*6)*.2;
      ctx.strokeStyle=c.type==='blink'?'#b88eb8':'#5c8c96';ctx.fillStyle=c.type==='blink'?'#b88eb825':'#81b7bb32';ctx.globalAlpha=pulse;
      ctx.beginPath();ctx.ellipse(end.x,end.y,CH*.26,CH*.095,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(origin.x,origin.y-10);ctx.quadraticCurveTo((origin.x+end.x)/2,Math.min(origin.y,end.y)-CH*.65,end.x,end.y-10);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.moveTo(end.x-4,end.y-17);ctx.lineTo(end.x,end.y-10);ctx.lineTo(end.x+4,end.y-17);ctx.stroke();
    }
    for(const f of g.effects){if(f.kind!=='parcelLand')continue;const t=1-f.ttl/f.total,at=p.point(f.x,f.lane+.77);ctx.globalAlpha=(1-t)*.7;ctx.strokeStyle='#a3aca7';ctx.beginPath();ctx.ellipse(at.x,at.y,CH*(.18+t*.22),CH*(.05+t*.06),0,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }
  window.EibonDepthUI={draw,drawOverlay};
})();
