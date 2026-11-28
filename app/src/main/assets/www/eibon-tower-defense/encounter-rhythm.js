/* Small authored packets with breathing room; no global enemy damage inflation. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous,ENEMIES:E,UNITS:U}=A;
  const SHIELDS=[0,240,240,480],OLD_SHIELDS=[0,140,200,260];
  U.adler.hp=800;
  U.adler.description='不主动攻击，以800点基础生命和自身护盾承担正面压力。一叠与二叠提供240护盾；三叠提供480护盾，并在能行动时吸引首领定点攻击。普攻嘲讽仍受射程和前排遮挡限制；已锁定预警和随机换位不受影响。护盾只保护自己，碎盾后等待10秒恢复；未破的盾不会定时补满。';
  U.adler.upgrades=A.UPGRADE_RULES.adler=['240自身护盾','240自身护盾 · 待第三叠强化','480自身护盾 · 首领嘲讽'];
  if(A.RECRUIT_LESSONS?.adler)Object.assign(A.RECRUIT_LESSONS.adler,{title:'正面承伤',tip:'第二波起欧拉拳套登场。把阿德勒放在前排阻挡敌人；护盾只保护他自己。三叠能在可行动时吸引首领起手索敌，注意已锁定的落点不会转移。'});
  if(A.BOSS_TACTICAL_ADVICE)A.BOSS_TACTICAL_ADVICE.boss='分散火力清理部属，用阿德勒在前排承伤，三叠可吸引首领起手索敌。观察罐头齐射落点，必要时撤回。';
  const basic=new Set(['box','bill','runner']);
  const portalScreens=new Set(['box','bill','runner','bin','shield','steelBin','fireRunner','dreamHound','coinImp','debtSlip','genesisShell','delayRunner','starShell']);
  const escortable=s=>{const d=E[s.kind];return !d.boss&&!d.air&&!d.aquatic&&!d.rear&&!d.illusion&&!d.loot&&!d.fieldItem;};
  const boundary=s=>E[s.kind].boss||E[s.kind].fieldItem||E[s.kind].rear||s.presenceIntro||s.portalConvoyRole==='guard';
  const roles={multiplyC:'增殖小队',portalMaker:'错址小队',springParcel:'越障小队',rainman:'穿线小队',everlight:'护符小队',healer:'修补小队',burnHealer:'修补小队',recordSpirit:'节拍小队',weatherGirl:'天气小队',paperSquadron:'纸翼小队',chainAcolyte:'锁页小队',veilDoll:'赤幕小队'};
  const clean=s=>{const p={...s};if(p.portalReplaces)p.kind=p.portalReplaces;if(Number.isInteger(p.portalOriginalLane))p.lane=p.portalOriginalLane;for(const k of ['armoredPacket','escortFollow','rhythmDelay','rhythmBatch','rhythmIndex','rhythmRole','rhythmLead','rhythmSpace','portalConvoy','portalConvoyRole','portalReplaces','portalOriginalLane'])delete p[k];return p;};
  class Game extends Previous{
    decorateFieldPlan(plan,space,wave=this.wave){
      if(plan.some(s=>s.rhythmBatch!==undefined)&&plan.every(s=>s.rhythmSpace===space))return plan;
      return super.decorateFieldPlan(plan,space,wave);
    }
    preparePortalConvoys(plan,wave){
      let serial=0;const result=[],segment=[];
      const flush=()=>{
        for(const maker of segment.filter(s=>s.kind==='portalMaker')){
          if(maker.portalConvoy)continue;const index=segment.indexOf(maker),available=segment.filter(s=>s!==maker&&!s.portalConvoy&&!s.presenceIntro&&s.kind!=='portalMaker'&&escortable(s));
          const lanePlan=lane=>{const units=available.filter(s=>s.lane===lane),guard=units.find(s=>E[s.kind].frontliner)||units.find(s=>portalScreens.has(s.kind)),followers=units.filter(s=>s!==guard&&!E[s.kind].frontliner);return guard?{lane,guard,followers}:null;};
          let route=lanePlan(maker.lane);
          if(!route?.followers.length){const alternate=[0,1,2,3,4].map(lanePlan).filter(p=>p?.followers.length).sort((a,b)=>Math.abs(a.lane-maker.lane)-Math.abs(b.lane-maker.lane)||Number(E[b.guard.kind].frontliner)-Number(E[a.guard.kind].frontliner)||a.lane-b.lane)[0];if(alternate){maker.portalOriginalLane=maker.lane;maker.lane=alternate.lane;route=alternate;}}
          const near=s=>!s.portalConvoy&&!s.presenceIntro&&s.lane===maker.lane;
          let guard=segment.filter(s=>near(s)&&E[s.kind].frontliner).sort((a,b)=>Math.abs(segment.indexOf(a)-index)-Math.abs(segment.indexOf(b)-index))[0];
          if(!guard){guard=segment.filter(s=>near(s)&&portalScreens.has(s.kind)).sort((a,b)=>Number(basic.has(b.kind))-Number(basic.has(a.kind))||Math.abs(segment.indexOf(a)-index)-Math.abs(segment.indexOf(b)-index))[0];if(guard){guard.portalReplaces=guard.kind;guard.kind='plateGuard';guard.armoredPacket=true;}}
          if(!guard)continue;
          const followers=segment.filter(s=>s!==maker&&s!==guard&&near(s)&&escortable(s)&&!E[s.kind].frontliner&&s.kind!=='portalMaker').sort((a,b)=>Number(basic.has(b.kind))-Number(basic.has(a.kind))||segment.indexOf(a)-segment.indexOf(b)).slice(0,2);
          const selected=[guard,maker,...followers],selectedSet=new Set(selected),at=segment.slice(0,index).filter(s=>!selectedSet.has(s)).length,id='gate-'+wave+'-'+serial++;
          selected.forEach((s,i)=>{s.portalConvoy=id;s.portalConvoyRole=i===0?'guard':i===1?'maker':'follower';s.escortFollow=i>0;});
          const rest=segment.filter(s=>!selectedSet.has(s));rest.splice(at,0,...selected);segment.splice(0,segment.length,...rest);
        }
        result.push(...segment);segment.length=0;
      };
      for(const spawn of plan){if(boundary(spawn)&&!spawn.presenceIntro){flush();result.push(spawn);}else segment.push(spawn);}flush();return result;
    }
    // Override the preceding generic vanguard inserter, so both forecast and play
    // use exactly this packet plan once, without duplicating its armor additions.
    withVanguards(plan,wave=this.wave){
      if(this.chapter&&(this.stageIndex<2||this.chapter.rhythm==='缓冲'))return plan;
      if(!this.chapter&&wave<2)return plan;
      if(plan.some(s=>s.rhythmBatch!==undefined))return plan;
      const boss=plan.some(s=>E[s.kind].boss),late=this.chapter?this.stageIndex>=10:wave>=16;
      const plannedSpace=this.chapter?this.chapter.space||null:this.spaceForWave(wave);
      const packetSize=wave===1?2:late&&wave>=4?4:3;
      const baseGap=this.chapter?.gaps[Math.min(wave-1,this.chapter.gaps.length-1)]||Math.max(1.8,3-wave*.035);
      const intra=wave===1?1.3:late?1.05:1.15;
      const rest=Math.min(7.5,Math.max(4.8,baseGap*packetSize-intra*(packetSize-1)));
      const armorEligible=this.chapter?this.stageIndex>=3&&wave>=2&&(boss||(wave+this.stageIndex)%2===0):wave>=5&&(wave%3===2||boss);
      let armorBudget=armorEligible?(boss&&late?2:1):0,batchId=0;
      const packets=[],armorLanes=new Set();let remaining=plan.map(clean);
      const introduceC=E.multiplyC&&(this.chapter?this.stageIndex>=10&&wave>=3&&(this.stageIndex<14?wave===3:wave%2===1):wave>=7&&wave%3===1);
      if(introduceC&&!remaining.some(s=>s.kind==='multiplyC')){
        const candidates=remaining.map((s,i)=>i>=2&&['box','bill'].includes(s.kind)&&(plannedSpace!=='pond'||![1,3].includes(s.lane))?i:-1).filter(i=>i>=0);
        const at=candidates[Math.floor(candidates.length/2)];
        if(at!==undefined)remaining[at]={...remaining[at],kind:'multiplyC',presenceReplaces:remaining[at].kind,presenceSpawn:true,presenceIntro:this.chapter?this.stageIndex===10:wave===7};
      }
      remaining=this.preparePortalConvoys(remaining,wave);
      while(remaining.length){
        const lead=remaining.shift(),packet=[lead];
        if(lead.portalConvoyRole==='guard'){
          while(remaining[0]?.portalConvoy===lead.portalConvoy)packet.push(remaining.shift());
        }else if(!boundary(lead)){
          // Only gather from the next few arrivals, and never across a boss,
          // supply carrier or rear-attack marker. Lanes and species stay intact.
          const limit=Math.min(remaining.length,packetSize*2);
          let scanned=0;
          for(let i=0;i<remaining.length&&packet.length<packetSize&&scanned<limit;){
            const s=remaining[i];if(boundary(s))break;scanned++;
            const sameLane=s.lane===lead.lane;
            if(sameLane){packet.push(s);remaining.splice(i,1);}else i++;
          }
          // A sparse lane becomes a readable two-lane pincer, not a long chain
          // of single enemies each consuming an entire recovery interval.
          while(packet.length<packetSize&&remaining.length&&!boundary(remaining[0]))packet.push(remaining.shift());
        }
        const mobile=packet.filter(s=>s.lane===lead.lane&&escortable(s)),heavy=packet.some(s=>s.kind!=='multiplyC'&&['armored','elite'].includes(E[s.kind].rank));
        if(armorBudget>0&&batchId>0&&mobile.length>=2&&!heavy&&!armorLanes.has(lead.lane)){
          packet.unshift({kind:this.armorKind(wave,batchId),lane:lead.lane,armoredPacket:true});
          packet[1].escortFollow=true;packet[1].armoredPacket=true;armorBudget--;armorLanes.add(lead.lane);
        }
        // A supporting caster follows its fodder, not the other way around.
        if(packet.length>1&&!E[packet[0].kind].frontliner){
          const support=packet.findIndex(s=>['multiplyC','healer','burnHealer','everlight','portalMaker','recordSpirit'].includes(s.kind));
          const screen=packet.findIndex(s=>basic.has(s.kind)&&s.lane===packet[support]?.lane);
          if(support===0&&screen>0)[packet[0],packet[screen]]=[packet[screen],packet[0]];
        }
        const core=packet.find(s=>roles[s.kind]),label=E[packet[0].kind].frontliner?'装甲护送':core?roles[core.kind]:packet.some(s=>E[s.kind].air)?'空中穿插':packet.some(s=>E[s.kind].aquatic)?'水路穿插':new Set(packet.map(s=>s.lane)).size>1?'双路穿插':'街头小队';
        packet.forEach((s,i)=>Object.assign(s,{rhythmBatch:batchId,rhythmIndex:i,rhythmDelay:i?(s.portalConvoyRole==='maker'?2.2:s.portalConvoyRole==='follower'?1.1:intra):batchId?rest:0,rhythmRole:s.portalConvoy?'护卫 · 门匠 · 过门小队':label,rhythmLead:i===0,rhythmSpace:plannedSpace}));
        if(boundary(lead)&&!lead.portalConvoy)packet[0].rhythmDelay=E[lead.kind].boss?3:E[lead.kind].fieldItem?1.4:3;
        packets.push(packet);batchId++;
      }
      // Boss arrival retains its own 3s tell. First post-boss packet gets time
      // to read that tell rather than being a simultaneous hidden damage spike.
      const out=packets.flat();for(let i=1;i<out.length;i++){
        const prior=E[out[i-1].kind];
        if(prior.boss)out[i].rhythmDelay=Math.max(out[i].rhythmDelay,5.5);
        else if(prior.fieldItem||prior.rear)out[i].rhythmDelay=Math.min(out[i].rhythmDelay,2.5);
      }
      return out;
    }
    beginWave(){
      const before=this.wave;super.beginWave();if(this.wave===before)return;
      this.rhythmWave={wave:this.wave,batches:new Set(this.spawns.map(s=>s.rhythmBatch).filter(v=>v!==undefined)).size,arrived:0,current:null};
      if(this.rhythmWave.batches)this.waveHint=(this.waveHint||'')+' 小队分批入场，批次之间可补防与撤回。';
    }
    arrivalInterval(){const next=this.spawns[0];return next&&Number.isFinite(next.rhythmDelay)&&next.rhythmDelay>0?next.rhythmDelay:super.arrivalInterval();}
    spawn(kind,lane,options={}){
      const e=super.spawn(kind,lane,options);if(!e)return e;
      if(options.portalConvoy){e.portalConvoy=options.portalConvoy;e.portalConvoyRole=options.portalConvoyRole;if(kind==='portalMaker')e.portalGuardId=this.enemies.find(v=>v!==e&&v.portalConvoy===e.portalConvoy&&v.portalConvoyRole==='guard'&&v.hp>0)?.id||null;}
      if(options.rhythmLead&&this.rhythmWave){this.rhythmWave.arrived++;this.rhythmWave.current={batch:options.rhythmBatch,label:options.rhythmRole,lane};this.emit('enemyPacket',{batch:options.rhythmBatch,label:options.rhythmRole,lane});}
      return e;
    }
    shieldProtector(){return null;}
    place(kind,lane,col){const before=kind==='adler'?this.units.find(u=>u.hp>0&&u.kind===kind&&u.lane===lane&&u.col===col):null,oldRank=before?(A.effectiveRank?A.effectiveRank(before):before.rank||1):1;const r=super.place(kind,lane,col);if(r.ok&&kind==='adler'){if(!r.upgraded)r.unit.shield=SHIELDS[1];else {const rank=A.effectiveRank?A.effectiveRank(r.unit):r.unit.rank||1;if(rank!==oldRank&&r.unit.shield>0)r.unit.shield*=SHIELDS[rank]/SHIELDS[oldRank];}}return r;}
    attackUnits(dt){
      const guards=new Map(this.units.filter(u=>u.kind==='adler'&&u.hp>0).map(u=>[u,u.shieldRaisedAt]));
      super.attackUnits(dt);
      for(const [u,raisedAt]of guards)if(u.hp>0&&u.shield>0&&u.shieldRaisedAt!==raisedAt)u.shield+=SHIELDS[A.effectiveRank?A.effectiveRank(u):u.rank||1]-OLD_SHIELDS[A.effectiveRank?A.effectiveRank(u):u.rank||1];
    }
  }
  Object.assign(A,{Game,ADLER_BRACING:{baseHealth:800,shield:SHIELDS.slice(),brokenCooldown:10,selfOnly:true,tauntRank:3},ENCOUNTER_RHYTHM_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
