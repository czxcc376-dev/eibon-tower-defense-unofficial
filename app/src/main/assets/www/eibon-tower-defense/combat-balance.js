/* One final balance layer, after the complete character and boss model chain. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,UNITS:U,ENEMIES:E}=A;
 if(A.COMBAT_BALANCE_VERSION)return;
 const RULES={unitDamage:.8,unitHealth:.9,unitHealing:.85,bossHealth:1.35,bossSkillDamage:1.4};
 const roster=new Set(A.ORDER);
 // unitHealth(), placement and upgrades all read this shared definition. Scaling
 // here keeps rank/perk calculations and the displayed health in agreement.
 for(const kind of roster)if(U[kind]?.hp>0)U[kind].hp*=RULES.unitHealth;
 if(U.adler?.description)U.adler.description=U.adler.description.replace(/以\d+点基础生命/,'以'+U.adler.hp+'点基础生命');
 const healingCopy=text=>text?.replaceAll('治疗28','治疗23.8').replaceAll('治疗48','治疗40.8');
 if(U.iroi){U.iroi.description=healingCopy(U.iroi.description);if(U.iroi.upgrades)U.iroi.upgrades=A.UPGRADE_RULES.iroi=U.iroi.upgrades.map(healingCopy);}
 const burn=A.REACTIONS.find(r=>r.id==='burn');if(burn)burn.description=burn.description.replace('每秒 12 点','每秒 9.6 点');
 class Game extends Previous{
  spawn(kind,lane,options={}){
   const enemy=super.spawn(kind,lane,options);
   if(enemy&&E[kind]?.boss&&!enemy.combatBalanceHealth){enemy.hp*=RULES.bossHealth;enemy.maxHp*=RULES.bossHealth;enemy.combatBalanceHealth=RULES.bossHealth;}
   return enemy;
  }
  damageEnemy(enemy,amount,options={}){
   // Projectiles, linked attacks, pools and reactions all converge here. Their
   // stored damage stays unscaled, so a piercing shot cannot compound the rate.
   const owner=!options.sourceKind&&options.sourceId!==undefined?this.units.find(u=>u.id===options.sourceId):null;
   const source=owner||(!options.sourceKind&&!options.reaction?this.balanceRetaliationSource:null);
   if(source)options={...options,sourceKind:source.kind,sourceId:source.id,sourceLane:options.sourceLane??source.lane};
   const character=roster.has(options.sourceKind)||options.reaction===true;
   return super.damageEnemy(enemy,amount*(character?RULES.unitDamage:1),options);
  }
  damageUnit(unit,amount,source={}){
   // The original Requiem wake-up retaliation predates source metadata.
   const previous=this.balanceRetaliationSource;
   if(unit?.kind==='requiem'&&!unit.enraged)this.balanceRetaliationSource=unit;
   try{return super.damageUnit(unit,amount,source);}finally{this.balanceRetaliationSource=previous;}
  }
  updateProjectiles(dt){
   // Surplus flowers used to mutate HP directly. Disable only that old heal,
   // then route actual impacts through healUnit so rates and statuses agree.
   const surplus=this.projectiles.filter(p=>p.kind==='flower'&&p.surplus&&p.ttl>0).map(p=>({p,target:this.enemies.find(e=>e.id===p.targetId),age:p.age,surplus:p.surplus}));
   for(const {p}of surplus)p.surplus=false;
   try{super.updateProjectiles(dt);}finally{for(const {p,surplus:flag}of surplus)p.surplus=flag;}
   for(const {p,target,age}of surplus)if(target&&p.age>age&&p.age>=p.duration&&p.ttl<=0&&target.status.slow>this.time)for(const u of this.units)if(u.hp>0&&!u.oneShot&&u.lane===p.sourceLane)this.healUnit(u,4);
  }
  useItem(id,...args){
   if(id!=='medkit')return super.useItem(id,...args);
   const previous=this.balanceItemHealing;this.balanceItemHealing=true;
   try{return super.useItem(id,...args);}finally{this.balanceItemHealing=previous;}
  }
  healUnit(unit,amount,source=null){return super.healUnit(unit,amount*(this.balanceItemHealing?1:RULES.unitHealing),source);}
  damageBossSkill(unit,amount){
   const previous=this.balanceBossHit;this.balanceBossHit={unit,applied:false};
   try{return super.damageBossSkill(unit,amount);}finally{this.balanceBossHit=previous;}
  }
  bossSkillHitAmount(unit,amount){
   // The former 2%-of-max-health floor turned repeated hits into zero damage.
   // Only the amount is changed here; shield absorption and other real damage
   // mitigation still run through the ordinary damageUnit chain afterwards.
   const active=this.balanceBossHit;
   // A legacy resolvingBossSkill caller can pass through this helper twice.
   // Its old 1.12 modifier remains, but our rate and resistance apply once.
   if(active?.unit===unit&&active.applied)return Math.max(0,amount);
   if(active?.unit===unit)active.applied=true;
   return Math.max(0,amount)*RULES.bossSkillDamage*(U[unit.kind]?.bossDamageTaken||1);
  }
 }
 Object.assign(A,{Game,COMBAT_BALANCE:RULES,COMBAT_REBALANCE:RULES,COMBAT_BALANCE_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
