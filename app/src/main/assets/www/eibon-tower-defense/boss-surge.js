/* Extra endurance and a source-owned second-act skill surge. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ENEMIES:E}=A;
 if(A.BOSS_SURGE_VERSION)return;
 const RULES={health:1.5,secondActSkillDamage:1.25,secondActSkillRate:1.4};
 const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
 class Game extends Previous{
  spawn(kind,lane,options={}){
   const e=super.spawn(kind,lane,options);
   if(e&&E[kind]?.boss&&!e.surgeHealth){e.hp*=RULES.health;e.maxHp*=RULES.health;e.surgeHealth=RULES.health;}
   return e;
  }
  bossSurgeFactor(e){return E[e?.kind]?.boss&&e.secondAct===2?RULES.secondActSkillDamage:1;}
  bossSurgeRate(e){return e?.secondAct===2?RULES.secondActSkillRate:1;}
  pressureRates(e){
   const rates=super.pressureRates(e),p=A.BOSS_PRESSURE;
   // Normal attacks retain their existing cadence. Shorten the rest between
   // skills, preserving every warning, action cel and recovery deadline.
   return {...rates,skill:p.areaRate*(e.pressureBoosted?p.unansweredRate:1)*this.bossSurgeRate(e)};
  }
  damageBossSkill(u,amount,source=null){return super.damageBossSkill(u,amount*this.bossSurgeFactor(source||this.surgeReleaseSource));}
  damageUnit(u,amount,options={}){
   // Only the old engine's direct release bypasses damageBossSkill. Its normal
   // attacks and the already-scaled direct helper must not be scaled again.
   if(this.resolvingBossSkill&&!this.inDirectBossSkill&&!this.inBossNormalDamage)amount*=this.bossSurgeFactor(this.surgeReleaseSource);
   if(options.bossGroundSource)amount*=this.bossSurgeFactor(options.bossGroundSource);
   return super.damageUnit(u,amount,options);
  }
  bossSkillImpactDamage(e,area){return this.bossSkillDamage(e,area)*this.bossSurgeFactor(e)*(A.COMBAT_BALANCE?.bossSkillDamage||1);}
  riderFireScale(e,fire={}){return super.riderFireScale(e,fire)*(fire.normal?1:this.bossSurgeFactor(e));}
  releaseBoss(e){
   const previous=this.surgeReleaseSource,before=e.pressureEchoReadyAt;this.surgeReleaseSource=e;
   try{const result=super.releaseBoss(e);this.fasterReady(e,'pressureEchoReadyAt',before);return result;}finally{this.surgeReleaseSource=previous;}
  }
  fasterReady(e,key,before){
   if(e.secondAct===2&&e[key]>this.time&&e[key]!==before)e[key]=this.time+(e[key]-this.time)/RULES.secondActSkillRate;
  }
  chargePressureSkill(e,skill){const before=e.pressureSkillReadyAt,result=super.chargePressureSkill(e,skill);if(result)this.fasterReady(e,'pressureSkillReadyAt',before);return result;}
  chargeButterflyStorm(e){const before=e.butterflyReadyAt,result=super.chargeButterflyStorm(e);if(result)this.fasterReady(e,'butterflyReadyAt',before);return result;}
  chargeBoss(e){const before=e.whaleRaidReadyAt,result=super.chargeBoss(e);this.fasterReady(e,'whaleRaidReadyAt',before);return result;}
  chargeMusicShuffle(e){const before=e.musicShuffleReadyAt,result=super.chargeMusicShuffle(e);if(result)this.fasterReady(e,'musicShuffleReadyAt',before);return result;}
  releaseMusicShuffle(e){const before=e.musicShuffleReadyAt,result=super.releaseMusicShuffle(e);this.fasterReady(e,'musicShuffleReadyAt',before);return result;}
  cancelMusicShuffle(){
   const clocks=new Map(this.enemies.filter(e=>e.musicShuffle).map(e=>[e,e.musicShuffleReadyAt])),result=super.cancelMusicShuffle();
   if(result.ok)for(const [e,before]of clocks)if(e.id===result.enemyId)this.fasterReady(e,'musicShuffleReadyAt',before);
   return result;
  }
  breakBoss(e){const before=e.musicShuffleReadyAt,result=super.breakBoss(e);this.fasterReady(e,'musicShuffleReadyAt',before);return result;}
  updateEnemies(dt){
   const before=new Map(this.enemies.filter(e=>alive(e)&&E[e.kind]?.boss).map(e=>[e,e.secondAct]));
   super.updateEnemies(dt);
   for(const [e,phase]of before)if(alive(e)&&phase!==2&&e.secondAct===2){
    // A half-health transition may occur while a special is still on cooldown.
    // Scale its remaining wait once; completed and active casts keep their timing.
    for(const key of ['pressureSkillReadyAt','pressureEchoReadyAt','butterflyReadyAt','musicShuffleReadyAt','whaleRaidReadyAt'])if(e[key]>this.time)e[key]=this.time+(e[key]-this.time)/RULES.secondActSkillRate;
    this.refreshPressureRate(e);e.surgeStartedAt=this.time;
    this.emit('bossSurge',{kind:e.kind,enemyId:e.id,damage:RULES.secondActSkillDamage,rate:RULES.secondActSkillRate});
   }
  }
 }
 for(const d of Object.values(E))if(d.boss)d.advice=(d.advice||'')+' 半血后完成二阶段蓄势，技能伤害提高25%，技能轮转加快40%；落点预警时长保持。';
 E.musicKing.advice=E.musicKing.advice.replace('换位至少间隔38秒','第一阶段换位至少间隔38秒，第二阶段约27秒');
 Object.assign(A,{Game,BOSS_SURGE:RULES,BOSS_SURGE_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
