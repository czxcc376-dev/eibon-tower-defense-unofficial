/* Painted boss domains: registered plates, a calm cross-dissolve, and sparse live air. */
(function(root){
  'use strict';
  const palette={rider:'#ffaf61',whale:'#9ee9ed',morpheus:'#d5b0ff',blackBook:'#c9c9ea',bird:'#e0eef5',butterfly:'#d6c2ff',serenetti:'#e8a3bd',musicKing:'#b5a0ff',arachne:'#e4a4b9',mammon:'#edd294',debtCollector:'#ddc5e5',boss:'#c0d9b7',parcelKing:'#e3bd8b',foreman:'#bac7ce'};
  const images=new Map(),pending=new Map(),states=new WeakMap(),TAU=Math.PI*2,TRANSITION_SECONDS=2.8;
  const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10);};
  const rand=n=>{const x=Math.sin(n*127.1+19.3)*43758.5453;return x-Math.floor(x);};
  function preload(kind){
    if(!palette[kind])return Promise.resolve(false);
    if(images.has(kind))return Promise.resolve(true);
    if(pending.has(kind))return pending.get(kind);
    const job=new Promise(resolve=>{const img=new Image();img.decoding='async';img.onload=async()=>{try{await img.decode();}catch{}images.set(kind,img);resolve(true);};img.onerror=()=>{pending.delete(kind);resolve(false);};img.src='assets/boss-scenes-v3-clear/'+(kind==='whale'?'whale-flat-court-v4':kind)+'.webp';});pending.set(kind,job);return job;
  }
  function stateFor(g){
    let s=states.get(g);if(!s){s={target:null,started:0,layers:[],lastTime:g.time||0,canvas:document.createElement('canvas'),front:1,serial:0};states.set(g,s);}return s;
  }
  function update(g){
    const s=stateFor(g),time=g.time||0;
    if(time<s.lastTime){s.layers=[];s.target=null;}s.lastTime=time;
    const live=(g.enemies||[]).filter(e=>e.hp>0&&palette[e.kind]);
    const wanted=live.find(e=>e.kind===g.environment)?.kind||live[0]?.kind||(g.gardenSceneActive?'serenetti':null);
    // A late image can never pop into a half-finished transition; keep the current scene until decoded.
    if(wanted&&!images.has(wanted))preload(wanted);
    const target=wanted&&!images.has(wanted)?s.target:wanted;
    if(target!==s.target){
      const p=ease((time-s.started)/TRANSITION_SECONDS);
      s.layers=s.layers.map(l=>({...l,weight:l.from+(l.to-l.from)*p})).filter(l=>l.weight>.001);
      s.layers=s.layers.map(l=>({...l,from:l.weight,to:0}));
      if(target){const previous=s.layers.find(l=>l.kind===target);if(previous)previous.to=1;else s.layers.push({kind:target,from:0,to:1,weight:0});}
      s.target=target;s.started=time;s.serial++;
    }
    const p=ease((time-s.started)/TRANSITION_SECONDS);s.front=p;
    for(const l of s.layers)l.weight=l.from+(l.to-l.from)*p;
    if(p>=1)s.layers=s.layers.filter(l=>l.to>0);
    return s;
  }
  function plate(c,img,p){
    const b=p.background;c.save();
    // The whale plate contains seamless flat ground, so its entire courtyard
    // participates in the domain transition. Actual water is painted from terrain state.
    c.drawImage(img,b.x,b.y,b.w,b.h);c.restore();
  }
  function drawBase(ctx,g,p,{W,H,reducedMotion=false,placing=false}){
    const s=update(g);if(!s.layers.length)return false;
    const phase=clamp(((g.time||0)-s.started)/TRANSITION_SECONDS),settled=phase>=1;
    // At rest a single drawImage: no full-screen filters or per-frame image processing.
    if(settled&&s.target){plate(ctx,images.get(s.target),p);}
    else{
      // Premultiplied sum avoids the dark dip from two sequential semi-transparent plates.
      // Both plates keep exactly the same registration: no moving seam, flash,
      // zoom or camera shift. The whole street changes over one gentle 2.8s curve.
      const off=s.canvas;if(off.width!==Math.ceil(W)||off.height!==Math.ceil(H)){off.width=Math.ceil(W);off.height=Math.ceil(H);}const c=off.getContext('2d');c.clearRect(0,0,W,H);c.save();c.globalCompositeOperation='lighter';for(const l of s.layers){c.globalAlpha=l.weight;plate(c,images.get(l.kind),p);}c.restore();ctx.drawImage(off,0,0);
    }
    // The shared grid is composited by game.js after all scene and terrain plates.
    return true;
  }
  function drawAmbient(ctx,g,p,{W,H,reducedMotion=false}){
    const s=states.get(g);if(!s?.layers.length)return;
    const t=reducedMotion?0:g.time||0,scale=p.background.w/1672;
    for(const l of s.layers){if(l.weight<.01)continue;const k=l.kind,color=palette[k],weight=l.weight;
      const response=(g.effects||[]).filter(f=>f.kind==='bossPulse'&&f.boss===k&&!f.normal&&f.ttl>0).reduce((n,f)=>Math.max(n,clamp(f.ttl/(f.total||1))),0);
      root.EibonBossEdgeFX?.draw(ctx,g,p,{W,H,reducedMotion},k,weight,response);
      // Ambient movement belongs to the architecture/air; central attacks stay visually authoritative.
      ctx.save();ctx.fillStyle=color;
      const count=['rider','morpheus','butterfly','whale'].includes(k)?28:14;
      for(let i=0;i<count;i++){
        const seed=i+Object.keys(palette).indexOf(k)*53,side=i%3;
        const u=(rand(seed)*1.6+t*(k==='rider'?.06:.025))%1;
        const x=(side===0?.02+rand(seed+2)*.15:side===1?.92+rand(seed+2)*.08:.2+rand(seed+2)*.7)*W+Math.sin(t*.5+seed)*9*scale;
        const y=(side===2?.03+u*.15:.8-u*.65)*H;
        const size=(1.4+rand(seed+8)*2.6)*scale;ctx.globalAlpha=weight*(.23+Math.sin(u*Math.PI)*.4);
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.65+seed)*.7);
        if(['blackBook','debtCollector','parcelKing'].includes(k)){ctx.fillStyle='#eee2ca';ctx.fillRect(-size,-size*1.5,size*2,size*3);ctx.fillStyle=color;}
        else if(k==='serenetti'||k==='bird'){ctx.beginPath();ctx.ellipse(0,0,size*1.7,size*.55,.4,0,TAU);ctx.fill();}
        else if(k==='butterfly'){const wing=reducedMotion?1:.5+Math.abs(Math.sin(t*3+i))*.5;ctx.beginPath();ctx.ellipse(-size*wing,0,size*wing,size*.65,-.5,0,TAU);ctx.ellipse(size*wing,0,size*wing,size*.65,.5,0,TAU);ctx.fill();}
        else{ctx.beginPath();ctx.ellipse(0,0,size*.55,size*(k==='rider'?1.6:.55),0,0,TAU);ctx.fill();}ctx.restore();
      }
      if(response>.01){const b=p.background,light=ctx.createLinearGradient(0,b.y,0,b.y+b.h*.48);light.addColorStop(0,color+'55');light.addColorStop(1,color+'00');ctx.globalAlpha=weight*response*(reducedMotion?.12:.28);ctx.fillStyle=light;ctx.fillRect(0,0,W,H);}
      ctx.restore();
    }
  }
  root.EibonBossScene={drawBase,drawAmbient,preload,transitionSeconds:TRANSITION_SECONDS,kinds:Object.keys(palette),inspect:g=>{const s=states.get(g);return s?{target:s.target,phase:s.front,duration:TRANSITION_SECONDS,layers:s.layers.map(l=>({kind:l.kind,weight:l.weight})),serial:s.serial}:null;}};
  // Decode off the battle's critical path; these compact WebP plates are presentation-only.
  root.EibonBossScene.ready=Promise.all(Object.keys(palette).map(preload));
})(typeof window!=='undefined'?window:globalThis);
