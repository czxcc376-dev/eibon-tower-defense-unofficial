/* Painter ordering follows ground contact, including continuous lane changes. */
(function(root){
  'use strict';
  function enemyLane(e,time){
    if(Number.isFinite(e.travelLane))return e.travelLane;
    const s=e.troopShift;if(!s)return e.lane;
    const t=Math.max(0,Math.min(1,(time-s.started)/Math.max(.001,s.duration)));
    return s.from+(s.to-s.from)*t;
  }
  function order(game,{projection,cellHeight,enemyLaneFor=enemyLane,enemyXFor=e=>e.x,unitGroundY,rows=5}){
    const A=root.EibonTD,foot=lane=>projection.point(0,lane+.78).y;
    const entities=[];
    for(const u of game.units){
      if(u.hp<=0||game.heldUnit===u)continue;
      entities.push({type:'unit',v:u,depth:unitGroundY?unitGroundY(u):foot(u.lane),x:u.x,ground:!!A.UNITS[u.kind]?.ground});
    }
    for(const e of game.enemies){
      if(e.hp<=0||e.dead||e.escaped)continue;
      const lane=enemyLaneFor(e,game.time),d=A.ENEMIES[e.kind];
      entities.push({type:'enemy',v:e,depth:foot(lane)+(d.boss?cellHeight*.3:0),x:enemyXFor(e),ground:false});
    }
    entities.sort((a,b)=>a.depth-b.depth||a.x-b.x||Number(b.ground)-Number(a.ground)||a.v.id-b.v.id);
    for(const entity of entities){let lane=0;while(lane<rows-1&&entity.depth>=foot(lane+1)-.001)lane++;
      // A raised or floating foot can sit above its lane's ground baseline.
      // Keep that actor after its own pool/support pass, never in the back lane.
      if(entity.type==='unit')lane=Math.max(lane,Math.max(0,Math.min(rows-1,Math.floor(entity.v.lane))));
      entity.layer=lane;
    }
    return entities;
  }
  root.EibonBattleDepth={order,enemyLane};
})(typeof window!=='undefined'?window:globalThis);
