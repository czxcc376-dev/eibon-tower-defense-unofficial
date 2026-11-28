/* Native animated artwork, played by simulation time rather than browser GIF clocks. */
(function(root){
  'use strict';
  const manifest=root.EIBON_MOTION_V4;
  if(!manifest)return;
  const cache=new Map(),queue=[],states=new WeakMap(),bossStates=new WeakMap(),bossEnvelopes=new Map(),loadCounts=new Map();
  let loading=0,bytes=0,sequence=0,lastTrim=0;
  const compactQuery=root.matchMedia?.('(max-width: 900px)');
  let compact=!!compactQuery?.matches,budget=(compact?128:256)*1024*1024;
  const resident=new Set();let crewCellLimit=256;
  const decodedCellFor=clip=>Math.min(clip.cell,/hero-/.test(clip.url)?Math.min(crewCellLimit,compact?128:256):compact?(/enemy-|boss-motion-v5|encounter-depth-v1/.test(clip.url)?160:128):256);
  const filters={frozen:'saturate(.3) sepia(.25) hue-rotate(130deg)',healed:'brightness(1.12)',hurt:'none',sleep:'saturate(.5) brightness(.85)',cast:'brightness(0)'};
  const stats={draws:0,loads:0,reloads:0,errors:0,evictions:0,bytes:0,active:0,queued:0,decodedBytesSaved:0,drawn:{}};
  function trim(){
    if(bytes<=budget)return;
    const now=performance.now();lastTrim=now;
    for(const [url,item] of [...cache].sort((a,b)=>Math.max(a[1].drawn||0,a[1].loaded||0)-Math.max(b[1].drawn||0,b[1].loaded||0)||a[1].used-b[1].used)){
      if(bytes<=budget)break;
      // Protect only drawings submitted in the current render window, not all prefetched actions.
      if(!item.image||item.state!=='ready'||resident.has(url)||now-(item.drawn??-Infinity)<250)continue;
      bytes-=item.bytes;if(item.image.close)item.image.close();else{item.image.onload=null;item.image.onerror=null;item.image.src='';}cache.delete(url);stats.evictions++;
    }
    stats.bytes=bytes;
  }
  function pump(){
    queue.sort((a,b)=>b.priority-a.priority||a.order-b.order);
    while(loading<(compact?2:4)&&queue.length){
      const item=queue.shift();if(item.state!=='queued')continue;
      item.state='loading';loading++;
      const transport=root.EibonAssets?root.EibonAssets.image(item.clip.url,{priority:item.priority}):new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=item.clip.url;});
      transport.then(async image=>{
        // Decode once into the pixel size that the board can actually display.
        // Geometry stays in authored-cell coordinates; draw() maps the source rect.
        // This keeps ten character kinds + two bosses resident on the 128 MiB path.
        const cellLimit=decodedCellFor(item.clip);
        let decoded=image;const ratio=Math.min(1,cellLimit/item.clip.cell);
        if(root.createImageBitmap){try{
          decoded=await root.createImageBitmap(image,{resizeWidth:Math.round(image.width*ratio),resizeHeight:Math.round(image.height*ratio),resizeQuality:'high'});
          stats.decodedBytesSaved+=image.width*image.height*4-decoded.width*decoded.height*4;
          image.onload=null;image.onerror=null;image.src='';
        }catch{decoded=image;}}
        if(item.image){bytes-=item.bytes;if(item.image.close)item.image.close();else item.image.src='';}
        loading--;item.image=decoded;item.cellLimit=cellLimit;item.state='ready';item.loaded=performance.now();item.bytes=decoded.width*decoded.height*4;bytes+=item.bytes;stats.loads++;
        const count=loadCounts.get(item.clip.url)||0;if(count)stats.reloads++;loadCounts.set(item.clip.url,count+1);trim();
        stats.active=loading;stats.queued=queue.length;stats.bytes=bytes;
        item.complete?.(true);root.dispatchEvent?.(new Event('eibon-motion-loaded'));pump();
      }).catch(()=>{loading--;item.state='failed';stats.errors++;item.complete?.(false);pump();});
    }
    stats.active=loading;stats.queued=queue.length;
  }
  function request(clip,priority=1){
    if(!clip)return null;
    if(bytes>budget&&performance.now()-lastTrim>300)trim();
    let item=cache.get(clip.url);
    if(!item){item={clip,state:'queued',used:performance.now(),priority,order:sequence++,bytes:0};item.ready=new Promise(resolve=>item.complete=resolve);cache.set(clip.url,item);queue.push(item);pump();}
    else if(item.image&&item.state==='ready'&&item.cellLimit!==decodedCellFor(clip)){
      // A phone/desktop layout change upgrades active drawings in the background;
      // the previous decoded image remains drawable until its replacement is ready.
      item.state='queued';item.ready=new Promise(resolve=>item.complete=resolve);item.priority=priority;item.order=sequence++;queue.push(item);pump();
    }
    item.used=performance.now();item.priority=Math.max(item.priority,priority);
    return item.image||null;
  }
  compactQuery?.addEventListener?.('change',event=>{compact=event.matches;budget=(compact?128:256)*1024*1024;trim();});
  function indexAt(clip,seconds,loop=clip.loop){
    const duration=clip.seconds;
    let ms=(loop?((seconds%duration)+duration)%duration:Math.max(0,Math.min(duration-.00001,seconds)))*1000;
    for(let i=0;i<clip.frames;i++){ms-=clip.durations[i];if(ms<0)return i;}
    return clip.frames-1;
  }
  function frameFor(id,action,seconds=0,progress=null,priority=2){
    const definition=manifest.variants[id];if(!definition)return null;
    const intended=definition.clips[action]||definition.clips.attack||definition.clips.idle;
    if(!intended)return null;
    let clip=intended,image=request(clip,priority),fallback=false;
    if(!image){
      clip=definition.clips.idle||definition.clips.attack;
      image=request(clip,priority+1);fallback=true;
    }
    if(!image)return null;
    const index=clip.poseIndex??(fallback?0:progress!==null?Math.min(clip.frames-1,Math.floor(Math.max(0,Math.min(1,progress))*clip.frames)):indexAt(clip,seconds));
    return {id,action:fallback?'idle':action,clip,image,index,definition};
  }
  function unitId(u,time){
    if(u.kind==='crimson'&&u.rank===3&&(u.hotUntil>time||u.attackFormUntil>time)&&manifest.variants['hero-crimson-hot'])return 'hero-crimson-hot';
    const rank='hero-'+u.kind+'-rank3';
    return u.rank===3&&manifest.variants[rank]?rank:'hero-'+u.kind+'-base';
  }
  function stateFor(entity){let state=states.get(entity);if(!state){state={action:'idle',start:0,total:1,lastRemaining:0};states.set(entity,state);}return state;}
  function bossFrame(entity,time,state,{reduced=false,frozen=false}={}){
    const id='enemy-'+entity.kind+'-base',definition=manifest.variants[id],clips=definition.clips;
    if(state.visualLast===undefined||time<state.visualLast){state.clock=0;state.phase=null;state.releaseAt=null;}
    if(!frozen)state.clock+=Math.max(0,time-(state.visualLast??time));state.visualLast=time;
    if(frozen&&state.frame){const image=request(state.frame.clip,4);return image?{...state.frame,image}:null;}
    const clock=state.clock,skill=clips.skill||clips.attack,prepare=Math.min(.48,skill.seconds*.38);
    let clip=clips.idle,action='idle',index=indexAt(clip,clock-(state.idleOrigin||0),true),phase='idle',flipX=false;
    if(entity.kind==='whale'&&entity.whaleVoyage){
      const voyage=entity.whaleVoyage;phase='whale-'+voyage.phase;action=voyage.phase==='approach'?'walk':'skill';
      state.releaseAt=null;state.releaseSignal=null;
      if(voyage.phase==='approach'){
        clip=root.EibonBossDepthMotion?.manifest.walks.whale||clips.idle;
        index=indexAt(clip,Math.max(0,voyage.total-voyage.remaining),true);
      }else{
        const p=voyage.phase==='prepare'?Math.max(0,1-(entity.windup||0)/.45):Math.max(0,1-voyage.remaining/voyage.total);
        const pose=voyage.phase==='prepare'?p*1.5:p<.3?1.5+1.5*Math.sin(p/.3*Math.PI/2):3*Math.cos((p-.3)/.7*Math.PI/2);
        clip=clips.attack;index=clip.sourcePositions?Math.max(0,clip.sourcePositions.findIndex(v=>v>=pose)):Math.round(pose);
      }
    }else if(entity.kind==='whale'&&entity.whaleRaid){
      // This branch must precede diveTarget: local warnings reuse windup while
      // the whale stays at its landing pool, and must not replay the leap.
      const localSkill=['近岸尾扫','环潮喷涌','回流重击'].includes(entity.skillName);
      const amplitude=entity.skillName==='近岸尾扫'?1.5:entity.skillName==='回流重击'?2.4:3;
      const attack=(entity.skillName==='近岸尾扫'?clips.sweep:clips.pulse)||clips.attack,ready=.31;
      let pose=null;phase='whale-raid-hover';state.releaseAt=null;state.releaseSignal=null;
      if(localSkill&&entity.windup>0){
        phase='whale-raid-charge';action='skill';state.raidAt=null;state.raidSignal=null;
        if(entity.windup<=ready){pose=amplitude*.55*Math.max(0,1-entity.windup/ready);}
      }else if(localSkill&&entity.motion==='skill'&&entity.motionUntil>time){
        if(state.raidSignal!==entity.motionUntil){state.raidSignal=entity.motionUntil;state.raidAt=clock;state.raidDuration=Math.max(.4,entity.motionUntil-time);}
        const p=Math.min(1,(clock-state.raidAt)/state.raidDuration);
        pose=p<.25?amplitude*(.55+.45*Math.sin(p/.25*Math.PI/2)):amplitude*Math.cos((p-.25)/.75*Math.PI/2);
        phase='whale-raid-attack';action='skill';
      }else if(state.raidAt!==null&&state.raidAt!==undefined){
        state.idleOrigin=clock;index=0;state.raidAt=null;
      }
      if(pose!==null){
        clip=attack;
        if(clip===clips.sweep||clip===clips.pulse){
          const seconds=entity.windup>0?Math.max(0,ready-entity.windup):ready+Math.min(clip.seconds-ready,(clock-state.raidAt)/state.raidDuration*(clip.seconds-ready));
          index=indexAt(clip,seconds,false);
        }else index=clip.sourcePositions?Math.max(0,clip.sourcePositions.findIndex(v=>v>=pose)):Math.round(pose);
      }
    }else if(entity.kind==='whale'&&entity.diveTarget){
      const view=root.EibonBossDepthMotion?.whalePresentation(entity,time)||{phase:'charge',progress:0};
      phase='whale-'+view.phase;action='skill';
      if(entity.diveReturning>0){
        // Keep the established whale body. The old authored return sheet changes
        // its anatomy mid-flight; turn under the waterline, then move the intact
        // swimming silhouette through the presentation adapter's return arc.
        const p=view.progress;
        clip=clips.idle;index=indexAt(clip,clock-(state.idleOrigin||0),true);flipX=p>=.09;
      }else if(entity.windup<=.95){
        clip=skill;
        // The authored 6→7 transition changes silhouette abruptly. Use the clean
        // 0→5 arc then recover through those same poses, aligned with the flight.
        const p=view.progress,pose=5*Math.sin(Math.PI*Math.max(0,Math.min(1,p)));
        const positions=clip.sourcePositions;
        index=positions?positions.findIndex(v=>v>=pose):Math.round(pose);
        if(index<0)index=0;
      }
      state.releaseAt=null;state.releaseSignal=null;
    }else if(entity.windup>0){
      action='skill';phase='charge';state.releaseAt=null;state.releaseSignal=null;
      if(entity.windup<=prepare){clip=skill;index=indexAt(clip,Math.max(0,prepare-entity.windup),false);}
      // During the readable warning, keep an animated ready stance at its native
      // rate. Only the final preparation is coupled to the hit deadline.
    }else{
      const active=entity.motion==='skill'&&entity.motionUntil>time;
      const signal=active?entity.motionUntil:null;
      if((state.phase==='charge'||(active&&signal!==state.releaseSignal))&&state.releaseAt===null){state.releaseAt=clock;state.releaseSignal=signal;}
      if(state.releaseAt!==null){
        const age=clock-state.releaseAt;
        if(age<skill.seconds-prepare){clip=skill;action='skill';phase='release';index=indexAt(clip,prepare+age,false);}
        else {phase='recover';const elapsed=age-(skill.seconds-prepare);state.idleOrigin=clock-elapsed;index=indexAt(clip,elapsed,true);if(!active){state.releaseAt=null;state.releaseSignal=null;}}
      }else if(entity.normalCast){
        clip=clips.attack;action='attack';phase='normal-charge';index=Math.min(clip.frames-1,Math.floor((1-entity.normalCast.left/entity.normalCast.total)*clip.frames*.4));
      }else if(entity.anim>0||entity.motionUntil>time){
        if(state.phase!=='normal-release')state.normalAt=clock;
        clip=clips.attack;action='attack';phase='normal-release';index=indexAt(clip,Math.min(clip.seconds-.00001,(clock-state.normalAt)*2+.4*clip.seconds),false);
      }
    }
    if(entity.kind==='whale'&&!entity.diveTarget&&clip===skill&&clip.sourcePositions){
      // The same abrupt authored turn also occurred in surface-wave skills.
      // Raise through the clean body arc and recover through it, without a flip.
      const pose=5*Math.sin(Math.PI*index/(clip.frames-1));
      index=Math.max(0,clip.sourcePositions.findIndex(v=>v>=pose));
    }
    if(reduced){clip=clips.idle;index=0;action='idle';phase='reduced';flipX=false;}
    state.phase=phase;
    let image=request(clip,4);if(!image){clip=clips.idle;index=0;image=request(clip,5);}if(!image)return null;
    const frame=stabilizeBossFrame({id,action,clip,index,image,definition,flipX,playbackPhase:phase,whalePhase:entity.kind==='whale'?phase:null},entity,time);
    if(reduced){frame.damageFlash=0;frame.displayBaseHeight=clip.baseHeight;}
    state.frame=frame;return frame;
  }
  function stabilizeBossFrame(frame,entity,time){
    if(!frame?.definition?.boss)return frame;
    const normalizedHeight=frame.clip.baseHeight/frame.clip.cell;
    let s=bossStates.get(entity);
    if(!s||time<s.time){s={time,baseHeight:normalizedHeight,from:normalizedHeight,to:normalizedHeight,started:time,url:frame.clip.url};bossStates.set(entity,s);}
    // Incoming damage does not bleach the artwork or restart its performance.
    if(frame.clip.url!==s.url){s.from=s.baseHeight;s.to=normalizedHeight;s.started=time;s.url=frame.clip.url;}
    const p=Math.min(1,Math.max(0,(time-s.started)/.22)),ease=p*p*(3-2*p);
    s.baseHeight=s.from+(s.to-s.from)*ease;s.time=time;
    return {...frame,displayBaseHeight:s.baseHeight*frame.clip.cell,damageFlash:0};
  }
  function entityFrame(team,entity,time,{reduced=false,frozen=false}={}){
    const id=team==='hero'?unitId(entity,time):'enemy-'+entity.kind+'-base';
    if(!manifest.variants[id])return null;
    const state=stateFor(entity),boss=team==='enemy'&&manifest.variants[id].boss;
    if(boss)return bossFrame(entity,time,state,{reduced,frozen:frozen||entity.sleepUntil>time});
    if((frozen||entity.sleepUntil>time)&&state.frame&&state.id===id){const image=request(state.frame.clip,4);return image?{...state.frame,image}:null;}
    let action='idle',progress=null,remaining=0,total=1,releasing=false;
    if(team==='enemy'&&entity.hurt>.015&&!boss){action='hurt';remaining=entity.hurt;total=Math.max(.22,remaining);}
    else if(team==='hero'){
      const sinceSlash=time-(entity.zeroSlashAt??-Infinity);
      if(entity.kind==='zero'&&sinceSlash>=0&&sinceSlash<(entity.zeroSlashIndex===3?.48:.32)){
        action='skill';progress=Math.min(1,(entity.zeroSlashIndex*.32+sinceSlash)/1.44);
      }else if(entity.skillPoseUntil>time){action='skill';remaining=entity.skillPoseUntil-time;total=Math.max(.4,remaining);}
      else if(entity.pendingCast){action='attack';progress=(1-entity.pendingCast.left/entity.pendingCast.total)*.4;}
      else if(entity.anim>0){action='attack';remaining=entity.anim;total=Math.max(.3,remaining);releasing=true;}
      else if(entity.kind==='mintCat'&&entity.catState==='leaping'){action='attack';progress=Math.max(0,1-(entity.catTimer||0)/.42);}
    }else{
      if(entity.windup>0){action='skill';progress=(1-entity.windup/Math.max(entity.windup,entity.windupTotal||1))*.38;}
      else if(entity.normalCast){action='attack';progress=(1-entity.normalCast.left/entity.normalCast.total)*.5;}
      else if(entity.mobCast){action='skill';progress=(1-entity.mobCast.remaining/Math.max(entity.mobCast.total||1,entity.mobCast.remaining))*.5;}
      else if(entity.mobChannel){action='skill';remaining=entity.mobChannel.remaining;total=Math.max(.4,remaining);}
      else if(entity.motionUntil>time){action=entity.motion==='skill'?'skill':'attack';remaining=entity.motionUntil-time;total=Math.max(.22,remaining);}
      else if(entity.phaseUntil>time||entity.birdSwoop||entity.diveTarget||entity.mobSkillUntil>time){action='skill';remaining=Math.max(.5,(entity.phaseUntil||0)-time,(entity.mobSkillUntil||0)-time);total=remaining;}
      else if(entity.anim>0){action='attack';remaining=entity.anim;total=Math.max(.35,remaining);}
    }
    if(action!==state.action||remaining>state.lastRemaining+.08||time<state.start){state.action=action;state.start=time;state.total=total;}
    state.lastRemaining=remaining;
    if(progress===null&&action!=='idle')progress=Math.max(0,Math.min(1,(time-state.start)/state.total));
    if(releasing&&progress!==null)progress=.4+.6*progress;
    if(team==='enemy'&&entity.motionUntil>time&&progress!==null&&action!=='hurt')progress=.4+.6*progress;
    if(reduced){action='idle';progress=0;}
    const frame=stabilizeBossFrame(frameFor(id,action,boss?time-state.start:time+(Number(entity.id)||0)*.173,progress,4),entity,time);
    if(frame&&reduced){frame.damageFlash=0;frame.displayBaseHeight=frame.clip.baseHeight;}
    if(frame){state.frame=frame;state.id=id;}
    return frame;
  }
  function draw(c,frame,{x=0,y=0,height,alpha=1,rotation=0,variant=null}={}){
    if(!frame)return false;
    const {clip,index,image}=frame,scale=height/(frame.displayBaseHeight||clip.baseHeight),cell=clip.cell;
    const item=cache.get(clip.url);if(item)item.drawn=performance.now();
    c.save();c.globalAlpha*=alpha;c.translate(x,y);if(rotation)c.rotate(rotation);if(frame.flipX)c.scale(-1,1);
    if(variant&&filters[variant])c.filter=(c.filter&&c.filter!=='none'?c.filter+' ':'')+filters[variant];
    const sourceCell=image.width/clip.columns,sourceHeight=clip.cellHeight?image.height/Math.ceil(clip.frames/clip.columns):sourceCell;
    c.drawImage(image,(index%clip.columns)*sourceCell,Math.floor(index/clip.columns)*sourceHeight,sourceCell,sourceHeight,-clip.anchor[0]*scale,-clip.anchor[1]*scale,cell*scale,(clip.cellHeight||cell)*scale);
    c.restore();stats.draws++;stats.drawn[frame.id+':'+frame.action]=(stats.drawn[frame.id+':'+frame.action]||0)+1;return true;
  }
  function aliasFrame(sheet,row,pose,time,reduced=false){
    const id=manifest.aliases[sheet+':'+row];if(!id)return null;
    const action=reduced?'idle':['idle','attack','skill','hurt'][pose]||'idle';
    const clip=manifest.variants[id].clips[action]||manifest.variants[id].clips.attack||manifest.variants[id].clips.idle;
    return frameFor(id,action,reduced?0:time%(clip?.seconds||1),null,1);
  }
  function sprite(c,sheet,row,pose,x,y,height,alpha,rotation,variant,time,reduced){
    const frame=aliasFrame(sheet,row,pose,time,reduced);
    return draw(c,frame,{x,y,height,alpha,rotation,variant});
  }
  function fit(frame,height,x,y,{width,height:viewportHeight,top=0,padding=12,offset={x:0,y:0},rotation=0}){
    const clip=frame.clip,b=clip.frameBounds[frame.index]||clip.bounds,scale=height/(frame.displayBaseHeight||clip.baseHeight);
    const corners=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(([cx,cy])=>{
      const px=(cx-clip.anchor[0])*scale*(frame.flipX?-1:1),py=(cy-clip.anchor[1])*scale;
      return [px*Math.cos(rotation)-py*Math.sin(rotation),px*Math.sin(rotation)+py*Math.cos(rotation)];
    });
    const left=Math.min(...corners.map(p=>p[0])),right=Math.max(...corners.map(p=>p[0])),above=Math.min(...corners.map(p=>p[1])),below=Math.max(...corners.map(p=>p[1]));
    let fitLeft=left,fitRight=right,fitAbove=above,fitBelow=below;
    if(frame.definition?.boss){
      const kind=frame.definition.kind,depth=root.EibonBossDepthMotion?.manifest;
      let envelope=bossEnvelopes.get(kind);
      if(!envelope||envelope.depth!==depth){
        const clips=[...Object.values(manifest.variants['enemy-'+kind+'-base']?.clips||{}),depth?.walks?.[kind],depth?.skills?.[kind]].filter(Boolean);
        // Union all poses, including the scale used while a new action settles.
        // This stops the viewport clamp from dragging the body on every frame.
        const minimum=Math.min(...clips.map(c=>c.baseHeight/c.cell));
        envelope={depth,left:Infinity,right:-Infinity,above:Infinity,below:-Infinity};
        for(const c of clips)for(let i=0;i<c.frames;i++){
          const b=c.frameBounds[i]||c.bounds,a=c.frameAnchors?.[i]||c.anchor;
          envelope.left=Math.min(envelope.left,(b[0]-a[0])/c.cell/minimum);
          envelope.right=Math.max(envelope.right,(b[2]-a[0])/c.cell/minimum);
          envelope.above=Math.min(envelope.above,(b[1]-a[1])/c.cell/minimum);
          envelope.below=Math.max(envelope.below,(b[3]-a[1])/c.cell/minimum);
        }
        bossEnvelopes.set(kind,envelope);
      }
      const corners=[[envelope.left,envelope.above],[envelope.right,envelope.above],[envelope.right,envelope.below],[envelope.left,envelope.below]].map(([a,b])=>{a*=frame.flipX?-1:1;return [(a*Math.cos(rotation)-b*Math.sin(rotation))*height,(a*Math.sin(rotation)+b*Math.cos(rotation))*height];});
      fitLeft=Math.min(...corners.map(p=>p[0]));fitRight=Math.max(...corners.map(p=>p[0]));fitAbove=Math.min(...corners.map(p=>p[1]));fitBelow=Math.max(...corners.map(p=>p[1]));
    }
    x=Math.max(padding-fitLeft-offset.x,Math.min(width-padding-fitRight-offset.x,x));
    y=Math.max(top-fitAbove-offset.y,Math.min(viewportHeight-padding-fitBelow-offset.y,y));
    return {x,y,left:x+left+offset.x,right:x+right+offset.x,top:y+above+offset.y,bottom:y+below+offset.y,width,height:viewportHeight,topLimit:top};
  }
  function fx(c,kind,x,y,width,height,time,{alpha=1,progress=null,flip=false,rotation=0,reduced=false}={}){
    const clip=manifest.effects[kind];if(!clip)return false;
    const image=request(clip,3);if(!image)return false;
    const item=cache.get(clip.url);if(item)item.drawn=performance.now();
    const index=reduced?Math.floor(clip.frames*.45):progress===null?indexAt(clip,time,true):Math.min(clip.frames-1,Math.floor(Math.max(0,Math.min(1,progress))*clip.frames));
    const b=clip.bounds,bw=b[2]-b[0],bh=b[3]-b[1],sx=width/bw,sy=height?height/bh:sx,cell=clip.cell;
    c.save();c.globalAlpha*=alpha;c.translate(x,y);if(rotation)c.rotate(rotation);if(flip)c.scale(-1,1);
    const sourceCell=image.width/clip.columns;
    c.drawImage(image,(index%clip.columns)*sourceCell,Math.floor(index/clip.columns)*sourceCell,sourceCell,sourceCell,-(b[0]+bw/2)*sx,-(b[1]+bh/2)*sy,cell*sx,cell*sy);
    c.restore();stats.draws++;stats.drawn['fx-'+kind]=(stats.drawn['fx-'+kind]||0)+1;return true;
  }
  function prefetch(ids,effects=[]){
    for(const id of ids){const def=manifest.variants[id];if(!def)continue;for(const action of (def.boss?['idle','skill','attack','return','sweep','pulse']:['idle','attack','hurt','skill']))request(def.clips[action],action==='idle'?3:0);}
    for(const kind of effects)request(manifest.effects[kind],0);
    if(ids.includes('enemy-whale-base'))for(const kind of ['whaleSweepWater','whaleRingWater'])request(manifest.effects[kind],1);
  }
  function crewIds(kinds){return [...new Set(kinds.flatMap(k=>['hero-'+k+'-base','hero-'+k+'-rank3',...(k==='crimson'?['hero-crimson-hot']:[])]))].filter(id=>manifest.variants[id]);}
  function prefetchCrew(kinds){prefetch(crewIds(kinds),['wind','paw','slash','waterHit','landing','shield']);}
  async function prepareCrew(kinds,onProgress=()=>{}){
    const effects=['wind','paw','slash','waterHit','landing','shield',...(kinds.includes('elyms')?['v15-relay']:[]),...(kinds.includes('exe')?['v15-echo','v15-repair']:[])];
    const clips=[...new Map([...crewIds(kinds).flatMap(id=>Object.values(manifest.variants[id].clips)),...effects.map(kind=>manifest.effects[kind]).filter(Boolean)].map(clip=>[clip.url,clip])).values()];
    // Keep both costumes decoded for the whole battle. Size to the actual roster,
    // leaving room for enemy animation instead of evicting the next upgrade.
    const cells=clips.reduce((n,c)=>n+c.columns*Math.ceil(c.frames/c.columns),0);
    crewCellLimit=Math.min(compact?128:160,Math.max(32,Math.floor(Math.sqrt(budget*.55/Math.max(1,cells*4)))));
    resident.clear();for(const clip of clips)resident.add(clip.url);trim();
    let done=0,timer,active=true;onProgress(done,clips.length);
    const work=Promise.allSettled(clips.map(async clip=>{
      if(cache.get(clip.url)?.state==='failed')cache.delete(clip.url);
      request(clip,6);const item=cache.get(clip.url);
      if(!await item.ready)throw new Error('角色动画加载失败');
      done++;if(active)onProgress(done,clips.length);
    })).then(results=>{const failure=results.find(result=>result.status==='rejected');if(failure)throw failure.reason;});
    try{await Promise.race([work,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('角色动画加载超时，请重试')),180000);})]);}
    finally{active=false;clearTimeout(timer);}
  }
  root.EibonRemaster={manifest,stats,frameFor,entityFrame,draw,sprite,fit,fx,prefetch,prefetchCrew,prepareCrew,crewIds,unitId,indexAt,request,stabilizeBossFrame,
    snapshot:()=>({version:manifest.version,packaged:manifest.coverage.packaged,expected:manifest.expected.clips,...stats,crewCellLimit,resident:[...resident],drawn:{...stats.drawn},loadCounts:Object.fromEntries(loadCounts),cache:[...cache].map(([url,v])=>({url,state:v.state,bytes:v.bytes}))})};
})(window);
/* V15 ART ADAPTER: display-only; the simulation and existing character art are untouched. */
(function(root){
  'use strict';
  const art=root.EIBON_V15_ART,renderer=root.EibonRemaster;
  if(!art||!renderer)return;
  // Only artwork lookup/geometry changes; no gameplay values are assigned.
  if(root.EibonTD)for(const kind of ['elyms','exe'])Object.assign(root.EibonTD.UNITS[kind],{sheet:'v15-art/hero-'+kind,row:0});
  const originalFrame=renderer.entityFrame,states=new WeakMap();
  const isNew=u=>u.kind==='elyms'||u.kind==='exe';
  const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  renderer.entityFrame=function(team,u,time,options={}){
    if(team!=='hero'||!isNew(u))return originalFrame(team,u,time,options);
    const game=root.EibonUI?.getGame();let state=states.get(u);
    if(!state){state={visual:{},frames:u.frames||0,repair:game?.exeRepairReadyAt||0,screen:null,skillUntil:0};states.set(u,state);}
    const active=game?.screen?.active;
    if(u.kind==='elyms'&&active?.ownerId===u.id&&state.screen!==active){state.skillUntil=time+.9;state.screen=active;}
    if(!active)state.screen=null;
    const repair=game?.exeRepairReadyAt||0;
    if(u.kind==='exe'&&state.frames>=6&&(u.frames||0)===0&&repair>state.repair)state.skillUntil=time+.9;
    // The engine's actual afterimage feedback is the authority for the six-frame burst.
    if(u.kind==='exe'&&(u.frames||0)===0&&time-u.lastValidHit<.12&&state.lastEcho!==u.lastValidHit&&game?.effects.some(f=>f.kind==='text'&&f.text==='残像'&&f.lane===u.lane&&f.total-f.ttl<.12)){
      state.skillUntil=time+.9;state.lastEcho=u.lastValidHit;
    }
    state.frames=u.frames||0;state.repair=repair;
    Object.assign(state.visual,u,{skillPoseUntil:Math.max(u.skillPoseUntil||0,state.skillUntil)});
    return originalFrame(team,state.visual,time,{...options,frozen:!!options.frozen||u.frozenUntil>time});
  };
  // These overlays follow real screen state and feedback. They never deal damage or spend resources.
  const previousEffects=root.EibonEvolutionUI?.drawEffects;
  if(previousEffects)root.EibonEvolutionUI.drawEffects=function(c,g,lane,p,opts){
    previousEffects(c,g,lane,p,opts);
    const size=opts.CH||70,active=g.screen?.active,source=active&&(g.units.find(u=>u.id===active.sourceId)||g.heldUnit);
    if(active&&source){
      const onLane=active.kind==='relay'?active.lane:source.lane;
      if(onLane===lane){const a=p.point(source.x,lane+.55),age=g.time-(active.until-(active.kind==='relay'?8:3)),progress=age<.4?Math.max(0,age):.4+.22*(.5+.5*Math.sin(g.time*3));renderer.fx(c,'v15-relay',a.x,a.y-size*.18,size*.75,size*.95,g.time,{progress,alpha:.8,reduced:opts.reducedMotion||reduced()});}
    }
    for(const f of g.effects){
      if(f.lane!==lane||f.kind!=='text'||!(f.ttl>0))continue;
      const kind=f.text==='残像'?'v15-echo':/^修复 \d+ 格$/.test(f.text)?'v15-repair':null;
      if(!kind)continue;
      const age=f.total-f.ttl;if(age>.96)continue;
      const a=p.point(f.x,lane+.52);
      renderer.fx(c,kind,a.x,a.y,kind==='v15-echo'?size*1.15:size*.8,null,g.time,{progress:age/.96,alpha:Math.min(1,f.ttl*2),reduced:opts.reducedMotion||reduced()});
    }
  };
  renderer.prefetch(['hero-elyms-base','hero-exe-base'],Object.keys(art.effects));
})(window);
