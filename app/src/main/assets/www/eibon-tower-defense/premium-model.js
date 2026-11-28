/* Presentation-only derivations. A ready composition is not an active reaction. */
(function(root){
  'use strict';
  function laneReactions(game,reactions){
    return Array.from({length:5},(_,lane)=>{
      const ready=new Set(game.laneCombos[lane]||[]),remaining=new Map();
      for(const enemy of game.enemies){
        if(enemy.hp<=0)continue;
        for(const reaction of reactions){
          const seconds=(enemy.status?.[reaction.id]||0)-game.time;
          if(seconds>0&&(enemy.reactionLanes?.[reaction.id]??enemy.lane)===lane)
            remaining.set(reaction.id,Math.max(remaining.get(reaction.id)||0,seconds));
        }
      }
      for(const flower of game.flowers||[])if(flower.lane===lane&&flower.until>game.time)
        remaining.set('genesis',Math.max(remaining.get('genesis')||0,flower.until-game.time));
      return {lane,reactions:reactions.filter(r=>ready.has(r.id)||remaining.has(r.id)).map(r=>({id:r.id,ready:ready.has(r.id),remaining:remaining.get(r.id)||0}))};
    });
  }
  root.EibonPremiumModel={laneReactions};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.EibonPremiumModel;
})(typeof window!=='undefined'?window:globalThis);
