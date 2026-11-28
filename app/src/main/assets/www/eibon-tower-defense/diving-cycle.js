/* Aquatic minions expose a real attack window; submerged bodies cannot be targeted or damaged. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U,BOARD_COLS:C}=A;
 const RULES={frames:16,frameSeconds:.07,submerge:1.12,submerged:4,surface:1.12,exposed:4,attack:1.12,hitAt:.56,hitFrame:8,attackRecovery:.35,tide:1.12};
 const aquatic=e=>!!e&&!E[e.kind]?.boss&&!!E[e.kind]?.aquatic;
 const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 for(const kind of Object.keys(E))if(E[kind].aquatic&&!E[kind].boss){E[kind].advice='在水面与潜水之间循环；潜入有完整动作，完全潜入和浮出过程中不能被攻击，浮出完成后可集火。海月也必须等待浮出。'+(kind==='cascadeKoi'?'水面期间会蓄力制造短暂水域。':'');E[kind].skill=kind==='cascadeKoi'?'潮圈涌动 · 潜泳与浮出':'潜泳 · 浮出突击';}
 if(U.haiyue?.description)U.haiyue.description=U.haiyue.description.replace('对水底目标造成3倍伤害','潜水小兵须等浮出后攻击，海囚原有水下机制保留').replace('使水底目标减速3秒','使海囚潜行目标减速3秒');
 if(A.RECRUIT_LESSONS?.haiyue)Object.assign(A.RECRUIT_LESSONS.haiyue,{title:'等待浮出窗口',tip:'瀑鲤与潜潮异象会潜水，潜水期间任何角色都无法命中；观察浮出动作完成后集中输出。海月可直接部署在水路，其他角色需要浮座。'});
 const copy=text=>typeof text==='string'?text.replaceAll('海月对水下目标有优势。没有海月时，可等敌人浮出后集火，但时间和防线压力更大。','潜水小兵完全潜入后无法命中，海月也须等浮出完成再集火。').replaceAll('海月可抢水下窗口输出，也可在浮出时集中火力。','等待潜水小兵浮出后集中火力，海月可直接部署在水路。').replaceAll('海月抢水下输出窗口','观察潜水小兵浮出后集中输出'):text;
 for(const stage of A.CAMPAIGN){stage.intro=copy(stage.intro);if(stage.lesson)stage.lesson.tip=copy(stage.lesson.tip);}
 class Game extends Previous{
  spawn(kind,lane,options={}){const e=super.spawn(kind,lane,options);if(aquatic(e))this.initDivingCycle(e);return e;}
  initDivingCycle(e){if(!aquatic(e))return null;e.divingCycle??={stage:'exposed',elapsed:0,total:RULES.exposed,progress:0,frame:0,frames:RULES.frames,cycle:0,invulnerable:false,wet:false,waiting:true,dead:false,controlled:false};e.divingAttackCooldown??=0;return e.divingCycle;}
  divingInvulnerable(e){return aquatic(e)&&alive(e)&&!e.controlCat&&!!e.divingCycle?.invulnerable;}
  isSubmerged(e){return aquatic(e)?this.divingInvulnerable(e):super.isSubmerged(e);}
  targetable(e,u){return !this.divingInvulnerable(e)&&super.targetable(e,u);}
  inLane(e,lane){return this.divingInvulnerable(e)?false:super.inLane(e,lane);}
  laneHasHostile(lane){return this.enemies.some(e=>alive(e)&&!e.controlCat&&!E[e.kind]?.fieldItem&&!E[e.kind]?.loot&&super.inLane(e,lane));}
  damageEnemy(e,amount,options={}){if(this.divingInvulnerable(e))return;return super.damageEnemy(e,amount,options);}
  kill(e,swallowed=false){if(this.divingInvulnerable(e))return false;const result=super.kill(e,swallowed);if(aquatic(e)&&!alive(e)){e.divingAttack=null;if(e.divingCycle)Object.assign(e.divingCycle,{dead:true,invulnerable:false,waiting:false});}return result;}
  useItem(id,...args){
   if(id!=='cat')return super.useItem(id,...args);
   const enemies=this.enemies;this.enemies=enemies.filter(e=>!this.divingInvulnerable(e)&&(!aquatic(e)||!this.divingWaiting(e)));
   try{return super.useItem(id,...args);}finally{this.enemies=enemies;}
  }
  updateProjectiles(dt){
   for(const p of this.projectiles){const locked=this.enemies.find(e=>e.id===p.targetId);
    if(p.kind==='paw'&&this.divingInvulnerable(locked))p.targetId=null;
    else if(['homing','sheep','flower'].includes(p.kind)&&(!alive(locked)||locked.controlCat||this.divingInvulnerable(locked))){const owner=this.units.find(u=>u.id===p.sourceId),target=this.enemies.filter(e=>alive(e)&&!e.controlCat&&!this.divingInvulnerable(e)&&!(e.entryUntil>this.time)&&(!owner||this.targetable(e,owner))).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)||a.id-b.id)[0];if(target)p.targetId=target.id;else p.ttl=0;}
   }
   return super.updateProjectiles(dt);
  }
  divingFrozen(e){const start=this.divingStepStart??this.time;return this.isLaneFrozen(e.lane)||start<(this.freezeUntil||0)||start<(this.laneFreezeUntil?.[Math.round(e.lane)]||0)||e.stunUntil>start;}
  divingWaiting(e){return e.entryUntil>(this.divingStepStart??this.time)||!!e.screenEntry;}
  setDivingStage(e,stage){const d=this.initDivingCycle(e),old=d.stage;Object.assign(d,{stage,elapsed:0,total:RULES[stage],progress:0,frame:0,frames:RULES.frames,invulnerable:d.wet&&(stage==='submerged'||stage==='surface')});e.submerged=d.invulnerable;if(stage==='submerge')d.cycle++;if(stage!=='exposed'){e.divingAttack=null;e.anim=0;}this.emit('divingStage',{enemyId:e.id,kind:e.kind,from:old,stage,seconds:d.total,cycle:d.cycle});}
  syncDivingFrame(e){const d=e.divingCycle;d.progress=clamp(d.elapsed/d.total,0,1);d.frame=Math.min(RULES.frames-1,Math.floor(d.progress*RULES.frames+1e-8));d.invulnerable=!e.controlCat&&d.wet&&(d.stage==='submerged'||d.stage==='surface');e.submerged=d.invulnerable;}
  advanceDivingCycle(e,dt){
   const d=this.initDivingCycle(e);d.waiting=this.divingWaiting(e);if(d.waiting||this.divingFrozen(e))return false;
   d.wet=this.isWater(e.lane,clamp(Math.floor(e.x),0,C-1));
   if(e.controlCat){if(!d.controlled){this.setDivingStage(e,'exposed');e.divingAttack=null;e.mobCast=null;e.recovery=0;}d.controlled=true;this.syncDivingFrame(e);return true;}
   if(d.controlled){d.controlled=false;this.setDivingStage(e,'exposed');e.divingAttack=null;e.divingAttackCooldown=RULES.attackRecovery;}
   if(!d.wet&&['submerge','submerged'].includes(d.stage))this.setDivingStage(e,'surface');
   d.elapsed=Math.min(d.total,d.elapsed+dt);
   if(d.elapsed>=d.total-1e-8){
    if(d.stage==='exposed'){if(d.wet&&!e.divingAttack&&!e.mobCast)this.setDivingStage(e,'submerge');}
    else this.setDivingStage(e,d.stage==='submerge'?'submerged':d.stage==='submerged'?'surface':'exposed');
   }
   this.syncDivingFrame(e);return true;
  }
  divingBlocker(e){return this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground&&u.lane===e.lane&&e.x-u.x>=-.12&&e.x-u.x<.7).sort((a,b)=>b.x-a.x)[0]||null;}
  startDivingAttack(e,target,controlled=false){
   e.divingAttack={elapsed:0,total:RULES.attack,frame:0,frames:RULES.frames,hitFrame:RULES.hitFrame,hitAt:RULES.hitAt,resolved:false,targetId:target.id,targetX:target.x,targetLane:target.lane,controlled};e.anim=RULES.attack;e.moving=false;this.emit('divingAttackStart',{enemyId:e.id,kind:e.kind,targetId:target.id,controlled});
  }
  updateDivingAttack(e,dt){
   const cast=e.divingAttack;if(!cast)return false;
   cast.elapsed=Math.min(cast.total,cast.elapsed+dt);cast.frame=Math.min(cast.frames-1,Math.floor((cast.elapsed+1e-8)/RULES.frameSeconds));
   if(!cast.resolved&&cast.elapsed>=cast.hitAt-1e-8){
    cast.resolved=true;const list=cast.controlled?this.enemies:this.units,target=list.find(t=>t.id===cast.targetId&&alive(t)),valid=target&&target.lane===cast.targetLane&&Math.abs(target.x-cast.targetX)<.4&&Math.abs(target.x-e.x)<.85;
    if(valid){const order=this.troopOrder(e),damage=e.damage*(order?.attack||1)*(order?.woundedAttack&&!cast.controlled&&target.hp<target.maxHp*.5?order.woundedAttack:1);
     if(cast.controlled){if(!target.controlCat&&!this.divingInvulnerable(target))this.damageEnemy(target,damage,{sourceLane:e.lane,impact:'counterattack'});}
     else if(E[e.kind].variant==='diver'&&this.platformAt(target.lane,target.col))this.damagePlatform(this.platformAt(target.lane,target.col),damage);
     else this.damageUnit(target,damage,{kind:e.kind,divingAttack:true});
    }
    this.emit('divingAttackImpact',{enemyId:e.id,kind:e.kind,targetId:cast.targetId,hit:!!valid,controlled:cast.controlled});
   }
   e.anim=Math.max(0,cast.total-cast.elapsed);if(cast.elapsed>=cast.total-1e-8){e.divingAttack=null;e.divingAttackCooldown=RULES.attackRecovery;e.anim=0;}return true;
  }
  updateDivingTide(e,dt){
   if(e.kind!=='cascadeKoi'||e.controlCat||e.divingCycle.stage!=='exposed'||e.divingAttack)return false;
   e.mobClock=Math.max(0,(e.mobClock??4)-dt);
   if(e.mobCast?.type==='tide'){
    const cast=e.mobCast;cast.remaining=Math.max(0,cast.remaining-dt);cast.elapsed=cast.total-cast.remaining;cast.frame=Math.min(RULES.frames-1,Math.floor((cast.elapsed+1e-8)/RULES.frameSeconds));e.recovery=cast.remaining+.02;
    if(cast.remaining<=1e-8){for(const c of cast.cells)this.terrain[c.lane][c.col].waterUntil=Math.max(this.terrain[c.lane][c.col].waterUntil||0,this.time+4);e.mobCast=null;e.mobClock=10-RULES.tide;e.recovery=0;e.mobSkillUntil=this.time;this.encounterPulse(e,'#75b9d6');}return true;
   }
   if(e.mobClock>0)return false;
   const col=clamp(Math.floor(e.x),0,C-1);e.mobCast={type:'tide',label:'潮圈涌动',remaining:RULES.tide,total:RULES.tide,elapsed:0,frame:0,frames:RULES.frames,lane:e.lane,x:e.x,cells:[col,col-1].filter(c=>c>=0).map(col=>({lane:e.lane,col}))};e.recovery=RULES.tide;this.emit('warning');return true;
  }
  updateDivingActor(e,dt){
   if(!alive(e)||!this.advanceDivingCycle(e,dt))return;
   const d=e.divingCycle;e.moving=false;if(!['exposed','submerged'].includes(d.stage))return;
   if(d.stage==='exposed'&&this.updateDivingAttack(e,dt))return;
   e.divingAttackCooldown=Math.max(0,(e.divingAttackCooldown||0)-dt);e.attack=e.divingAttackCooldown;
   if(this.updateDivingTide(e,dt))return;
   if(e.controlCat){
    const target=this.enemies.filter(t=>t!==e&&alive(t)&&!t.controlCat&&!this.divingInvulnerable(t)&&this.inLane(t,e.lane)&&t.x>=e.x-.12).sort((a,b)=>a.x-b.x)[0];
    if(target&&target.x-e.x<.75){if(!e.divingAttackCooldown)this.startDivingAttack(e,target,true);}
    else{e.x=Math.min(C+.8,e.x+Math.max(.16,e.speed)*1.3*dt);e.moving=true;}return;
   }
   const blocker=this.divingBlocker(e);
   if(blocker){if(d.stage==='exposed'&&!e.divingAttackCooldown)this.startDivingAttack(e,blocker);}
   else{const order=this.troopOrder(e),slow=e.status.slow>this.time?.65:1;e.x-=e.speed*slow*dt*(order?(d.wet&&order.waterSpeed||order.speed||1):1);e.moving=true;}
   const guard=this.guards[e.lane];if(e.x<.05&&guard?.state==='ready'){guard.state='running';guard.x=-.5;this.emit('guard',{lane:e.lane});}
   if(e.x<-.75&&!e.escaped){e.hp=0;e.escaped=true;d.dead=true;d.invulnerable=false;this.hearts=Math.max(0,this.hearts-1);this.emit('breach');if(!this.hearts&&this.phase==='running'){this.phase='lost';this.emit('end',{won:false});}}
  }
  updateEnemies(dt){
   // Keep minions in the actual enemy list for caps, collision and boss queries;
   // suspend only their retired body/skill step while the new clock owns it.
   for(const e of this.enemies)if(aquatic(e)&&e.screenEntry&&e.x<=(e.entryVisibleAt??C+.15)){delete e.screenEntry;e.entryUntil=0;}
   // Take ownership as soon as this frame is eligible. The visual cycle still
   // waits for its frame-start entry check, avoiding a single old instant hit.
   const managed=this.enemies.filter(e=>aquatic(e)&&alive(e)&&!e.screenEntry&&!(e.entryUntil>this.time)).map(e=>({e,stun:e.stunUntil||0,temporary:Math.max(e.stunUntil||0,this.time+dt+1),anim:e.anim||0,frozen:this.divingFrozen(e)}));
   for(const row of managed)row.e.stunUntil=row.temporary;
   try{super.updateEnemies(dt);}finally{for(const row of managed){if(row.e.stunUntil===row.temporary)row.e.stunUntil=row.stun;if(row.frozen)row.e.anim=row.anim;}}
   for(const {e}of managed)this.updateDivingActor(e,dt);
   for(const e of this.enemies)if(aquatic(e)&&e.divingCycle)e.divingCycle.waiting=this.divingWaiting(e);
  }
  tick(dt){const start=this.time;this.divingStepStart=start;try{return super.tick(dt);}finally{this.divingStepStart=null;}}
 }
 Object.assign(A,{Game,DIVING_RULES:RULES,DIVING_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
