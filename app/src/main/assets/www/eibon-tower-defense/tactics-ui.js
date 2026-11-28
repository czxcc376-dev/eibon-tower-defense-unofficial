/* Automatic tactical status and illustrated portraits. */
(function(root){
  'use strict';
  const A=root.EibonTD,old=root.EibonEvolutionUI;let ui;
  const portraits=Object.fromEntries(A.TACTICS_HEROES.map(kind=>[kind,'assets/v15-art/'+kind+'-portrait.png']));
  const bodies=new Map();
  function token(c,kind,x,y,h,alpha=1){
    if(!portraits[kind])return false;
    const renderer=root.EibonRemaster,frame=renderer?.frameFor('hero-'+kind+'-base','idle',ui?.getGame()?.time||0);
    if(frame)return renderer.draw(c,frame,{x,y,height:h,alpha});
    let img=bodies.get(kind);if(!img){img=new Image();img.onload=()=>{root.dispatchEvent(new Event('eibon-motion-loaded'));ui?.refresh();};img.src='assets/v15-art/'+kind+'-body.png';bodies.set(kind,img);}
    if(img.complete&&img.naturalWidth){const clip=root.EIBON_V15_ART?.variants['hero-'+kind+'-base']?.clips.idle;if(clip){const scale=h/clip.baseHeight,ratio=clip.cell/img.naturalWidth;c.save();c.globalAlpha*=alpha;c.drawImage(img,x-clip.anchor[0]*scale,y-clip.anchor[1]*scale,img.naturalWidth*ratio*scale,img.naturalHeight*ratio*scale);c.restore();}}
    return true;
  }
  function init(bridge){
    old.init(bridge);ui=bridge;
    for(const id of ['tactical-toggle','tactical-panel','screen-pocket'])document.getElementById(id)?.remove();
  }
  function update(){old.update();}
  function drawEnvironment(c,g,p,opts){old.drawEnvironment(c,g,p,opts);c.save();const paint=opts.paintArea;
    if(g.isDisconnected())for(let l=1;l<5;l++)paint(0,11,l-.015,l+.015,'#ab7f9d88');
    for(const cell of g.errorCells){if(cell.until<=g.time)continue;const pending=cell.at>g.time;paint(cell.col,cell.col+1,cell.lane,cell.lane+1,pending?'#b49cd91c':'#9064b855',pending?'#a68bc0':'#684e8d',2);const a=p.point(cell.col+.5,cell.lane+.55);c.fillStyle='#463154';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText(pending?'错误预警':'错误格',a.x,a.y);}
    for(const e of g.enemies)if(e.lessonCast){const t=e.lessonCast;paint(t.col,t.col+1,t.lane,t.lane+1,'#b68cbe44','#6d4c7d',2);}
    for(const u of g.units)if(g.heldUnit===u)paint(u.col,u.col+1,u.lane,u.lane+1,'#73baa533','#73baa5',2);
    c.restore();
  }
  function drawUnitMarks(c,g,u,x,y,h){
    old.drawUnitMarks(c,g,u,x,y,h);
    if(u.kind!=='exe')return;
    const portal=g.portals?.find(p=>!p.closed&&p.repairerId===u.id);
    c.save();c.fillStyle=A.UNITS.exe.color;c.font='bold 11px sans-serif';c.textAlign='center';
    c.fillText(portal?'自动修门 '+Math.floor(portal.repaired/6*100)+'%':(u.frames||0)+'/6 帧',x,y+17);c.restore();
  }
  function drawEffects(c,g,lane,p,opts){old.drawEffects(c,g,lane,p,opts);c.save();for(const f of g.effects)if(f.kind==='tacticalBolt'&&f.lane===lane){if(root.EibonRankFX?.origin(g,f))continue;const a=p.point(f.sourceX,f.sourceLane+.5),b=p.point(f.x,lane+.5);c.globalAlpha=Math.min(1,f.ttl/f.total*2);c.strokeStyle=f.color;c.lineWidth=3;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}for(const e of g.enemies)if(e.lane===lane&&(A.ENEMIES[e.kind].reactionShell||A.ENEMIES[e.kind].lessonBurn||A.ENEMIES[e.kind].lessonSleep)){const a=p.point(e.x,lane+.8);c.globalAlpha=1;c.fillStyle='#533f57';c.textAlign='center';c.font='bold 10px sans-serif';c.fillText(A.ENEMIES[e.kind].name+(e.shellOpenUntil>g.time?' · 开壳':''),a.x,a.y+16);}c.restore();}
  root.EibonTacticsUI={portrait:kind=>portraits[kind],token};
  root.EibonEvolutionUI={...old,init,update,drawEnvironment,drawUnitMarks,drawEffects};
})(window);
