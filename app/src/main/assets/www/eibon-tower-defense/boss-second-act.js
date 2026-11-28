/* Fan-game second acts. Existing tower-defense skill names and warning geometry remain authoritative. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U,BOARD_COLS:C,BOARD_ROWS:R}=A;
  const transition=1.6,rate=1.22;
  const CONFIG={
    rider:{phase2Name:'鬼火疾驰',shapeMotif:'分叉焰轮与外展车甲',skillDifference:'鬼火落点前后排交替，双翼鬼火保留中路空窗',range:1.18,target:'all'},
    blackBook:{phase2Name:'禁页解缚',shapeMotif:'展开书页冠与双链',skillDifference:'局部锁链轮换前后排，双线光束保留安全路',range:1.18,target:'all'},
    bird:{phase2Name:'血羽展翼',shapeMotif:'外展长翎与翼骨',skillDifference:'俯冲落点前后排交替，完整预警和返航不缩短',range:1.18,target:'all'},
    butterfly:{phase2Name:'棱光蜕变',shapeMotif:'展开的双层蝶翼',skillDifference:'蝶粉扇区扩大，真假身与识破规则保持',range:1.18,target:'all'},
    serenetti:{phase2Name:'荆冠终幕',shapeMotif:'花冠与垂落藤饰',skillDifference:'花园爆发轮换前后排，催眠目标规则保持',range:1.18,target:'garden'},
    musicKing:{phase2Name:'失真安可',shapeMotif:'外展音箱与环形唱盘',skillDifference:'重低音扩大并轮换前后排，错拍格间保留空隙',range:1.18,target:'all'},
    morpheus:{phase2Name:'噩梦苏醒',shapeMotif:'梦冠与展开背饰',skillDifference:'梦境横扫轮换前后排，处决仍为四秒固定落点',range:1.18,target:'all'},
    whale:{phase2Name:'深潮解缚',shapeMotif:'展开背鳍与双层潮冠',skillDifference:'完成开场后尾扫略宽，六格水域与返航路线保持',range:1.15,target:'none'},
    arachne:{phase2Name:'赤幕万丝',shapeMotif:'外展丝肢与舞台背架',skillDifference:'圆舞轮换前后排，赤幕合围保留中心安全格',range:1.18,target:'all'},
    mammon:{phase2Name:'鎏金贪欲',shapeMotif:'金冠与钱匣侧甲',skillDifference:'黄金爪刃轮换前后排，钱袋返还规则保持',range:1.18,target:'major'},
    debtCollector:{phase2Name:'契纸催命',shapeMotif:'展开契札与束纸臂',skillDifference:'追债突袭轮换前后排，欠账标记规则保持',range:1.18,target:'major'},
    boss:{phase2Name:'超频贩卖',shapeMotif:'多开舱门与三联罐口',skillDifference:'三路罐弹增加明确蓄力，弹道仍可由前排拦截',range:1,target:'none',legacy:'cans'},
    parcelKing:{phase2Name:'过载配送',shapeMotif:'双层箱盖与外展货带',skillDifference:'加急配送增加蓄力，召唤继续遵守共享数量与入口队列',range:1,target:'none',legacy:'parcels'},
    foreman:{phase2Name:'总监开闸',shapeMotif:'外展肩甲与重闸拳',skillDifference:'三路震地略宽并轮换前后排',range:1.18,target:'all',legacy:'slam'}
  };
  for(const config of Object.values(CONFIG))Object.assign(config,{transition,rate});
  const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
  const phase2=e=>e?.secondAct===2;
  const copyAreas=areas=>(areas||[]).map(a=>({...a}));
  function withEnrage(e,value,run){const previous=e.enraged;e.enraged=value;try{return run();}finally{e.enraged=previous;}}
  function expanded(areas,factor){return areas.map(a=>{
    const center=(a.x1+a.x2)/2,half=(a.x2-a.x1)*factor/2;
    return {...a,laneMin:Math.max(0,a.laneMin),laneMax:Math.min(R-1,a.laneMax),x1:Math.max(0,center-half),x2:Math.min(C,center+half)};
  });}
  class Game extends Previous{
    spawn(kind,lane,options={}){
      const e=super.spawn(kind,lane,options);if(e&&E[kind].boss)Object.assign(e,{secondAct:0,secondActPending:false,secondActSpent:false,secondActStartedAt:0,secondActTransitionUntil:0,secondActRemaining:0,secondActProgress:0,phaseProgress:0,secondActTargetCount:0,secondActTargetLabel:'',secondActTargetAnchor:null});
      return e;
    }
    secondActFrozen(e){return this.isLaneFrozen(e.travelLane??e.lane)||e.stunUntil>this.time;}
    secondActCanBegin(e){
      if(!alive(e)||e.entryUntil>this.time||this.secondActFrozen(e)||e.windup>0||e.normalCast||e.recovery>0||e.motionUntil>this.time||e.birdSwoop||e.diveTarget||e.whaleVoyage||e.whaleRaid||e.diveReturning>0||e.whaleHiddenUntil>this.time)return false;
      return e.kind!=='whale'||(e.openingSkillReleases||0)>=2&&!this.isBossControlProtected(e);
    }
    beginSecondAct(e){
      if(e.secondActSpent||!this.secondActCanBegin(e))return false;
      e.secondActSpent=true;e.secondActPending=false;e.secondAct=1;e.secondActStartedAt=this.time;e.secondActRemaining=transition;e.secondActTransitionUntil=this.time+transition;e.secondActProgress=e.phaseProgress=0;e.secondActTargetLabel='';e.moving=false;e.travelBlend=0;
      e.secondActEffect={kind:'bossBuff',boss:e.kind,enemyId:e.id,secondAct:true,lane:e.lane,x:e.x,color:A.BOSS_THREAT[e.kind]?.color||'#b58a58',ttl:transition,total:transition};this.effects.push(e.secondActEffect);
      this.emit('bossSecondAct',{kind:e.kind,enemyId:e.id,phase:1,name:CONFIG[e.kind].phase2Name,duration:transition});this.emit('warning');return true;
    }
    secondActNormalGap(e){return Math.max(.2,A.BOSS_CADENCE.normal/(phase2(e)?rate:1)-A.BOSS_CADENCE.normalWindup);}
    secondActGap(windup,recovery,gap){return Math.max(.45,(windup+recovery+gap)/rate-windup-recovery);}
    enemyRecoveryRate(e){return E[e.kind]?.boss&&CONFIG[e.kind]?1:super.enemyRecoveryRate(e);}
    bossFrontTargets(){
      const rows=Array.from({length:R},()=>[]);
      for(const u of this.units)if(u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground&&rows[u.lane])rows[u.lane].push(u);
      return rows.map(row=>row.sort((a,b)=>b.x-a.x||a.id-b.id));
    }
    selectBossNormalTarget(e,front,distance){return front.filter(u=>distance(u)<=A.BOSS_CADENCE.normalRange).sort((a,b)=>distance(a)-distance(b)||b.x-a.x||a.id-b.id)[0];}
    secondActAnchor(e,makeAreas,mode){
      const rows=this.bossFrontTargets(),front=rows.filter(row=>row.length).map(row=>row[0]),rear=rows.filter(row=>row.length>1).map(row=>row[row.length-1]);
      const effective=mode==='rear'&&rear.length?'rear':'front',targets=effective==='rear'?rear:front;
      const ranked=targets.map(u=>{const anchor={lane:u.lane,col:u.col??Math.floor(u.x),x:u.x},areas=makeAreas(anchor);
        return {anchor,score:targets.filter(v=>areas.some(a=>v.lane>=a.laneMin&&v.lane<=a.laneMax&&v.x>=a.x1&&v.x<=a.x2)).length*10-Math.abs(u.lane-(e.travelLane??e.lane))*.1+(effective==='rear'?-u.x:u.x)*.001,id:u.id};
      }).sort((a,b)=>b.score-a.score||a.id-b.id);
      if(!ranked.length)return null;
      e.secondActPicked={mode:effective,anchor:{...ranked[0].anchor}};return {...ranked[0].anchor};
    }
    selectBossTarget(e,makeAreas,economy=false){
      if(this.secondActTargeting===e){const anchor=this.secondActAnchor(e,makeAreas,e.secondActRequestedTarget);if(anchor)return anchor;}
      return super.selectBossTarget(e,makeAreas,economy);
    }
    secondActTargetEligible(e,step){
      if(!phase2(e))return false;const mode=CONFIG[e.kind]?.target;
      return mode==='all'||mode==='major'&&step.tier==='major'||mode==='garden'&&step.tier==='major'&&step.variant===1;
    }
    lockSecondActTarget(e){
      const picked=e.secondActPicked;if(!picked)return;
      e.secondActTargetCount++;e.secondActTargetMode=picked.mode;e.secondActTargetLabel=picked.mode==='taunt'?'阿德勒吸引':picked.mode==='rear'?'后排锁定':'前排锁定';e.secondActTargetAnchor={...picked.anchor};e.secondActTargetId=picked.targetId??null;
      this.emit('bossTargetLocked',{kind:e.kind,enemyId:e.id,mode:picked.mode,anchor:{...picked.anchor},areas:copyAreas(e.telegraph)});
    }
    bossComboStep(e,index=e.skillIndex){
      const step=withEnrage(e,false,()=>super.bossComboStep(e,index));
      if(!phase2(e))return step;
      // Evolution enforces a four-second rest after ordinary combo releases.
      // Scale that effective first-act cycle, rather than its unused short gap.
      return {...step,gap:this.secondActGap(step.windup,step.recovery,Math.max(4,step.gap))};
    }
    bossComboPlan(e,step,anchor){
      const plan=super.bossComboPlan(e,step,anchor),config=CONFIG[e.kind];
      if(!phase2(e)||!config||step.tier!=='major'||e.kind==='whale'||e.kind==='musicKing'&&step.variant===1||e.kind==='arachne'&&step.variant===1||e.kind==='serenetti'&&[2,3].includes(step.variant))return plan;
      return {...plan,areas:expanded(plan.areas,config.range)};
    }
    chargeBoss(e){
      if(e.secondAct===1)return;
      if(phase2(e)&&CONFIG[e.kind].legacy==='slam')return this.chargeSecondActSlam(e);
      const step=this.bossComboStep(e),scope=this.secondActTargeting,eligible=this.secondActTargetEligible(e,step),priorIndex=e.skillIndex;
      e.secondActPicked=null;e.secondActTargetLabel='';e.secondActTargetAnchor=null;e.secondActRequestedTarget=e.secondActTargetCount%2?'rear':'front';if(eligible)this.secondActTargeting=e;
      try{withEnrage(e,phase2(e),()=>super.chargeBoss(e));}
      finally{this.secondActTargeting=scope;}
      if(e.windup>0&&e.skillIndex!==priorIndex&&!e.lethalCast&&eligible)this.lockSecondActTarget(e);
      else if(e.lethalCast){e.secondActTargetLabel='固定处决';e.secondActTargetAnchor={...e.skillAnchor};}
      e.secondActPicked=null;
    }
    chargeSecondActSlam(e){
      if(!this.secondActSkillReady(e))return;
      e.secondActRequestedTarget=e.secondActTargetCount%2?'rear':'front';
      const shape=a=>{const lane=Math.max(1,Math.min(R-2,a.lane));return [{laneMin:lane-1,laneMax:lane+1,x1:Math.max(0,a.x-1.7),x2:Math.min(C,a.x+1.7),power:1}];};
      const anchor=this.secondActAnchor(e,shape,e.secondActRequestedTarget)||{lane:e.lane,col:4,x:4.5};
      e.skillAnchor={...anchor};e.telegraph=expanded(shape(anchor),CONFIG.foreman.range);e.skillName='三路震地';e.windup=e.windupTotal=2.2;e.normalCast=null;e.motionUntil=0;e.moving=false;e.skillIndex++;
      e.comboStep={tier:'major',last:true,windup:2.2,recovery:2.4,gap:this.secondActGap(2.2,2.4,A.BOSS_CADENCE.skill)};e.skillFamily='major';this.lockSecondActTarget(e);e.secondActPicked=null;this.emit('warning');
    }
    chargeWhaleRaid(e){
      super.chargeWhaleRaid(e);
      if(phase2(e)&&e.whaleRaid?.attacks===0&&e.windup>0)e.telegraph=expanded(e.telegraph,CONFIG.whale.range);
    }
    updateWhaleDive(e,dt){return withEnrage(e,phase2(e),()=>super.updateWhaleDive(e,dt));}
    bossSkillDamage(e,area){return withEnrage(e,false,()=>super.bossSkillDamage(e,area));}
    releaseBoss(e){
      if(e.secondAct===1)return;
      const gap=e.comboStep?.gap,special=e.lethalCast||e.whaleRaid||e.whaleVoyage;
      withEnrage(e,phase2(e)&&e.kind!=='foreman',()=>super.releaseBoss(e));
      if(phase2(e)&&!special&&Number.isFinite(gap))e.shot=gap;
    }
    updateBossNormal(e,dt){
      if(e.secondAct===1)return;
      const cast=e.normalCast,units=this.units,enraged=e.enraged;
      // The original body loop auto-enrages before this hook. Normalize its numeric
      // branch here, before both normal and skill clocks, then restore presentation
      // after the whole body pass. Existing half-health multipliers never stack.
      e.enraged=false;
      if(!cast){
        const front=this.bossFrontTargets().filter(row=>row.length).map(row=>row[0]),distance=u=>Math.hypot(e.x-u.x,(e.travelLane??e.lane)-u.lane);
        const target=this.selectBossNormalTarget(e,front,distance);
        this.units=target?[target]:[];
      }
      try{super.updateBossNormal(e,dt);}finally{this.units=units;if(!this.secondActBodyPass)e.enraged=enraged;}
      if(cast&&!e.normalCast&&phase2(e))e.normalTimer=this.secondActNormalGap(e);
    }
    secondActSkillReady(e){
      if(e.secondAct===1||e.windup>0||e.normalCast||e.recovery>0||e.motionUntil>this.time)return false;
      if(this.enemies.some(v=>v!==e&&alive(v)&&E[v.kind].boss)&&(this.time<this.bossSkillReadyAt||this.enemies.some(v=>v!==e&&alive(v)&&E[v.kind].boss&&v.windup>0))){e.shot=1;return false;}
      return true;
    }
    chargeSecondActLegacy(e){
      if(!this.secondActSkillReady(e))return;
      const cans=CONFIG[e.kind].legacy==='cans',lanes=cans?[e.lane-1,e.lane,e.lane+1].filter(l=>l>=0&&l<R):[e.lane,(e.lane+1)%R,(e.lane+4)%R,(e.lane+2)%R];
      e.secondActLegacyCast={kind:cans?'cans':'parcels',lanes:lanes.slice()};e.telegraph=lanes.map(lane=>({laneMin:lane,laneMax:lane,x1:cans?0:C-1,x2:C,power:0}));
      e.windup=e.windupTotal=cans?2:2.2;e.skillName=cans?'三路罐头齐射':'召唤加急快递';e.skillFamily='major';e.comboStep={tier:'major',last:true};e.skillIndex++;e.normalCast=null;e.motionUntil=0;e.moving=false;e.secondActTargetLabel=cans?'三路弹道':'配送入口';this.emit('warning');
    }
    releaseSecondActLegacy(e){
      const cast=e.secondActLegacyCast;if(!cast||!alive(e))return;
      if(cast.kind==='cans')for(const lane of cast.lanes)this.projectiles.push({kind:'can',lane,x:e.x-.3,ttl:5,damage:34,bossId:e.id,bossSource:{kind:e.kind,secondAct:e.secondAct}});
      else{
        for(const lane of cast.lanes){const child=this.spawn('box',lane);if(child)child.summonerId=e.id;}
        const cells=[];for(const lane of [e.lane,(e.lane+2)%R])for(let col=6;col<C;col++)cells.push({lane,col});
        this.addGround(e,'conveyor',cells,10,3);this.feedback('配送带 · 3秒后加速',e.lane,8,'#a78b70');
      }
      const areas=copyAreas(e.telegraph),windup=e.windupTotal;e.secondActLegacyCast=null;e.telegraph=null;e.windup=0;e.recovery=1;e.anim=.8;e.motion='skill';e.motionUntil=this.time+.8;e.commandAt=this.time+A.BOSS_CADENCE.commandDelay;
      // The first-act legacy volley uses one skill interval without a windup/recovery.
      e.shot=Math.max(.6,A.BOSS_CADENCE.skill/rate-windup-e.recovery);this.bossSkillReadyAt=this.time+2.2;
      this.effects.push({kind:'summonRing',boss:e.kind,lane:e.lane,x:e.x,color:A.BOSS_THREAT[e.kind]?.color||'#b589b6',ttl:.8,total:.8,areas});this.emit(cast.kind==='cans'?'can':'reinforcements',{kind:e.kind,count:cast.lanes.length});this.emit('bossSkill',{kind:e.kind,tier:'major',secondAct:true});
    }
    usesSecondActLegacy(e){return phase2(e)&&['cans','parcels'].includes(CONFIG[e.kind]?.legacy);}
    updateEnemies(dt){
      const bosses=this.enemies.filter(e=>alive(e)&&E[e.kind].boss&&CONFIG[e.kind]),blocked=new Map(),legacyShots=new Map();
      this.secondActBodyPass=true;
      for(const e of bosses){
        if(!e.secondActSpent&&e.hp<=e.maxHp*.5)e.secondActPending=true;
        const started=e.secondActPending&&this.beginSecondAct(e);
        if(e.secondAct===1){
          if(!started&&!this.secondActFrozen(e))e.secondActRemaining=Math.max(0,e.secondActRemaining-dt);
          e.secondActTransitionUntil=this.time+e.secondActRemaining;e.secondActProgress=e.phaseProgress=1-e.secondActRemaining/transition;e.moving=false;e.travelBlend=0;
          blocked.set(e,e.stunUntil);e.stunUntil=Math.max(e.stunUntil||0,this.time+dt+.001);
          if(e.secondActRemaining===0){e.secondAct=2;e.secondActCompletedAt=this.time;e.secondActProgress=e.phaseProgress=1;e.normalTimer=this.secondActNormalGap(e);e.shot=Math.max(.8,e.shot||0);this.emit('bossSecondAct',{kind:e.kind,enemyId:e.id,phase:2,name:CONFIG[e.kind].phase2Name});}
        }
        // Hold the old auto-enrage branch while a cast finishes or the transition runs.
        if(e.secondActPending||e.secondAct>0)e.enraged=true;
        if(this.usesSecondActLegacy(e)){legacyShots.set(e,e.shot);e.shot=Infinity;}
      }
      try{super.updateEnemies(dt);}finally{
        this.secondActBodyPass=false;
        for(const [e,stun]of blocked)e.stunUntil=stun;
        for(const e of bosses)e.enraged=phase2(e);
        for(const [e,shot]of legacyShots)e.shot=shot;
      }
      for(const e of bosses){
        if(e.secondActEffect&&e.secondAct===1){e.secondActEffect.ttl=e.secondActRemaining;e.secondActEffect.lane=e.lane;e.secondActEffect.x=e.x;}
        if(!alive(e)||!legacyShots.has(e)||blocked.has(e)||e.entryUntil>this.time||this.secondActFrozen(e))continue;
        if(e.secondActLegacyCast){e.windup=Math.max(0,e.windup-dt*(e.status.slow>this.time?.85:1));if(!e.windup)this.releaseSecondActLegacy(e);}
        else if(!e.recovery&&!e.normalCast){e.shot-=dt*(this.bossMechanicRate?.(e)??1);if(e.shot<=0)this.chargeSecondActLegacy(e);}
      }
    }
    kill(e,swallowed=false){
      super.kill(e,swallowed);
      if(e?.dead&&E[e.kind].boss){e.secondActPending=false;e.secondActTransitionUntil=0;e.secondActLegacyCast=null;if(e.secondAct===1){e.secondAct=0;e.secondActCancelled=true;}if(e.secondActEffect)e.secondActEffect.ttl=0;}
    }
  }
  Object.assign(A,{Game,BOSS_SECOND_ACT:CONFIG,BOSS_SECOND_ACT_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
