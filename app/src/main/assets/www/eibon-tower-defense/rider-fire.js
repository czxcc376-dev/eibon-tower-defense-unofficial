/* Rider fire is a hostile, fixed-target flight: impact, ground fire and status share model clocks. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,UNITS:U,ENEMIES:E,BOARD_COLS:C,BOARD_ROWS:R}=A;
 const RULES={flight:.72,impactTail:.6,groundSeconds:10,burnSeconds:8,groundDamage:5,ambientDamage:2};
 const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
 const copy=areas=>(areas||[]).map(a=>({...a}));
 const inside=(u,areas)=>areas.some(a=>u.lane>=a.laneMin&&u.lane<=a.laneMax&&u.x>=a.x1&&u.x<a.x2);
 E.rider.skill='鬼火投掷 · 双翼爆燃 · 焚街巡游';
 E.rider.advice='鬼火飞到固定落点才造成伤害，落地留火10秒，命中附加8秒灼烧。移出落点与燃地，水域能灭火；伊洛伊治疗逐层压火，净化道具可清除灼烧，法帝娅锚域减轻燃地和灼烧。';
 if(A.ENVIRONMENTS.rider)A.ENVIRONMENTS.rider.rule='鬼火落地造成伤害，燃地持续10秒，身上灼烧持续8秒；时停会冻结火焰，水面熄灭地火。';
 class Game extends Previous{
  constructor(options={}){super(options);this.riderFireShots=[];this.riderFirePatches=[];this.riderFireSerial=0;this.riderFireCastSerial=0;}
  riderFireOwner(id){return this.enemies.find(e=>e.id===id&&e.kind==='rider'&&alive(e))||null;}
  riderFireFrozen(lane){const before=this.riderStepStart??this.time;return this.isLaneFrozen(lane)||before<this.freezeUntil||before<(this.laneFreezeUntil?.[Math.round(lane)]||0);}
  riderFireTargets(){return this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground);}
  riderFireScale(){return A.COMBAT_REBALANCE?.bossSkillDamage||1;}
  riderFireCells(areas){const seen=new Set(),cells=[];for(const a of areas)for(let lane=Math.max(0,a.laneMin);lane<=Math.min(R-1,a.laneMax);lane++)for(let col=Math.max(0,Math.floor(a.x1));col<Math.min(C,Math.ceil(a.x2));col++){const key=lane+':'+col;if(!seen.has(key)){seen.add(key);cells.push({lane,col});}}return cells;}
  queueRiderFire(e,areas,damage,{normal=false,pressure=false,damageScale=null,castId=null}={}){
   if(!alive(e)||!areas?.length)return [];
   this.riderFireShots??=[];this.riderFirePatches??=[];this.riderFireSerial??=0;this.riderFireCastSerial??=0;
   const salvo={id:castId??++this.riderFireCastSerial,hitIds:[]},shots=[];
   for(const area of areas){const targetLane=(area.laneMin+area.laneMax)/2,targetX=(area.x1+area.x2)/2;
    const shot={id:++this.riderFireSerial,bossId:e.id,kind:'riderFireball',stage:'flight',sourceLane:e.travelLane??e.lane,sourceX:e.x-.3,targetLane,targetX,areas:[{...area}],elapsed:0,flight:RULES.flight,total:RULES.flight+RULES.impactTail,progress:0,impactElapsed:0,resolved:false,bornAt:this.time,damage:typeof damage==='function'?damage(area):damage,damageScale:damageScale??((e.damageScale||1)*(this.bossAoeCounter(e)?.multiplier||1)),normal,pressure,salvo};
    this.riderFireShots.push(shot);shots.push(shot);
   }
   this.emit('riderFireLaunch',{bossId:e.id,castId:salvo.id,shots:shots.map(s=>s.id),normal,pressure});return shots;
  }
  damageBossSkill(u,amount){if(this.riderCapture)return;return super.damageBossSkill(u,amount);}
  damageUnit(u,amount,source={}){if(this.riderCapture)return;return super.damageUnit(u,amount,source);}
  applyStatus(u,id,seconds){if(this.riderCapture&&id==='burn')return false;return super.applyStatus(u,id,seconds);}
  updateBossNormal(e,dt){
   if(e.kind!=='rider')return super.updateBossNormal(e,dt);
   const cast=e.normalCast,oldCapture=this.riderCapture,first=this.effects.length;
   this.riderCapture={bossId:e.id,normal:true};try{super.updateBossNormal(e,dt);}finally{this.riderCapture=oldCapture;}
   if(cast&&!e.normalCast&&alive(e)){
    for(const f of this.effects.slice(first))if(f.kind==='bossPulse'&&f.boss==='rider')f.riderFireReplaced=true;
    const damage=A.BOSS_THREAT.rider.normal||75;
    this.queueRiderFire(e,[cast.area],damage,{normal:true});
   }
  }
  releaseBoss(e){
   if(e.kind!=='rider'||e.pressureCast||e.lethalCast||e.secondAct===1)return super.releaseBoss(e);
   if(e.riderReleasedIndex===e.skillIndex&&!e.telegraph)return;
   const areas=copy(this.bossAreas(e)),damages=areas.map(a=>this.bossSkillDamage(e,a)),damageScale=(e.damageScale||1)*(this.bossAoeCounter(e)?.multiplier||1),first=this.effects.length,oldCapture=this.riderCapture;
   this.adoptRiderHazards();this.riderCapture={bossId:e.id};
   try{super.releaseBoss(e);}finally{this.riderCapture=oldCapture;}
   this.hazards=this.hazards.filter(h=>h.kind!=='fire'||h.bossId!==e.id);
   for(const f of this.effects.slice(first))if(f.kind==='bossPulse'&&f.boss==='rider')f.riderFireReplaced=true;
   e.riderReleasedIndex=e.skillIndex;let index=0;this.queueRiderFire(e,areas,()=>damages[index++],{damageScale});
  }
  pressureNewZone(e,skill,areas){const zone=super.pressureNewZone(e,skill,areas);if(skill==='riderIgnition'){zone.total=1.6+RULES.flight+RULES.impactTail;zone.remaining=zone.total;zone.fx.suppressLegacyArt=true;}return zone;}
  pressurePulse(zone,e){
   if(zone.skill!=='riderIgnition')return super.pressurePulse(zone,e);
   const index=zone.pulseIndex,areas=zone.plannedAreas.map(a=>{const width=(a.x2-a.x1)/3,x1=a.x1+Math.ceil(index*width),x2=a.x1+Math.ceil((index+1)*width);return {...a,x1,x2:Math.min(a.x2,x2)};}).filter(a=>a.x2>a.x1);
   this.queueRiderFire(e,areas,A.BOSS_PRESSURE_SKILLS.riderIgnition.damage*zone.damageScale,{pressure:true,damageScale:zone.damageScale});
   zone.pulseIndex++;zone.lastPulseAt=zone.elapsed;zone.pulseAreas=copy(areas);zone.fx.suppressLegacyArt=true;this.emit('bossPressurePulse',{kind:e.kind,skill:zone.skill,pulseIndex:zone.pulseIndex,areas:copy(areas)});
  }
  addRiderFirePatch(e,cell,{damageScale=1,ambient=false,delay=0,exposedIds=[],normal=false}={}){
   this.riderFirePatches??=[];this.riderFireSerial??=0;if(this.isWater(cell.lane,cell.col))return null;
   let patch=this.riderFirePatches.find(p=>p.bossId===e.id&&p.lane===cell.lane&&p.col===cell.col&&p.stage!=='steam');
   if(patch){
    if(ambient)return patch;
    // One tile deals one ground hit. Keep the lifetime of each source so a
    // later normal projectile cannot refresh an older skill's stronger fire.
    const sources=patch.ambient?[]:(patch.sources||[{normal:!!patch.normal,damageScale:patch.damageScale,remaining:patch.remaining}]).filter(s=>s.remaining>1e-8);
    const matching=sources.find(s=>s.normal===normal&&s.damageScale===damageScale);
    if(matching)matching.remaining=RULES.groundSeconds;else sources.push({normal,damageScale,remaining:RULES.groundSeconds});
    Object.assign(patch,{ambient:false,elapsed:0,total:RULES.groundSeconds,remaining:RULES.groundSeconds,stage:delay>0?'warn':'burn',delay,damageScale,normal,sources,exposedIds:[...new Set([...patch.exposedIds,...exposedIds])],bornAt:this.time});return patch;
   }
   patch={id:++this.riderFireSerial,bossId:e.id,lane:cell.lane,col:cell.col,x:cell.col+.5,elapsed:0,total:ambient?Infinity:RULES.groundSeconds,remaining:ambient?Infinity:RULES.groundSeconds,stage:delay>0?'warn':'burn',delay,ambient,damageScale,normal,sources:ambient?[]:[{normal,damageScale,remaining:RULES.groundSeconds}],exposedIds:exposedIds.slice(),bornAt:this.time};this.riderFirePatches.push(patch);return patch;
  }
  adoptRiderHazards(){
   this.riderFirePatches??=[];const retained=[];
   for(const h of this.hazards){const e=h.kind==='fire'&&this.riderFireOwner(h.bossId);if(!e){retained.push(h);continue;}for(const cell of h.cells)this.addRiderFirePatch(e,cell,{ambient:!!h.ambient,delay:Math.max(0,(h.at||0)-this.time),damageScale:h.counterScale||1});}
   this.hazards=retained;
  }
  applyRiderBurn(u,e,{normal=false}={}){
   if(u.hp<=0||this.isWater(u.lane,u.col))return false;
   const oldUntil=u.burnUntil||0,oldStacks=u.burnStacks||0,previous=u.riderBurn;super.applyStatus(u,'burn',RULES.burnSeconds);
   if(u.burnUntil===oldUntil&&u.burnStacks===oldStacks)return false;
   const source={bossId:e.id,normal,damageScale:e.damageScale||1};
   const sources=oldUntil>this.time&&previous?(previous.sources||Array.from({length:oldStacks},()=>({bossId:previous.bossId,normal:!!previous.normal,damageScale:previous.damageScale}))).slice(-oldStacks):[];
   sources.push(source);while(sources.length<u.burnStacks)sources.unshift({...source});
   const active=sources.slice(-u.burnStacks),total=Math.max(0,u.burnUntil-this.time);u.riderBurn={bossId:e.id,normal:active.every(s=>s.normal),sources:active,stacks:u.burnStacks,elapsed:0,total,remaining:total,progress:0,damageScale:e.damageScale||1};return true;
  }
  clearRiderBurn(u){u.riderBurn=null;u.burnUntil=0;u.burnStacks=0;}
  cleanseUnit(u,seconds=2,source=null){const result=super.cleanseUnit(u,seconds,source);if(source?.kind!=='edgar')u.riderBurn=null;return result;}
  updateUnitBurn(u,dt){
   const burn=u.riderBurn;
   if(!burn){if(u.burnUntil>this.time)this.damageUnit(u,(2+(u.burnStacks||1)*1.5)*dt,{environment:true});else u.burnStacks=0;return;}
   if(u.hp<=0||!(u.burnUntil>this.time)||!u.burnStacks||this.isWater(u.lane,u.col)){this.clearRiderBurn(u);return;}
   if(this.riderFireFrozen(u.lane)){u.burnUntil+=dt;return;}
   // Attribute each stack before applying the phase bonus. A mixed burn must
   // neither promote normal stacks nor demote skill stacks on a refresh.
   burn.sources=(burn.sources||Array.from({length:u.burnStacks},()=>({bossId:burn.bossId,normal:!!burn.normal,damageScale:burn.damageScale}))).slice(-u.burnStacks);
   burn.normal=burn.sources.every(s=>s.normal);
   const scale=burn.sources.reduce((sum,s)=>sum+s.damageScale*this.riderFireScale(this.riderFireOwner(s.bossId),s),0)/Math.max(1,burn.sources.length);
   const step=Math.min(dt,burn.remaining);this.damageUnit(u,(2+u.burnStacks*1.5)*step*scale,{environment:true,kind:'rider',riderFire:true});
   burn.elapsed+=step;burn.remaining=Math.max(0,burn.remaining-step);burn.stacks=u.burnStacks;burn.progress=burn.total?burn.elapsed/burn.total:1;u.burnUntil=this.time+dt+burn.remaining;
   if(burn.remaining<=1e-8)this.clearRiderBurn(u);
  }
  impactRiderFire(shot,e){
   if(shot.resolved)return;shot.resolved=true;shot.impactElapsed=0;
   const cells=this.riderFireCells(shot.areas),dry=cells.filter(c=>!this.isWater(c.lane,c.col));shot.stage=dry.length?'impact':'steam';const hitIds=[];
   for(const u of this.riderFireTargets())if(inside(u,shot.areas)&&!this.riderFireFrozen(u.lane)&&!this.isWater(u.lane,u.col)&&!shot.salvo.hitIds.includes(u.id)){
    shot.salvo.hitIds.push(u.id);hitIds.push(u.id);
    if(shot.normal){
     const normal=this.inBossNormalDamage,scale=this.activeBossDamageScale;
     this.inBossNormalDamage=true;this.activeBossDamageScale=e.damageScale||1;
     try{this.damageUnit(u,shot.damage);}finally{this.inBossNormalDamage=normal;this.activeBossDamageScale=scale;}
    }else this.damageBossSkill(u,shot.damage,e);
    if(u.hp>0)this.applyRiderBurn(u,e,{normal:shot.normal});
   }
   for(const cell of dry)this.addRiderFirePatch(e,cell,{damageScale:shot.damageScale,exposedIds:hitIds,normal:shot.normal});
   this.emit('riderFireImpact',{bossId:e.id,shotId:shot.id,castId:shot.salvo.id,hitIds,water:!dry.length,areas:copy(shot.areas)});
  }
  updateRiderFire(dt){
   this.adoptRiderHazards();
   for(const shot of this.riderFireShots){const e=this.riderFireOwner(shot.bossId);if(!e){shot.elapsed=shot.total;continue;}if(shot.bornAt===this.time)continue;
    if(e.stunUntil>this.time||e.secondAct===1||this.riderFireFrozen(shot.sourceLane)||shot.areas.some(a=>{for(let lane=a.laneMin;lane<=a.laneMax;lane++)if(this.riderFireFrozen(lane))return true;return false;}))continue;
    shot.elapsed=Math.min(shot.total,shot.elapsed+dt);shot.progress=Math.min(1,shot.elapsed/shot.flight);
    if(!shot.resolved&&shot.elapsed+1e-8>=shot.flight)this.impactRiderFire(shot,e);
    shot.impactElapsed=shot.resolved?Math.max(0,shot.elapsed-shot.flight):0;
   }
   this.riderFireShots=this.riderFireShots.filter(s=>s.elapsed<s.total-1e-8);
   for(const patch of this.riderFirePatches){const e=this.riderFireOwner(patch.bossId);if(!e){patch.remaining=0;continue;}if(this.riderFireFrozen(patch.lane)||patch.bornAt===this.time)continue;
    if(this.isWater(patch.lane,patch.col)){if(patch.stage!=='steam'){patch.stage='steam';patch.elapsed=0;patch.total=.6;patch.remaining=.6;}else{patch.elapsed+=dt;patch.remaining=Math.max(0,patch.total-patch.elapsed);}continue;}
    if(patch.stage==='steam'){patch.elapsed+=dt;patch.remaining=Math.max(0,patch.total-patch.elapsed);continue;}
    if(patch.delay>0){patch.delay=Math.max(0,patch.delay-dt);if(patch.delay<=1e-8)patch.stage='burn';continue;}
    const step=Math.min(dt,patch.remaining),sources=patch.ambient?[patch]:(patch.sources||[{normal:!!patch.normal,damageScale:patch.damageScale,remaining:patch.remaining}]).filter(s=>s.remaining>1e-8);
    const occupants=this.riderFireTargets().filter(u=>u.lane===patch.lane&&u.col===patch.col);
    let left=step;
    while(left>1e-8){
     const active=sources.filter(s=>s.remaining>1e-8),source=active.reduce((best,s)=>!best||s.damageScale*this.riderFireScale(e,s)>best.damageScale*this.riderFireScale(e,best)?s:best,null);if(!source)break;
     const segment=patch.ambient?left:Math.min(left,...active.map(s=>s.remaining));
     for(const u of occupants){this.damageUnit(u,(patch.ambient?RULES.ambientDamage:RULES.groundDamage)*segment*source.damageScale*this.riderFireScale(e,source),{environment:true,kind:'rider',riderFire:true});if(!patch.ambient&&u.hp>0&&!patch.exposedIds.includes(u.id)){patch.exposedIds.push(u.id);this.applyRiderBurn(u,e,{normal:source.normal});}}
     if(!patch.ambient)for(const s of active)s.remaining=Math.max(0,s.remaining-segment);left-=segment;
    }
    if(!patch.ambient)patch.exposedIds=patch.exposedIds.filter(id=>occupants.some(u=>u.id===id));
    patch.elapsed+=step;
    if(patch.ambient)patch.remaining=Infinity;
    else{patch.sources=sources.filter(s=>s.remaining>1e-8);patch.remaining=Math.max(0,...patch.sources.map(s=>s.remaining));}
   }
   this.riderFirePatches=this.riderFirePatches.filter(p=>p.remaining>1e-8);
   for(const u of this.units)if(u.riderBurn){if(!u.burnStacks||u.burnUntil<=this.time||u.hp<=0)this.clearRiderBurn(u);else{u.riderBurn.stacks=u.burnStacks;u.burnUntil=this.time+u.riderBurn.remaining;}}
  }
  kill(e,swallowed=false){super.kill(e,swallowed);if(e.kind==='rider'&&!alive(e)){this.riderFireShots=(this.riderFireShots||[]).filter(s=>s.bossId!==e.id);this.riderFirePatches=(this.riderFirePatches||[]).filter(p=>p.bossId!==e.id);for(const u of this.units)if(u.riderBurn){const burn=u.riderBurn,sources=(burn.sources||[burn]).filter(s=>s.bossId!==e.id);if(!sources.length)this.clearRiderBurn(u);else if(sources.length!==(burn.sources||[burn]).length){burn.sources=sources;burn.bossId=sources[sources.length-1].bossId;burn.normal=sources.every(s=>s.normal);burn.stacks=u.burnStacks=sources.length;}}}}
  tick(dt){const before=this.time;this.riderStepStart=before;if(this.phase==='running')this.adoptRiderHazards();try{super.tick(dt);const elapsed=this.time-before;if(elapsed>0)this.updateRiderFire(elapsed);}finally{this.riderStepStart=null;}}
 }
 Object.assign(A,{Game,RIDER_FIRE_RULES:RULES,RIDER_FIRE_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
