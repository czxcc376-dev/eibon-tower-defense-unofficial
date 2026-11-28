/* Readable urban-object encounters; teach first, then mix into endless waves. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U}=A;
  E.springParcel={...E.box,name:'弹簧急件',hp:330,armor:0,speed:.17,damage:20,reward:28,rank:'normal',swallowable:true,renderHeight:79,variant:'springParcel',skill:'弹簧蓄力 · 单次越障',advice:'接近前排时先压缩0.9秒，再跳过一名角色；每只敌人只跳一次。落点若有第二道防线会被接住。起跳前可被吞噬或白藏打断；时停会暂停动作，落地后翳与黑羽可拦截。'};
  E.shutterBin={...E.bin,name:'重闸铁桶',hp:580,armor:180,speed:.085,damage:30,reward:38,rank:'armored',swallowable:false,renderHeight:88,variant:'shutterBin',skill:'闭闸重防 · 开闸出拳',advice:'闭闸时正面重甲，接敌预告0.8秒后开闸2.2秒；开闸期间和来自身后的攻击绕过护甲。达芙蒂尔或二叠灵可削甲后持续输出；不能靠消盾直接拆护甲。'};
  E.portalMaker={...E.box,name:'错址门匠',hp:560,armor:25,speed:.13,damage:25,reward:45,rank:'elite',swallowable:true,renderHeight:90,variant:'portalMaker',skill:'错址传送门 · 绕过前排',advice:'小队通常由同路装甲护卫先行，门匠随后架门、停留6秒让后续兵通过。架门时在可用陆地随机选择向后排2–6格的出口，并提前预警2秒。每对门的距离固定，入口出口均可见。每只小怪最多传送一次，每扇门最多通过6只，18秒后关闭。Exe会自动修复射程内且可连接的门，持续6秒，期间停止攻击；失去行动能力会暂停进度。白藏可打断架门，击败门匠可立即关门。'};
  const PORTAL_RULES={windup:2,lifetime:18,repairSeconds:6,minDistance:2,maxDistance:6,capacity:6,interval:1.25,maxPairs:3,serviceSeconds:6};
  U.exe.description+=' 射程内出现传送门时，会自动停止攻击并持续修复6秒；此修复不消耗帧数，失去行动能力会暂停。';
  A.ELITE_COUNTERS.portalMaker=['exe','baicang','blackFeather','skia'];
  A.ELITE_COUNTERS.springParcel=['skia','blackFeather','baicang','xun'];A.ELITE_COUNTERS.shutterBin=['daffodil','lingko','blackFeather'];
  const lessons={
    'shift-armor':{enemies:['bin','shutterBin','runner'],title:'重甲与开闸空窗',tip:'先遇铁桶，再遇重闸铁桶。闭闸时正面重防，开闸2.2秒或从身后攻击可穿过护甲；达芙蒂尔持续削甲，二叠灵可也能协助。护甲和能量盾用不同方法处理。'},
    'shift-backdoor':{enemies:['rainman','springParcel','rearHound'],title:'瞬移、越障与第二道防线',tip:'第一波雨人撑伞瞬移一次；第二波弹簧急件预告后只跳一次；第三波再加入后门梦猎。留一列后卫与地刺，双向射击接住穿过前排的敌人。'},
    'shift-till':{enemies:['rainman','springParcel','shutterBin','rearHound'],title:'收银台综合防线',tip:'已学会的瞬移、弹跳、重甲和后门威胁交替到来。前排与后卫分开一列，先读落点，再决定削甲、拦截或撤回。'}
  };
  for(const s of A.CAMPAIGN){const l=lessons[s.id];if(!l)continue;s.encounters=l.enemies.slice();s.lesson.enemies=l.enemies.slice();s.lesson.title=l.title;s.lesson.tip=s.intro=l.tip;s.waveEnemies=s.id==='shift-armor'?[['bin'],['shutterBin'],['shutterBin','runner']]:s.id==='shift-backdoor'?[['rainman'],['springParcel'],['rainman','springParcel','rearHound']]:[['springParcel','runner'],['shutterBin','rainman'],['rearHound','springParcel']];}
  class Game extends Previous{
    constructor(options={}){super(options);this.portals=[];this.portalSerial=0;}
    beginWave(){const wave=this.wave;super.beginWave();if(this.wave===wave)return;
      if(this.chapter?.id==='shift-backdoor'&&this.wave===1){this.spawns=this.spawns.map(s=>E[s.kind].boss?s:{...s,kind:'box'});this.spawns.splice(3,0,{kind:'rainman',lane:this.chapter.lanes[0]});}
      if(this.chapter?.id==='shift-armor'&&this.wave===1)this.spawns.splice(3,0,{kind:'bin',lane:2});
      if(this.chapter?.id==='shift-backdoor'&&this.wave===2){this.spawns=this.spawns.filter(s=>s.kind!=='rearHound'&&s.kind!=='rainman');if(!this.spawns.some(s=>s.kind==='springParcel'))this.spawns.splice(3,0,{kind:'springParcel',lane:1});}
      if(this.chapter&&this.stageIndex>=4&&this.chapter.rhythm!=='缓冲'&&this.wave>=2){
        const kinds=this.bossWave?['rainman','springParcel','springParcel','shutterBin','rainman']:['rainman','springParcel'];
        if(this.stageIndex>=15&&this.wave>=3)kinds.push('portalMaker');
        kinds.forEach((kind,i)=>this.spawns.splice(Math.min(this.spawns.length,4+i*4),0,{kind,lane:this.pondLane(kind,(this.wave+i*2)%5)}));
      }else if(this.chapter&&this.bossWave){
        for(let i=0;i<5;i++)this.spawns.push({kind:i%2?'flyer':'box',lane:i});
      }
    }
    endlessWavePlan(wave){const plan=super.endlessWavePlan(wave);if(wave<2)return plan;
      const kinds=wave<4?['rainman','springParcel']:wave<6?['rainman','springParcel','shutterBin']:['portalMaker','rainman','springParcel','shutterBin',...(wave%3===0?['portalMaker','springParcel']:[])];
      const slots=plan.map((s,i)=>!E[s.kind].boss&&!E[s.kind].fieldItem&&!E[s.kind].aquatic?i:-1).filter(i=>i>=0),space=this.spaceForWave(wave);
      kinds.slice(0,slots.length).forEach((kind,i)=>{const at=slots[Math.floor(i*slots.length/kinds.length)],s=plan[at];if(!s)return;let lane=s.lane;if(space==='pond'&&(lane===1||lane===3))lane=lane===1?0:4;plan[at]={...s,kind,lane};});
      return plan;}
    spawn(kind,lane,options={}){const e=super.spawn(kind,lane,options);if(e){e.depthReadyAt=this.time+2;e.vaultSpent=false;e.guardOpenUntil=0;e.vaultLift=0;
      if(E[kind].boss){e.hp=e.maxHp=Math.round(e.maxHp*1.3);e.damageScale=(e.damageScale||1)*1.2;}
      if(kind==='portalMaker'){e.portalReadyAt=this.time+3;e.portalServiceRemaining=0;}
    }return e;}
    bossTroopPool(e){const base=this.chapter?.boss===e.kind&&this.chapter.bossTroops?.length?this.chapter.bossTroops:E[e.kind].troops;
      if(this.chapter&&this.stageIndex<4)return base;
      return [...base,'rainman','springParcel',...((this.endless&&this.wave>=6||this.stageIndex>=15)?['portalMaker']:[])];
    }
    skillReady(u){return !u.portalRepairId&&super.skillReady(u);}
    tacticalAttack(u,dt){if(u.portalRepairId)return true;return super.tacticalAttack(u,dt);}
    closePortal(portal,reason){
      if(portal.closed)return;portal.closed=true;portal.reason=reason;portal.closedAt=this.time;
      for(const u of this.units)if(u.portalRepairId===portal.id)delete u.portalRepairId;
      if(reason==='repaired'){this.tacticalStats.repairs++;this.feedback('Exe · 传送门修复完成',portal.lane,portal.exit+.5,U.exe.color);}
      this.effects.push({kind:'portalResolved',lane:portal.lane,x:portal.exit+.5,entry:portal.entry+.5,exit:portal.exit+.5,reason,ttl:1,total:1});
      this.emit('portalClosed',{reason});
    }
    kill(e,swallowed=false){const cast=!e.dead&&e.depthCast?.type==='portal'?e.depthCast:null;super.kill(e,swallowed);if(cast)this.portalFizzle(cast,e.lane);if(e.hp<=0||e.dead)for(const gate of this.portals||[])if(gate.ownerId===e.id)this.closePortal(gate,'ownerLost');}
    portalFizzle(cast,lane){this.effects.push({kind:'portalInterrupted',lane,x:cast.destination+.5,entry:cast.entry+.5,exit:cast.destination+.5,ttl:.7,total:.7});}
    portalDestinations(lane,entry){
      if(this.isWater(lane,entry))return [];
      const choices=[];for(let distance=PORTAL_RULES.minDistance;distance<=PORTAL_RULES.maxDistance;distance++){const destination=entry-distance;if(destination>=0&&!this.isWater(lane,destination))choices.push({distance,destination});}
      return choices;
    }
    updatePortals(dt){
      for(const e of this.enemies)if(e.portalTransit){
        if(this.isLaneFrozen(e.lane)||e.stunUntil>this.time){for(const f of this.effects)if(f.kind==='portalTransit'&&f.enemyId===e.id)f.ttl+=dt;}
        else {e.portalTransit.elapsed+=dt;e.portalTransit.to=e.x;if(e.portalTransit.elapsed>=e.portalTransit.total)delete e.portalTransit;}
      }
      for(const u of this.units)delete u.portalRepairId;
      const working=new Set();
      for(const gate of this.portals){
        if(gate.closed)continue;if(!this.isLaneFrozen(gate.lane))gate.fxTime=(gate.fxTime||0)+dt;
        const owner=this.enemies.find(e=>e.id===gate.ownerId&&e.hp>0&&!e.dead&&!e.escaped&&!e.controlCat);
        if(!owner||gate.space!==this.spaceRule||gate.until<=this.time){this.closePortal(gate,!owner?'ownerLost':'expired');continue;}
        const repairers=this.units.filter(u=>u.kind==='exe'&&u.hp>0&&!working.has(u.id)&&super.skillReady(u)&&this.hasConnection(u.lane,gate.lane)&&Math.abs(u.lane-gate.lane)<=1&&Math.min(Math.abs(u.x-gate.entry-.5),Math.abs(u.x-gate.exit-.5))<=U.exe.range);
        repairers.sort((a,b)=>Math.abs(a.x-gate.exit-.5)-Math.abs(b.x-gate.exit-.5)||a.id-b.id);
        const exe=repairers[0];gate.repairerId=exe?.id||null;
        if(exe){working.add(exe.id);exe.portalRepairId=gate.id;exe.skillPoseUntil=this.time+.15;gate.repaired+=dt;
          if(gate.repaired>=PORTAL_RULES.repairSeconds){this.closePortal(gate,'repaired');continue;}}
        if(this.isLaneFrozen(gate.lane)||gate.nextUseAt>this.time)continue;
        const enemy=this.enemies.filter(e=>{const d=E[e.kind];return e.hp>0&&!e.dead&&!e.escaped&&!e.controlCat&&!d.boss&&!d.air&&!d.aquatic&&!d.rear&&!d.illusion&&!d.loot&&!d.fieldItem&&e.kind!=='portalMaker'&&!e.portalTrips&&!e.vaulting&&!(e.entryUntil>this.time)&&!(e.stunUntil>this.time)&&e.lane===gate.lane&&e.x>=gate.entry+.1&&e.x<=gate.entry+1;}).sort((a,b)=>a.x-b.x||a.id-b.id)[0];
        if(enemy){const from=enemy.x,blocked=this.units.some(u=>u.hp>0&&u!==this.heldUnit&&!U[u.kind].ground&&u.lane===gate.lane&&u.col===gate.exit);
          enemy.x=gate.exit+(blocked?1.05:.5);enemy.portalTrips=1;enemy.attack=Math.max(enemy.attack,.7);enemy.recovery=Math.max(enemy.recovery,.35);enemy.portalFlashUntil=this.time+.65;
          enemy.portalTransit={from,to:enemy.x,entry:gate.entry+.5,exit:gate.exit+.5,elapsed:0,total:.65};
          gate.used++;gate.nextUseAt=this.time+PORTAL_RULES.interval;
          this.effects.push({kind:'portalTransit',enemyId:enemy.id,lane:gate.lane,x:enemy.x,from,entry:gate.entry+.5,exit:gate.exit+.5,ttl:.65,total:.65});this.emit('portalTransit',{kind:enemy.kind,lane:gate.lane});
          if(gate.used>=PORTAL_RULES.capacity)this.closePortal(gate,'spent');
        }
      }
      this.portals=this.portals.filter(p=>!p.closed||this.time-p.closedAt<.85);
    }
    tick(dt){if(this.phase!=='running'){super.tick(dt);return;}const step=Math.min(.1,Math.max(0,dt));this.updatePortals(step);super.tick(step);}
    targetable(e,u){if(e?.vaulting&&(U[u.kind]?.ground||U[u.kind]?.damageClass==='melee'))return false;return super.targetable(e,u);}
    damageEnemy(e,amount,options={}){if(!e)return;const source=this.units.find(u=>u.id===options.sourceId),rear=source&&source.x>e.x+.15;
      const exposed=e.kind==='shutterBin'&&(e.guardOpenUntil>this.time||rear)&&!['daffodil','lingko'].includes(options.sourceKind);
      const armor=e.armor;if(exposed)e.armor=0;
      if(e.kind==='springParcel'&&e.vaulting&&options.sourceKind==='nanally')amount*=2;
      try{super.damageEnemy(e,amount,options);}finally{if(exposed)e.armor=Math.max(0,armor-(options.fixedArmorShred||0));}
    }
    interruptEnemy(e){const own=!!e?.depthCast,cast=e?.depthCast?.type==='portal'?e.depthCast:null;const r=super.interruptEnemy(e);if(own){if(cast)this.portalFizzle(cast,e.lane);e.depthCast=null;e.vaultSpent=true;e.depthReadyAt=this.time+8;e.portalReadyAt=this.time+8;this.counterFeedback(e,'打断');}return r||own;}
    updateEncounterSkills(dt){const boosted=super.updateEncounterSkills(dt);
      for(const e of this.enemies){
        if(e.kind==='portalMaker'&&e.hp>0){
          if(e.controlCat){e.depthCast=null;e.portalServiceRemaining=0;continue;}
          if(e.entryUntil>this.time||this.isLaneFrozen(e.lane)||e.stunUntil>this.time||e.skillSealUntil>this.time){if(e.depthCast){boosted.set(e,e.speed);e.speed=0;e.recovery=dt+.1;}continue;}
          if(e.portalServiceRemaining>0){
            if(this.portals.some(p=>!p.closed&&p.ownerId===e.id)){e.portalServiceRemaining=Math.max(0,e.portalServiceRemaining-dt);boosted.set(e,e.speed);e.speed=0;e.recovery=dt+.1;continue;}
            e.portalServiceRemaining=0;
          }
          if(e.depthCast?.type==='portal'){
            const cast=e.depthCast;cast.remaining=Math.max(0,cast.remaining-dt);boosted.set(e,e.speed);e.speed=0;e.recovery=dt+.1;
            if(cast.remaining===0){e.depthCast=null;e.portalReadyAt=this.time+22;e.portalServiceRemaining=PORTAL_RULES.serviceSeconds;
              this.portals.push({id:++this.portalSerial,ownerId:e.id,lane:e.lane,entry:cast.entry,exit:cast.destination,distance:cast.distance,space:this.spaceRule,until:this.time+PORTAL_RULES.lifetime,used:0,nextUseAt:0,repaired:0,fxTime:0});
              this.effects.push({kind:'portalOpened',lane:e.lane,x:cast.destination+.5,entry:cast.entry+.5,exit:cast.destination+.5,ttl:.65,total:.65});this.emit('warning');}
          }else if(this.time>=e.portalReadyAt&&e.x>=3.1&&e.x<=10&&this.portals.filter(p=>!p.closed).length+this.enemies.filter(v=>v!==e&&v.hp>0&&v.depthCast?.type==='portal').length<PORTAL_RULES.maxPairs&&!this.portals.some(p=>!p.closed&&(p.ownerId===e.id||p.lane===e.lane))&&!this.enemies.some(v=>v!==e&&v.hp>0&&v.lane===e.lane&&v.depthCast?.type==='portal')){
            const entry=Math.min(9,Math.floor(e.x)),choices=this.portalDestinations(e.lane,entry);if(choices.length){
              const choice=choices[Math.floor(this.random()*choices.length)];e.depthCast={type:'portal',label:'架设传送门 · '+choice.distance+'格',remaining:PORTAL_RULES.windup,total:PORTAL_RULES.windup,entry,...choice};this.emit('warning');}
          }
          continue;
        }
        // Rainman's landing is explicit and cannot cross a packed second defender.
        if(e.kind==='rainman'&&e.mobCast?.type==='blink'){
          const c=e.mobCast,behind=this.units.filter(u=>u.hp>0&&!U[u.kind].ground&&u.lane===e.lane&&u.x<c.x-.35&&u.x>=c.destination-.5).sort((a,b)=>b.x-a.x)[0];if(behind)c.destination=Math.max(c.destination,behind.x+.65);
        }
        if(!['springParcel','shutterBin'].includes(e.kind)||e.hp<=0||e.entryUntil>this.time)continue;
        if(e.controlCat){e.depthCast=null;if(e.vaulting){e.vaulting=null;e.vaultLift=0;}continue;}
        // The closed shutter can advance, but its fists only reach out during the opening.
        if(e.kind==='shutterBin'&&e.guardOpenUntil<=this.time)e.attack=Math.max(e.attack,dt+.12);
        if(this.isLaneFrozen(e.lane)||e.stunUntil>this.time){if(e.vaulting||e.depthCast){boosted.set(e,e.speed);e.speed=0;e.recovery=Math.max(e.recovery,dt+.1);}if(e.guardOpenUntil>this.time)e.guardOpenUntil+=dt;if(e.vaultLandUntil>this.time)e.vaultLandUntil+=dt;continue;}
        const blocker=this.units.filter(u=>u.hp>0&&!u.oneShot&&!U[u.kind].ground&&u!==this.heldUnit&&u.lane===e.lane&&e.x-u.x>=-.12&&e.x-u.x<.95).sort((a,b)=>b.x-a.x)[0];
        if(e.vaulting){const v=e.vaulting;v.elapsed=Math.min(v.total,v.elapsed+dt);const t=v.elapsed/v.total;e.x=v.from+(v.to-v.from)*t;e.vaultLift=Math.sin(t*Math.PI)*48;boosted.set(e,e.speed);e.speed=0;e.recovery=dt+.1;
          if(t===1){e.vaulting=null;e.vaultLift=0;e.vaultLandUntil=this.time+.65;e.recovery=.65;e.attack=.8;this.effects.push({kind:'parcelLand',lane:e.lane,x:e.x,ttl:.55,total:.55});this.feedback('落地 · 弹簧耗尽',e.lane,e.x,'#779fa4');}continue;
        }
        if(e.depthCast){const c=e.depthCast;c.remaining=Math.max(0,c.remaining-dt);boosted.set(e,e.speed);e.speed=0;e.recovery=c.remaining+dt+.1;
          if(c.remaining===0){e.depthCast=null;if(c.type==='vault'){
              const back=this.units.filter(u=>u.hp>0&&!U[u.kind].ground&&u.lane===e.lane&&u.x<c.blockerX-.25&&u.x>=c.destination-.65).sort((a,b)=>b.x-a.x)[0];
              const to=Math.max(.65,back?Math.max(c.destination,back.x+.65):c.destination);e.vaultStartedAt=this.time;e.vaulting={from:e.x,to:Math.min(e.x,to),elapsed:0,total:.65};
            }else{e.guardOpenUntil=this.time+2.2;e.depthReadyAt=this.time+7;e.recovery=.1;e.attack=.1;this.feedback('开闸 · 护甲空窗',e.lane,e.x,'#dfb87b');}}
          continue;
        }
        if(blocker&&this.time>=e.depthReadyAt){if(e.kind==='springParcel'&&!e.vaultSpent){e.vaultSpent=true;e.depthCast={type:'vault',label:'弹簧压缩',remaining:.9,total:.9,destination:Math.max(.65,blocker.x-1.15),blockerX:blocker.x,lane:e.lane,x:e.x};this.emit('warning');}
          else if(e.kind==='shutterBin'&&e.guardOpenUntil<=this.time){e.depthCast={type:'shutter',label:'开闸预告',remaining:.8,total:.8,lane:e.lane,x:e.x};this.emit('warning');}
          if(e.depthCast){boosted.set(e,e.speed);e.speed=0;e.recovery=e.depthCast.remaining+dt+.1;}}
      }return boosted;
    }
  }
  A.Game=Game;A.DEPTH_ENCOUNTERS=['rainman','springParcel','shutterBin','portalMaker'];A.PORTAL_RULES=PORTAL_RULES;
})(typeof globalThis!=='undefined'?globalThis:this);
