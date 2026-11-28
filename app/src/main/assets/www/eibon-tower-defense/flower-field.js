/* Serenetti buds bloom once, clear their cells and regrow elsewhere on a released cast. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U,BOARD_ROWS:R,BOARD_COLS:C}=A;
 const RULES={minFlowers:2,maxFlowers:4,growth:1.2,awake:.65,attack:1.15,sporeDelay:.58,sporeFlight:.72,sporeTail:.8,sporeDamage:14,sporeSleep:.75,burn:1,wither:1};
 const ERROR='巨花占据了这个格子，可用真红的火焰烧毁';
 const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
 E.serenetti.skill='前排催眠 · 惑音反攻 · 花园孢潮 · 终幕安眠';
 E.serenetti.advice='开局2–4朵花苞持续占格，不会自行绽放。只有Boss释放技能才触发绽放喷孢，消失后立即在不同格子长出下一批，等待下一次技能。新花压倒原格角色，场上最多4朵；薄荷的风经过真红化为龙焰，可提前烧毁花苞。';
 if(A.ENVIRONMENTS.serenetti)A.ENVIRONMENTS.serenetti.rule='花苞持续占格，只有Boss释放技能才绽放消失；随后立即换格长出下一批，避开上一批位置，场上最多4朵。真红龙焰可提前烧毁。';
 class Game extends Previous{
  constructor(options={}){
   super(options);this.gardenFlowers=[];this.gardenSporeBursts=[];this.gardenSerial=0;this.gardenCastSerial=0;
   this.gardenRandom=A.makeRng(((options.seed??617)^0x39d4b71a)>>>0);
   // Spread neighboring seeds before choosing the small two-to-four count.
   for(let i=0;i<4;i++)this.gardenRandom();
   this.gardenSceneKey=null;this.gardenSceneActive=false;this.syncGardenScene();
  }
  gardenOwner(){return this.enemies.find(e=>e.kind==='serenetti'&&alive(e))||null;}
  gardenStage(){
   const planned=this.stageBosses?.()||[];
   if(planned.includes('serenetti')){
    let block=this.endless?Math.floor(Math.max(0,this.wave-1)/A.ENDLESS_CYCLE_WAVES):0;
    if(this.endless&&this.wave>0&&this.wave%A.ENDLESS_CYCLE_WAVES===0&&!this.bossWave&&!this.enemies.some(e=>alive(e)&&E[e.kind]?.boss))block++;
    return this.mode+':'+this.stageIndex+':'+block+':'+planned.join(',');
   }
   if(planned.length)return null;
   const owner=this.gardenOwner();
   if(owner&&this.environment==='serenetti')return 'encounter:'+owner.id;
   if(this.environment==='serenetti'&&this.gardenSceneKey?.startsWith('encounter:'))return this.gardenSceneKey;
   return null;
  }
  syncGardenScene(){
   if(!this.gardenFlowers)return;
   const key=this.gardenStage();
   if(key===this.gardenSceneKey)return;
   this.gardenSceneKey=key;this.gardenSceneActive=!!key;this.gardenLastCells=[];this.gardenCycle=null;
   this.gardenSporeBursts=[];
   for(const e of this.enemies)e.gardenPending=null;
   for(const f of this.gardenFlowers)this.witherGardenFlower(f);
   if(key)this.seedGarden(this.gardenOwner());
  }
  beginWave(){super.beginWave();this.syncGardenScene();}
  spawn(kind,lane,options={}){const e=super.spawn(kind,lane,options);if(e&&kind==='serenetti'&&this.gardenFlowers)this.syncGardenScene();return e;}
  gardenFlowerAt(lane,col){return this.gardenFlowers?.find(f=>f.lane===lane&&f.col===col&&f.until>this.time)||null;}
  gardenCellBlocked(lane,col){return !!this.gardenFlowerAt(lane,col);}
  canPlace(kind,lane,col){return this.gardenCellBlocked(lane,col)?ERROR:super.canPlace(kind,lane,col);}
  canRelocateTo(u,lane,col){return !this.gardenCellBlocked(lane,col)&&super.canRelocateTo(u,lane,col);}
  moveEncounterUnit(u,col){return this.gardenCellBlocked(u.lane,col)?false:super.moveEncounterUnit(u,col);}
  musicCellValid(u,cell){return !this.gardenCellBlocked(cell.lane,cell.col)&&super.musicCellValid(u,cell);}
  gardenCandidates(){
   const cells=[];
   // Keep two rear cells available for the native Mint -> Crimson flame counter.
   for(let lane=0;lane<R;lane++)for(let col=2;col<C-1;col++){
    if(this.isWater(lane,col)||this.gardenCellBlocked(lane,col)||(this.gardenLastCells||[]).some(c=>c.lane===lane&&c.col===col))continue;
    cells.push({lane,col});
   }return cells;
  }
  crushGardenCell(f){
   const occupants=[...new Set([...this.units,this.heldUnit].filter(u=>u&&u.hp>0&&u.lane===f.lane&&u.col===f.col))];
   for(const u of occupants){
    if(u===this.heldUnit)this.heldUnit=null;
    this.gardenCrushing=true;try{super.eliminateUnit(u,'garden');}finally{this.gardenCrushing=false;}
   }
   const platform=this.platformAt(f.lane,f.col);if(platform)platform.hp=0;
   this.units=this.units.filter(u=>u.hp>0);this.platforms=this.platforms.filter(p=>p.hp>0);
   if(occupants.length){this.refreshCombos();this.updateAutoRelays?.();}
   return occupants.length;
  }
  feedback(text,...args){return super.feedback(this.gardenCrushing&&text==='处决'?'巨花压倒':text,...args);}
  seedGarden(e=this.gardenOwner(),regrow=false){
   if(!this.gardenFlowers)return [];
   if(!this.gardenSceneKey){if(!alive(e)||e.kind!=='serenetti')return [];this.gardenSceneKey='encounter:'+e.id;this.gardenSceneActive=true;}
   const existing=this.gardenFlowers.filter(f=>f.until>this.time);
   if(!regrow&&(existing.length||this.gardenSeededKey===this.gardenSceneKey))return existing;
   if(regrow&&(!alive(e)||e.kind!=='serenetti'))return [];
   this.gardenSeededKey=this.gardenSceneKey;
   const count=Math.min(RULES.maxFlowers-existing.length,RULES.minFlowers+Math.floor(this.gardenRandom()*(RULES.maxFlowers-RULES.minFlowers+1))),flowers=[];
   for(let i=0;i<count;i++){
    let choices=this.gardenCandidates(),fresh=choices.filter(c=>!flowers.some(f=>f.lane===c.lane));if(fresh.length)choices=fresh;
    if(!choices.length)break;
    const cell=choices[Math.floor(this.gardenRandom()*choices.length)],started=this.time;
    const f={id:++this.gardenSerial,sceneKey:this.gardenSceneKey,bossId:e?.id??null,...cell,started,growAt:started,bloomAt:started+RULES.growth,openAt:Infinity,witherAt:Infinity,until:Infinity,stage:'growing',dormant:true,aborted:false};
    this.gardenFlowers.push(f);flowers.push(f);this.crushGardenCell(f);
   }
   if(flowers.length){this.gardenLastCells=flowers.map(f=>({lane:f.lane,col:f.col}));this.emit('gardenSprouts',{cells:this.gardenLastCells,seconds:0});}return flowers;
  }
  witherGardenFlower(f){
   if(!f||Number.isFinite(f.witherAt))return;
   f.witherFromStage=f.stage;f.witherAt=this.time;f.until=this.time+RULES.wither;f.stage='withering';f.sporeTarget=null;f.sporeWarningUntil=0;
  }
  burnGardenFlower(f,p){
   if(!f||Number.isFinite(f.witherAt)||f.until<=this.time)return false;
   f.burnAt=this.time;f.witherAt=this.time;f.until=this.time+RULES.burn;f.stage='burning';f.sporeTarget=null;f.sporeWarningUntil=0;f.attackUntil=this.time;
   this.gardenSporeBursts=this.gardenSporeBursts.filter(b=>b.sourceFlowerId!==f.id||b.elapsed>=b.delay);
   this.emit('gardenBurned',{flowerId:f.id,sourceId:p?.sourceId,lane:f.lane,col:f.col});return true;
  }
  updateProjectiles(dt){
   const flames=this.projectiles.filter(p=>p.kind==='dragonflame'&&p.sourceKind==='crimson'&&p.ttl>0).map(p=>({p,x:p.x}));
   super.updateProjectiles(dt);
   for(const {p,x}of flames){
    if(p.x<=x)continue;
    const lo=x-(p.radius||.35),hi=Math.min(p.x+(p.radius||.35),p.endX??Infinity);
    for(const f of this.gardenFlowers||[]){
     if(f.lane!==p.lane||f.col+.5<lo||f.col+.5>hi||(p.gardenHitIds||[]).includes(f.id))continue;
     if(this.burnGardenFlower(f,p))(p.gardenHitIds??=[]).push(f.id);
    }
   }
  }
  gardenCanAct(f,e=this.gardenOwner()){
   return alive(e)&&e.entryUntil<=this.time&&!f.dormant&&f.bloomAt<=this.time&&!(f.awakeUntil>this.time)&&!Number.isFinite(f.witherAt)&&!this.isLaneFrozen(f.lane)&&!(e.stunUntil>this.time)&&!this.isLaneFrozen(e.travelLane??e.lane);
  }
  gardenSporeTarget(f){
   const candidates=this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground);
   const near=candidates.sort((a,b)=>(Math.abs(a.lane-f.lane)*2+Math.abs(a.x-f.col-.5))-(Math.abs(b.lane-f.lane)*2+Math.abs(b.x-f.col-.5))||a.id-b.id)[0];
   return near?{lane:near.lane,x:near.x}:null;
  }
  chargeBoss(e){
   const prior=e.skillIndex;super.chargeBoss(e);
   if(e.kind==='serenetti'&&e.skillIndex!==prior&&e.windup>0)e.gardenPending={serial:++this.gardenCastSerial};
  }
  releaseBoss(e){
   const pending=e.gardenPending;e.gardenPending=null;super.releaseBoss(e);
   if(e.kind!=='serenetti'||!pending||!alive(e)||e.gardenLastReleased===pending.serial)return;
   e.gardenLastReleased=pending.serial;
   if(this.gardenCycle)return;
   const flowers=this.gardenFlowers.filter(f=>f.sceneKey===this.gardenSceneKey&&f.dormant&&!Number.isFinite(f.witherAt));
   if(!flowers.length){this.seedGarden(e,true);return;}
   for(const f of flowers){f.bossId=e.id;f.openAt=Math.max(this.time,f.bloomAt);}
   this.gardenCycle={ownerId:e.id,sceneKey:this.gardenSceneKey,flowerIds:flowers.map(f=>f.id)};
  }
  breakBoss(e){
   const result=super.breakBoss(e);
   if(e.kind==='serenetti'&&!e.windup)e.gardenPending=null;
   return result;
  }
  bloomGardenFlower(f,e){
   if(f.bloomed||Number.isFinite(f.witherAt))return;
   f.bloomed=true;f.attackAt=this.time;f.attackUntil=this.time+RULES.attack;
   const target=this.gardenCanAct(f,e)?this.gardenSporeTarget(f):null;
   if(target){
    f.sporeTarget=target;f.sporeWarningAt=this.time;f.sporeWarningUntil=this.time+RULES.sporeDelay;
    this.gardenSporeBursts.push({id:++this.gardenSerial,sourceFlowerId:f.id,ownerId:e.id,bornAt:this.time,lane:f.lane,x:f.col+.5,targetLane:target.lane,targetX:target.x,elapsed:0,delay:RULES.sporeDelay,flight:RULES.sporeFlight,impactAt:RULES.sporeDelay+RULES.sporeFlight,total:RULES.sporeDelay+RULES.sporeFlight+RULES.sporeTail,resolved:false});
   }
  }
  updateGarden(dt){
   this.syncGardenScene();const owner=this.gardenOwner();
   for(const f of this.gardenFlowers){
    if(f.until<=this.time-dt)continue;
    const frozen=this.isLaneFrozen(f.lane)||alive(owner)&&(owner.stunUntil>this.time||this.isLaneFrozen(owner.travelLane??owner.lane));
    if(frozen){for(const key of ['started','growAt','bloomAt','openAt','awakeAt','awakeUntil','attackAt','attackUntil','witherAt','until','burnAt','sporeWarningAt','sporeWarningUntil'])if(Number.isFinite(f[key]))f[key]+=dt;continue;}
    if(f.until<=this.time)continue;
    if(this.isWater(f.lane,f.col))this.witherGardenFlower(f);
    if(Number.isFinite(f.witherAt)){f.stage=Number.isFinite(f.burnAt)?'burning':'withering';continue;}
    if(f.dormant&&f.openAt<=this.time){f.bossId=owner?.id??null;f.dormant=false;f.awakeAt=this.time;f.awakeUntil=this.time+RULES.awake;}
    if(!f.dormant&&f.awakeUntil<=this.time&&!f.bloomed)this.bloomGardenFlower(f,owner);
    if(f.bloomed&&f.attackUntil<=this.time){this.witherGardenFlower(f);continue;}
    f.stage=this.time<f.bloomAt?'growing':f.dormant?'dormant':f.awakeUntil>this.time?'awakening':f.attackUntil>this.time?'attacking':'bloom';
   }
   this.gardenFlowers=this.gardenFlowers.filter(f=>f.until>this.time);
   const cycle=this.gardenCycle;
   if(cycle&&!cycle.flowerIds.some(id=>this.gardenFlowers.some(f=>f.id===id))){
    this.gardenCycle=null;
    const e=this.enemies.find(e=>e.id===cycle.ownerId);
    if(alive(e)&&cycle.sceneKey===this.gardenSceneKey)this.seedGarden(e,true);
   }
   for(const burst of this.gardenSporeBursts){
    const e=this.enemies.find(e=>e.id===burst.ownerId),flower=this.gardenFlowers.find(f=>f.id===burst.sourceFlowerId);
    if(!alive(e)){burst.total=0;continue;}
    if(this.isLaneFrozen(burst.lane)||this.isLaneFrozen(burst.targetLane)||this.isLaneFrozen(e.travelLane??e.lane)||e.stunUntil>this.time)continue;
    if(burst.elapsed<burst.delay&&(!flower||Number.isFinite(flower.witherAt))){burst.total=0;continue;}
    burst.elapsed+=Math.min(dt,Math.max(0,this.time-(burst.bornAt??this.time-dt)));
    if(!burst.resolved&&burst.elapsed>=burst.impactAt){
     burst.resolved=true;
     for(const u of this.units)if(u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground&&u.lane===burst.targetLane&&Math.abs(u.x-burst.targetX)<=.65){
      this.damageBossSkill(u,RULES.sporeDamage*(e.damageScale||1),e);if(u.hp>0)this.applyStatus(u,'sleep',RULES.sporeSleep);
     }
     this.emit('gardenSporeImpact',{flowerId:burst.sourceFlowerId,lane:burst.targetLane,x:burst.targetX});
    }
   }
   this.gardenSporeBursts=this.gardenSporeBursts.filter(b=>b.elapsed<b.total);
  }
  kill(e,...args){
   super.kill(e,...args);
   if(e?.kind==='serenetti'&&!alive(e)){e.gardenPending=null;if(this.gardenCycle?.ownerId===e.id)this.gardenCycle=null;this.gardenSporeBursts=this.gardenSporeBursts.filter(b=>b.ownerId!==e.id);if(!this.gardenOwner())for(const f of this.gardenFlowers||[])this.witherGardenFlower(f);}
  }
  tick(dt){if(this.phase==='running')this.syncGardenScene();const before=this.time;super.tick(dt);const elapsed=this.time-before;if(elapsed>0)this.updateGarden(elapsed);}
 }
 A.Game=Game;A.GARDEN_RULES=RULES;A.GARDEN_ERROR=ERROR;A.GARDEN_VERSION=4;
})(typeof window!=='undefined'?window:globalThis);
