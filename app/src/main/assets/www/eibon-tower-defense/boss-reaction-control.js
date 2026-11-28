/* A modest, non-stacking weakness window: real elemental hits, not roster presence. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ENEMIES:E,REACTIONS}=A;
 if(A.BOSS_REACTION_VERSION)return;
 const RULES={damageTakenMultiplier:1.15,mechanicRate:.85,seconds:A.REACTION_SECONDS||6};
 const clocks=['pressureSkillReadyAt','pressureEchoReadyAt','butterflyReadyAt','musicShuffleReadyAt','whaleRaidReadyAt'];
 const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
 const reactionById=new Map(REACTIONS.map(r=>[r.id,r]));
 const guidance='对应弱势环合实际命中首领后，6秒内通用弱势易伤为15%，机制技能冷却推进减慢15%；重复命中刷新时长，多种环合不叠加这两项收益。只减缓冷却，已开始的预警按原规则完成。';
 class Game extends Previous{
  triggeredReactions(e,options={}){
   if(!options.attribute||options.reaction)return [];
   const combos=this.laneCombos[options.sourceLane??e.lane]||[];
   // Existing ordinary-enemy reactions remain unchanged. Boss teaching requires
   // a constituent attribute to actually land before it establishes a window.
   return E[e.kind]?.boss?combos.filter(id=>reactionById.get(id)?.attrs.includes(options.attribute)):combos;
  }
  applyReactions(e,ids,lane){
   const result=super.applyReactions(e,ids,lane);
   if(E[e.kind]?.boss){e.bossReactionUntil??={};for(const id of ids)if(reactionById.has(id))e.bossReactionUntil[id]=this.time+RULES.seconds;}
   return result;
  }
  bossWeaknessReactions(e,incoming=[]){
   if(!alive(e)||!E[e.kind]?.boss)return [];
   // Crimson's own fire shares status.burn with the reaction's damage-over-time.
   // Keep that fire intact, but only applyReactions can establish this ledger.
   return (E[e.kind].weakness||[]).filter(id=>(e.bossReactionUntil?.[id]||0)>this.time||incoming.includes(id));
  }
  bossReactionState(e){
   const ids=this.bossWeaknessReactions(e);
   const remaining=ids.length?Math.max(...ids.map(id=>e.bossReactionUntil[id]-this.time)):0;
   return {active:ids.length>0,ids,remaining,damageTakenMultiplier:ids.length?RULES.damageTakenMultiplier:1,mechanicRate:ids.length?RULES.mechanicRate:1};
  }
  bossMechanicRate(e,baseRate=1){
   if(!this.bossReactionState(e).active||this.isBossControlProtected?.(e))return baseRate;
   // Delay already slows the legacy skill clock by 15%; use the same cap rather
   // than multiplying both effects into a 27.75% slowdown.
   return Math.min(baseRate,RULES.mechanicRate);
  }
  updateEnemies(dt){
   if(dt>0&&this.phase==='running')for(const e of this.enemies){
    if(!alive(e)||!E[e.kind]?.boss||this.pressureFrozen(e)||this.isBossControlProtected?.(e))continue;
    const until=Math.max(0,...(E[e.kind].weakness||[]).map(id=>e.bossReactionUntil?.[id]||0)),start=this.time-dt;
    const activeDt=until>0?Math.max(0,Math.min(dt,until-start)):0;
    if(!activeDt)continue;
    // Deadlines advance only by the portion of this simulation step that was
    // suppressed. Frequent hits never add a fixed penalty or reset a cooldown.
    for(const key of clocks)if(Number.isFinite(e[key])&&e[key]>start)e[key]+=Math.min(activeDt,(e[key]-start)/RULES.mechanicRate)*(1-RULES.mechanicRate);
   }
   return super.updateEnemies(dt);
  }
 }
 for(const r of REACTIONS)r.description+=' '+guidance;
 for(const d of Object.values(E))if(d.boss)d.advice=(d.advice||'')+' 弱势环合命中：易伤15%，机制冷却推进减慢15%，持续6秒，不叠加。';
 Object.assign(A,{Game,BOSS_REACTION:RULES,BOSS_REACTION_CLOCKS:clocks,BOSS_REACTION_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
