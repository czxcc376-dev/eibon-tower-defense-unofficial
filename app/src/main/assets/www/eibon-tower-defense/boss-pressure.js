/* Readable boss pressure: real weakness hits calm attacks; ground skills use ordinary damage. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U,BOARD_COLS:C,BOARD_ROWS:R}=A;
  const RULES={healthMultiplier:1.12,airHealthMultiplier:1.30,normalDamageMultiplier:1.15,normalRate:1.15,quietSeconds:10,suppressionSeconds:6,unansweredRate:1.14,areaRate:1.20,maxRate:1.65,specialCooldown:26,sharedSpecialCooldown:10,echoCooldown:20,aimHistory:6,threatDecaySeconds:6};
  const SKILLS={
    riderIgnition:{boss:'rider',name:'焚街巡游',windup:3,damage:18,recovery:1.6,gap:6.8,total:6.6,pulses:[0,.8,1.6]},
    blackBookBind:{boss:'blackBook',name:'锁页囚笼',windup:2.8,damage:18,recovery:1.6,gap:6.8,total:1.7,pulses:[0,1]},
    morpheusRift:{boss:'morpheus',name:'噩梦裂隙',windup:3,damage:20,recovery:1.6,gap:6.8,total:2.4,pulses:[0,.9,1.8]},
    musicEcho:{boss:'musicKing',name:'延迟回响',windup:2,damage:42,total:2.6,pulses:[2]}
  };
  const BY_BOSS={rider:'riderIgnition',blackBook:'blackBookBind',morpheus:'morpheusRift'};
  const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
  const copy=areas=>(areas||[]).map(a=>({...a}));
  const inside=(u,areas)=>areas.some(a=>u.lane>=a.laneMin&&u.lane<=a.laneMax&&u.x>=a.x1&&u.x<a.x2);
  const expand=areas=>areas.map(a=>{const mid=(a.x1+a.x2)/2,half=(a.x2-a.x1)*1.08/2;return {...a,x1:Math.max(0,mid-half),x2:Math.min(C,mid+half)};});
  for(const [kind,text]of Object.entries({rider:'焚街巡游：后场三路五列与另一片阵区依次点燃，最多21格；每波18点，燃地持续5秒，每秒5点。移出燃地或用锚域减伤。',blackBook:'锁页囚笼：最多两片分离的六格囚笼，蓄力2.8秒，间隔1秒造成两次18点伤害，首次封技1.2秒。',morpheus:'噩梦裂隙：最多两片分离的九宫格，各留中心安全格；蓄力3秒后每0.9秒脉冲20点，共三次。',musicKing:'延迟回响：大招后原落点与另一片阵区再次预警2秒，随后造成42点伤害；棋盘空隙保留，落点固定，可移出躲避。'})){
    E[kind].skill=text;E[kind].advice=text+' 用弱势环合实际命中可压下追击加速。';
  }
  A.BOSS_SECOND_ACT.morpheus.skillDifference='后场裂隙保留中心安全格，分三次脉冲；普通横扫轮换前后排';
  class Game extends Previous{
    constructor(options){super(options);this.bossPressureZones=[];this.pressureSerial=0;this.pressureSharedReadyAt=0;}
    spawn(kind,lane,options={}){
      const e=super.spawn(kind,lane,options);if(e&&E[kind].boss){const ratio=e.hp/e.maxHp;e.maxHp=Math.round(e.maxHp*RULES.healthMultiplier);e.hp=e.maxHp*ratio;
        Object.assign(e,{pressureQuiet:0,pressureSuppressed:0,pressureBoosted:false,pressureWeaknessHitAt:null,pressureRate:RULES.areaRate,pressureNormalRate:RULES.normalRate,pressureSkillReadyAt:this.time+8,pressureEchoReadyAt:0,pressureCast:null,pressureRestMeta:null,pressureAimHistory:[],pressureNormalHistory:[],bossTauntCounts:{},bossTauntLast:{}});
      }else if(e&&E[kind].air&&!E[kind].illusion){const ratio=e.hp/e.maxHp;e.maxHp=Math.round(e.maxHp*RULES.airHealthMultiplier);e.hp=e.maxHp*ratio;e.airHealthBoost=RULES.airHealthMultiplier;
      }return e;
    }
    pressureFrozen(e){return !alive(e)||e.entryUntil>this.time||e.secondAct===1||this.isLaneFrozen(e.travelLane??e.lane)||e.stunUntil>this.time;}
    pressureRates(e){const factor=(e.secondAct===2?1.22:1)*(e.pressureBoosted?RULES.unansweredRate:1);return {normal:Math.min(RULES.maxRate,factor*RULES.normalRate),skill:Math.min(RULES.maxRate,factor*RULES.areaRate)};}
    pressureGap(e,windup,recovery,gap){return Math.max(.45,(windup+recovery+gap)/this.pressureRates(e).skill-windup-recovery);}
    refreshPressureRate(e){
      const rates=this.pressureRates(e),oldNormal=e.pressureNormalRate||RULES.normalRate,oldSkill=e.pressureRate||RULES.areaRate;
      if(oldNormal!==rates.normal&&!e.normalCast&&e.normalTimer>0){const before=Math.max(.2,A.BOSS_CADENCE.normal/oldNormal-A.BOSS_CADENCE.normalWindup),after=Math.max(.2,A.BOSS_CADENCE.normal/rates.normal-A.BOSS_CADENCE.normalWindup);e.normalTimer*=after/before;}
      if(oldSkill!==rates.skill&&e.pressureRestMeta&&e.shot>0&&!e.windup){const m=e.pressureRestMeta,next=this.pressureGap(e,m.windup,m.recovery,m.baseGap);e.shot*=next/Math.max(.45,m.gap);m.gap=next;}
      e.pressureNormalRate=rates.normal;e.pressureRate=e.pressureRateAOE=rates.skill;
    }
    suppressPressure(e){e.pressureQuiet=0;e.pressureSuppressed=RULES.suppressionSeconds;e.pressureBoosted=false;e.pressureWeaknessHitAt=this.time;this.refreshPressureRate(e);}
    damageEnemy(e,amount,options={}){
      const incoming=e&&this.triggeredReactions?this.triggeredReactions(e,options):options.attribute&&!options.reaction?(this.laneCombos[options.sourceLane??e?.lane]||[]):[];
      const hp=e?.hp,weak=E[e?.kind]?.boss&&(this.bossWeaknessReactions?this.bossWeaknessReactions(e,incoming).length>0:(E[e.kind].weakness||[]).some(id=>this.activeReactions(e).includes(id)||incoming.includes(id)));
      const result=super.damageEnemy(e,amount,options);if(weak&&hp>e.hp&&alive(e))this.suppressPressure(e);
      const dealt=Math.max(0,(hp||0)-Math.max(0,e?.hp||0));
      if(dealt>0){let owner=this.units.find(u=>u.id===options.sourceId&&u.hp>0);if(!owner&&options.sourceKind){const matches=this.units.filter(u=>u.hp>0&&u.kind===options.sourceKind&&(options.sourceLane===undefined||u.lane===options.sourceLane));if(matches.length===1)owner=matches[0];}if(owner){owner.bossThreatDamage=this.recentBossThreat(owner)+dealt;owner.bossThreatAt=this.time;}}
      return result;
    }
    recentBossThreat(u){return Math.max(0,u.bossThreatDamage||0)*Math.exp(-Math.max(0,this.time-(u.bossThreatAt??this.time))/RULES.threatDecaySeconds);}
    bossThreatValue(u){const d=U[u.kind],base=Math.max(0,d.damage||0)*(this.damageMultiplier?.(u)||1)/Math.max(.5,d.interval||2);return base*.6+this.recentBossThreat(u)/RULES.threatDecaySeconds;}
    bossThreatScore(u){return Math.log1p(this.bossThreatValue(u))*10;}
    activeBossTaunt(u){return u?.hp>0&&u!==this.heldUnit&&u.kind==='adler'&&(A.effectiveRank?A.effectiveRank(u):u.rank||1)===3&&this.skillReady(u)&&!(u.stunUntil>this.time);}
    chooseBossThreat(e,candidates){
      const taunts=candidates.filter(c=>this.activeBossTaunt(c.u));
      if(taunts.length)return taunts.sort((a,b)=>(e.bossTauntLast?.[a.u.id]??-Infinity)-(e.bossTauntLast?.[b.u.id]??-Infinity)||(e.bossTauntCounts?.[a.u.id]||0)-(e.bossTauntCounts?.[b.u.id]||0)||b.score-a.score||a.u.id-b.u.id)[0];
      return candidates.sort((a,b)=>b.score-a.score||a.u.id-b.u.id)[0]||null;
    }
    recordBossTaunt(e,targetId){const u=this.units.find(u=>u.id===targetId);if(!this.activeBossTaunt(u))return;e.bossTauntCounts??={};e.bossTauntLast??={};e.bossTauntCounts[u.id]=(e.bossTauntCounts[u.id]||0)+1;e.bossTauntLast[u.id]=this.time;}
    bossThreatArea(u,makeAreas){
      const base={lane:u.lane,col:u.col??Math.floor(u.x),x:u.x},anchors=[base,...[[0,-1],[0,1],[-1,0],[1,0]].map(([dl,dx])=>({lane:Math.max(0,Math.min(R-1,u.lane+dl)),col:Math.max(0,Math.min(C-1,base.col+dx)),x:Math.max(.5,Math.min(C-.5,u.x+dx))}))];
      for(const anchor of anchors){const areas=makeAreas(anchor);if(areas?.length&&inside(u,areas))return {anchor,areas};}return null;
    }
    damageUnit(u,amount,source={}){return super.damageUnit(u,amount*(this.inBossNormalDamage?RULES.normalDamageMultiplier:1),source);}
    secondActNormalGap(e){return Math.max(.2,A.BOSS_CADENCE.normal/this.pressureRates(e).normal-A.BOSS_CADENCE.normalWindup);}
    selectBossNormalTarget(e,front,distance){
      const history=e.pressureNormalHistory||[];
      return this.chooseBossThreat(e,front.filter(u=>distance(u)<=A.BOSS_CADENCE.normalRange).map(u=>({u,score:this.bossThreatScore(u)-distance(u)*.25-history.reduce((n,h,i)=>n+(h.lane===u.lane?(i===0?7:3):0)+(h.targetId===u.id?2:0),0)})))?.u;
    }
    updateBossNormal(e,dt){const cast=e.normalCast;super.updateBossNormal(e,dt);if(!cast&&e.normalCast){e.pressureNormalHistory=[{lane:e.normalCast.area.laneMin,targetId:e.normalCast.targetId},...(e.pressureNormalHistory||[])].slice(0,3);this.recordBossTaunt(e,e.normalCast.targetId);}if(cast&&!e.normalCast)e.normalTimer=this.secondActNormalGap(e);}
    pressureRegion(anchor){return Math.floor(anchor.lane/2)+':'+Math.min(2,Math.floor(anchor.x/4));}
    pressureAimPenalty(e,areas,anchor){
      const cells=this.areaCells(areas),keys=new Set(cells.map(c=>c.lane+':'+c.col)),history=e.pressureAimHistory||[];
      return history.reduce((sum,h,i)=>sum+(i<3?12/(i+1):1)*(h.keys.filter(k=>keys.has(k)).length/Math.max(1,keys.size))+(h.region===this.pressureRegion(anchor)?10/(i+1):0),0);
    }
    recordPressureAim(e,areas,anchor,skill,targetId=null){
      if(!areas?.length||!anchor)return;e.pressureAimHistory=[{at:this.time,skill,targetId,region:this.pressureRegion(anchor),anchor:{...anchor},keys:this.areaCells(areas).map(c=>c.lane+':'+c.col)},...(e.pressureAimHistory||[])].slice(0,RULES.aimHistory);this.recordBossTaunt(e,targetId);
    }
    secondActAnchor(e,makeAreas,mode){
      const rows=this.bossFrontTargets(),all=rows.flat(),front=rows.filter(r=>r.length).map(r=>r[0]),rear=rows.flatMap(r=>r.slice(1)),effective=mode==='rear'&&rear.length?'rear':'front',targets=[...new Set([...(effective==='rear'?rear:front),...all.filter(u=>this.activeBossTaunt(u))])];
      const ranked=targets.map(u=>{const plan=this.bossThreatArea(u,makeAreas);if(!plan)return null;const {anchor,areas}=plan;return {u,anchor,score:this.bossThreatScore(u)+targets.filter(v=>inside(v,areas)).length*4-this.pressureAimPenalty(e,areas,anchor)-Math.abs(u.lane-(e.travelLane??e.lane))*.04};}).filter(Boolean),picked=this.chooseBossThreat(e,ranked);
      if(!picked)return null;e.secondActPicked={mode:this.activeBossTaunt(picked.u)?'taunt':effective,anchor:{...picked.anchor},targetId:picked.u.id};return {...picked.anchor};
    }
    lockSecondActTarget(e){super.lockSecondActTarget(e);if(e.secondActPicked)this.recordPressureAim(e,e.telegraph,e.secondActPicked.anchor,e.skillName,e.secondActPicked.targetId);}
    bossComboStep(e,index=e.skillIndex){
      const phase=e.secondAct;let base;e.secondAct=0;try{base=super.bossComboStep(e,index);}finally{e.secondAct=phase;}
      if(e.kind==='whale'&&(e.openingSkillReleases||0)<2)return base;
      const baseGap=Math.max(4,base.gap),gap=this.pressureGap(e,base.windup,base.recovery,baseGap);
      return {...base,gap,pressureBaseGap:baseGap};
    }
    bossComboPlan(e,step,anchor){
      const plan=super.bossComboPlan(e,step,anchor);
      if(step.tier!=='major'||e.kind==='whale'||e.kind==='musicKing'&&step.variant===1||e.kind==='arachne'&&step.variant===1||e.kind==='serenetti'&&[2,3].includes(step.variant))return plan;
      return {...plan,areas:expand(plan.areas)};
    }
    secondActTargetEligible(e,step){const mode=A.BOSS_SECOND_ACT[e.kind]?.target;return mode==='all'||mode==='major'&&step.tier==='major'||mode==='garden'&&step.tier==='major'&&step.variant===1;}
    usesSecondActLegacy(e){return ['boss','parcelKing'].includes(e.kind)||super.usesSecondActLegacy(e);}
    releaseSecondActLegacy(e){const windup=e.windupTotal;super.releaseSecondActLegacy(e);e.shot=Math.max(.45,A.BOSS_CADENCE.skill/this.pressureRates(e).skill-windup-1);e.pressureRestMeta=null;}
    chargeSecondActSlam(e){super.chargeSecondActSlam(e);if(e.windup&&e.comboStep){e.telegraph=expand(e.telegraph);e.comboStep.pressureBaseGap=A.BOSS_CADENCE.skill;e.comboStep.gap=this.pressureGap(e,2.2,2.4,A.BOSS_CADENCE.skill);}}
    chargeBoss(e){if(e.kind==='foreman'&&e.secondAct!==1)return this.chargeSecondActSlam(e);return super.chargeBoss(e);}
    pressureTargets(){return this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground);}
    pressureRect(target,width,height){const lane=Math.max(0,Math.min(R-height,target.lane-Math.floor((height-1)/2))),col=Math.max(0,Math.min(C-width,Math.floor(target.x)-Math.floor(width/2)));return [{laneMin:lane,laneMax:lane+height-1,x1:col,x2:col+width,power:0}];}
    pressureRing(target){
      const targetCol=Math.floor(target.x),lane=Math.max(1,Math.min(R-2,target.lane)),col=Math.max(1,Math.min(C-2,targetCol<C-2?targetCol+1:targetCol-1)),areas=[];
      for(let l=lane-1;l<=lane+1;l++)for(let c=col-1;c<=col+1;c++)if(l!==lane||c!==col)areas.push({laneMin:l,laneMax:l,x1:c,x2:c+1,power:0});return areas;
    }
    pressureBounds(areas){return {laneMin:Math.min(...areas.map(a=>a.laneMin)),laneMax:Math.max(...areas.map(a=>a.laneMax)),x1:Math.min(...areas.map(a=>a.x1)),x2:Math.max(...areas.map(a=>a.x2))};}
    pressureDisjoint(a,b){return a.laneMax<b.laneMin||b.laneMax<a.laneMin||a.x2<b.x1+.01||b.x2<a.x1+.01;}
    pressurePick(e,makeAreas,{rear=false,avoid=[]}={}){
      const targets=this.pressureTargets(),frontIds=new Set(this.bossFrontTargets().filter(r=>r.length>1).map(r=>r[0].id));
      const candidates=targets.map(u=>{const plan=this.bossThreatArea(u,makeAreas);if(!plan)return null;const {anchor,areas}=plan,bounds=this.pressureBounds(areas);
        if(avoid.some(a=>!this.pressureDisjoint(bounds,a))||!inside(u,areas))return null;
        const covered=targets.filter(v=>inside(v,areas));return {u,anchor,areas,score:this.bossThreatScore(u)+covered.length*3+(rear&&!frontIds.has(u.id)?12:0)+(rear?Math.max(0,5-u.x)*1.4:0)-this.pressureAimPenalty(e,areas,anchor),id:u.id};
      }).filter(Boolean);return this.chooseBossThreat(e,candidates);
    }
    pressurePlan(e,skill){
      const shape=skill==='morpheusRift'?a=>this.pressureRing(a):skill==='riderIgnition'?a=>this.pressureRect(a,5,3):a=>this.pressureRect(a,3,2),first=this.pressurePick(e,shape,{rear:true});if(!first)return null;
      const otherShape=skill==='riderIgnition'?a=>this.pressureRect(a,3,2):shape,second=this.pressurePick(e,otherShape,{avoid:[this.pressureBounds(first.areas)]});
      return {...first,areas:[...first.areas,...(second?.areas||[])],anchors:[first.anchor,...(second?[second.anchor]:[])]};
    }
    chargeLethalBoss(e){const skill=BY_BOSS[e.kind];if(!skill||this.time<e.pressureSkillReadyAt||this.time<this.pressureSharedReadyAt||this.bossComboStep(e).tier!=='major')return false;return this.chargePressureSkill(e,skill);}
    chargePressureSkill(e,skill=BY_BOSS[e.kind]){
      const data=SKILLS[skill];if(!data||data.boss!==e.kind||!alive(e)||!this.secondActSkillReady(e))return false;
      const plan=this.pressurePlan(e,skill);if(!plan)return false;
      const id=++this.pressureSerial;e.pressureCast={id,skill,name:data.name,total:data.windup,remaining:data.windup,areas:copy(plan.areas)};e.lethalCast=null;
      e.skillName=data.name;e.skillFamily='major';e.skillAnchor={...plan.anchor};e.telegraph=copy(plan.areas);e.windup=e.windupTotal=data.windup;e.normalCast=null;e.motionUntil=0;e.commandAt=0;e.moving=false;e.skillIndex++;
      e.comboStep={tier:'major',position:0,total:1,last:true,windup:data.windup,recovery:data.recovery,gap:this.pressureGap(e,data.windup,data.recovery,data.gap),pressureBaseGap:data.gap};
      e.pressureSkillReadyAt=this.time+RULES.specialCooldown;this.pressureSharedReadyAt=this.time+RULES.sharedSpecialCooldown;e.secondActTargetLabel=this.activeBossTaunt(plan.u)?'阿德勒吸引':plan.anchors.length>1?'双区固定落点':'后场固定落点';e.secondActTargetAnchor={...plan.anchor};e.pressureCast.anchors=plan.anchors.map(a=>({...a}));e.pressureCast.targetId=plan.u.id;this.recordPressureAim(e,plan.areas,plan.anchor,data.name,plan.u.id);
      e.pressureCast.fx=this.pressureEffect(e,e.pressureCast,'warn',plan.areas);this.emit('warning');this.emit('bossPressureWarning',{kind:e.kind,skill,areas:copy(plan.areas),seconds:data.windup});return true;
    }
    releaseLethalBoss(e){
      // Savegames and direct callers of the retired execution path must also be safe.
      if(e.kind==='whale')return super.releaseLethalBoss(e);
      e.lethalCast=null;e.windup=0;e.telegraph=null;e.recovery=Math.max(e.recovery||0,1.6);e.shot=Math.max(e.shot||0,4);return false;
    }
    bossAreas(e){return e.pressureCast?copy(e.pressureCast.areas):super.bossAreas(e);}
    bossSkillDamage(e,area){if(e.pressureCast)return SKILLS[e.pressureCast.skill].damage*(e.damageScale||1)*(this.bossAoeCounter(e)?.multiplier||1);return super.bossSkillDamage(e,area);}
    releaseBoss(e){
      if(e.pressureCast){this.releasePressureSkill(e);return;}
      const step=e.comboStep,areas=e.kind==='musicKing'&&step?.tier==='major'?copy(this.bossAreas(e)):null,special=e.lethalCast||e.whaleRaid||e.whaleVoyage;
      super.releaseBoss(e);
      if(!special&&step?.pressureBaseGap){e.shot=step.gap;e.pressureRestMeta={windup:step.windup,recovery:step.recovery,baseGap:step.pressureBaseGap,gap:step.gap};}
      if(areas?.length&&this.time>=e.pressureEchoReadyAt){const extra=this.pressurePick(e,a=>this.pressureRect(a,3,2),{rear:true,avoid:[this.pressureBounds(areas)]});this.queuePressureEcho(e,[...areas,...(extra?.areas||[])]);e.pressureEchoReadyAt=this.time+RULES.echoCooldown;}
    }
    pressureEffect(e,state,stage,areas){
      const fx={kind:'bossPressureFx',id:'pressure-'+state.id,boss:e.kind,enemyId:e.id,skill:state.skill,stage,areas:copy(areas),lane:e.lane,x:e.x,ttl:state.total,total:state.total,remaining:state.remaining??state.total,progress:0,pulseIndex:0};this.effects.push(fx);return fx;
    }
    pressureNewZone(e,skill,areas){
      const data=SKILLS[skill],zone={id:++this.pressureSerial,bossId:e.id,enemyId:e.id,boss:e.kind,skill,name:data.name,plannedAreas:copy(areas),areas:copy(areas),elapsed:0,total:data.total,remaining:data.total,progress:0,pulseIndex:0,burns:[],damageScale:(e.damageScale||1)*(this.bossAoeCounter(e)?.multiplier||1)};
      zone.fx=this.pressureEffect(e,zone,skill==='musicEcho'?'warn':'release',areas);zone.effectId=zone.fx.id;this.bossPressureZones.push(zone);this.emit('bossPressureStart',{kind:e.kind,skill,zoneId:zone.id});return zone;
    }
    releasePressureSkill(e){
      const cast=e.pressureCast,data=SKILLS[cast.skill],zone=this.pressureNewZone(e,cast.skill,cast.areas);cast.fx.ttl=0;
      e.pressureCast=null;e.windup=0;e.telegraph=null;e.recovery=data.recovery;e.shot=this.pressureGap(e,data.windup,data.recovery,data.gap);e.pressureRestMeta={windup:data.windup,recovery:data.recovery,baseGap:data.gap,gap:e.shot};
      e.anim=.8;e.motion='skill';e.motionUntil=this.time+.8;e.commandAt=0;this.bossSkillReadyAt=this.time+2.2;
      this.pressurePulse(zone,e);this.syncPressureZone(zone,e);this.emit('bossSkill',{kind:e.kind,tier:'major',pressure:true,skill:cast.skill});
    }
    queuePressureEcho(e,areas){if(!alive(e)||e.kind!=='musicKing'||!areas?.length)return null;const zone=this.pressureNewZone(e,'musicEcho',areas);this.syncPressureZone(zone,e);return zone;}
    pressurePulse(zone,e){
      const data=SKILLS[zone.skill],index=zone.pulseIndex;let areas=zone.plannedAreas;
      if(zone.skill==='riderIgnition'){areas=zone.plannedAreas.map(a=>{const width=(a.x2-a.x1)/3,x1=a.x1+Math.ceil(index*width),x2=a.x1+Math.ceil((index+1)*width);return {...a,x1,x2:Math.min(a.x2,x2)};}).filter(a=>a.x2>a.x1);zone.burns.push({areas:copy(areas),remaining:5});}
      for(const u of this.pressureTargets())if(!this.isLaneFrozen(u.lane)&&inside(u,areas)){
        if(zone.skill==='riderIgnition'){if(!this.isWater(u.lane,u.col))this.damageUnit(u,data.damage*zone.damageScale,{environment:true,kind:e.kind});}
        else this.damageBossSkill(u,data.damage*zone.damageScale,e);
        if(zone.skill==='blackBookBind'&&index===0&&u.hp>0)this.applyStatus(u,'seal',1.2);
      }
      zone.pulseIndex++;zone.lastPulseAt=zone.elapsed;zone.pulseAreas=copy(areas);this.emit('bossPressurePulse',{kind:e.kind,skill:zone.skill,pulseIndex:zone.pulseIndex,areas:copy(areas)});
    }
    syncPressureZone(zone,e){
      zone.areas=zone.skill==='riderIgnition'?zone.burns.flatMap(b=>copy(b.areas)):copy(zone.plannedAreas);
      zone.remaining=Math.max(0,zone.total-zone.elapsed);zone.progress=Math.min(1,zone.elapsed/zone.total);
      const pulseDuration=zone.skill==='riderIgnition'?.8:zone.skill==='musicEcho'?.6:.5;
      const fx=zone.fx;Object.assign(fx,{areas:copy(zone.areas),stage:zone.skill==='musicEcho'?(zone.pulseIndex?'echo':'warn'):(zone.elapsed-(zone.lastPulseAt??0)<pulseDuration?'release':'sustain'),remaining:zone.remaining,ttl:Math.max(.001,zone.remaining),progress:zone.progress,pulseIndex:zone.pulseIndex,pulseAreas:copy(zone.pulseAreas),pulseDuration,pulseProgress:Math.min(1,(zone.elapsed-(zone.lastPulseAt??0))/pulseDuration),lane:e.lane,x:e.x});
      if(zone.skill==='musicEcho'){
        fx.total=zone.pulseIndex?.6:2;fx.remaining=zone.pulseIndex?Math.max(0,2.6-zone.elapsed):Math.max(0,2-zone.elapsed);fx.progress=zone.pulseIndex?Math.min(1,(zone.elapsed-2)/.6):Math.min(1,zone.elapsed/2);
      }else fx.total=zone.total;
      if(!this.effects.includes(fx))this.effects.push(fx);
    }
    updatePressureZones(dt){
      for(const zone of this.bossPressureZones){
        const e=this.enemies.find(v=>v.id===zone.bossId);if(!alive(e)){zone.remaining=0;zone.fx.ttl=0;continue;}
        if(!this.pressureFrozen(e)){
          for(const burn of zone.burns){const activeDt=Math.min(dt,burn.remaining);for(const u of this.pressureTargets())if(!this.isLaneFrozen(u.lane)&&!this.isWater(u.lane,u.col)&&inside(u,burn.areas))this.damageUnit(u,5*activeDt*zone.damageScale,{environment:true,kind:e.kind});burn.remaining-=dt;}
          zone.burns=zone.burns.filter(b=>b.remaining>1e-8);zone.elapsed=Math.min(zone.total,zone.elapsed+dt);
          const data=SKILLS[zone.skill];while(zone.pulseIndex<data.pulses.length&&zone.elapsed+1e-8>=data.pulses[zone.pulseIndex])this.pressurePulse(zone,e);
        }
        this.syncPressureZone(zone,e);if(zone.remaining<=1e-8){zone.fx.ttl=0;this.emit('bossPressureEnd',{kind:e.kind,skill:zone.skill});}
      }
      this.bossPressureZones=this.bossPressureZones.filter(z=>z.remaining>1e-8);this.effects=this.effects.filter(f=>f.ttl>0);
    }
    cancelPressure(e,zones=false){if(e.pressureCast){e.pressureCast.fx.ttl=0;e.pressureCast=null;}if(zones){for(const z of this.bossPressureZones)if(z.bossId===e.id)z.fx.ttl=0;this.bossPressureZones=this.bossPressureZones.filter(z=>z.bossId!==e.id);}this.effects=this.effects.filter(f=>f.ttl>0);}
    breakBoss(e){super.breakBoss(e);if(!e.windup)this.cancelPressure(e);}
    kill(e,swallowed=false){super.kill(e,swallowed);if(!alive(e))this.cancelPressure(e,true);}
    updateEnemies(dt){
      for(const e of this.enemies)if(alive(e)&&E[e.kind].boss){
        if(!this.pressureFrozen(e)&&!this.isBossControlProtected(e)){e.pressureSuppressed=Math.max(0,(e.pressureSuppressed||0)-dt);e.pressureQuiet=Math.min(RULES.quietSeconds,(e.pressureQuiet||0)+dt);e.pressureBoosted=e.pressureQuiet>=RULES.quietSeconds-1e-8&&e.pressureSuppressed<=0;}
        this.refreshPressureRate(e);
      }
      super.updateEnemies(dt);
      for(const e of this.enemies)if(alive(e)&&E[e.kind].boss)this.refreshPressureRate(e);
    }
    tick(dt){
      const before=this.time;super.tick(dt);const elapsed=this.time-before;if(elapsed<=0)return;
      this.updatePressureZones(elapsed);
      for(const e of this.enemies)if(e.pressureCast){if(!alive(e)||!e.windup){this.cancelPressure(e);continue;}const c=e.pressureCast;c.remaining=e.windup;Object.assign(c.fx,{ttl:e.windup,total:c.total,remaining:e.windup,progress:Math.max(0,1-e.windup/c.total),areas:copy(c.areas)});if(!this.effects.includes(c.fx))this.effects.push(c.fx);}
    }
  }
  Object.assign(A,{Game,BOSS_PRESSURE:RULES,BOSS_PRESSURE_SKILLS:SKILLS,BOSS_PRESSURE_VERSION:2});
})(typeof window!=='undefined'?window:globalThis);
