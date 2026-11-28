/* Fan-game Butterfly mechanics: fixed pollen tides, readable buildup and reveal counters. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U,BOARD_ROWS:R,BOARD_COLS:C}=A;
  const RULES={name:'鳞粉迷潮',windup:3,firstDelay:7,cooldown:25,sharedCooldown:10,damage:16,pulseGap:1.1,pulses:4,secondActPulses:5,dissolve:.7,dustSeconds:5,attackRate:.75,healRate:.65,cocoonStacks:3,cocoonSeconds:.9,cocoonImmunity:10};
  const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
  const copy=areas=>(areas||[]).map(a=>({...a}));
  const inside=(u,areas)=>areas.some(a=>u.lane>=a.laneMin&&u.lane<=a.laneMax&&u.x>=a.x1&&u.x<a.x2);
  const rank=u=>A.effectiveRank?A.effectiveRank(u):u.rank||1;
  const tacticalDamage=new Set(['skia','blackFeather','elyms','exe']);
  const oldStatuses=['confusedUntil','sleepUntil','sealedUntil','antihealUntil'];
  E.butterfly.skill='鳞粉迷潮 · 蝶影蓄潮 · 三层茧缚';
  E.butterfly.advice='鳞粉迷潮预警3秒，锁定最多两片不重叠九宫格；每1.1秒脉冲16点，共4次，半血后5次。鳞粉令攻击减速25%、受疗减少35%，三层短暂茧缚0.9秒。移出落点、埃德嘉净化可解；击破两道蝶影、九原识破或驱雾灯可打断并驱散剩余潮汐，打开4秒易伤。';
  if(A.BOSS_SECOND_ACT?.butterfly)A.BOSS_SECOND_ACT.butterfly.skillDifference='鳞粉迷潮多一次脉冲；双区落点保持，识破可打断并驱散蝶粉';
  if(A.ENVIRONMENTS?.butterfly)A.ENVIRONMENTS.butterfly.rule='双区鳞粉潮积累茧缚；识破真身会驱散本轮蝶粉';
  if(A.BOSS_TACTICAL_ADVICE)A.BOSS_TACTICAL_ADVICE.butterfly=E.butterfly.advice;
  if(A.BOSS_COUNTER_GUIDANCE)A.BOSS_COUNTER_GUIDANCE.butterfly=[{label:'识破驱散蝶潮',choices:[['jiuyuan']],note:'九原实际识破、击破两道蝶影或使用照明，均可打断本轮鳞粉潮。'},{label:'净化鳞粉与茧缚',choices:[['edgar']],note:'埃德嘉与消解装置可清除积粉和茧缚；治疗本身不能净化。'}];
  U.edgar.description=U.edgar.description.replace('发现沉睡、惑音、封技或禁疗','发现沉睡、惑音、封技、禁疗、鳞粉或茧缚');
  class Game extends Previous{
    constructor(options={}){super(options);this.butterflyZones=[];this.butterflyFades=[];this.butterflySerial=0;this.butterflySharedReadyAt=0;}
    spawn(kind,lane,options={}){const e=super.spawn(kind,lane,options);if(e&&kind==='butterfly')Object.assign(e,{butterflyCast:null,butterflyReadyAt:this.time+RULES.firstDelay});return e;}
    butterflyFrozen(e){return !alive(e)||this.pressureFrozen(e);}
    butterflyTargets(){return this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground);}
    butterflyStormReady(e){return alive(e)&&e.kind==='butterfly'&&!this.butterflyFrozen(e)&&this.secondActSkillReady(e)&&this.time>=e.butterflyReadyAt&&this.time>=this.butterflySharedReadyAt&&this.time>=this.pressureSharedReadyAt&&!(e.revealedUntil>this.time||e.exposedUntil>this.time||this.lampUntil>this.time);}
    butterflyEchoRoom(e){return this.enemies.filter(v=>alive(v)&&!E[v.kind].boss&&v.illusionOwner!==e.id).length<=A.BOSS_CADENCE.minionLimit-2;}
    butterflyPlan(e){
      const shape=a=>this.pressureRect(a,3,3),first=this.pressurePick(e,shape,{rear:true});if(!first)return null;
      const second=this.pressurePick(e,shape,{avoid:[this.pressureBounds(first.areas)]});
      return {...first,areas:[...first.areas,...(second?.areas||[])],anchors:[first.anchor,...(second?[second.anchor]:[])]};
    }
    chargeButterflyStorm(e){
      if(!this.butterflyStormReady(e)||!this.butterflyEchoRoom(e))return false;
      const plan=this.butterflyPlan(e);if(!plan)return false;
      const count=e.secondAct===2?RULES.secondActPulses:RULES.pulses,id=++this.butterflySerial;
      const fx={kind:'butterflyStormFx',id:'butterfly-'+id,enemyId:e.id,boss:'butterfly',stage:'warn',areas:copy(plan.areas),lane:e.lane,x:e.x,total:RULES.windup,remaining:RULES.windup,elapsed:0,progress:0,pulseIndex:0,pulseProgress:0,cleared:false,ttl:RULES.windup};
      e.butterflyCast={id,total:RULES.windup,remaining:RULES.windup,areas:copy(plan.areas),pulseCount:count,fx};this.effects.push(fx);
      e.skillName=RULES.name;e.skillFamily='major';e.skillAnchor={...plan.anchor};e.telegraph=copy(plan.areas);e.windup=e.windupTotal=RULES.windup;e.normalCast=null;e.motionUntil=0;e.commandAt=0;e.moving=false;e.skillIndex++;
      e.comboStep={tier:'major',position:0,total:1,last:true,windup:RULES.windup,recovery:1.6,gap:this.pressureGap(e,RULES.windup,1.6,6.8),pressureBaseGap:6.8};
      e.butterflyReadyAt=this.time+RULES.cooldown;this.butterflySharedReadyAt=this.time+RULES.sharedCooldown;this.pressureSharedReadyAt=Math.max(this.pressureSharedReadyAt,this.time+RULES.sharedCooldown);
      e.secondActTargetLabel=plan.anchors.length>1?'双区鳞粉落点':'鳞粉固定落点';e.secondActTargetAnchor={...plan.anchor};e.secondActTargetId=plan.u.id;this.recordPressureAim(e,plan.areas,plan.anchor,RULES.name,plan.u.id);
      this.startButterflyEchoes(e);e.mirrorsUntil=this.time+RULES.windup+(count-1)*RULES.pulseGap+RULES.dissolve+.2;
      this.emit('warning');this.emit('butterflyWarning',{enemyId:e.id,areas:copy(plan.areas),seconds:RULES.windup,pulses:count});return true;
    }
    chargeBoss(e){
      if(e.kind==='butterfly'&&this.bossComboStep(e).tier==='major'){
        if(this.butterflyStormReady(e)&&!this.butterflyEchoRoom(e)){e.shot=1;return;}
        if(this.chargeButterflyStorm(e))return;
      }
      return super.chargeBoss(e);
    }
    bossAreas(e){return e.butterflyCast?copy(e.butterflyCast.areas):super.bossAreas(e);}
    bossSkillDamage(e,area){return e.butterflyCast?RULES.damage*(e.damageScale||1)*(this.bossAoeCounter(e)?.multiplier||1):super.bossSkillDamage(e,area);}
    releaseBoss(e){if(e.butterflyCast)return this.releaseButterflyStorm(e);return super.releaseBoss(e);}
    releaseButterflyStorm(e){
      const cast=e.butterflyCast;if(!cast||!alive(e))return;
      const total=(cast.pulseCount-1)*RULES.pulseGap+RULES.dissolve,zone={id:cast.id,bossId:e.id,areas:copy(cast.areas),elapsed:0,total,remaining:total,pulseIndex:0,pulseCount:cast.pulseCount,bornAt:this.time,damageScale:(e.damageScale||1)*(this.bossAoeCounter(e)?.multiplier||1),fx:cast.fx};
      e.butterflyCast=null;e.windup=0;e.telegraph=null;e.recovery=1.6;e.shot=this.pressureGap(e,RULES.windup,1.6,6.8);e.pressureRestMeta={windup:RULES.windup,recovery:1.6,baseGap:6.8,gap:e.shot};e.anim=.8;e.motion='skill';e.motionUntil=this.time+.8;e.commandAt=0;this.bossSkillReadyAt=this.time+2.2;
      this.butterflyZones.push(zone);this.butterflyPulse(zone,e);this.syncButterflyZone(zone,e);this.emit('bossSkill',{kind:e.kind,tier:'major',skill:'butterflyStorm',pulses:zone.pulseCount});
    }
    butterflyPulse(zone,e){
      for(const u of this.butterflyTargets())if(!this.isLaneFrozen(u.lane)&&inside(u,zone.areas)){this.damageBossSkill(u,RULES.damage*zone.damageScale,e);if(u.hp>0)this.applyButterflyDust(u,e);}
      zone.pulseIndex++;zone.lastPulseAt=zone.elapsed;this.emit('butterflyPulse',{enemyId:e.id,pulseIndex:zone.pulseIndex,areas:copy(zone.areas)});
    }
    applyButterflyDust(u,e){
      if(u.resistUntil>this.time)return false;
      u.butterflySources??=[];let source=u.butterflySources.find(s=>s.bossId===e.id);
      if(!source){source={bossId:e.id,stacks:0,remaining:0,total:RULES.dustSeconds,elapsed:0};u.butterflySources.push(source);}
      source.stacks=Math.min(RULES.cocoonStacks,source.stacks+1);source.remaining=RULES.dustSeconds*(U[u.kind].statusDurationMultiplier||1);source.total=source.remaining;source.elapsed=0;source.updatedAt=this.time;
      if(source.stacks>=RULES.cocoonStacks&&!(u.butterflyCocoonGuard>0)){
        const total=RULES.cocoonSeconds*(U[u.kind].statusDurationMultiplier||1);u.butterflyCocoon={bossId:e.id,total,remaining:total,elapsed:0,updatedAt:this.time};u.butterflyCocoonGuard=RULES.cocoonImmunity;u.anim=0;
        this.emit('butterflyCocoon',{unitId:u.id,enemyId:e.id,seconds:total});
      }
      this.syncButterflyDust(u);return true;
    }
    syncButterflyDust(u){
      const sources=(u.butterflySources||[]).filter(s=>s.remaining>1e-8),cocoon=u.butterflyCocoon;u.butterflySources=sources;
      u.butterflyDust=sources.length||cocoon?.remaining>0?{stacks:Math.max(0,...sources.map(s=>s.stacks)),remaining:Math.max(0,...sources.map(s=>s.remaining)),total:RULES.dustSeconds,elapsed:Math.max(0,...sources.map(s=>s.elapsed)),cocoonRemaining:cocoon?.remaining||0,cocoonTotal:cocoon?.total||RULES.cocoonSeconds,cocoonProgress:cocoon?Math.min(1,cocoon.elapsed/cocoon.total):0,cocoonElapsed:cocoon?.elapsed||0}:null;
    }
    butterflyAttackRate(u){return u.butterflyDust?.remaining>0?RULES.attackRate:1;}
    skillReady(u){return !(u.butterflyCocoon?.remaining>0)&&super.skillReady(u);}
    attackUnits(dt){
      const sleeps=[];
      for(const u of this.units){
        if(u.hp<=0||u===this.heldUnit)continue;
        if(u.butterflyCocoon?.remaining>0){const old=u.sleepUntil,temporary=Math.max(old||0,this.time+dt+.001);sleeps.push({u,old,temporary});u.sleepUntil=temporary;continue;}
        if(u.butterflyDust?.remaining>0&&U[u.kind].damage>0&&!(u.sleepUntil>this.time)){
          const confused=u.confusedUntil>this.time;
          if(confused||!tacticalDamage.has(u.kind)){const wind=this.birdWindAt(u.lane,u.col)&&!['mint','nanally','chiz','adler'].includes(u.kind),speed=confused?1:(this.supportUntil>this.time?1.35:1)*(wind?.7:1);u.timer+=dt*speed*(1-RULES.attackRate);}
        }
      }
      try{return super.attackUnits(dt);}finally{for(const {u,old,temporary}of sleeps)if(u.sleepUntil===temporary)u.sleepUntil=old;}
    }
    tacticalAttack(u,dt){
      if(u.kind==='edgar'&&this.skillReady(u)&&this.time>=(u.cleanseReadyAt||0)){
        const r=rank(u),candidates=this.allies(u,r>1?1:0).filter(v=>oldStatuses.some(k=>v[k]>this.time)||v.butterflyDust?.remaining>0||v.butterflyCocoon?.remaining>0);
        if(candidates.some(v=>v.butterflyDust||v.butterflyCocoon)){
          const priority=v=>v.butterflyCocoon?.remaining>0?-1:oldStatuses.findIndex(k=>v[k]>this.time)<0?4:oldStatuses.findIndex(k=>v[k]>this.time);
          candidates.sort((a,b)=>priority(a)-priority(b)||b.x-a.x);
          for(const v of candidates.slice(0,r===3?6:1)){const burn=v.burnUntil,stacks=v.burnStacks;this.cleanseUnit(v,r===3?6:3,u);v.burnUntil=burn;v.burnStacks=stacks;this.tacticalStats.cleansed++;}
          u.cleanseReadyAt=this.time+5;u.anim=.7;u.skillPoseUntil=this.time+.7;this.lessonEvidence.cleanse=true;return true;
        }
      }
      return super.tacticalAttack(u,dt*(tacticalDamage.has(u.kind)?this.butterflyAttackRate(u):1));
    }
    healUnit(u,amount,source=null){return super.healUnit(u,amount*(u?.butterflyDust?.remaining>0?RULES.healRate:1),source);}
    clearButterflyDust(u,bossId=null){
      u.butterflySources=(u.butterflySources||[]).filter(s=>bossId!==null&&s.bossId!==bossId);
      if(u.butterflyCocoon&&(bossId===null||u.butterflyCocoon.bossId===bossId))u.butterflyCocoon=null;
      this.syncButterflyDust(u);
    }
    cleanseUnit(u,...args){const result=super.cleanseUnit(u,...args);this.clearButterflyDust(u);return result;}
    syncButterflyZone(zone,e){
      zone.remaining=Math.max(0,zone.total-zone.elapsed);const fx=zone.fx;
      Object.assign(fx,{stage:'storm',ttl:Math.max(.01,zone.remaining),remaining:zone.remaining,total:zone.total,elapsed:zone.elapsed,progress:Math.min(1,zone.elapsed/zone.total),pulseIndex:zone.pulseIndex,pulseProgress:Math.min(1,(zone.elapsed-(zone.lastPulseAt??0))/RULES.pulseGap),lane:e.lane,x:e.x});
      if(!this.effects.includes(fx))this.effects.push(fx);
    }
    dissolveButterflyFx(fx,e,cleared){
      if(!fx||this.butterflyFades.some(f=>f.fx===fx))return;
      Object.assign(fx,{stage:'disperse',total:RULES.dissolve,remaining:RULES.dissolve,elapsed:0,progress:0,ttl:RULES.dissolve,cleared});this.butterflyFades.push({fx,bossId:e.id,elapsed:0,bornAt:this.time});if(!this.effects.includes(fx))this.effects.push(fx);
    }
    cancelButterfly(e,{clearDust=false,reason='interrupt'}={}){
      const cast=e.butterflyCast,zones=this.butterflyZones.filter(z=>z.bossId===e.id),active=!!cast||zones.length>0;
      if(cast){this.dissolveButterflyFx(cast.fx,e,true);e.butterflyCast=null;e.windup=0;e.telegraph=null;e.recovery=Math.max(e.recovery||0,1);e.shot=Math.max(e.shot||0,4);e.commandAt=0;}
      for(const z of zones)this.dissolveButterflyFx(z.fx,e,true);this.butterflyZones=this.butterflyZones.filter(z=>z.bossId!==e.id);
      if(clearDust)for(const u of this.units)this.clearButterflyDust(u,e.id);
      if(active)this.emit('butterflyDispel',{enemyId:e.id,reason});return active;
    }
    revealButterfly(e){const mirrors=e.mirrorsUntil>this.time,result=super.revealButterfly(e);if(e.kind==='butterfly'&&mirrors)this.cancelButterfly(e,{clearDust:true,reason:'reveal'});return result;}
    revealButterfliesByLamp(){for(const e of this.enemies)if(alive(e)&&e.kind==='butterfly'){e.revealedUntil=Math.max(e.revealedUntil||0,this.lampUntil||this.time+4);if(e.mirrorsUntil>this.time)this.revealButterfly(e);else if(this.cancelButterfly(e,{clearDust:true,reason:'lamp'}))e.exposedUntil=this.time+4;}}
    useFieldItem(id,...args){const result=super.useFieldItem(id,...args);if(result?.ok&&id==='battery')this.revealButterfliesByLamp();return result;}
    useItem(id,...args){const result=super.useItem(id,...args);if(result?.ok&&id==='lamp')this.revealButterfliesByLamp();return result;}
    breakBoss(e){const result=super.breakBoss(e);if(e.kind==='butterfly'&&!e.windup)this.cancelButterfly(e,{clearDust:true,reason:'stagger'});return result;}
    kill(e,...args){const result=super.kill(e,...args);if(e.kind==='butterfly'&&!alive(e)){this.cancelButterfly(e,{clearDust:true,reason:'death'});this.clearButterflyEchoes(e);}return result;}
    updateButterflyState(dt){
      for(const zone of [...this.butterflyZones]){
        const e=this.enemies.find(v=>v.id===zone.bossId);if(!alive(e)){if(e)this.cancelButterfly(e,{clearDust:true,reason:'death'});else{zone.fx.ttl=0;this.butterflyZones=this.butterflyZones.filter(z=>z!==zone);}continue;}
        if(!this.butterflyFrozen(e)&&zone.bornAt!==this.time){zone.elapsed=Math.min(zone.total,zone.elapsed+dt);while(zone.pulseIndex<zone.pulseCount&&zone.elapsed+1e-8>=zone.pulseIndex*RULES.pulseGap)this.butterflyPulse(zone,e);}
        this.syncButterflyZone(zone,e);if(zone.remaining<=1e-8){this.dissolveButterflyFx(zone.fx,e,false);this.butterflyZones=this.butterflyZones.filter(z=>z!==zone);}
      }
      for(const e of this.enemies)if(e.butterflyCast){const c=e.butterflyCast;if(!alive(e)||!e.windup){this.cancelButterfly(e,{reason:'interrupt'});continue;}c.remaining=e.windup;Object.assign(c.fx,{ttl:Math.max(.01,e.windup),remaining:e.windup,elapsed:Math.max(0,c.total-e.windup),progress:Math.max(0,1-e.windup/c.total)});if(!this.effects.includes(c.fx))this.effects.push(c.fx);}
      for(const f of this.butterflyFades){const e=this.enemies.find(v=>v.id===f.bossId);if(f.bornAt!==this.time&&(!alive(e)||!this.butterflyFrozen(e)))f.elapsed=Math.min(RULES.dissolve,f.elapsed+dt);Object.assign(f.fx,{elapsed:f.elapsed,progress:f.elapsed/RULES.dissolve,remaining:RULES.dissolve-f.elapsed,ttl:RULES.dissolve-f.elapsed});if(f.fx.ttl>0&&!this.effects.includes(f.fx))this.effects.push(f.fx);}
      this.butterflyFades=this.butterflyFades.filter(f=>f.elapsed<RULES.dissolve-1e-8);
      for(const u of this.units){
        u.butterflySources=(u.butterflySources||[]).filter(s=>this.enemies.some(e=>e.id===s.bossId&&alive(e)));
        if(u.butterflyCocoon&&!this.enemies.some(e=>e.id===u.butterflyCocoon.bossId&&alive(e)))u.butterflyCocoon=null;
        const frozen=this.isLaneFrozen(u.lane);if(!frozen){
          u.butterflyCocoonGuard=Math.max(0,(u.butterflyCocoonGuard||0)-dt);
          for(const s of u.butterflySources||[])if(s.updatedAt!==this.time){s.remaining=Math.max(0,s.remaining-dt);s.elapsed+=dt;}
          if(u.butterflyCocoon&&u.butterflyCocoon.updatedAt!==this.time){u.butterflyCocoon.remaining=Math.max(0,u.butterflyCocoon.remaining-dt);u.butterflyCocoon.elapsed+=dt;if(u.butterflyCocoon.remaining<=1e-8)u.butterflyCocoon=null;}
        }
        this.syncButterflyDust(u);
      }
      this.effects=this.effects.filter(f=>f.ttl>0&&(f.kind!=='butterflyStormFx'||f.stage==='disperse'||this.enemies.some(e=>e.id===f.enemyId&&alive(e))));
    }
    tick(dt){
      const before=this.time,step=Math.min(.1,Math.max(0,dt));
      if(this.phase==='running')for(const e of this.enemies)if(e.kind==='butterfly'&&(e.butterflyCast||this.butterflyZones.some(z=>z.bossId===e.id))&&this.butterflyFrozen(e)&&e.mirrorsUntil>this.time)e.mirrorsUntil+=step;
      super.tick(dt);const elapsed=this.time-before;if(elapsed>0)this.updateButterflyState(elapsed);
    }
  }
  Object.assign(A,{Game,BUTTERFLY_REWORK:RULES,BUTTERFLY_REWORK_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
