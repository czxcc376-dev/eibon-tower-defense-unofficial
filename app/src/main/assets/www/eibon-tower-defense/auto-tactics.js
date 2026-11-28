/* Automatic fire routing and Exe frame spending. Positions and attack clocks stay physical. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,UNITS:U,ENEMIES:E}=A;
  if(A.AUTO_TACTICS_VERSION)return;
  const rank=u=>A.effectiveRank?A.effectiveRank(u):u.rank||1;
  const RULES={maxSources:3,laneReach:[0,1,1,2],repairLaneReach:1,repairColumnReach:2,repairCooldown:18,repairProtection:8};
  U.elyms.role='界面 · 自动跨路支援';
  U.elyms.description='本路出现敌人时，自动将相邻空路中最多三名远程队友的攻击转入本路。队友保留原位、原射程、伤害与攻击节奏；来源路出现任何敌人就立即恢复本路攻击，每名队友只能接入一个窗口。一叠与二叠作用于相邻路，三叠扩至两路距离。不会连接其他曳尔沐，也不再暂存角色。';
  U.exe.description='有效普攻积累帧数，满6帧时优先自动修复附近已生效的错误格；没有可修复格时自动追加残像。每4次有效命中提高评分，最多增加15%攻速。一叠与二叠修复一格，三叠最多修复三格且残像追加第二目标。错误格修复共用18秒间隔。附近传送门仍自动持续修复6秒，修门期间暂停攻击，不消耗帧数。';
  U.elyms.upgrades=A.UPGRADE_RULES.elyms=['邻路空闲远程自动支援 · 最多3人','效果与一叠相同 · 再叠一次解锁三叠','支援扩至两路距离 · 仍最多3人'];
  U.exe.upgrades=A.UPGRADE_RULES.exe=['6帧自动修复附近1格或释放残像','效果与一叠相同 · 再叠一次解锁三叠','自动修复最多3格 · 残像第二目标'];
  if(A.SPACE_RULES?.error)A.SPACE_RULES.error.tip='错误格短暂限制部署与升级，最多六格。Exe满6帧自动修复附近错误格；也可用修复片、换格或等待。';
  if(A.SPACE_RULES?.offline)A.SPACE_RULES.offline.tip='每20秒断讯6秒。跨路治疗与连携受阻；曳尔沐自动维持支援中的专线。';
  const lessons={elyms:{title:'空路火力自动支援',tip:'把曳尔沐放在受压路线，邻路的空闲远程会自动支援，最多三人。来源路一旦来敌就立即回防；三叠可接入相隔两路的火力。'},exe:{title:'帧数自动修复',tip:'Exe每次有效普攻积累一帧；满6帧优先修复附近错误格，没有错误格时自动释放残像。靠近传送门会自动修门6秒，期间停止攻击。'}};
  if(A.RECRUIT_LESSONS)for(const [kind,lesson]of Object.entries(lessons))Object.assign(A.RECRUIT_LESSONS[kind]??={},lesson);
  class Game extends Previous{
    constructor(options={}){super(options);this.autoRelays=[];this.autoTactics=true;}
    laneHasHostile(lane){return this.enemies.some(e=>e.hp>0&&!e.dead&&!e.escaped&&!e.controlCat&&!E[e.kind]?.fieldItem&&!E[e.kind]?.loot&&this.inLane(e,lane));}
    relayCandidates(u,lane){
      const view={...u,lane},d=U[u.kind],back=u.kind==='blackFeather'?d.range:u.kind==='requiem'?2.5:.35;
      const targets=this.enemies.filter(e=>this.targetable(e,u)&&this.inLane(e,lane)&&e.x>=u.x-back&&super.attackDistance(e,view)<=d.range);
      targets.sort((a,b)=>u.kind==='nanally'?Number(!!E[b.kind].air)-Number(!!E[a.kind].air)||a.x-b.x:u.kind==='blackFeather'?Number(!!E[b.kind].rear)-Number(!!E[a.kind].rear)||Math.abs(a.x-u.x)-Math.abs(b.x-u.x):u.kind==='chaos'?Number((b.energyShield||0)+(rank(u)>1?b.orderShield||0:0)>0)-Number((a.energyShield||0)+(rank(u)>1?a.orderShield||0:0)>0)||a.x-b.x:u.kind==='jiuyuan'?Number(!!E[b.kind].illusion)-Number(!!E[a.kind].illusion)||a.x-b.x:u.kind==='requiem'?Math.abs(a.x-u.x)-Math.abs(b.x-u.x):a.x-b.x);
      return targets;
    }
    canAutoRelay(owner,source){
      return !!owner&&!!source&&owner.hp>0&&source.hp>0&&owner.kind==='elyms'&&source.kind!=='elyms'&&U[source.kind].damageClass==='ranged'&&U[source.kind].damage>0&&this.skillReady(owner)&&this.skillReady(source)&&!this.isLaneFrozen(owner.lane)&&!this.isLaneFrozen(source.lane)&&owner!==this.heldUnit&&source!==this.heldUnit&&Math.abs(source.lane-owner.lane)>0&&Math.abs(source.lane-owner.lane)<=RULES.laneReach[rank(owner)]&&!this.laneHasHostile(source.lane)&&this.laneHasHostile(owner.lane)&&this.relayCandidates(source,owner.lane).length>0;
    }
    autoRelayFor(source){
      if(!source)return null;const link=this.autoRelays?.find(r=>r.sourceId===source.id);if(!link)return null;
      const owner=this.units.find(u=>u.id===link.ownerId);
      return source.lane===link.sourceLane&&owner?.lane===link.destLane&&this.canAutoRelay(owner,source)?link:null;
    }
    updateAutoRelays(){
      const previous=this.autoRelays||[],next=[],taken=new Set(),counts=new Map();
      // Keep valid ownership stable when two windows could use the same shooter.
      for(const link of previous){const owner=this.units.find(u=>u.id===link.ownerId),source=this.units.find(u=>u.id===link.sourceId);if(!source||taken.has(source.id)||(counts.get(owner?.id)||0)>=RULES.maxSources||!this.canAutoRelay(owner,source))continue;
        const same=source.lane===link.sourceLane&&owner.lane===link.destLane;
        next.push({...link,sourceLane:source.lane,destLane:owner.lane,sourceX:source.x,exitX:source.x,startedAt:same?link.startedAt:this.time});taken.add(source.id);counts.set(owner.id,(counts.get(owner.id)||0)+1);
      }
      for(const owner of this.units.filter(u=>u.kind==='elyms'&&u.hp>0&&this.skillReady(u)).sort((a,b)=>a.id-b.id)){
        const choices=this.units.filter(u=>!taken.has(u.id)&&this.canAutoRelay(owner,u)).sort((a,b)=>Math.abs(a.lane-owner.lane)-Math.abs(b.lane-owner.lane)||a.id-b.id);
        for(const source of choices.slice(0,RULES.maxSources-(counts.get(owner.id)||0))){next.push({ownerId:owner.id,sourceId:source.id,sourceLane:source.lane,destLane:owner.lane,sourceX:source.x,exitX:source.x,startedAt:this.time,lastShotAt:-100,pulseUntil:0});taken.add(source.id);counts.set(owner.id,(counts.get(owner.id)||0)+1);this.tacticalStats.relayCasts++;this.lessonEvidence.relay=true;}
      }
      this.autoRelays=next;
    }
    aimLane(u){return this.autoRelayFor(u)?.destLane??u.lane;}
    attackDistance(e,u){const link=this.autoRelayFor(u);return super.attackDistance(e,link?{...u,lane:link.destLane}:u);}
    tacticalTargets(u,normal){const link=this.autoRelayFor(u);return link?this.relayCandidates(u,link.destLane):super.tacticalTargets(u,normal);}
    shotOptions(u,extra={}){return this.rankOptions(u,{sourceLane:u.lane,rankMultiplier:this.damageMultiplier(u),...extra});}
    hasConnection(a,b){return a===b||!this.isDisconnected()||this.autoRelays?.some(r=>(r.sourceLane===a&&r.destLane===b||r.sourceLane===b&&r.destLane===a)&&this.autoRelayFor(this.units.find(u=>u.id===r.sourceId)))||false;}
    relayEffectData(link){return {relayOwnerId:link.ownerId,relaySourceLane:link.sourceLane,relaySourceX:link.sourceX,relayExitX:link.exitX,relayDestLane:link.destLane,relayStartedAt:link.startedAt};}
    attackUnits(dt){
      this.updateAutoRelays();const projectiles=new Set(this.projectiles),effects=new Set(this.effects),links=this.autoRelays.slice(),shots=new Map(this.units.map(u=>[u.id,u.attackCount||0]));
      super.attackUnits(dt);
      for(const link of links){const source=this.units.find(u=>u.id===link.sourceId);if(!source||(source.attackCount||0)===(shots.get(source.id)||0))continue;
        link.lastShotAt=this.time;link.pulseUntil=this.time+.55;
        for(const p of this.projectiles)if(!projectiles.has(p)&&p.sourceId===source.id){Object.assign(p,this.relayEffectData(link));p.lane=link.destLane;p.sourceLane=source.lane;p.screenRedirect=true;}
        for(const f of this.effects)if(!effects.has(f)&&f.sourceId===source.id){Object.assign(f,this.relayEffectData(link));if(f.lane===source.lane)f.lane=link.destLane;f.sourceLane=link.destLane;f.sourceX=link.exitX;}
        this.effects.push({...this.effectSource(source),...this.relayEffectData(link),kind:'autoRelayShot',lane:link.destLane,x:link.exitX,sourceX:link.sourceX,sourceLane:link.sourceLane,ttl:.55,total:.55});
      }
    }
    nearbyExeErrors(u){return this.errorCells.filter(c=>c.at<=this.time&&c.until>this.time&&Math.abs(c.lane-u.lane)<=RULES.repairLaneReach&&Math.abs(c.col-u.col)<=RULES.repairColumnReach&&this.hasConnection(u.lane,c.lane)).sort((a,b)=>Math.abs(a.lane-u.lane)+Math.abs(a.col-u.col)-Math.abs(b.lane-u.lane)-Math.abs(b.col-u.col)||a.lane-b.lane||a.col-b.col);}
    autoRepairError(u){
      if(this.phase!=='running'||u.hp<=0||!this.skillReady(u)||u.portalRepairId||(u.frames||0)<6||this.exeRepairReadyAt>this.time)return false;
      const nearby=this.nearbyExeErrors(u),target=nearby[0];if(!target)return false;
      const selected=nearby.filter(c=>Math.abs(c.lane-target.lane)+Math.abs(c.col-target.col)<=1).slice(0,rank(u));
      for(const c of selected){c.until=0;this.errorSafe.set(c.lane+':'+c.col,this.time+RULES.repairProtection);this.effects.push({...this.effectSource(u),kind:'exeAutoRepair',lane:c.lane,x:c.col+.5,sourceLane:u.lane,sourceX:u.x,ttl:.7,total:.7});}
      u.frames=0;u.holdFrames=false;u.skillPoseUntil=this.time+.7;this.exeRepairReadyAt=this.time+RULES.repairCooldown;this.tacticalStats.repairs+=selected.length;this.lessonEvidence.repair=true;this.feedback('Exe · 自动修复 '+selected.length+' 格',target.lane,target.col+.5,U.exe.color);return true;
    }
    resolveExeFrames(u,targets,opts){
      if((u.frames||0)<6||!this.skillReady(u)||u.portalRepairId)return false;
      u.holdFrames=false;if(this.autoRepairError(u))return true;
      const alive=targets.filter(e=>e.hp>0&&this.targetable(e,u)),victim=alive[0];if(!victim)return false;
      u.frames=0;this.damageEnemy(victim,60,{...opts,echo:true});if(rank(u)===3&&alive[1])this.damageEnemy(alive[1],36,{...opts,echo:true});
      u.skillPoseUntil=this.time+.45;this.effects.push({...this.effectSource(u),kind:'tacticalBolt',lane:victim.lane,x:victim.x,sourceLane:this.aimLane(u),sourceX:u.x,color:U.exe.color,ttl:.45,total:.45,echo:true});this.feedback('残像',victim.lane,victim.x,U.exe.color);return true;
    }
    tacticalAttack(u,dt){
      if(u.kind==='exe'){
        u.holdFrames=false;
        if((u.frames||0)>=6&&this.skillReady(u)&&!u.portalRepairId){const lane=this.aimLane(u),targets=this.relayCandidates(u,lane);this.resolveExeFrames(u,targets,this.shotOptions(u));}
      }
      return super.tacticalAttack(u,dt);
    }
    requestScreen(){return {ok:false,error:'曳尔沐已改为自动跨路支援'};}
    setHoldFrames(id){const u=this.units.find(u=>u.id===id&&u.kind==='exe');if(u)u.holdFrames=false;return false;}
    repairError(){return {ok:false,error:'Exe满6帧会自动修复附近错误格'};}
    tick(dt){if(this.phase==='running')this.updateAutoRelays();super.tick(dt);if(this.phase==='running')this.updateAutoRelays();}
  }
  Object.assign(A,{Game,AUTO_TACTICS_VERSION:1,AUTO_TACTICS_RULES:RULES,TACTICAL_RELAY_KINDS:A.ORDER.filter(k=>U[k].damageClass==='ranged'&&k!=='elyms')});
})(typeof window!=='undefined'?window:globalThis);
