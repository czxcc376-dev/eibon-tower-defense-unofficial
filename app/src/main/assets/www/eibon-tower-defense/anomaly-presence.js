/* A finite, interruptible C-box producer. Wave placement lives in encounter-rhythm.
 * Name confirmation: Perfect World customer support, C's Tower / C's Cube issue:
 * https://kf.wanmei.com/search/getSearchDetail?gameId=191&text=%E5%BC%82%E8%B1%A1%E2%80%9CC%E7%9A%84%E9%AB%98%E5%A1%94%E2%80%9D%E3%80%81%E2%80%9CC%E7%9A%84%E9%AD%94%E6%96%B9%E2%80%9D%E4%BA%8C%E9%98%B6%E6%AE%B5BOSS%E4%B8%8D%E6%98%BE%E7%A4%BA%E9%97%AE%E9%A2%98
 * Appearance reference: player gameplay screenshots, not official character art:
 * https://gl.ali213.net/html/2026-5/1771769.html
 * Pair production and the counter windows below are this tower-defense adaptation.
 */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U,BOARD_COLS:C}=A;
  const RULES={windup:2,recovery:2,release:.45,interval:8,maxRounds:2,childrenPerRound:2,childLimit:2,childHealth:.45,childDamage:.65,visibleX:9.6};
  E.multiplyC={...E.box,name:'增殖的C',hp:500,armor:90,speed:.115,damage:14,reward:36,attackInterval:1.8,rank:'elite',swallowable:true,renderHeight:92,entryLeftRatio:.95,variant:'multiplyC',
    skill:'增殖黑箱 · 开盖吐箱',advice:'进入战场后开盖预警2秒，释放两只低血衍生箱；每只最多增殖两轮，场上自己的衍生体最多两只。吐箱后2秒护甲失效、受到更多伤害。白藏可打断预警，时停暂停动作；优先清掉母箱，衍生体不掉钱或道具。'};
  A.ELITE_COUNTERS.multiplyC=['baicang','requiem','mint','xun'];
  A.ELITE_MECHANICS.multiplyC={skill:E.multiplyC.skill,advice:E.multiplyC.advice};
  const alive=e=>e.hp>0&&!e.dead&&!e.escaped;
  class Game extends Previous{
    spawn(kind,lane,options={}){
      const e=super.spawn(kind,lane,options);if(!e)return e;
      if(kind==='multiplyC')Object.assign(e,{presenceRounds:0,presenceClock:0,presenceCast:null,presenceReleaseUntil:0,presenceRecoveryUntil:0});
      return e;
    }
    presenceChildren(e){return this.enemies.filter(v=>alive(v)&&v.presenceChild&&v.presenceOwner===e.id);}
    presenceSlots(e){
      const own=RULES.childLimit-this.presenceChildren(e).length;
      const boss=this.enemies.some(v=>alive(v)&&E[v.kind].boss);
      const shared=boss?Math.max(0,A.BOSS_CADENCE.minionLimit-this.enemies.filter(v=>alive(v)&&!E[v.kind].boss).length):RULES.childLimit;
      return Math.min(own,shared);
    }
    presenceChildPositions(e){
      const lane=this.pondLane('box',e.lane),blocker=this.units.filter(u=>u.hp>0&&!u.oneShot&&!U[u.kind].ground&&u.lane===lane&&u.x<=e.x+.12).sort((a,b)=>b.x-a.x)[0];
      // A newly opened box must not materialize behind an existing defender.
      return Array.from({length:RULES.childrenPerRound},(_,i)=>({lane,x:Math.min(C-.3,Math.max(.75,e.x-.42+i*.3,blocker?blocker.x+.72:0))}))
        .filter(p=>!this.isWater(p.lane,Math.floor(p.x)));
    }
    releasePresence(e){
      if(!alive(e)||e.controlCat||e.skillSealUntil>this.time)return 0;
      const positions=this.presenceChildPositions(e);
      // Wait for both slots rather than building an unbounded trickle of reinforcements.
      if(this.presenceSlots(e)<RULES.childrenPerRound||positions.length<RULES.childrenPerRound)return 0;
      let released=0;
      for(const p of positions){
        const child=this.spawn('box',p.lane);if(!child)break;
        Object.assign(child,{presenceChild:true,presenceOwner:e.id,summonerId:e.id,x:p.x,entryUntil:0,enter:.35});delete child.screenEntry;
        child.hp=child.maxHp=Math.max(1,Math.round(child.maxHp*RULES.childHealth));child.armor=0;child.damage*=RULES.childDamage;
        released++;
      }
      if(released){
        e.presenceRounds++;e.presenceClock=RULES.interval;e.presenceReleaseUntil=this.time+RULES.release;e.presenceRecoveryUntil=this.time+RULES.recovery;e.recovery=RULES.recovery;
        this.effects.push({kind:'presenceRelease',enemyId:e.id,lane:e.lane,x:e.x,count:released,ttl:RULES.release,total:RULES.release});
        this.feedback('开盖 · 护甲空窗',e.lane,e.x,'#e1bc66');this.emit('presenceRelease',{enemyId:e.id,count:released,round:e.presenceRounds});
      }
      return released;
    }
    interruptEnemy(e){
      const own=!!e?.presenceCast,result=super.interruptEnemy(e);
      if(own){e.presenceCast=null;e.presenceClock=RULES.interval;this.counterFeedback(e,'增殖中断');}
      return result||own;
    }
    damageEnemy(e,amount,options={}){
      const exposed=e?.kind==='multiplyC'&&e.presenceRecoveryUntil>this.time;
      if(!exposed)return super.damageEnemy(e,amount,options);
      // The older heavy-armor rule also checks armor before considering bypass.
      const armor=e.armor,hp=e.hp,shield=e.energyShield||0;e.armor=0;
      try{return super.damageEnemy(e,amount,{...options,bypass:true});}
      finally{
        const hit=e.hp<hp||(e.energyShield||0)<shield;
        const fixed=hit?Math.max(0,Number(options.fixedArmorShred)||0):0;
        e.armor=Math.max(0,armor-fixed-(e.hp<hp?options.shred||0:0));
      }
    }
    kill(e,swallowed=false){
      const child=!!e?.presenceChild&&!e.dead&&!e.escaped,firstEffect=this.effects.length;
      if(e?.kind==='multiplyC')e.presenceCast=null;
      super.kill(e,swallowed);
      // Keep the normal death/cleanup hooks. summonerId also excludes field-item drops.
      if(child&&e.dead){
        this.money-=E[e.kind].reward;this.earned-=E[e.kind].reward;
        const remnant=this.effects.slice(firstEffect).find(f=>['defeat','enemyDefeat'].includes(f.kind)&&f.enemy===e.kind&&f.lane===e.lane&&f.x===e.x);
        if(remnant){remnant.presenceChild=true;remnant.presenceOwner=e.presenceOwner;}
      }
    }
    updateEncounterSkills(dt){
      const boosted=super.updateEncounterSkills(dt);
      for(const e of this.enemies){
        if(e.kind!=='multiplyC'||!alive(e))continue;
        if(e.controlCat){
          if(e.presenceCast){e.presenceCast=null;e.presenceClock=RULES.interval;}
          if(e.presenceRecoveryUntil>0){e.presenceReleaseUntil=0;e.presenceRecoveryUntil=0;e.recovery=0;}
          continue;
        }
        const frozen=this.isLaneFrozen(e.lane)||e.stunUntil>this.time;
        if(frozen){
          for(const key of ['presenceReleaseUntil','presenceRecoveryUntil'])if(e[key]>this.time-dt)e[key]+=dt;
          continue;
        }
        if(e.entryUntil>this.time||e.screenEntry||e.x>RULES.visibleX)continue;
        if(e.skillSealUntil>this.time){if(e.presenceCast){boosted.set(e,e.speed);e.speed=0;e.attack=Math.max(e.attack,dt+.1);}continue;}
        e.presenceClock=Math.max(0,e.presenceClock-dt);
        if(e.presenceRecoveryUntil>this.time){e.recovery=Math.max(e.recovery,e.presenceRecoveryUntil-this.time+dt);continue;}
        if(e.presenceCast){
          const cast=e.presenceCast;cast.remaining=Math.max(0,cast.remaining-dt);
          boosted.set(e,e.speed);e.speed=0;e.attack=Math.max(e.attack,dt+.1);
          if(cast.remaining===0){e.presenceCast=null;if(!this.releasePresence(e))e.presenceClock=2;}
          continue;
        }
        if(e.presenceRounds>=RULES.maxRounds||e.presenceClock>0||this.presenceSlots(e)<RULES.childrenPerRound||this.presenceChildPositions(e).length<RULES.childrenPerRound)continue;
        e.presenceCast={type:'multiplyC',label:'黑箱增殖',remaining:RULES.windup,total:RULES.windup,lane:e.lane,x:e.x};
        boosted.set(e,e.speed);e.speed=0;e.attack=Math.max(e.attack,dt+.1);this.emit('warning');
      }
      return boosted;
    }
  }
  Object.assign(A,{Game,PRESENCE_RULES:RULES});
})(typeof window!=='undefined'?window:globalThis);
