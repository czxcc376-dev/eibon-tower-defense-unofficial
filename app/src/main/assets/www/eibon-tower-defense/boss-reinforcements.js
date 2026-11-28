/* Larger themed reinforcements, through the existing shared gate and entry queue. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E}=A;
  if(A.BOSS_REINFORCEMENTS_VERSION)return;
  const RULES={reinforcementSize:9,commandSize:14,reinforcementInterval:12,minionLimit:40,sharedCooldown:7,entryGap:.85};
  // Repeated entries are weights, not separate summons. Existing art, movement,
  // counters and abilities belong to each species; there are no stat aliases.
  const POOLS={
    rider:['fireRunner','fireRunner','emberCourier','fireRunner'],
    blackBook:['chainAcolyte','paperSquadron','chainAcolyte','starShell'],
    morpheus:['dreamHound','dreamCourier','dreamHound','dreamCourier'],
    bird:['flyer','paperSquadron','flyer','weatherGirl'],
    butterfly:['prismMoth','prismMoth','prismMoth','flyer'],
    serenetti:['petalThrall','genesisShell','petalThrall','burnHealer'],
    musicKing:['echoDrone','recordSpirit','echoDrone','recordSpirit'],
    whale:['diver','cascadeKoi','diver','cascadeKoi'],
    arachne:['veilDoll','paperSquadron','veilDoll','cursedBlade'],
    mammon:['coinImp','debtSlip','coinImp','debtSlip'],
    debtCollector:['debtSlip','delayRunner','debtSlip','springParcel'],
    boss:['decomposer','shutterBin','decomposer','recordSpirit'],
    parcelKing:['springParcel','delayRunner','springParcel','cardboardCastle'],
    foreman:['shutterBin','decomposer','shutterBin','steelBin']
  };
  // The old summon path reads this object for both its request and the global
  // cap. Spawn checks, wave backpressure and producer children share that cap.
  Object.assign(A.BOSS_CADENCE,{reinforcementSize:RULES.reinforcementSize,commandSize:RULES.commandSize,reinforcementInterval:RULES.reinforcementInterval,minionLimit:RULES.minionLimit});
  for(const [boss,pool]of Object.entries(POOLS))if(E[boss])E[boss].troops=pool.slice();
  class Game extends Previous{
    bossTroopPool(e){
      // Do not append the former universal rainman / spring / portal trio.
      // super.summonBossTroops still owns cadence, shared cooldown, orders,
      // escort tanks and safe queue positions. spawn still routes pond lanes.
      return POOLS[e.kind]?.slice()||super.bossTroopPool(e);
    }
    summonBossTroops(e,command=false){
      const previous=new Set(this.enemies.map(v=>v.id)),result=super.summonBossTroops(e,command);
      const arrivals=this.enemies.filter(v=>!previous.has(v.id)&&v.summonerId===e.id&&v.hp>0);
      if(!arrivals.length)return result;
      // Some orders move lanes a second time after escorts join. Repack only
      // this new group after those orders, using the actual final lanes and the
      // same offscreen entry geometry. Existing actors keep their positions.
      const fresh=new Set(arrivals.map(v=>v.id));
      for(let lane=0;lane<A.BOARD_ROWS;lane++){
        const row=arrivals.filter(v=>v.lane===lane&&!E[v.kind].rear&&!E[v.kind].illusion&&!E[v.kind].loot)
          .sort((a,b)=>Number(!!E[b.kind].frontliner)-Number(!!E[a.kind].frontliner)||a.x-b.x||a.id-b.id);
        let last=-Infinity;
        for(const child of row){
          const origin=A.enemyEntryPosition(child.kind,lane),ahead=this.enemies.filter(v=>!fresh.has(v.id)&&v.hp>0&&!E[v.kind].boss&&!v.controlCat&&v.lane===lane&&(v.screenEntry||v.x>origin.visibleAt-RULES.entryGap));
          child.x=Math.max(origin.x,last+RULES.entryGap,...ahead.map(v=>v.x+RULES.entryGap));
          child.entryVisibleAt=origin.visibleAt;child.screenEntry=true;child.entryUntil=0;child.enter=0;last=child.x;
        }
      }
      return result;
    }
  }
  Object.assign(A,{Game,BOSS_REINFORCEMENTS_RULES:RULES,BOSS_REINFORCEMENT_POOLS:POOLS,BOSS_REINFORCEMENTS_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
