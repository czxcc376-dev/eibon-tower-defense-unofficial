/* Completes feedback shared by older and newly illustrated enemies. */
(function(root){
  'use strict';
  const remnants=new WeakMap();
  function drawRemnant(c,g,f,{x,y,h,progress=0,alpha=1,rotation=0,swallow=false}){
    let e=remnants.get(f);if(!e){e={kind:f.enemy,id:0,moving:false,hurt:swallow?0:1,presenceChild:!!f.presenceChild};remnants.set(f,e);}
    e.hurt=swallow?0:1-progress;
    c.save();c.translate(x,y);c.rotate(rotation);
    const options={x:0,y:0,h,time:progress*f.total,alpha,reducedMotion:false};
    let drawn=root.EibonArmoredMotion?.draw(c,e,{...options,pose:'hurt',progress})||root.EibonMultiplyArt?.draw(c,e,options)||root.EibonPortalArt?.draw(c,e,options)||root.EibonDepthArt?.draw(c,e,options);
    if(!drawn){const frame=root.EibonRemaster?.frameFor('enemy-'+f.enemy+'-base',swallow?'idle':'hurt',0,swallow?0:progress,4);if(frame){root.EibonRemaster.draw(c,frame,{height:h,alpha});drawn=true;}}
    c.restore();return !!drawn;
  }
  function draw(c,g,f,{x,y,CW,CH,reducedMotion=false}){
    if(!['counter','shieldBreak'].includes(f.kind))return false;
    const t=Math.max(0,Math.min(1,1-f.ttl/f.total)),a=1-t;
    if(f.kind==='counter'){
      root.EibonRemaster?.fx(c,'starBurst',x,y,CH*.5,null,g.time,{alpha:a*.8,progress:t,reduced:reducedMotion});
      c.save();c.globalAlpha*=a;c.strokeStyle='#ffe7ac';c.lineWidth=2;
      const r=CH*(reducedMotion?.28:.18+t*.18);for(let i=0;i<4;i++){const an=Math.PI*.25+i*Math.PI*.5;c.beginPath();c.moveTo(x+Math.cos(an)*r,y+Math.sin(an)*r);c.lineTo(x+Math.cos(an)*(r+6),y+Math.sin(an)*(r+6));c.stroke();}
      c.font='bold 12px "Microsoft YaHei",sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#fff8e9';c.strokeText(f.text||'克制',x,y-CH*.45-t*12);c.fillStyle='#946c22';c.fillText(f.text||'克制',x,y-CH*.45-t*12);c.restore();return true;
    }
    // Living Adler already owns shield shards; preserve them after his simultaneous defeat.
    if(g.units.some(u=>u.kind==='adler'&&u.hp>0&&u.lane===f.lane&&Math.abs(u.x-f.x)<.1))return true;
    c.save();c.globalAlpha*=a;c.fillStyle='#f4d790';c.strokeStyle='#fff3c5';c.lineWidth=1.2;
    for(let i=0;i<6;i++){const an=i*Math.PI/3,r=CH*(.14+t*.45),xx=x+CW*.22+Math.cos(an)*r,yy=y+Math.sin(an)*r+t*t*CH*.2;c.save();c.translate(xx,yy);c.rotate(an+(reducedMotion?0:t*2));c.beginPath();c.moveTo(-4,-6);c.lineTo(5,-3);c.lineTo(1,6);c.closePath();c.fill();c.stroke();c.restore();}c.restore();return true;
  }
  root.EibonCombatFeedback={draw,drawRemnant};
})(window);
