/* Armored front lines, readable entrances, and finite special-map encounters. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,BOARD_COLS:C}=A;
  const ARMOR_KINDS=['steelBin','cargoFort','plateGuard'];
  const common={rank:'armored',swallowable:false,frontliner:true,sheet:'armored-vanguard-v1',weakness:['discord','star'],attackInterval:1.6};
  Object.assign(E,{
    steelBin:{...E.bin,...common,name:'钢壳路障',row:0,hp:2400,armor:420,speed:.105,damage:30,reward:65,renderHeight:100,variant:'steelBin',skill:'钢壳先锋 · 厚甲承伤',advice:'高生命与厚甲，先行吸收正面火力。达芙蒂尔与二叠灵可削甲；穿透、范围攻击和背后攻击仍能处理后方小怪。'},
    cargoFort:{...E.bin,...common,name:'重载货柜',row:1,hp:3400,armor:540,speed:.078,damage:36,reward:85,renderHeight:115,variant:'cargoFort',skill:'重载推进 · 超厚生命',advice:'三种装甲中生命最高，移动最慢。它为修补与控制异象争取时间；用破甲持续输出，或用穿透与范围攻击先清后援。'},
    plateGuard:{...E.bin,...common,name:'铆甲护卫',row:2,hp:2700,armor:360,speed:.12,damage:28,reward:75,renderHeight:104,variant:'plateGuard',escortGuard:true,skill:'护送阵线 · 身后掩护',advice:'存活且有护甲时，为同路身后1.5格内地面小怪减伤25%，不叠加。削光护甲、击倒或猫猫反攻都能解除掩护；飞兵、首领与场外敌人不受保护。'}
  });
  for(const kind of ARMOR_KINDS){A.ELITE_COUNTERS[kind]=['daffodil','lingko','requiem','crimson'];A.ELITE_MECHANICS[kind]={skill:E[kind].skill,advice:E[kind].advice};}
  const healthBoost={shutterBin:1.75,bandage:1.3,cursedBlade:1.35,heroBear:1.3,trailerOctopus:1.3,chainAcolyte:1.4,veilDoll:1.4,portalMaker:1.35,burnHealer:1.3};
  for(const [kind,multiplier]of Object.entries(healthBoost))E[kind].hp=Math.round(E[kind].hp*multiplier);
  // Preserve the opening lessons. Add two approach waves before each named boss.
  for(const stage of A.CAMPAIGN){
    if(!stage.boss)continue;
    const last=stage.counts.length-1,prior=stage.counts[Math.max(0,last-1)],gap=stage.gaps[Math.max(0,last-1)]||2.6;
    stage.counts.splice(last,0,prior+3,prior+6);stage.gaps.splice(last,0,gap,Math.max(1.9,gap-.2));
    if(stage.waveEnemies){const pool=stage.waveEnemies[Math.max(0,last-1)]||stage.lesson.enemies;stage.waveEnemies.splice(last,0,pool.slice(),pool.slice());}
    if(stage.waveLanes){const lanes=stage.waveLanes[Math.max(0,last-1)]||stage.lanes;stage.waveLanes.splice(last,0,lanes.slice(),lanes.slice());}
    stage.waves=stage.counts.length;
  }
  // More reinforcements per battle, retaining shared caps and the existing tells.
  Object.assign(A.BOSS_CADENCE,{reinforcementSize:6,commandSize:10,reinforcementInterval:12,minionLimit:30});
  A.SPACE_RULES.night.tip='迷雾遮住前十列的角色、敌人和血条，最右一列仍可观察。双方正常战斗；驱雾灯照明12秒。本阶段结束后自动清雾并切换地图。';
  A.FIELD_ITEMS.battery.tip='点击驱散双方迷雾12秒。入场3个，每14秒补1个；搬运箱必掉，普通敌人也常掉落。双方始终正常战斗。';
  const fogChapter=A.CAMPAIGN.find(s=>s.id==='shift-night');
  if(fogChapter){fogChapter.intro='迷雾遮蔽前十列，最右一列保留视野；同事与敌人照常战斗。驱雾灯可照明12秒，九原与黑羽仍能处理蝶影。击败首领后迷雾退去。';fogChapter.lesson.tip=fogChapter.intro;}

  const ground=d=>!d.boss&&!d.air&&!d.aquatic&&!d.rear&&!d.illusion&&!d.loot&&!d.fieldItem;
  const entering=e=>!!e.screenEntry&&e.x>(e.entryVisibleAt??C+.15);
  function entryPosition(kind,lane){
    const d=E[kind],view=A.ENEMY_ENTRY_VIEW;
    if(!view)return {x:C+2,visibleAt:C+1.92};
    const base=(d.renderHeight||82)*Math.min(1.2,view.cellHeight/91);
    const meta=root.ATLAS_META?.[d.sheet||'enemies'];
    const extent=meta?Math.max(...meta.frames[d.row].map(f=>f.anchorX/meta.baseHeights[d.row])):.7;
    const custom=root.EibonArmoredMotion?.manifest?.variants?.[kind]||(kind==='multiplyC'?root.EibonMultiplyArt?.manifest:null);
    const native=custom||root.EIBON_MOTION_V4?.variants?.['enemy-'+kind+'-base'];
    const silhouettes=[];
    for(const key of ['idle','walk']){
      const clip=native?.clips?.[key];if(!clip)continue;
      if(clip.frameBounds)clip.frameBounds.forEach((b,i)=>silhouettes.push(((clip.frameAnchors?.[i]||clip.anchor)[0]-b[0])/clip.baseHeight));
      else if(clip.bounds&&clip.anchor)silhouettes.push((clip.anchor[0]-clip.bounds[0])/clip.baseHeight);
    }
    const maximum=Math.max(d.entryLeftRatio||.65,extent,...silhouettes),minimum=silhouettes.length?Math.min(...silhouettes):Math.max(d.entryLeftRatio||.65,extent);
    const visibleAt=view.screenX[lane]+base*minimum/view.cellPixels[lane];
    return {x:view.screenX[lane]+(base*maximum+8)/view.cellPixels[lane],visibleAt};
  }
  class Game extends Previous{
    spaceForWave(wave){
      if(wave<1)return null;
      const block=Math.floor((wave-1)/A.ENDLESS_CYCLE_WAVES);
      if(this.endlessEncounter(block).includes('whale'))return 'pond';
      return wave<10?null:['night','offline','error',null][(block-3)%4];
    }
    clearFinishedFog(){
      if(this.spaceRule!=='night')return;
      const ended=['won','lost','cashed'].includes(this.phase);
      const cycleDone=this.endless&&this.wave>0&&this.wave%A.ENDLESS_CYCLE_WAVES===0&&!this.spawns.length&&!this.enemies.some(e=>e.hp>0&&!e.dead&&!e.escaped&&!E[e.kind].loot);
      if(!ended&&!cycleDone)return;
      this.spaceRule=null;this.spaceTransition=null;this.environmentLeaving=null;
      this.syncFieldSpace();this.emit('spaceCleared',{from:'night',to:null});
    }
    kill(e,swallowed=false){super.kill(e,swallowed);this.clearFinishedFog();}
    tick(dt){super.tick(dt);this.clearFinishedFog();}
    cashOut(){const result=super.cashOut();this.clearFinishedFog();return result;}
    armorKind(wave=this.wave,offset=0){return ARMOR_KINDS[(Math.max(0,wave-2)+offset)%ARMOR_KINDS.length];}
    withVanguards(plan,wave=this.wave){
      const boss=plan.some(s=>E[s.kind].boss),eligible=this.chapter?this.stageIndex>=2&&wave>=2&&this.chapter.rhythm!=='缓冲':wave>=2||!!this.labBoss;
      if(!eligible)return plan;
      const count=boss?3:wave>=4?2:1,chosen=new Set(),out=plan.map(s=>({...s}));
      for(let n=0;n<count;n++){
        const candidates=out.map((s,i)=>({s,i})).filter(({s})=>ground(E[s.kind])&&!E[s.kind].frontliner&&!s.armoredPacket&&!chosen.has(s.lane));
        const item=candidates[Math.min(candidates.length-1,Math.floor(n*candidates.length/count))];if(!item)continue;
        const {s,i}=item,kind=this.armorKind(wave,n);chosen.add(s.lane);
        out.splice(i,0,{kind,lane:s.lane,armoredPacket:true});s.escortFollow=true;s.armoredPacket=true;
        // Keep each named mechanism behind the tank; basic troops supply the second follower.
        if(boss)out.splice(i+2,0,{kind:n===1?'healer':n===2?'runner':'bill',lane:s.lane,escortFollow:true,armoredPacket:true});
      }
      return out;
    }
    endlessWavePlan(wave){return this.withVanguards(super.endlessWavePlan(wave),wave);}
    beginWave(){const wave=this.wave;super.beginWave();if(this.wave===wave)return;if(!this.endless)this.spawns=this.withVanguards(this.spawns);}
    arrivalInterval(){
      const gap=super.arrivalInterval();
      if(this.spawns[0]?.escortFollow)return Math.min(1.1,gap);
      return this.bossWave?Math.min(2.8,gap):gap;
    }
    spawn(kind,lane,options={}){
      const e=super.spawn(kind,lane,options);if(!e)return e;
      const d=E[kind];
      if(!d.boss&&!d.rear&&!d.illusion&&!d.loot){
        const origin=entryPosition(kind,e.lane);
        const queued=this.enemies.filter(v=>v!==e&&v.hp>0&&!E[v.kind].boss&&!v.controlCat&&v.lane===e.lane&&(entering(v)||v.x>origin.visibleAt-.85));
        e.x=Math.max(origin.x,...queued.map(v=>v.x+(E[v.kind].frontliner?.85:.45)));e.entryVisibleAt=origin.visibleAt;e.screenEntry=true;e.enter=0;e.entryUntil=0;
      }
      return e;
    }
    summonBossTroops(e,command=false){
      const before=new Set(this.enemies.map(v=>v.id));super.summonBossTroops(e,command);
      const arrived=this.enemies.filter(v=>!before.has(v.id)&&v.summonerId===e.id);
      if(!arrived.length)return;
      // One or two tanks lead this packet; retain the boss's themed troop types.
      const tanks=[];
      for(const lane of [...new Set(arrived.filter(v=>ground(E[v.kind])).map(v=>v.lane))].slice(0,command?2:1)){
        const tank=this.spawn(this.armorKind(this.wave,lane),lane);if(tank){tank.summonerId=e.id;tanks.push(tank);}
      }
      const packets=[...tanks,...arrived],packetIds=new Set(packets.map(v=>v.id)),counts=new Map(),laneBases=new Map();
      for(const v of packets){
        const origin=entryPosition(v.kind,v.lane),old=this.enemies.filter(old=>!packetIds.has(old.id)&&old.hp>0&&!E[old.kind].boss&&!old.controlCat&&old.lane===v.lane&&(entering(old)||old.x>origin.visibleAt-.85));
        laneBases.set(v.lane,Math.max(laneBases.get(v.lane)||0,origin.x,...old.map(old=>old.x+(E[old.kind].frontliner?.85:.55))));
      }
      for(const v of packets){
        if(E[v.kind].rear||E[v.kind].illusion||E[v.kind].loot)continue;
        const origin=entryPosition(v.kind,v.lane),index=counts.get(v.lane)||0;v.x=laneBases.get(v.lane)+index*.85;v.entryVisibleAt=origin.visibleAt;v.screenEntry=true;v.entryUntil=0;v.enter=0;counts.set(v.lane,index+1);
      }
      if(command&&tanks.length)this.commandBossTroops(e);
      this.reinforcementReadyAt=this.time+7;e.minionClock=A.BOSS_CADENCE.reinforcementInterval;
    }
    escortProtector(e){
      if(!e||e.hp<=0||e.controlCat||!ground(E[e.kind])||E[e.kind].frontliner||entering(e))return null;
      return this.enemies.find(v=>v!==e&&v.hp>0&&!v.dead&&!v.escaped&&!v.controlCat&&E[v.kind].escortGuard&&v.armor>0&&v.lane===e.lane&&!entering(v)&&e.x>v.x&&e.x-v.x<=1.5)||null;
    }
    damageEnemy(e,amount,options={}){
      if(entering(e)&&!options.allowEntry)return;
      if(this.escortProtector(e))amount*=.75;
      return super.damageEnemy(e,amount,options);
    }
    targetable(e,u){return !entering(e)&&super.targetable(e,u);}
    updateEnemies(dt){
      const fronts=this.enemies.filter(e=>e.hp>0&&!e.controlCat&&E[e.kind].frontliner),speeds=new Map(),followers=[];
      for(const e of this.enemies){
        if(e.hp<=0)continue;
        if(e.screenEntry){
          // Scripted teleport/summon landings inside the board are intentional.
          if(!entering(e)){delete e.screenEntry;e.entryUntil=0;}
          else{
            e.entryUntil=this.time+.00001;e.attack=Math.max(e.attack,.3);
            const order=this.troopOrder(e),d=E[e.kind],slow=e.status.slow>this.time?.65:1;
            let marchSpeed=e.speed*slow*(order?(d.air&&order.airSpeed||order.speed||1):1);
            const tank=!d.frontliner&&ground(d)&&!e.controlCat?fronts.filter(v=>v.lane===e.lane&&v.x<e.x&&e.x-v.x<.95).sort((a,b)=>b.x-a.x)[0]:null;
            if(tank)marchSpeed=Math.min(marchSpeed,tank.speed*(tank.status.slow>this.time?.65:1));
            if(!this.isLaneFrozen(e.lane)&&!(e.stunUntil>this.time)){
              if(e.controlCat&&e.reverseUntil>this.time)e.x+=dt*Math.max(.16,e.speed)*1.3;
              else {e.x-=dt*marchSpeed;if(tank)e.x=Math.max(e.x,tank.x+.72);}
            }
            // Keep this step in the normal-update entry guard; next step uses normal movement.
            if(!entering(e))delete e.screenEntry;
            continue;
          }
        }
        if(!ground(E[e.kind])||E[e.kind].frontliner||e.controlCat||e.vaulting||e.mobRushRemaining>0)continue;
        const tank=fronts.filter(v=>v.lane===e.lane&&e.x>v.x&&e.x-v.x<1.7).sort((a,b)=>b.x-a.x)[0];
        if(tank&&e.x-tank.x<.85){speeds.set(e,e.speed);e.speed=Math.min(e.speed,tank.speed);followers.push({e,tank,before:e.x});}
      }
      try{super.updateEnemies(dt);}finally{for(const [e,speed]of speeds)e.speed=speed;}
      for(const {e,tank,before}of followers){
        // Do not undo a deliberate blink, vault, portal transit or knockback.
        if(e.hp>0&&tank.hp>0&&!e.controlCat&&!tank.controlCat&&!e.vaulting&&!e.portalTransit&&Math.abs(before-e.x)<.2&&e.x>tank.x-.05)e.x=Math.max(e.x,tank.x+.72);
      }
    }
  }
  Object.assign(A,{Game,ARMOR_KINDS,ARMOR_HEALTH_BOOST:healthBoost,enemyEntryPosition:entryPosition});
})(typeof window!=='undefined'?window:globalThis);
