/* Opaque painted cloud groups. Drawing and cell visibility share fog-of-war's snapshot. */
(function(root){
  'use strict';
  const A=root.EibonTD,RULES=A.FOG_RULES;
  const assets=A.FOG_CLOUD_ASSETS||[],textures=[],pending=[];
  let textureVersion=0,sourceLayer,screenLayer,screenKey='',lastGame,lastHidden=-1;
  for(let i=0;i<assets.length;i++){
    if(typeof root.Image!=='function')break;
    const texture=new root.Image();textures[i]=texture;
    pending.push(new Promise(resolve=>{
      texture.onload=()=>{textureVersion++;A.setFogAssetReady(i,true);root.dispatchEvent?.(new Event('eibon-fog-loaded'));resolve(true);};
      texture.onerror=()=>{A.setFogAssetReady(i,false);resolve(false);};
      texture.src=assets[i].src;
    }));
  }
  const state=g=>g.fogSnapshot?.()||A.fogSnapshot(g);
  const density=g=>state(g).averageCoverage;
  const edge=()=>RULES.clearColumn;
  const hidden=(g,entity)=>g.fogUnitHidden?.(entity)||false;
  function syncUI(g){
    const count=state(g).hiddenCells.length;if(lastGame===g&&lastHidden===count)return;
    lastGame=g;lastHidden=count;
    root.document?.body?.classList.toggle('formation-fogged',count>0);
    if(root.document?.body)root.document.body.dataset.fogHiddenCells=String(count);
  }
  function paintClouds(snapshot){
    const unit=112,w=RULES.clearColumn*unit,h=Math.ceil((RULES.maxRow-RULES.minRow)*unit);
    if(!sourceLayer){sourceLayer=document.createElement('canvas');sourceLayer.width=w;sourceLayer.height=h;}
    const c=sourceLayer.getContext('2d');c.clearRect(0,0,w,h);
    for(const cloud of snapshot.clouds){
      const texture=textures[cloud.variant];if(!texture?.complete||!texture.naturalWidth)continue;
      c.save();c.globalAlpha=cloud.opacity;
      c.translate(cloud.x*unit,(cloud.row-RULES.minRow)*unit);if(cloud.flip)c.scale(-1,1);
      c.drawImage(texture,-cloud.w*unit/2,-cloud.h*unit/2,cloud.w*unit,cloud.h*unit);c.restore();
    }
    return {canvas:sourceLayer,unit};
  }
  function render(g,p,{W,H}){
    const snapshot=state(g),key=[snapshot.key,W,H,textureVersion].join(':');
    if(screenLayer&&screenKey===key)return screenLayer;
    screenKey=key;
    if(!screenLayer)screenLayer=document.createElement('canvas');
    const scale=Math.min(1,1280/W);screenLayer.width=Math.max(1,Math.round(W*scale));screenLayer.height=Math.max(1,Math.round(H*scale));
    const c=screenLayer.getContext('2d');if(!snapshot.clouds.length)return screenLayer;
    const {canvas,unit}=paintClouds(snapshot);
    const rows=[RULES.minRow,0,1,2,3,4,5,RULES.maxRow],points=rows.map(row=>({row,y:p.point(0,row).y}));
    let segment=0;
    // Non-overlapping output-pixel strips use the same board coordinates as the
    // alpha sampler, including the court's perspective widening.
    for(let py=Math.floor(points[0].y*scale);py<Math.ceil(points.at(-1).y*scale);py++){
      const y=py/scale;while(segment<points.length-2&&y>=points[segment+1].y)segment++;
      const a=points[segment],b=points[segment+1],rate=(b.row-a.row)/(b.y-a.y),row=a.row+(y-a.y)*rate;
      const sy=(row-RULES.minRow)*unit,sh=rate*unit/scale;
      if(sy<0||sy+sh>canvas.height)continue;
      const left=p.point(0,row).x,right=p.point(RULES.clearColumn,row).x;
      c.drawImage(canvas,0,sy,canvas.width,sh,left*scale,py,(right-left)*scale,1);
    }
    return screenLayer;
  }
  // The night map already supplies atmosphere; no screen-wide white or dark veil.
  function atmosphere(){}
  function draw(c,g,p,options){
    const snapshot=state(g);if(!snapshot.active||!snapshot.clouds.length)return;
    c.save();c.drawImage(render(g,p,options),0,0,options.W,options.H);c.restore();
  }
  root.EibonFog={density,hidden,edge,draw,atmosphere,syncUI,ready:Promise.all(pending),style:'solid-clouds-v2',snapshot:state,render};
})(typeof window!=='undefined'?window:globalThis);
