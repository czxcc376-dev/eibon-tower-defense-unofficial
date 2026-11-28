/* Independently authored pressure-skill cels; model progress is the only clock. */
(function(root){
 'use strict';
 const manifest={"version":"20261110-pressure-cels-1","clips":{"riderIgnition":{"file":"riderIgnition.webp","cell":384,"columns":4,"frames":8,"baseHeight":280,"baseWidth":350,"frameAnchors":[[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365]],"frameBounds":[[89,293,296,363],[74,223,308,362],[69,150,316,362],[17,138,367,362],[31,82,352,362],[47,115,337,362],[60,163,324,362],[67,248,316,362]],"durations":[120,120,120,120,120,120,120,120],"seconds":0.96,"distinctDrawings":8,"source":"rider-fire-source.png","sha256":"1600b5401924fcb208c14c7f79d4e3f96a59d4fb103693a9fd7784cea3e2203d","sourceScale":0.9198966408268734},"blackBookBind":{"file":"blackBookBind.webp","cell":384,"columns":4,"frames":8,"baseHeight":275,"baseWidth":352,"frameAnchors":[[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365]],"frameBounds":[[27,135,357,362],[30,118,353,362],[40,91,344,362],[56,116,327,363],[63,87,320,362],[44,103,341,363],[23,98,362,363],[16,139,368,363]],"durations":[120,120,120,120,120,120,120,120],"seconds":0.96,"distinctDrawings":8,"source":"blackBook-lock-source.png","sha256":"d2c9371edfbca2d3695d028c6704d3994ece47fdbe43ec41c175548742e4a205","sourceScale":0.8557692307692307},"morpheusRift":{"file":"morpheusRift.webp","cell":384,"columns":4,"frames":8,"baseHeight":267,"baseWidth":350,"frameAnchors":[[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365]],"frameBounds":[[31,292,353,362],[26,251,359,363],[25,173,358,363],[23,119,362,362],[19,143,364,363],[17,95,367,362],[27,179,359,363],[31,291,355,362]],"durations":[120,120,120,120,120,120,120,120],"seconds":0.96,"distinctDrawings":8,"source":"morpheus-rift-source.png","sha256":"9ee08ff1a5775a5ae0deed570af34efb7858e57b977dd78bcc37b8d2089b6bf8","sourceScale":0.8661800486618005},"musicEcho":{"file":"musicEcho.webp","cell":384,"columns":4,"frames":8,"baseHeight":231,"baseWidth":352,"frameAnchors":[[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365],[192,365]],"frameBounds":[[52,253,330,362],[46,215,338,363],[30,183,352,363],[23,133,361,362],[22,165,363,362],[62,253,321,363],[16,132,368,363],[28,225,356,362]],"durations":[120,120,120,120,120,120,120,120],"seconds":0.96,"distinctDrawings":8,"source":"music-echo-source.png","sha256":"a47401f26bf436228a52ecd371424b2556da1218b46f6a822d99e311defb938a","sourceScale":0.827906976744186}},"provenance":{"generator":"built-in imagegen","method":"Eight separately generated animation drawings per skill; deterministic extraction, common scale, ground registration, and packing only. No static-image motion interpolation."}};
 const base=new URL('./assets/boss-pressure-v1/',document.currentScript?.src||new URL('/eibon-tower-defense/boss-pressure-art.js',root.location.href));
 const stats={draws:0,effects:0,cells:0,errors:0,frames:{},bySkill:{},last:[]};
 const clamp=n=>Math.max(0,Math.min(1,n));
 const sequences={
  riderIgnition:{warn:[0,0,1],release:[2,3,4,5,6,5],echo:[2,3,4,5,6,7],sustain:[2,3,4,5,6,5]},
  blackBookBind:{warn:[0,1,2,3],release:[4,5,6,7],echo:[4,5,6,7],sustain:[4,5]},
  morpheusRift:{warn:[0,0,1,2,3],release:[4,5,6,7],echo:[4,5,6,7],sustain:[0,1]},
  musicEcho:{warn:[0,1,5],release:[2,3,4],echo:[6,3,4,7],sustain:[0,5]},
 };
 const assets=root.EibonAssets.group(base,Object.values(manifest.clips).map(c=>c.file),{label:'Boss范围技能动画',onError:()=>stats.errors++});
 const load=clip=>assets.get(clip.file),ready=assets.ready,prepare=()=>assets.prepare();
 function progressOf(f){
  if(Number.isFinite(f.progress))return clamp(f.progress);
  const remaining=Number.isFinite(f.remaining)?f.remaining:f.ttl;
  return f.total>0&&Number.isFinite(remaining)?clamp(1-remaining/f.total):0;
 }
 function frameFor(f,{reducedMotion=false,cellIndex=0,stage=null,progress=null}={}){
  const clip=manifest.clips[f?.skill];if(!clip)return null;
  const key=stage||f.stage||f.phase||'release',p=Number.isFinite(progress)?clamp(progress):['release','echo'].includes(key)&&Number.isFinite(f.pulseProgress)?clamp(f.pulseProgress):progressOf(f);
  let sequence=sequences[f.skill][key]||sequences[f.skill].release;
  // The first book hit keeps the cage shut for its actual seal. The second hit opens it.
  if(f.skill==='blackBookBind'&&key==='release'&&f.pulseIndex===1)sequence=[4,5,4,5];
  let index=sequence[Math.min(sequence.length-1,Math.floor(p*sequence.length))];
  if(key==='sustain'){
   const remaining=Number.isFinite(f.remaining)?f.remaining:f.ttl,total=Number.isFinite(f.total)?f.total:1;
   const age=Number.isFinite(remaining)?Math.max(0,total-remaining):p*total;
   index=sequence[Math.floor((age+cellIndex*.11)/.14)%sequence.length];
   if(remaining>=0&&remaining<.3)index=7;
   if(f.skill==='blackBookBind'&&f.pulseIndex>=2)index=7;
  }
  if(reducedMotion)index=key==='warn'?0:f.skill==='musicEcho'?6:f.skill==='morpheusRift'?3:4;
  return {clip,index,skill:f.skill,stage:key,progress:p};
 }
 function cellsFor(f,lane=null,areas=f?.areas){
  const cells=new Map(),cols=root.EibonTD?.BOARD_COLS||11,rows=root.EibonTD?.BOARD_ROWS||5;
  for(const a of areas||[]){
   if(!Number.isFinite(a.x1)||!Number.isFinite(a.x2))continue;
   const low=Math.max(0,Math.ceil(a.laneMin)),high=Math.min(rows-1,Math.floor(a.laneMax));
   for(let row=low;row<=high;row++){
    if(lane!==null&&row!==lane)continue;
    for(let col=Math.max(0,Math.ceil(a.x1-.5));col<Math.min(cols,Math.ceil(a.x2-.5));col++){
     if(col+.5<a.x1||col+.5>=a.x2)continue;
     cells.set(row+':'+col,{lane:row,col});
    }
   }
  }
  return [...cells.values()].sort((a,b)=>a.lane-b.lane||a.col-b.col);
 }
 function draw(c,f,{x=0,y=0,h=60,w=null,alpha=1,reducedMotion=false,cellIndex=0,stage=null,progress=null}={}){
  const frame=frameFor(f,{reducedMotion,cellIndex,stage,progress});if(!frame||!Number.isFinite(h)||h<=0)return false;
  const item=load(frame.clip);if(!item.ready)return false;
  const clip=frame.clip,z=clip.cell,a=clip.frameAnchors[frame.index],sy=h/clip.baseHeight,sx=Number.isFinite(w)?w/clip.baseWidth:sy;
  c.save();c.globalAlpha*=alpha;c.drawImage(item.image,frame.index%clip.columns*z,Math.floor(frame.index/clip.columns)*z,z,z,x-a[0]*sx,y-a[1]*sy,z*sx,z*sy);c.restore();
  stats.draws++;stats.bySkill[f.skill]=(stats.bySkill[f.skill]||0)+1;const key=f.skill+':'+frame.index;stats.frames[key]=(stats.frames[key]||0)+1;return frame;
 }
 function drawGround(c,game,projection,{CH=90,CW=90,reducedMotion=false,lane=null}={}){
  if(!projection?.point)return 0;
  let drawn=0;if(lane===null||lane===0)stats.last=[];
  // Effects already cover every zone. Never draw plannedAreas or duplicate the zone copy.
  for(const f of game.effects||[]){
   if(f.kind!=='bossPressureFx'||f.suppressLegacyArt||!manifest.clips[f.skill]||f.remaining<=0||f.ttl<=0)continue;
   const cells=cellsFor(f,lane);if(!cells.length)continue;
   stats.effects++;stats.cells+=cells.length;const item={id:f.id,skill:f.skill,stage:f.stage,progress:progressOf(f),cells:cells.map(v=>v.lane+':'+v.col),frames:[]};
   const warn=f.stage==='warn',alpha=warn?.36+.30*progressOf(f):.9;
   if(f.skill==='musicEcho'){
    // One authored pressure ring per contiguous affected lane segment. Gaps remain empty.
    const groups=[];for(const cell of cells){const last=groups[groups.length-1];if(last&&last.lane===cell.lane&&last.end===cell.col)last.end++;else groups.push({lane:cell.lane,start:cell.col,end:cell.col+1});}
    for(const group of groups){const left=projection.point(group.start,group.lane+.78),right=projection.point(group.end,group.lane+.78),top=projection.point(group.start,group.lane),bottom=projection.point(group.start,group.lane+1),height=Math.abs(bottom.y-top.y)||CH;
     const frame=draw(c,f,{x:(left.x+right.x)/2,y:left.y,h:height*.56,w:Math.abs(right.x-left.x)*.94,alpha,reducedMotion});if(frame){drawn++;item.frames.push(frame.index);}}
   }else{
    const pulse=new Set(cellsFor(f,lane,f.pulseAreas).map(v=>v.lane+':'+v.col));
    for(let i=0;i<cells.length;i++){const cell=cells[i],at=projection.point(cell.col+.5,cell.lane+.8),left=projection.point(cell.col,cell.lane+.8),right=projection.point(cell.col+1,cell.lane+.8),top=projection.point(cell.col,cell.lane),bottom=projection.point(cell.col,cell.lane+1),height=Math.abs(bottom.y-top.y)||CH,width=Math.abs(right.x-left.x)||CW;
     let stage=f.stage,progress=null;
     if(f.skill==='riderIgnition'&&!warn){const current=pulse.has(cell.lane+':'+cell.col)&&Number.isFinite(f.pulseProgress)&&f.pulseProgress<1;stage=current?'release':'sustain';if(current)progress=f.pulseProgress;}
     const h=height*(f.skill==='blackBookBind'?.52:f.skill==='morpheusRift'?.58:.72),clip=manifest.clips[f.skill];
     const frame=draw(c,f,{x:at.x,y:at.y,h:Math.min(h,width*.94*clip.baseHeight/clip.baseWidth),alpha,reducedMotion,cellIndex:cell.col+cell.lane*13,stage,progress});
     if(frame){drawn++;item.frames.push(frame.index);}
    }
   }
   stats.last.push(item);
  }
  return drawn;
 }
 root.EibonBossPressureArt={manifest,ready,prepare,sequences,stats,frameFor,cellsFor,draw,drawGround};
})(window);
